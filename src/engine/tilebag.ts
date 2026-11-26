// OWNER: Task B
import { BLANK, RACK_SIZE, TILE_SET, TOTAL_TILES } from './constants'
import type { BagState, LetterCounts, Move, Player, Tile } from './types'

function emptyCounts(): LetterCounts {
  const counts: LetterCounts = {}
  for (const key of Object.keys(TILE_SET)) counts[key] = 0
  return counts
}

function tileKey(tile: Tile): string {
  return tile.blank ? BLANK : tile.letter.toUpperCase()
}

function countTiles(tiles: readonly Tile[]): LetterCounts {
  const counts = emptyCounts()
  for (const tile of tiles) {
    const key = tileKey(tile)
    counts[key] = (counts[key] ?? 0) + 1
  }
  return counts
}

/** Counts of tiles on the board per letter. Blanks count under '?' (not under their letter). All 27 keys present. */
export function boardLetterCounts(moves: readonly Move[]): LetterCounts {
  return countTiles(moves.flatMap((m) => (m.type === 'play' ? m.tiles : [])))
}

/** TILE_SET counts minus boardLetterCounts — tiles in the bag or on racks. All 27 keys present. */
export function unseenCounts(moves: readonly Move[]): LetterCounts {
  const board = boardLetterCounts(moves)
  const unseen = emptyCounts()
  for (const [key, { count }] of Object.entries(TILE_SET)) unseen[key] = count - (board[key] ?? 0)
  return unseen
}

/**
 * Bag and rack sizes, replaying moves in order:
 *   - start: every player has RACK_SIZE tiles; bag = TOTAL_TILES - RACK_SIZE * players.length
 *   - play of k tiles by P: P's rack -= k, then P draws min(k, bag) (bag decreases accordingly)
 *   - pass / exchange: no change
 */
export function computeBagState(players: readonly Player[], moves: readonly Move[]): BagState {
  const racks: Record<string, number> = {}
  for (const p of players) racks[p.id] = RACK_SIZE
  let bag = TOTAL_TILES - RACK_SIZE * players.length

  for (const move of moves) {
    if (move.type !== 'play') continue
    const k = move.tiles.length
    const drawn = Math.min(k, bag)
    racks[move.playerId] = (racks[move.playerId] ?? RACK_SIZE) - k + drawn
    bag -= drawn
  }
  return { bag, racks }
}

function tileName(key: string): string {
  return key === BLANK ? 'blank' : key
}

/** "1 X tile" / "2 H tiles" / "2 blank tiles". */
function tilePhrase(n: number, key: string): string {
  return `${n} ${tileName(key)} tile${n === 1 ? '' : 's'}`
}

function allOnBoardMessage(setCount: number, key: string): string {
  const base = `The set has only ${tilePhrase(setCount, key)}`
  if (setCount === 1) return `${base}, and it's already on the board.`
  if (setCount === 2) return `${base} and both are already on the board.`
  return `${base} and all ${setCount} are already on the board.`
}

function overUseMessage(placing: number, setCount: number, onBoard: number, key: string): string {
  if (onBoard >= setCount) return allOnBoardMessage(setCount, key)
  const placingPhrase = `This play uses ${tilePhrase(placing, key)}`
  if (onBoard === 0) return `${placingPhrase}, but the set has only ${setCount}.`
  const left = setCount - onBoard
  return `${placingPhrase}, but only ${left} of the set's ${setCount} ${left === 1 ? 'is' : 'are'} not already on the board.`
}

const BLANK_HINT = ' If a blank was used, tap the tile to mark it as a blank.'

/**
 * Check that `newTiles` can exist given the tiles already on the board.
 * Returns null if OK, else a human-readable error, e.g.
 *   "The set has only 1 X tile, and it's already on the board."
 *   "The set has only 2 blank tiles and both are already on the board."
 * When a normal letter is exhausted but a blank is still unseen, appends a hint:
 *   " If a blank was used, tap the tile to mark it as a blank."
 * Counts the new tiles cumulatively (placing two Zs is an error even if none is on the board).
 */
export function checkTileAvailability(moves: readonly Move[], newTiles: readonly Tile[]): string | null {
  const board = boardLetterCounts(moves)
  const placing = countTiles(newTiles)
  const blanksLeft = (TILE_SET[BLANK]?.count ?? 0) - (board[BLANK] ?? 0) - (placing[BLANK] ?? 0)

  // Report the first offending letter in the order the user typed them.
  for (const key of new Set(newTiles.map(tileKey))) {
    const setCount = TILE_SET[key]?.count ?? 0
    const onBoard = board[key] ?? 0
    const n = placing[key] ?? 0
    if (onBoard + n <= setCount) continue
    const msg = overUseMessage(n, setCount, onBoard, key)
    return key !== BLANK && blanksLeft > 0 ? msg + BLANK_HINT : msg
  }
  return null
}
