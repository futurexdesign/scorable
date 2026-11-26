<script setup lang="ts">
import { computed, nextTick, ref, watch } from 'vue'
import { normalizeName } from '../stores/stats'

const props = defineProps<{ modelValue: boolean; initialNames?: string[] }>()
const emit = defineEmits<{
  'update:modelValue': [value: boolean]
  start: [names: string[]]
}>()

const MIN = 2
const MAX = 4

interface Entry {
  id: number
  name: string
}
let nextId = 1
const entries = ref<Entry[]>([])
const fieldRefs = ref<Record<number, { focus: () => void } | null>>({})

function reset() {
  const init = props.initialNames?.length ? props.initialNames.slice(0, MAX) : []
  while (init.length < MIN) init.push('')
  entries.value = init.map((name) => ({ id: nextId++, name }))
  focusAt(0)
}

function focusAt(i: number) {
  void nextTick(() => setTimeout(() => fieldRefs.value[entries.value[i]?.id]?.focus(), 50))
}

watch(
  () => props.modelValue,
  (open) => {
    if (open) reset()
  },
  { immediate: true },
)

const norm = normalizeName

const duplicates = computed(() => {
  const seen = new Map<string, number>()
  for (const e of entries.value) {
    const k = norm(e.name)
    if (k) seen.set(k, (seen.get(k) ?? 0) + 1)
  }
  return seen
})
const isDup = (e: Entry) => (duplicates.value.get(norm(e.name)) ?? 0) > 1

const names = computed(() => entries.value.map((e) => e.name.trim()).filter(Boolean))
const valid = computed(
  () =>
    names.value.length >= MIN &&
    new Set(names.value.map((n) => n.toLowerCase())).size === names.value.length,
)

function add() {
  if (entries.value.length >= MAX) return
  entries.value.push({ id: nextId++, name: '' })
  focusAt(entries.value.length - 1)
}
function remove(i: number) {
  if (entries.value.length > MIN) entries.value.splice(i, 1)
}
function move(i: number, d: -1 | 1) {
  const j = i + d
  if (j < 0 || j >= entries.value.length) return
  const a = entries.value
  ;[a[i], a[j]] = [a[j], a[i]]
}
function onEnter(i: number) {
  if (i < entries.value.length - 1) focusAt(i + 1)
  else if (entries.value.length < MAX && entries.value[i].name.trim()) add()
  else if (valid.value) start()
}
function start() {
  if (!valid.value) return
  emit('start', names.value)
  emit('update:modelValue', false)
}
const close = () => emit('update:modelValue', false)
</script>

<template>
  <v-dialog :model-value="modelValue" persistent max-width="480" @update:model-value="emit('update:modelValue', $event)">
    <v-card>
      <v-card-title class="pt-4">New game</v-card-title>
      <v-card-subtitle>Enter 2–4 players in turn order.</v-card-subtitle>
      <v-card-text class="pt-4">
        <div v-for="(e, i) in entries" :key="e.id" class="d-flex align-start ga-1">
          <v-text-field
            :ref="(el: any) => (fieldRefs[e.id] = el)"
            v-model="e.name"
            :label="`Player ${i + 1}`"
            :aria-label="`Player ${i + 1} name`"
            density="comfortable"
            variant="outlined"
            maxlength="24"
            :error="isDup(e)"
            :error-messages="isDup(e) ? 'Names must be unique' : undefined"
            @keydown.enter.prevent="onEnter(i)"
          />
          <v-btn icon="mdi-arrow-up" variant="text" size="small" :disabled="i === 0" :aria-label="`Move player ${i + 1} up`" @click="move(i, -1)" />
          <v-btn icon="mdi-arrow-down" variant="text" size="small" :disabled="i === entries.length - 1" :aria-label="`Move player ${i + 1} down`" @click="move(i, 1)" />
          <v-btn icon="mdi-close" variant="text" size="small" :disabled="entries.length <= MIN" :aria-label="`Remove player ${i + 1}`" @click="remove(i)" />
        </div>
        <v-btn v-if="entries.length < MAX" prepend-icon="mdi-plus" variant="tonal" @click="add">Add player</v-btn>
      </v-card-text>
      <v-card-actions>
        <v-spacer />
        <v-btn @click="close">Cancel</v-btn>
        <v-btn color="primary" variant="flat" :disabled="!valid" @click="start">Start game</v-btn>
      </v-card-actions>
    </v-card>
  </v-dialog>
</template>
