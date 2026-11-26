// Shared test helpers (Phase 0). Tasks may ADD helpers here but must not change existing ones.
import { coordLabel } from '../constants'
import type { Direction, Move, PlacedTile, PlayMove } from '../types'

/** Parse "H8" -> { row: 7, col: 7 }. */
export function at(label: string): { row: number; col: number } {
  const col = label.toUpperCase().charCodeAt(0) - 65
  const row = Number(label.slice(1)) - 1
  return { row, col }
}

/**
 * Build a PlayMove by hand (no validation/scoring). `pattern` is laid out from `start`
 * along `dir`; '.' means "existing tile here, skip"; lowercase = blank.
 * e.g. play('p1', 'H8', 'across', 'CAT')  or  play('p2', 'H7', 'down', 'B.D')
 */
export function play(
  playerId: string,
  start: string,
  dir: Direction,
  pattern: string,
  score = 0,
): PlayMove {
  const { row, col } = at(start)
  const tiles: PlacedTile[] = []
  ;[...pattern].forEach((ch, i) => {
    if (ch === '.') return
    const r = dir === 'down' ? row + i : row
    const c = dir === 'across' ? col + i : col
    tiles.push({ row: r, col: c, letter: ch.toUpperCase(), blank: ch !== ch.toUpperCase() })
  })
  return {
    type: 'play', playerId, at: 0, anchor: { row, col }, dir, typed: pattern,
    tiles, words: [], score, bingo: tiles.length === 7, overridden: false,
  }
}

export const pass = (playerId: string): Move => ({ type: 'pass', playerId, at: 0 })
export const exchange = (playerId: string): Move => ({ type: 'exchange', playerId, at: 0 })
export { coordLabel }

// --- Added by Task B ---
import type { GameState, Player } from '../types'

/** Players with id === name, e.g. players('a', 'b'). */
export function players(...ids: string[]): Player[] {
  return ids.map((id) => ({ id, name: id.toUpperCase() }))
}

/** A minimal GameState for engine tests. */
export function gameState(ps: Player[], moves: Move[], overrides: Partial<GameState> = {}): GameState {
  return {
    version: 1, id: 'g1', startedAt: 1000, endedAt: 2000, players: ps, moves,
    status: 'playing', endAdjustments: null, wentOutId: null, remainingRacks: null,
    ...overrides,
  }
}

/** Attach words (text, main?) to a hand-built play; cells/scores are dummies. */
export function withWords(move: PlayMove, words: Array<[string, boolean]>): PlayMove {
  return { ...move, words: words.map(([word, main]) => ({ word, main, cells: [], score: 0, valid: true })) }
}
