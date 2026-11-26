<script setup lang="ts">
import { computed, onMounted, ref, watch } from 'vue'
import { useDisplay } from 'vuetify'
import type { Coord, PlacedTile, PlayMove } from './engine/types'
import { validateRemainingRacks } from './engine/endgame'
import { useGameStore } from './stores/game'
import { useStatsStore } from './stores/stats'
import { nextSelection, type Selection } from './ui/selection'
import GameBoard from './components/GameBoard.vue'
import Scoreboard from './components/Scoreboard.vue'
import SetupDialog from './components/SetupDialog.vue'
import EndGameDialog from './components/EndGameDialog.vue'
import ScoreSheet from './components/ScoreSheet.vue'
import StatsView from './components/StatsView.vue'
import WordEntry from './components/WordEntry.vue'

const store = useGameStore()
const stats = useStatsStore()
const { xs } = useDisplay()

const selection = ref<Selection>(null)
const previewTiles = ref<PlacedTile[]>([])
const previewError = ref(false)
const view = ref<'game' | 'stats'>('game')
const showResults = ref(true)

const showSetup = ref(false)
const showAbandon = ref(false)
const showEnd = ref(false)
const endReason = ref<'manual' | 'wentOut' | 'scoreless'>('manual')
const endSuggested = ref<string | null>(null)
const endError = ref('')
const showEndError = ref(false)
const showUndo = ref(false)
const restoreSnack = ref(false)

const ended = computed(() => store.game?.status === 'ended')
const hasGame = computed(() => !!store.game)

function onCell(c: Coord) {
  selection.value = nextSelection(selection.value, c)
}
function onPreview(p: { tiles: PlacedTile[]; error: boolean }) {
  previewTiles.value = p.tiles
  previewError.value = p.error
}
watch(
  () => store.game?.moves.length,
  () => {
    selection.value = null
  },
)
watch(
  () => store.game?.id,
  () => {
    selection.value = null
    showResults.value = true
  },
)

onMounted(() => {
  document.title = 'Scorable'
  void store.loadDictionary()
  if (store.restoreError) restoreSnack.value = true
})

// ---- new game ----
const lastNames = computed(() => store.players.map((p) => p.name))
function newGameClick() {
  view.value = 'game'
  const g = store.game
  if (g && g.status !== 'ended') showAbandon.value = true
  else showSetup.value = true
}
function abandonOk() {
  showAbandon.value = false
  showSetup.value = true
}
function startGame(names: string[]) {
  store.newGame(names)
  view.value = 'game'
}

// ---- end game ----
function openEnd(reason: 'manual' | 'wentOut' | 'scoreless', suggested: string | null) {
  endReason.value = reason
  endSuggested.value = suggested
  showEnd.value = true
}
function endClick() {
  const b = store.bag
  const id = store.players.find((p) => b.bag === 0 && b.racks[p.id] === 0)?.id ?? null
  openEnd('manual', id)
}
const validate = (racks: Record<string, string>, wentOutId: string | null) =>
  validateRemainingRacks(store.game?.moves ?? [], store.bag, racks, wentOutId)
function onEndConfirm(racks: Record<string, string> | null, wentOutId: string | null) {
  const err = store.endGame(racks, wentOutId)
  if (err) {
    endError.value = err
    showEndError.value = true
  } else {
    selection.value = null
    showResults.value = true
  }
}
watch(
  () => store.pendingEnd,
  (p) => {
    if (!p) return
    openEnd(p.reason, p.reason === 'wentOut' ? p.playerId : null)
  },
)
watch(showEnd, (open) => {
  if (!open && store.pendingEnd) store.dismissPendingEnd()
})

// ---- undo ----
const canUndo = computed(() => hasGame.value && (ended.value || (store.game?.moves.length ?? 0) > 0))
const undoText = computed(() => {
  const g = store.game
  if (!g) return ''
  if (g.status === 'ended') return 'Reopen the finished game?'
  const m = g.moves[g.moves.length - 1]
  if (!m) return ''
  const name = g.players.find((p) => p.id === m.playerId)?.name ?? 'Player'
  if (m.type === 'pass') return `Undo ${name}'s pass?`
  if (m.type === 'exchange') return `Undo ${name}'s exchange?`
  const pm = m as PlayMove
  const w = pm.words.find((x) => x.main)?.word ?? pm.words[0]?.word ?? pm.typed.toUpperCase()
  return `Undo ${name}'s play ${w} (${pm.score})?`
})
function undoOk() {
  showUndo.value = false
  store.undo()
  showResults.value = true
}
</script>

