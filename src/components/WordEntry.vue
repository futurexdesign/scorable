<script setup lang="ts">
import { computed, nextTick, ref, watch } from 'vue'
import type { Coord, Direction, PlacedTile } from '../engine/types'
import { useGameStore } from '../stores/game'
import InvalidWordDialog from './InvalidWordDialog.vue'

type Selection = { anchor: Coord; dir: Direction } | null

const props = defineProps<{ selection: Selection }>()
const emit = defineEmits<{
  'update:selection': [value: Selection]
  preview: [payload: { tiles: PlacedTile[]; error: boolean }]
  undo: []
}>()

const store = useGameStore()
const typed = ref('')
const input = ref<{ focus: () => void } | null>(null)
const confirmAction = ref<'pass' | 'exchange' | null>(null)
const showInvalid = ref(false)
const invalidWords = ref<string[]>([])
const snack = ref(false)
const snackText = ref('')
const commitError = ref('')

const cellLabel = computed(() => {
  const s = props.selection
  return s ? `${String.fromCharCode(65 + s.anchor.col)}${s.anchor.row + 1}` : ''
})

const preview = computed(() => {
  const s = props.selection
  const t = typed.value.trim()
  if (!s || !t || !store.isPlaying) return null
  return store.previewPlay(s.anchor, s.dir, t)
})

watch(
  preview,
  (p) => {
    emit('preview', { tiles: p && p.ok ? p.tiles : [], error: !!p && !p.ok })
  },
  { immediate: true },
)

watch(typed, () => (commitError.value = ''))

watch(
  () => props.selection,
  (s) => {
    if (!s) typed.value = ''
    else void nextTick(() => input.value?.focus())
  },
)

function focusInput() {
  void nextTick(() => input.value?.focus())
}

const errorText = computed(() => (preview.value && !preview.value.ok ? preview.value.error : commitError.value))
const okPreview = computed(() => (preview.value && preview.value.ok ? preview.value : null))

const hint = computed(() =>
  props.selection
    ? 'Type the full word, including letters already on the board. Use lowercase for a blank tile.'
    : 'Click a square to start, click again to change direction',
)

function play(override = false) {
  const s = props.selection
  const t = typed.value.trim()
  if (!s || !t || !store.isPlaying) return
  const who = store.currentPlayer?.name
  const r = store.commitPlay(s.anchor, s.dir, t, override ? { override: true } : undefined)
  if (r.ok) {
    const main = r.move.words.find((w) => w.main) ?? r.move.words[0]
    snackText.value = `${who} played ${main?.word ?? t.toUpperCase()} for ${r.move.score}`
    snack.value = true
    typed.value = ''
    emit('update:selection', null)
  } else if (r.needsOverride) {
    invalidWords.value = r.invalidWords ?? []
    showInvalid.value = true
  } else {
    commitError.value = r.error
  }
}

function confirmDo() {
  const a = confirmAction.value
  confirmAction.value = null
  if (a === 'pass') store.pass()
  else if (a === 'exchange') store.exchange()
  typed.value = ''
  emit('update:selection', null)
}

function onKey(e: KeyboardEvent) {
  if (e.key === 'Enter') {
    e.preventDefault()
    play()
  } else if (e.key === 'Escape') {
    emit('update:selection', null)
  }
}

const canPlay = computed(() => !!okPreview.value)
</script>

