<script setup lang="ts">
import { computed } from 'vue'
import type { BagState, Move, Player, PlayMove } from '../engine/types'
import { SCORELESS_TURN_LIMIT } from '../engine/constants'

const props = defineProps<{
  players: Player[]
  scores: Record<string, number>
  currentPlayerId: string | null
  bag: BagState
  bagEmpty: boolean
  scorelessStreak: number
  moves: Move[]
}>()

const showRacks = computed(() => props.bagEmpty || props.bag.bag <= 7)

const nameOf = (id: string) => props.players.find((p) => p.id === id)?.name ?? 'Unknown'

interface Row {
  key: number
  name: string
  kind: 'play' | 'pass' | 'exchange'
  word?: string
  score?: number
  bingo?: boolean
  overridden?: boolean
}

const recent = computed<Row[]>(() => {
  const out: Row[] = []
  for (let i = props.moves.length - 1; i >= 0 && out.length < 10; i--) {
    const m = props.moves[i]
    const name = nameOf(m.playerId)
    if (m.type === 'play') {
      const pm = m as PlayMove
      out.push({
        key: i,
        name,
        kind: 'play',
        word: pm.words.find((w) => w.main)?.word ?? pm.words[0]?.word ?? '',
        score: pm.score,
        bingo: pm.bingo,
        overridden: pm.overridden,
      })
    } else {
      out.push({ key: i, name, kind: m.type })
    }
  }
  return out
})
</script>

<template>
  <section class="scoreboard" aria-label="Scoreboard">
    <v-alert
      v-if="bagEmpty"
      type="warning"
      variant="tonal"
      density="compact"
      icon="mdi-bag-personal-off-outline"
      class="mb-3 font-weight-bold"
    >
      Bag empty — final round
    </v-alert>

    <v-card variant="outlined" class="mb-3">
      <v-list density="comfortable" class="py-0" aria-label="Players">
        <v-list-item
          v-for="p in players"
          :key="p.id"
          :class="['player', { current: p.id === currentPlayerId }]"
          :aria-current="p.id === currentPlayerId ? 'true' : undefined"
        >
          <v-list-item-title class="font-weight-medium">{{ p.name }}</v-list-item-title>
          <v-list-item-subtitle v-if="p.id === currentPlayerId || showRacks">
            <span v-if="p.id === currentPlayerId" class="to-play">
              <v-icon size="x-small" icon="mdi-arrow-right-bold" /> to play
            </span>
            <span v-if="showRacks" :class="{ 'ml-2': p.id === currentPlayerId }">
              <v-icon size="x-small" icon="mdi-cards-playing-outline" />
              {{ bag.racks[p.id] ?? 0 }} tiles
            </span>
          </v-list-item-subtitle>
          <template #append>
            <span class="score text-h5 font-weight-bold">{{ scores[p.id] ?? 0 }}</span>
          </template>
        </v-list-item>
      </v-list>
    </v-card>

    <div class="d-flex flex-wrap ga-2 mb-3">
      <v-chip size="small" prepend-icon="mdi-bag-personal-outline" label>Bag: {{ bag.bag }}</v-chip>
    </div>

    <v-alert
      v-if="scorelessStreak >= 4"
      type="warning"
      variant="outlined"
      density="compact"
      class="mb-3 text-body-2"
    >
      {{ scorelessStreak }} scoreless turns (game ends at {{ SCORELESS_TURN_LIMIT }})
    </v-alert>

    <h3 class="text-subtitle-2 text-medium-emphasis mb-1">Recent turns</h3>
    <div v-if="recent.length === 0" class="text-body-2 text-medium-emphasis">No turns yet.</div>
    <ul v-else class="recent" aria-label="Recent turns">
      <li v-for="r in recent" :key="r.key" class="text-body-2">
        <span class="font-weight-medium">{{ r.name }}</span> —
        <template v-if="r.kind === 'play'">
          <span class="word">{{ r.word }}</span>
          <strong class="ml-1">+{{ r.score }}</strong>
          <v-chip v-if="r.bingo" size="x-small" color="amber-darken-2" label class="ml-1">BINGO</v-chip>
          <v-icon
            v-if="r.overridden"
            size="small"
            color="warning"
            icon="mdi-alert-circle-outline"
            class="ml-1"
            aria-label="Word overridden"
            title="Word overridden"
          />
        </template>
        <span v-else-if="r.kind === 'pass'" class="text-medium-emphasis">passed</span>
        <span v-else class="text-medium-emphasis">exchanged</span>
      </li>
    </ul>
  </section>
</template>

<style scoped>
.scoreboard {
  width: 100%;
  max-width: 280px;
}
@media (max-width: 700px) {
  .scoreboard {
    max-width: none;
  }
}
.player {
  border-left: 5px solid transparent;
}
.player.current {
  border-left-color: rgb(var(--v-theme-primary));
  background: rgba(var(--v-theme-primary), 0.1);
}
.to-play {
  color: rgb(var(--v-theme-primary));
  font-weight: 600;
}
.recent {
  list-style: none;
  padding: 0;
  margin: 0;
  max-height: 320px;
  overflow-y: auto;
}
.recent li {
  padding: 4px 0;
  border-bottom: 1px solid rgba(var(--v-border-color), var(--v-border-opacity));
}
.word {
  letter-spacing: 0.03em;
  font-weight: 600;
}
</style>
