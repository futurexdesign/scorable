<script setup lang="ts">
import { computed, ref } from 'vue'
import type { GameResult, PlayMove } from '../engine/types'

const props = defineProps<{ result: GameResult }>()
const emit = defineEmits<{ 'new-game': []; close: [] }>()

const winners = computed(() => props.result.players.filter((p) => props.result.winnerIds.includes(p.playerId)))
const headline = computed(() => {
  const names = winners.value.map((w) => w.name)
  if (names.length === 0) return 'Game over'
  if (names.length === 1) return `${names[0]} wins!`
  return `${names.slice(0, -1).join(', ')} and ${names[names.length - 1]} tie!`
})

const open = ref<Record<string, boolean>>({})
const toggle = (id: string) => (open.value[id] = !open.value[id])

const crossWords = (m: PlayMove) => m.words.filter((w) => !w.main)
const mainWord = (m: PlayMove) => m.words.find((w) => w.main) ?? m.words[0]
const signed = (n: number) => (n > 0 ? `+${n}` : String(n))
const avg = (n: number) => n.toFixed(1)
</script>

<template>
  <section class="sheet pa-4" aria-label="Final score sheet">
    <div class="text-center mb-6">
      <v-icon icon="mdi-trophy" size="64" color="amber-darken-1" />
      <h1 class="text-h3 font-weight-bold mt-2">{{ headline }}</h1>
      <p class="text-medium-emphasis">
        Final scores · {{ new Date(result.endedAt).toLocaleDateString() }}
      </p>
    </div>

    <v-row justify="center">
      <v-col v-for="p in result.players" :key="p.playerId" cols="12" md="6" lg="4">
        <v-card :variant="result.winnerIds.includes(p.playerId) ? 'elevated' : 'outlined'" :elevation="result.winnerIds.includes(p.playerId) ? 6 : 0" :class="{ winner: result.winnerIds.includes(p.playerId) }">
          <v-card-item>
            <template #prepend>
              <v-avatar :color="p.rank === 1 ? 'amber-darken-1' : 'grey'" size="40" class="font-weight-bold">{{ p.rank }}</v-avatar>
            </template>
            <v-card-title class="text-h6">{{ p.name }}</v-card-title>
            <template #append>
              <span class="text-h4 font-weight-bold">{{ p.finalScore }}</span>
            </template>
          </v-card-item>
          <v-card-text>
            <div v-if="p.adjustment !== 0" class="text-body-2 text-medium-emphasis mb-2">
              {{ p.baseScore }} played {{ signed(p.adjustment) }} end-game adjustment
            </div>
            <v-table density="compact" class="bg-transparent">
              <tbody>
                <tr>
                  <td>Best word</td>
                  <td class="text-right font-weight-medium">
                    <template v-if="p.bestMove">{{ p.bestMove.word }} ({{ p.bestMove.score }})</template>
                    <template v-else>—</template>
                  </td>
                </tr>
                <tr><td>Bingos</td><td class="text-right font-weight-medium">{{ p.bingos }}</td></tr>
                <tr><td>Turns</td><td class="text-right font-weight-medium">{{ p.turns }}</td></tr>
                <tr><td>Plays</td><td class="text-right font-weight-medium">{{ p.plays }}</td></tr>
                <tr><td>Average per turn</td><td class="text-right font-weight-medium">{{ avg(p.avgPerTurn) }}</td></tr>
              </tbody>
            </v-table>
          </v-card-text>
          <v-card-actions>
            <v-btn
              variant="text"
              :prepend-icon="open[p.playerId] ? 'mdi-chevron-up' : 'mdi-chevron-down'"
              :aria-expanded="!!open[p.playerId]"
              @click="toggle(p.playerId)"
            >
              {{ open[p.playerId] ? 'Hide words' : 'Show all words' }}
            </v-btn>
          </v-card-actions>
          <v-expand-transition>
            <div v-if="open[p.playerId]">
              <v-divider />
              <div v-if="p.playedMoves.length === 0" class="pa-4 text-body-2 text-medium-emphasis">No plays.</div>
              <v-table v-else density="compact">
                <thead>
                  <tr><th>#</th><th>Words</th><th class="text-right">Pts</th><th>Bingo</th></tr>
                </thead>
                <tbody>
                  <tr v-for="(m, i) in p.playedMoves" :key="i">
                    <td>{{ i + 1 }}</td>
                    <td>
                      <strong>{{ mainWord(m)?.word }}</strong>
                      <span v-if="crossWords(m).length" class="text-medium-emphasis">
                        , {{ crossWords(m).map((w) => w.word).join(', ') }}
                      </span>
                      <v-icon
                        v-if="m.overridden"
                        size="small"
                        color="warning"
                        icon="mdi-alert-circle-outline"
                        class="ml-1"
                        title="Contains overridden word"
                        aria-label="Contains overridden word"
                      />
                    </td>
                    <td class="text-right">{{ m.score }}</td>
                    <td><v-icon v-if="m.bingo" size="small" color="amber-darken-2" icon="mdi-star" aria-label="Bingo" /></td>
                  </tr>
                </tbody>
              </v-table>
            </div>
          </v-expand-transition>
        </v-card>
      </v-col>
    </v-row>

    <div class="d-flex justify-center ga-3 mt-6 flex-wrap">
      <v-btn color="primary" size="large" prepend-icon="mdi-plus" @click="emit('new-game')">New game</v-btn>
      <v-btn size="large" variant="outlined" prepend-icon="mdi-view-grid-outline" @click="emit('close')">Back to board</v-btn>
    </div>
  </section>
</template>

<style scoped>
.sheet {
  max-width: 1200px;
  margin: 0 auto;
  width: 100%;
}
.winner {
  border: 2px solid rgb(var(--v-theme-warning));
}
</style>
