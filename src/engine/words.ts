// OWNER: Task A
import { getTile, inBounds, perpendicular, step } from './board'
import type { Board, Coord, Direction, FormedWord, PlacedTile } from './types'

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
  if (tiles.length === 0) return []
  const placed = new Map(tiles.map((t) => [key(t), t.letter]))
  const letterAt = (c: Coord): string | null =>
    placed.get(key(c)) ?? getTile(board, c.row, c.col)?.letter ?? null

  const words: FormedWord[] = []
  const sorted = [...tiles].sort((a, b) => a.row - b.row || a.col - b.col)

  const main = runThrough(sorted[0], dir, letterAt, true)
  if (main) words.push(main)
  const cross = perpendicular(dir)
  for (const t of sorted) {
    const word = runThrough(t, cross, letterAt, false)
    if (word) words.push(word)
  }
  return words
}

/** The contiguous run of letters along `dir` through `from`, or null if shorter than 2. */
function runThrough(
  from: Coord,
  dir: Direction,
  letterAt: (c: Coord) => string | null,
  main: boolean,
): FormedWord | null {
  const filled = (c: Coord) => inBounds(c.row, c.col) && letterAt(c) !== null
  let start: Coord = { row: from.row, col: from.col }
  while (filled(step(start, dir, -1))) start = step(start, dir, -1)

  const cells: Coord[] = []
  for (let c = start; filled(c); c = step(c, dir)) cells.push(c)
  if (cells.length < 2) return null
  return { word: cells.map((c) => letterAt(c)).join(''), cells, main }
}

const key = (c: Coord) => `${c.row},${c.col}`
