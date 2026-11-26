<script setup lang="ts">
import { computed, ref } from 'vue'
import GameBoard from '../components/GameBoard.vue'
import { BOARD_SIZE, PREMIUM_LAYOUT } from '../engine/constants'
import type { Board, Coord, Direction, PlacedTile } from '../engine/types'

const board: Board = Array.from({ length: BOARD_SIZE }, (_, row) =>
  Array.from({ length: BOARD_SIZE }, (_, col) => ({
    row, col, premium: PREMIUM_LAYOUT[row][col], tile: null, moveIndex: null,
  })),
)
function put(word: string, row: number, col: number, dir: Direction, moveIndex: number, blanks: number[] = []) {
  ;[...word].forEach((letter, i) => {
    const r = dir === 'down' ? row + i : row
    const c = dir === 'across' ? col + i : col
    board[r][c].tile = { letter, blank: blanks.includes(i) }
    board[r][c].moveIndex = moveIndex
  })
}
put('CROSSWORD', 8, 3, 'across', 0)
put('QUIZ', 3, 5, 'down', 1)
put('JAXES', 9, 8, 'across', 2, [2])
put('MAZE', 10, 3, 'across', 3)

const selection = ref<{ anchor: Coord; dir: Direction } | null>({ anchor: { row: 12, col: 5 }, dir: 'across' })
const error = ref(false)
const interactive = ref(true)
const preview = computed<PlacedTile[]>(() =>
  [...'PLAY'].map((letter, i) => ({ letter, blank: i === 2, row: 12, col: 5 + i })),
)
function click(c: Coord) {
  const s = selection.value
  const same = s && s.anchor.row === c.row && s.anchor.col === c.col
  selection.value = { anchor: c, dir: same && s.dir === 'across' ? 'down' : 'across' }
}
</script>

<template>
  <div style="max-width: 760px; margin: 16px auto; padding: 0 8px; box-sizing: border-box; font-family: system-ui, sans-serif">
    <label><input v-model="error" type="checkbox" /> preview error</label>
    <label style="margin-left: 12px"><input v-model="interactive" type="checkbox" /> interactive</label>
    <div style="margin-top: 12px">
      <GameBoard
        :board="board"
        :last-move-index="3"
        :selection="selection"
        :preview-tiles="preview"
        :preview-error="error"
        :interactive="interactive"
        @cell-click="click"
      />
    </div>
  </div>
</template>
