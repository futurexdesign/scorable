// OWNER: Task B
import type { BagState, LetterCounts, Move, Player, Tile } from './types'

/** Counts of tiles on the board per letter. Blanks count under '?' (not under their letter). All 27 keys present. */
export function boardLetterCounts(moves: readonly Move[]): LetterCounts {
  void moves
  throw new Error('TODO')
}

/** TILE_SET counts minus boardLetterCounts — tiles in the bag or on racks. All 27 keys present. */
export function unseenCounts(moves: readonly Move[]): LetterCounts {
  void moves
  throw new Error('TODO')
}

/**
 * Bag and rack sizes, replaying moves in order:
 *   - start: every player has RACK_SIZE tiles; bag = TOTAL_TILES - RACK_SIZE * players.length
 *   - play of k tiles by P: P's rack -= k, then P draws min(k, bag) (bag decreases accordingly)
 *   - pass / exchange: no change
 */
export function computeBagState(players: readonly Player[], moves: readonly Move[]): BagState {
  void players; void moves
  throw new Error('TODO')
}

/**
 * Check that `newTiles` can exist given the tiles already on the board.
 * Returns null if OK, else a human-readable error, e.g.
 *   "There is only 1 X in the set and it's already on the board."
 *   "Only 2 blanks in the set; both are already on the board."
 * When a normal letter is exhausted but a blank is still unseen, append a hint:
 *   " If a blank was used, type it in lowercase."
 * Counts the new tiles cumulatively (placing two Zs is an error even if none is on the board).
 */
export function checkTileAvailability(moves: readonly Move[], newTiles: readonly Tile[]): string | null {
  void moves; void newTiles
  throw new Error('TODO')
}
