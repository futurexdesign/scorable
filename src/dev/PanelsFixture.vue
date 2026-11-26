<script setup lang="ts">
import { ref } from 'vue'
import type { BagState, GameResult, Move, Player, PlayMove } from '../engine/types'
import type { GameSummary, PlayerStats } from '../stores/stats'
import Scoreboard from '../components/Scoreboard.vue'
import SetupDialog from '../components/SetupDialog.vue'
import InvalidWordDialog from '../components/InvalidWordDialog.vue'
import EndGameDialog from '../components/EndGameDialog.vue'
import ScoreSheet from '../components/ScoreSheet.vue'
import StatsView from '../components/StatsView.vue'

const players: Player[] = [
  { id: 'a', name: 'Alice' },
  { id: 'b', name: 'Bob' },
  { id: 'c', name: 'Cleo' },
]
const word = (w: string, score: number, main = true) => ({ word: w, score, main, cells: [], valid: true })
const play = (playerId: string, w: string, score: number, extra: Partial<PlayMove> = {}): PlayMove => ({
  type: 'play', playerId, at: 0, anchor: { row: 7, col: 7 }, dir: 'across', typed: w, tiles: [],
  words: [word(w, score)], score, bingo: false, overridden: false, ...extra,
})
const moves: Move[] = [
  play('a', 'QUARTZ', 68),
  play('b', 'HELLO', 14, { words: [word('HELLO', 14), word('HI', 5, false)] }),
  { type: 'pass', playerId: 'c', at: 0 },
  play('a', 'ZZYZX', 40, { overridden: true, words: [{ ...word('ZZYZX', 40), valid: false }] }),
  { type: 'exchange', playerId: 'b', at: 0 },
  play('c', 'RETAINS', 74, { bingo: true }),
]
const scores = { a: 108, b: 14, c: 74 }
const bag: BagState = { bag: 5, racks: { a: 7, b: 7, c: 4 } }
const bigBag: BagState = { bag: 42, racks: { a: 7, b: 7, c: 7 } }
const emptyBag: BagState = { bag: 0, racks: { a: 3, b: 2, c: 0 } }

const result: GameResult = {
  gameId: 'g', startedAt: Date.now() - 3600000, endedAt: Date.now(), winnerIds: ['a'],
  players: [
    { playerId: 'a', name: 'Alice', baseScore: 108, adjustment: 6, finalScore: 114, rank: 1, turns: 2, plays: 2, bingos: 0,
      bestMove: { word: 'QUARTZ', score: 68 }, avgPerTurn: 54, playedMoves: [moves[0] as PlayMove, moves[3] as PlayMove] },
    { playerId: 'c', name: 'Cleo', baseScore: 74, adjustment: -3, finalScore: 71, rank: 2, turns: 2, plays: 1, bingos: 1,
      bestMove: { word: 'RETAINS', score: 74 }, avgPerTurn: 37, playedMoves: [moves[5] as PlayMove] },
    { playerId: 'b', name: 'Bob', baseScore: 14, adjustment: -3, finalScore: 11, rank: 3, turns: 2, plays: 1, bingos: 0,
      bestMove: { word: 'HELLO', score: 14 }, avgPerTurn: 7, playedMoves: [moves[1] as PlayMove] },
  ],
}

const stats: PlayerStats[] = [
  { name: 'Alice', gamesPlayed: 10, wins: 6, totalPoints: 1480, highGame: 402, bestMove: { word: 'QUARTZ', score: 68 }, bingos: 4 },
  { name: 'Bob', gamesPlayed: 8, wins: 2, totalPoints: 900, highGame: 301, bestMove: null, bingos: 0 },
]
const history: GameSummary[] = [
  { gameId: '1', startedAt: Date.now() - 7200000, endedAt: Date.now() - 3600000,
    players: [{ name: 'Alice', score: 402, rank: 1 }, { name: 'Bob', score: 301, rank: 2 }],
    winnerNames: ['Alice'], bestMove: { word: 'QUARTZ', score: 68, playerName: 'Alice' } },
]

const showSetup = ref(false)
const showInvalid = ref(false)
const showInvalidDict = ref(false)
const showEnd = ref(false)
const view = ref<'panels' | 'sheet' | 'stats' | 'emptyStats'>('panels')
const log = ref('')

function validate(racks: Record<string, string>, out: string | null) {
  if (!out && Object.values(racks).every((r) => !r)) return 'Enter at least one remaining rack, or choose who went out.'
  return null
}
</script>

<template>
  <v-app>
    <v-main>
      <v-container>
        <div class="d-flex flex-wrap ga-2 mb-4">
          <v-btn @click="showSetup = true">Setup</v-btn>
          <v-btn @click="showInvalid = true">Invalid words</v-btn>
          <v-btn @click="showInvalidDict = true">Invalid (no dict)</v-btn>
          <v-btn @click="showEnd = true">End game</v-btn>
          <v-btn @click="view = 'sheet'">Score sheet</v-btn>
          <v-btn @click="view = 'stats'">Stats</v-btn>
          <v-btn @click="view = 'emptyStats'">Empty stats</v-btn>
          <v-btn @click="view = 'panels'">Scoreboards</v-btn>
        </div>
        <pre class="mb-4">{{ log }}</pre>

        <v-row v-if="view === 'panels'">
          <v-col cols="12" sm="6" md="4"><Scoreboard :players="players" :scores="scores" current-player-id="b" :bag="bag" :bag-empty="false" :scoreless-streak="4" :moves="moves" /></v-col>
          <v-col cols="12" sm="6" md="4"><Scoreboard :players="players" :scores="scores" current-player-id="a" :bag="bigBag" :bag-empty="false" :scoreless-streak="0" :moves="moves" /></v-col>
          <v-col cols="12" sm="6" md="4"><Scoreboard :players="players" :scores="scores" current-player-id="c" :bag="emptyBag" :bag-empty="true" :scoreless-streak="0" :moves="[]" /></v-col>
        </v-row>
        <ScoreSheet v-else-if="view === 'sheet'" :result="result" @new-game="log = 'new-game'" @close="view = 'panels'" />
        <StatsView v-else-if="view === 'stats'" :players="stats" :history="history" @clear="log = 'clear'" @close="view = 'panels'" />
        <StatsView v-else :players="[]" :history="[]" @clear="log = 'clear'" @close="view = 'panels'" />

        <SetupDialog v-model="showSetup" :initial-names="['Alice', 'Bob']" @start="log = 'start ' + $event.join(',')" />
        <InvalidWordDialog v-model="showInvalid" :invalid-words="['ZZYZX', 'QAT']" :dictionary-unavailable="false" @override="log = 'override'" @fix="log = 'fix'" />
        <InvalidWordDialog v-model="showInvalidDict" :invalid-words="[]" :dictionary-unavailable="true" @override="log = 'override'" @fix="log = 'fix'" />
        <EndGameDialog v-model="showEnd" :players="players" :bag="bag" reason="wentOut" suggested-went-out-id="c" :validate="validate" @confirm="(r, w) => (log = 'confirm ' + JSON.stringify(r) + ' ' + w)" />
      </v-container>
    </v-main>
  </v-app>
</template>