<template>
  <section class="word-entry" aria-label="Word entry">
    <div class="d-flex align-center flex-wrap ga-2 mb-1">
      <span class="text-subtitle-1 font-weight-bold">{{ store.currentPlayer?.name }} to play</span>
      <v-chip v-if="selection" size="small" label variant="tonal" color="primary">
        {{ cellLabel }} · {{ selection.dir === 'across' ? 'Across →' : 'Down ↓' }}
      </v-chip>
      <v-spacer />
      <span v-if="store.dictionaryStatus === 'loading'" class="text-caption text-medium-emphasis d-flex align-center ga-2">
        <v-progress-circular indeterminate size="14" width="2" /> Loading word list…
      </span>
    </div>

    <v-alert
      v-if="store.dictionaryStatus === 'error'"
      type="warning"
      variant="tonal"
      density="compact"
      class="mb-2"
    >
      Word list unavailable — words can't be checked; you can still score with override
      <template #append>
        <v-btn size="small" variant="text" @click="store.loadDictionary()">Retry</v-btn>
      </template>
    </v-alert>

    <v-text-field
      ref="input"
      v-model="typed"
      :disabled="!selection"
      :hint="hint"
      persistent-hint
      label="Word"
      autocomplete="off"
      autocapitalize="off"
      spellcheck="false"
      density="comfortable"
      variant="outlined"
      :error="!!errorText"
      class="word-input"
      @keydown="onKey"
    >
      <template #append-inner>
        <v-btn
          color="primary"
          variant="flat"
          size="small"
          :disabled="!canPlay"
          aria-label="Play word"
          @click="play()"
        >Play</v-btn>
      </template>
    </v-text-field>

    <div class="preview" aria-live="polite">
      <div v-if="errorText" class="text-error text-body-2 preview-error">{{ errorText }}</div>
      <div v-else-if="okPreview" class="d-flex align-center flex-wrap ga-2">
        <v-chip
          v-for="(w, i) in okPreview.words"
          :key="i"
          size="small"
          label
          :color="w.valid ? undefined : 'warning'"
          :variant="w.valid ? 'tonal' : 'flat'"
          :prepend-icon="w.valid ? undefined : 'mdi-alert'"
        >
          <b>{{ w.word }}</b>&nbsp;{{ w.score }}
        </v-chip>
        <span class="font-weight-bold">Total {{ okPreview.score }}</span>
        <v-chip v-if="okPreview.bingo" size="small" color="amber-darken-2" variant="flat">BINGO +50</v-chip>
        <span v-if="okPreview.invalidWords.length && store.dictionaryStatus === 'ready'" class="text-warning text-caption">
          Not in word list: {{ okPreview.invalidWords.join(', ') }}
        </span>
      </div>
    </div>

    <div class="d-flex flex-wrap ga-2 mt-2">
      <v-btn variant="tonal" prepend-icon="mdi-skip-next" @click="confirmAction = 'pass'">Pass</v-btn>
      <v-tooltip :disabled="store.canExchange" text="Needs at least 7 tiles in the bag" location="top">
        <template #activator="{ props: tip }">
          <span v-bind="tip">
            <v-btn
              variant="tonal"
              prepend-icon="mdi-swap-horizontal"
              :disabled="!store.canExchange"
              @click="confirmAction = 'exchange'"
            >Exchange</v-btn>
          </span>
        </template>
      </v-tooltip>
      <v-spacer />
      <v-btn variant="text" prepend-icon="mdi-undo" :disabled="!store.game?.moves.length" @click="emit('undo')">Undo</v-btn>
    </div>

    <v-dialog :model-value="confirmAction !== null" max-width="360" @update:model-value="confirmAction = null">
      <v-card>
        <v-card-title>{{ confirmAction === 'pass' ? 'Pass turn?' : 'Exchange tiles?' }}</v-card-title>
        <v-card-text>
          {{ store.currentPlayer?.name }} {{ confirmAction === 'pass' ? 'passes and scores nothing.' : 'exchanges tiles and scores nothing.' }}
        </v-card-text>
        <v-card-actions>
          <v-spacer />
          <v-btn @click="confirmAction = null">Cancel</v-btn>
          <v-btn color="primary" variant="flat" @click="confirmDo">{{ confirmAction === 'pass' ? 'Pass' : 'Exchange' }}</v-btn>
        </v-card-actions>
      </v-card>
    </v-dialog>

    <InvalidWordDialog
      v-model="showInvalid"
      :invalid-words="invalidWords"
      :dictionary-unavailable="store.dictionaryStatus !== 'ready'"
      @override="play(true)"
      @fix="focusInput"
    />

    <v-snackbar v-model="snack" :timeout="2500" color="primary" location="bottom">{{ snackText }}</v-snackbar>
  </section>
</template>

<style scoped>
.word-entry { margin-top: 12px; }
.preview { min-height: 28px; margin-top: 6px; }
</style>
