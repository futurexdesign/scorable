// Turns what the user typed plus the tiles they tapped as blanks into the engine's
// "typed" format (uppercase = real tile, lowercase = blank). Pure; no Vue.
import { getTile, inBounds, step } from '../engine/board'
import { letterValue } from '../engine/constants'
import type { Board, Coord, Direction } from '../engine/types'

export interface TileSlot {
  index: number
  letter: string
  /** Already on the board (or off the board): shown muted, can't be marked as a blank. */
  existing: boolean
  blank: boolean
  value: number
}

/** Typing is case-insensitive: show and keep everything uppercase. Trailing whitespace (e.g. a keyboard suggestion's space) is dropped; other non-letters are kept for the engine to reject. */
export function normalizeLetters(input: string): string {
  return input.trimEnd().toUpperCase()
}

/** Uppercase everywhere except the marked blank positions, which become lowercase. */
export function composeTyped(letters: string, blanks: ReadonlySet<number>): string {
  return [...letters].map((ch, i) => (blanks.has(i) ? ch.toLowerCase() : ch.toUpperCase())).join('')
}

/** Drop marks past the end of the word or on squares that already hold a tile. */
export function pruneBlanks(blanks: ReadonlySet<number>, length: number, existing: ReadonlySet<number>): Set<number> {
  return new Set([...blanks].filter((i) => i < length && !existing.has(i)))
}

/** One slot per typed character, walking from the anchor along the direction. */
export function tileRow(
  board: Board,
  anchor: Coord,
  dir: Direction,
  letters: string,
  blanks: ReadonlySet<number>,
): TileSlot[] {
  return [...letters].map((letter, index) => {
    const { row, col } = step(anchor, dir, index)
    const existing = !inBounds(row, col) || getTile(board, row, col) !== null
    const blank = !existing && blanks.has(index)
    return { index, letter, existing, blank, value: blank ? 0 : letterValue(letter) }
  })
}
