// OWNER: Task A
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
  void board; void anchor; void dir; void typed; void maxTiles
  throw new Error('TODO')
}
