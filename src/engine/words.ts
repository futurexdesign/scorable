// OWNER: Task A
import type { Board, Direction, FormedWord, PlacedTile } from './types'

/**
 * Every word formed by placing `tiles` (all in one line along `dir`) on `board`
 * (the board BEFORE the move).
 *
 * - Main word: the full contiguous run of tiles along `dir` through the new tiles,
 *   extended in both directions over existing tiles. Included only if length >= 2.
 *   main: true.
 * - Cross words: for each new tile, the contiguous run perpendicular to `dir`;
 *   included if length >= 2. main: false.
 * Order: main word first (if any), then cross words in reading order of their new tile.
 * Each word's `cells` are in reading order (left→right or top→bottom).
 *
 * A single-tile play whose only word runs perpendicular to `dir` therefore yields only a
 * cross word — callers must treat "no words formed" as an error.
 */
export function findWords(board: Board, tiles: readonly PlacedTile[], dir: Direction): FormedWord[] {
  void board; void tiles; void dir
  throw new Error('TODO')
}
