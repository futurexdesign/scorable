<script setup lang="ts">
import { computed } from 'vue'
import type { Board, Coord, Direction, PlacedTile } from '../engine/types'
import { BOARD_SIZE } from '../engine/constants'
import BoardCell from './BoardCell.vue'
import '../styles/tiles.css'

const props = defineProps<{
  board: Board
  lastMoveIndex: number | null
  /** Cells of the last play's main word (incl. existing tiles it reused); highlighted with the last move. */
  lastWordCells?: Coord[]
  selection: { anchor: Coord; dir: Direction } | null
  previewTiles: PlacedTile[]
  previewError: boolean
  interactive: boolean
}>()
const emit = defineEmits<{ 'cell-click': [coord: Coord] }>()

const idx = Array.from({ length: BOARD_SIZE }, (_, i) => i)
const colLabels = idx.map((i) => String.fromCharCode(65 + i))

const lastWordSet = computed(() => new Set((props.lastWordCells ?? []).map((c) => c.row * BOARD_SIZE + c.col)))

const previewMap = computed(() => {
  const m = new Map<number, PlacedTile>()
  for (const t of props.previewTiles) m.set(t.row * BOARD_SIZE + t.col, t)
  return m
})

function arrowFor(r: number, c: number): Direction | null {
  const s = props.selection
  return s && s.anchor.row === r && s.anchor.col === c ? s.dir : null
}
</script>

<template>
  <div class="sb-board-wrap">
    <div class="sb-frame">
      <div class="sb-corner" />
      <div class="sb-cols" aria-hidden="true">
        <span v-for="l in colLabels" :key="l">{{ l }}</span>
      </div>
      <div class="sb-rows" aria-hidden="true">
        <span v-for="n in BOARD_SIZE" :key="n">{{ n }}</span>
      </div>
      <div class="sb-grid" role="grid" aria-label="Game board">
        <template v-for="(row, r) in board" :key="r">
          <BoardCell
            v-for="(cell, c) in row"
            :key="c"
            :cell="cell"
            :last="(lastMoveIndex !== null && cell.moveIndex === lastMoveIndex) || lastWordSet.has(r * BOARD_SIZE + c)"
            :preview="previewMap.get(r * BOARD_SIZE + c) ?? null"
            :arrow="arrowFor(r, c)"
            :error="previewError"
            :interactive="interactive"
            @click="emit('cell-click', { row: r, col: c })"
          />
        </template>
      </div>
    </div>
  </div>
</template>

<style scoped>
.sb-board-wrap {
  width: 100%;
  max-width: 760px;
  min-width: 0;
  margin: 0 auto;
  container-type: inline-size;
}
.sb-frame {
  display: grid;
  grid-template-columns: 3.4cqw minmax(0, 1fr);
  box-sizing: border-box;
  width: 100%;
  min-width: 0;
  grid-template-rows: 3.4cqw auto;
  gap: 0.6cqw;
  padding: 1.6cqw;
  background: var(--sb-felt);
  border-radius: 2cqw;
  box-shadow: 0 1cqw 3cqw rgba(0, 0, 0, 0.3), inset 0 0 0 0.3cqw rgba(255, 255, 255, 0.08);
}
.sb-cols, .sb-rows {
  display: grid;
  color: #dfe9dc;
  font-weight: 700;
  font-size: max(8px, 2.2cqw);
  font-family: system-ui, sans-serif;
  opacity: 0.85;
  user-select: none;
}
.sb-cols { grid-template-columns: repeat(15, minmax(0, 1fr)); }
.sb-rows { grid-template-rows: repeat(15, minmax(0, 1fr)); }
.sb-cols span, .sb-rows span { display: flex; align-items: center; justify-content: center; }
.sb-grid {
  min-width: 0;
  container-type: inline-size;
  display: grid;
  grid-template-columns: repeat(15, minmax(0, 1fr));
  gap: 0.3cqw;
  aspect-ratio: 1;
}
</style>
