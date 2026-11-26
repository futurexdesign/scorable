// OWNER: Task A
import { BOARD_SIZE, PREMIUM_LAYOUT } from './constants'
import type { Board, Coord, Direction, Move, PlacedTile, Tile } from './types'

/** A fresh 15×15 board with premiums from PREMIUM_LAYOUT and no tiles. */
export function createEmptyBoard(): Board {
  return Array.from({ length: BOARD_SIZE }, (_, row) =>
    Array.from({ length: BOARD_SIZE }, (_, col) => ({
      row,
      col,
      premium: PREMIUM_LAYOUT[row][col],
      tile: null,
      moveIndex: null,
    })),
  )
}

/**
 * Board after applying every 'play' move in order. Each cell's moveIndex is the
 * index in `moves` of the move that placed its tile. Pass/exchange moves are skipped.
 * Does not mutate inputs.
 */
export function buildBoard(moves: readonly Move[]): Board {
  const board = createEmptyBoard()
  moves.forEach((move, i) => {
    if (move.type === 'play') placeInto(board, move.tiles, i)
  })
  return board
}

export function inBounds(row: number, col: number): boolean {
  return row >= 0 && row < BOARD_SIZE && col >= 0 && col < BOARD_SIZE
}

/** Tile at (row, col), or null if empty or off the board. */
export function getTile(board: Board, row: number, col: number): Tile | null {
  return inBounds(row, col) ? board[row][col].tile : null
}

export function isBoardEmpty(board: Board): boolean {
  return board.every((cells) => cells.every((cell) => cell.tile === null))
}

/** New board (deep enough copy that `board` is untouched) with `tiles` placed; moveIndex set to `moveIndex`. */
export function withTiles(board: Board, tiles: readonly PlacedTile[], moveIndex: number): Board {
  const copy = board.map((cells) => cells.map((cell) => ({ ...cell })))
  placeInto(copy, tiles, moveIndex)
  return copy
}

export function sameCoord(a: Coord, b: Coord): boolean {
  return a.row === b.row && a.col === b.col
}

/** The coordinate `n` steps from `c` along `dir` (may be off the board). */
export function step(c: Coord, dir: Direction, n = 1): Coord {
  return dir === 'across' ? { row: c.row, col: c.col + n } : { row: c.row + n, col: c.col }
}

/** The direction perpendicular to `dir`. */
export function perpendicular(dir: Direction): Direction {
  return dir === 'across' ? 'down' : 'across'
}

function placeInto(board: Board, tiles: readonly PlacedTile[], moveIndex: number): void {
  for (const t of tiles) {
    const cell = board[t.row][t.col]
    cell.tile = { letter: t.letter, blank: t.blank }
    cell.moveIndex = moveIndex
  }
}
