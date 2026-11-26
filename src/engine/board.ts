// OWNER: Task A
import type { Board, Coord, Move, PlacedTile, Tile } from './types'

/** A fresh 15×15 board with premiums from PREMIUM_LAYOUT and no tiles. */
export function createEmptyBoard(): Board {
  throw new Error('TODO')
}

/**
 * Board after applying every 'play' move in order. Each cell's moveIndex is the
 * index in `moves` of the move that placed its tile. Pass/exchange moves are skipped.
 * Does not mutate inputs.
 */
export function buildBoard(moves: readonly Move[]): Board {
  void moves
  throw new Error('TODO')
}

export function inBounds(row: number, col: number): boolean {
  void row; void col
  throw new Error('TODO')
}

/** Tile at (row, col), or null if empty or off the board. */
export function getTile(board: Board, row: number, col: number): Tile | null {
  void board; void row; void col
  throw new Error('TODO')
}

export function isBoardEmpty(board: Board): boolean {
  void board
  throw new Error('TODO')
}

/** New board (deep enough copy that `board` is untouched) with `tiles` placed; moveIndex set to `moveIndex`. */
export function withTiles(board: Board, tiles: readonly PlacedTile[], moveIndex: number): Board {
  void board; void tiles; void moveIndex
  throw new Error('TODO')
}

export function sameCoord(a: Coord, b: Coord): boolean {
  return a.row === b.row && a.col === b.col
}
