import type { Coord, Premium } from './types'

export const BOARD_SIZE = 15
export const CENTER: Coord = { row: 7, col: 7 }
export const RACK_SIZE = 7
export const BINGO_BONUS = 50
/** Exchanges are only allowed when at least this many tiles remain in the bag. */
export const MIN_BAG_FOR_EXCHANGE = 7
/** The game ends after this many consecutive scoreless turns. */
export const SCORELESS_TURN_LIMIT = 6
export const BLANK = '?'

/** Letter -> { count in the set, point value }. '?' is the blank. 100 tiles total. */
export const TILE_SET: Readonly<Record<string, { count: number; value: number }>> = {
  A: { count: 9, value: 1 },
  B: { count: 2, value: 3 },
  C: { count: 2, value: 3 },
  D: { count: 4, value: 2 },
  E: { count: 12, value: 1 },
  F: { count: 2, value: 4 },
  G: { count: 3, value: 2 },
  H: { count: 2, value: 4 },
  I: { count: 9, value: 1 },
  J: { count: 1, value: 8 },
  K: { count: 1, value: 5 },
  L: { count: 4, value: 1 },
  M: { count: 2, value: 3 },
  N: { count: 6, value: 1 },
  O: { count: 8, value: 1 },
  P: { count: 2, value: 3 },
  Q: { count: 1, value: 10 },
  R: { count: 6, value: 1 },
  S: { count: 4, value: 1 },
  T: { count: 6, value: 1 },
  U: { count: 4, value: 1 },
  V: { count: 2, value: 4 },
  W: { count: 2, value: 4 },
  X: { count: 1, value: 8 },
  Y: { count: 2, value: 4 },
  Z: { count: 1, value: 10 },
  '?': { count: 2, value: 0 },
}

export const TOTAL_TILES = Object.values(TILE_SET).reduce((n, t) => n + t.count, 0)

/** Point value of a letter tile (0 for blanks — pass blank=true). */
export function letterValue(letter: string, blank = false): number {
  if (blank) return 0
  return TILE_SET[letter.toUpperCase()]?.value ?? 0
}

type RC = [number, number]

const TW: RC[] = [
  [0, 0], [0, 7], [0, 14],
  [7, 0], [7, 14],
  [14, 0], [14, 7], [14, 14],
]

const DW: RC[] = [
  [1, 1], [2, 2], [3, 3], [4, 4],
  [1, 13], [2, 12], [3, 11], [4, 10],
  [10, 4], [11, 3], [12, 2], [13, 1],
  [10, 10], [11, 11], [12, 12], [13, 13],
  [7, 7],
]

const TL: RC[] = [
  [1, 5], [1, 9],
  [5, 1], [5, 5], [5, 9], [5, 13],
  [9, 1], [9, 5], [9, 9], [9, 13],
  [13, 5], [13, 9],
]

const DL: RC[] = [
  [0, 3], [0, 11],
  [2, 6], [2, 8],
  [3, 0], [3, 7], [3, 14],
  [6, 2], [6, 6], [6, 8], [6, 12],
  [7, 3], [7, 11],
  [8, 2], [8, 6], [8, 8], [8, 12],
  [11, 0], [11, 7], [11, 14],
  [12, 6], [12, 8],
  [14, 3], [14, 11],
]

/** PREMIUM_LAYOUT[row][col] — the premium square type, or null. */
export const PREMIUM_LAYOUT: ReadonlyArray<ReadonlyArray<Premium | null>> = (() => {
  const grid: (Premium | null)[][] = Array.from({ length: BOARD_SIZE }, () =>
    Array<Premium | null>(BOARD_SIZE).fill(null),
  )
  const mark = (list: RC[], p: Premium) => list.forEach(([r, c]) => (grid[r][c] = p))
  mark(TW, 'TW')
  mark(DW, 'DW')
  mark(TL, 'TL')
  mark(DL, 'DL')
  return grid
})()

/** "H8"-style label for a coordinate. */
export function coordLabel({ row, col }: Coord): string {
  return `${String.fromCharCode(65 + col)}${row + 1}`
}
