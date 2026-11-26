// OWNER: Task A
import { getTile, isBoardEmpty, inBounds, sameCoord, step } from './board'
import { CENTER, coordLabel } from './constants'
import type { Board, Coord, Direction, PlacedTile } from './types'

export type PlacementResult =
  | {
      ok: true
      /** Only the newly placed tiles, in reading order. */
      tiles: PlacedTile[]
    }
  | {
      ok: false
      /** Human-readable reason, e.g. 'Square H8 already has R, not T'. Uses coordLabel(). */
      error: string
    }

const fail = (error: string): PlacementResult => ({ ok: false, error })

/**
 * Turn the typed word into tile placements.
 *
 * `board` is the board BEFORE this move. Starting at `anchor` and stepping in `dir`,
 * each character of `typed` is consumed:
 *   - occupied cell: the character must match the existing letter (case-insensitive) —
 *     it consumes the character but places nothing;
 *   - empty cell: a new tile is placed. Uppercase = normal tile; lowercase = blank
 *     representing that letter (store letter uppercase, blank: true).
 *
 * Hard errors (ok: false):
 *   - typed is empty or contains anything other than A–Z / a–z
 *   - the word runs off the board
 *   - an occupied cell's letter doesn't match
 *   - no new tiles placed
 *   - more new tiles than `maxTiles` (the player's rack size)
 *   - first move (board empty): fewer than 2 letters, or does not cover CENTER
 *   - later move: no new tile is orthogonally adjacent to an existing tile AND the
 *     typed span does not pass through an existing tile (i.e. play is disconnected)
 *
 * Existing tiles immediately before the anchor or after the typed end are NOT an error:
 * they simply become part of the main word (handled by words.ts).
 */
export function resolvePlacement(
  board: Board,
  anchor: Coord,
  dir: Direction,
  typed: string,
  maxTiles: number,
): PlacementResult {
  if (typed.length === 0) return fail('Type a word to play')
  if (!/^[A-Za-z]+$/.test(typed)) return fail('The word can only contain letters A–Z')
  if (!inBounds(anchor.row, anchor.col)) return fail('The starting square is off the board')

  const span = [...typed].map((_, i) => step(anchor, dir, i))
  const end = span[span.length - 1]
  if (!inBounds(end.row, end.col)) return fail('The word runs off the board')

  const tiles: PlacedTile[] = []
  let throughExisting = false
  for (let i = 0; i < span.length; i++) {
    const { row, col } = span[i]
    const ch = typed[i]
    const letter = ch.toUpperCase()
    const existing = getTile(board, row, col)
    if (existing) {
      if (existing.letter !== letter) {
        return fail(`Square ${coordLabel(span[i])} already has ${existing.letter}, not ${letter}`)
      }
      throughExisting = true
    } else {
      tiles.push({ row, col, letter, blank: ch !== letter })
    }
  }

  if (tiles.length === 0) return fail('The word must place at least one new tile')
  if (tiles.length > maxTiles) {
    return fail(`You only have ${maxTiles} tile${maxTiles === 1 ? '' : 's'} on your rack`)
  }

  if (isBoardEmpty(board)) {
    if (typed.length < 2) return fail('The first word must be at least 2 letters long')
    if (!span.some((c) => sameCoord(c, CENTER))) {
      return fail(`The first word must cover the centre square (${coordLabel(CENTER)})`)
    }
  } else if (!throughExisting && !tiles.some((t) => touchesExisting(board, t))) {
    return fail('The word must connect to tiles already on the board')
  }

  return { ok: true, tiles }
}

function touchesExisting(board: Board, { row, col }: Coord): boolean {
  return [
    [row - 1, col],
    [row + 1, col],
    [row, col - 1],
    [row, col + 1],
  ].some(([r, c]) => getTile(board, r, c) !== null)
}