<template>
  <v-app>
    <v-app-bar density="compact" color="primary" flat>
      <v-app-bar-title class="app-title">Scorable</v-app-bar-title>
      <template v-if="xs">
        <v-btn icon="mdi-plus" aria-label="New game" title="New game" @click="newGameClick" />
        <v-btn icon="mdi-flag-checkered" aria-label="End game" title="End game" :disabled="!store.isPlaying" @click="endClick" />
        <v-btn icon="mdi-undo" aria-label="Undo" title="Undo" :disabled="!canUndo" @click="showUndo = true" />
        <v-btn icon="mdi-chart-box-outline" aria-label="Stats" title="Stats" @click="view = view === 'stats' ? 'game' : 'stats'" />
      </template>
      <template v-else>
        <v-btn prepend-icon="mdi-plus" @click="newGameClick">New game</v-btn>
        <v-btn prepend-icon="mdi-flag-checkered" :disabled="!store.isPlaying" @click="endClick">End game</v-btn>
        <v-btn prepend-icon="mdi-undo" :disabled="!canUndo" @click="showUndo = true">Undo</v-btn>
        <v-btn prepend-icon="mdi-chart-box-outline" @click="view = view === 'stats' ? 'game' : 'stats'">Stats</v-btn>
      </template>
    </v-app-bar>

    <v-main>
      <StatsView
        v-if="view === 'stats'"
        class="stats-wrap"
        :players="stats.playerList"
        :history="stats.history"
        @clear="stats.clearAll()"
        @close="view = 'game'"
      />

      <div v-else-if="!hasGame" class="empty-state">
        <v-icon icon="mdi-alphabet-latin" size="72" color="primary" />
        <h1 class="text-h4 font-weight-bold mt-2">Welcome to Scorable</h1>
        <p class="text-medium-emphasis mb-6">
          Play on your real board. Record each move here and Scorable checks words, scores and keeps the tile bag.
        </p>
        <v-btn color="primary" size="large" prepend-icon="mdi-play" @click="showSetup = true">Start a new game</v-btn>
      </div>

      <ScoreSheet
        v-else-if="ended && showResults && store.result"
        :result="store.result"
        @new-game="newGameClick"
        @close="showResults = false"
      />

      <div v-else class="layout">
        <section class="board-region">
          <div v-if="ended" class="d-flex align-center ga-2 mb-2 flex-wrap">
            <v-chip color="primary" label>Final board</v-chip>
            <v-spacer />
            <v-btn color="primary" variant="flat" prepend-icon="mdi-trophy" @click="showResults = true">View results</v-btn>
          </div>
          <GameBoard
            :board="store.board"
            :last-move-index="store.lastPlayIndex"
            :last-word-cells="store.lastPlay?.words.find((w) => w.main)?.cells ?? store.lastPlay?.words[0]?.cells"
            :selection="selection"
            :preview-tiles="previewTiles"
            :preview-error="previewError"
            :interactive="store.isPlaying"
            @cell-click="onCell"
          />
        </section>
        <aside class="side-region">
          <WordEntry
            v-if="store.isPlaying"
            v-model:selection="selection"
            @preview="onPreview"
            @undo="showUndo = true"
          />
          <Scoreboard
            :players="store.players"
            :scores="store.scores"
            :current-player-id="store.currentPlayer?.id ?? null"
            :bag="store.bag"
            :bag-empty="store.bagEmpty"
            :scoreless-streak="store.scorelessStreak"
            :moves="store.game?.moves ?? []"
          />
        </aside>
      </div>
    </v-main>

    <SetupDialog v-model="showSetup" :initial-names="lastNames" @start="startGame" />

    <v-dialog v-model="showAbandon" max-width="380">
      <v-card>
        <v-card-title>Abandon the current game?</v-card-title>
        <v-card-text>The game in progress will be discarded and won't count toward stats.</v-card-text>
        <v-card-actions>
          <v-spacer />
          <v-btn @click="showAbandon = false">Keep playing</v-btn>
          <v-btn color="error" variant="flat" @click="abandonOk">Abandon</v-btn>
        </v-card-actions>
      </v-card>
    </v-dialog>

    <v-dialog v-model="showUndo" max-width="380">
      <v-card>
        <v-card-title>Undo</v-card-title>
        <v-card-text>{{ undoText }}</v-card-text>
        <v-card-actions>
          <v-spacer />
          <v-btn @click="showUndo = false">Cancel</v-btn>
          <v-btn color="primary" variant="flat" @click="undoOk">Undo</v-btn>
        </v-card-actions>
      </v-card>
    </v-dialog>

    <EndGameDialog
      v-model="showEnd"
      :players="store.players"
      :bag="store.bag"
      :reason="endReason"
      :suggested-went-out-id="endSuggested"
      :validate="validate"
      @confirm="onEndConfirm"
    />

    <v-snackbar v-model="showEndError" color="error" :timeout="5000">{{ endError }}</v-snackbar>
    <v-snackbar v-model="restoreSnack" color="warning" :timeout="8000">{{ store.restoreError }}</v-snackbar>
  </v-app>
</template>
