<script setup lang="ts">
import { computed, ref } from 'vue'
import type { GameSummary, PlayerStats } from '../stores/stats'

const props = defineProps<{ players: PlayerStats[]; history: GameSummary[] }>()
const emit = defineEmits<{ clear: []; close: [] }>()

const confirming = ref(false)
const empty = computed(() => props.players.length === 0 && props.history.length === 0)

const winPct = (p: PlayerStats) => (p.gamesPlayed ? `${Math.round((p.wins / p.gamesPlayed) * 100)}%` : '—')
const avgScore = (p: PlayerStats) => (p.gamesPlayed ? (p.totalPoints / p.gamesPlayed).toFixed(1) : '—')
const date = (t: number) => new Date(t).toLocaleDateString()

function doClear() {
  confirming.value = false
  emit('clear')
}
</script>

<template>
  <section class="stats pa-4" aria-label="Statistics">
    <div class="d-flex align-center mb-4">
      <h1 class="text-h5 font-weight-bold">Statistics</h1>
      <v-spacer />
      <v-btn variant="text" prepend-icon="mdi-close" @click="emit('close')">Close</v-btn>
    </div>

    <v-card v-if="empty" variant="outlined" class="pa-8 text-center">
      <v-icon icon="mdi-chart-box-outline" size="48" class="mb-2" />
      <p class="text-h6">No stats yet</p>
      <p class="text-medium-emphasis">Finish a game and your results will show up here.</p>
    </v-card>

    <template v-else>
      <h2 class="text-subtitle-1 font-weight-bold mb-2">All-time players</h2>
      <v-card variant="outlined" class="mb-6">
        <v-table density="comfortable">
          <thead>
            <tr>
              <th>Player</th><th class="text-right">Games</th><th class="text-right">Wins</th>
              <th class="text-right">Win %</th><th class="text-right">Avg score</th>
              <th class="text-right">High game</th><th>Best word</th><th class="text-right">Bingos</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="p in players" :key="p.name">
              <td class="font-weight-medium">{{ p.name }}</td>
              <td class="text-right">{{ p.gamesPlayed }}</td>
              <td class="text-right">{{ p.wins }}</td>
              <td class="text-right">{{ winPct(p) }}</td>
              <td class="text-right">{{ avgScore(p) }}</td>
              <td class="text-right">{{ p.highGame }}</td>
              <td>{{ p.bestMove ? `${p.bestMove.word} (${p.bestMove.score})` : '—' }}</td>
              <td class="text-right">{{ p.bingos }}</td>
            </tr>
          </tbody>
        </v-table>
      </v-card>

      <h2 class="text-subtitle-1 font-weight-bold mb-2">Recent games</h2>
      <p v-if="history.length === 0" class="text-medium-emphasis mb-6">No games recorded.</p>
      <v-list v-else lines="three" class="mb-6 border rounded">
        <v-list-item v-for="g in history" :key="g.gameId">
          <v-list-item-title>
            {{ date(g.endedAt) }}
            <span v-if="g.winnerNames.length" class="text-medium-emphasis"> · Winner: {{ g.winnerNames.join(' & ') }}</span>
          </v-list-item-title>
          <v-list-item-subtitle class="text-wrap">
            {{ g.players.map((p) => `${p.name} ${p.score}`).join(' · ') }}
          </v-list-item-subtitle>
          <v-list-item-subtitle v-if="g.bestMove" class="text-wrap">
            Best word: {{ g.bestMove.word }} ({{ g.bestMove.score }}) by {{ g.bestMove.playerName }}
          </v-list-item-subtitle>
        </v-list-item>
      </v-list>

      <div class="d-flex align-center ga-2">
        <v-btn v-if="!confirming" color="error" variant="outlined" prepend-icon="mdi-delete-outline" @click="confirming = true">Clear stats</v-btn>
        <template v-else>
          <span class="text-body-2">Delete all stats and history?</span>
          <v-btn color="error" variant="flat" @click="doClear">Yes, clear</v-btn>
          <v-btn variant="text" @click="confirming = false">Keep</v-btn>
        </template>
      </div>
    </template>
  </section>
</template>

<style scoped>
.stats {
  max-width: 1000px;
  margin: 0 auto;
  width: 100%;
}
</style>
