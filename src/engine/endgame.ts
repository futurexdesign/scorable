// OWNER: Task B
import { BLANK, letterValue } from './constants'
import { unseenCounts } from './tilebag'
import type { BagState, BestMove, GameResult, GameState, Move, PlayMove, PlayerResult, Player } from './types'

/** Number of consecutive scoreless turns at the END of the move list (pass, exchange, or play scoring 0). */
export function consecutiveScorelessTurns(moves: readonly Move[]): number {
  let n = 0
  for (let i = moves.length - 1; i >= 0; i--) {
    const m = moves[i]!
    if (m.type === 'play' && m.score !== 0) break
    n++
  }
  return n
}

/** True when the bag is empty and this player's rack is empty. */
export function hasGoneOut(bag: BagState, playerId: string): boolean {
  return bag.bag === 0 && bag.racks[playerId] === 0
}

function normalizeRack(letters: string): string {
  return letters.replace(/\s+/g, '').toUpperCase()
}

/** Point value of rack letters ('?' = blank = 0). Case-insensitive; ignores whitespace. */
export function rackValue(letters: string): number {
  return [...normalizeRack(letters)].reduce((sum, ch) => sum + letterValue(ch, ch === BLANK), 0)
}

/**
 * Validate end-of-game rack entries (player id -> letters, '?' = blank).
 * Returns null if OK, else a letter-focused error message. Checks:
 *   - only A–Z and '?' (case-insensitive, whitespace ignored)
 *   - the player who went out (wentOutId) must actually have gone out (hasGoneOut) and have an empty entry
 *   - each player's letter count <= their tracked rack size (bag.racks)
 *   - combined letters across all players do not exceed unseenCounts(moves) per letter
 */
export function validateRemainingRacks(
  moves: readonly Move[],
  bag: BagState,
  racks: Record<string, string>,
  wentOutId: string | null,
): string | null {
  const entries = Object.entries(racks).map(([id, letters]) => [id, normalizeRack(letters)] as const)

  for (const [, letters] of entries) {
    const bad = [...letters].find((ch) => !/^[A-Z?]$/.test(ch))
    if (bad !== undefined) {
      return `Racks may contain only letters A–Z and ? for a blank ("${bad}" is not allowed).`
    }
  }

  if (wentOutId !== null && !hasGoneOut(bag, wentOutId)) {
    return 'A player can only go out after the bag is empty and they have played their last tile.'
  }

  for (const [id, letters] of entries) {
    if (id === wentOutId && letters.length > 0) {
      return 'The player who went out has no tiles left, so their rack must be empty.'
    }
    const tracked = bag.racks[id] ?? 0
    if (letters.length > tracked) {
      return `One rack has ${letters.length} tiles entered, but that player has only ${tracked} tile${tracked === 1 ? '' : 's'} left.`
    }
  }

  const unseen = unseenCounts(moves)
  const entered: Record<string, number> = {}
  for (const [, letters] of entries) {
    for (const ch of letters) entered[ch] = (entered[ch] ?? 0) + 1
  }
  for (const [ch, n] of Object.entries(entered)) {
    const left = unseen[ch] ?? 0
    if (n <= left) continue
    const name = ch === BLANK ? 'blank' : ch
    const available = left === 0 ? 'none are' : `only ${left} ${left === 1 ? 'is' : 'are'}`
    return `Too many ${name} tiles entered: ${available} unaccounted for.`
  }
  return null
}

/**
 * Standard end-game adjustment: every player loses rackValue of their remaining tiles;
 * if wentOutId is set, that player gains the sum of all other players' rack values.
 * Returns player id -> signed adjustment (0 for players with empty racks; includes every player).
 */
export function computeEndAdjustments(
  players: readonly Player[],
  racks: Record<string, string>,
  wentOutId: string | null,
): Record<string, number> {
  const adjustments: Record<string, number> = {}
  let othersTotal = 0
  for (const p of players) {
    if (p.id === wentOutId) continue
    const value = rackValue(racks[p.id] ?? '')
    adjustments[p.id] = value === 0 ? 0 : -value
    othersTotal += value
  }
  if (wentOutId !== null) {
    // The player who went out has no tiles, so nothing is deducted from them.
    adjustments[wentOutId] = othersTotal
  }
  return adjustments
}

function playsBy(moves: readonly Move[], playerId: string): PlayMove[] {
  return moves.filter((m): m is PlayMove => m.type === 'play' && m.playerId === playerId)
}

function baseScore(moves: readonly Move[], playerId: string): number {
  return playsBy(moves, playerId).reduce((sum, m) => sum + m.score, 0)
}

/** Per-player score (sum of play scores + end adjustment if present). Includes every player. */
export function computeScores(state: GameState): Record<string, number> {
  const scores: Record<string, number> = {}
  for (const p of state.players) {
    scores[p.id] = baseScore(state.moves, p.id) + (state.endAdjustments?.[p.id] ?? 0)
  }
  return scores
}

function moveWord(move: PlayMove): string {
  const main = move.words.find((w) => w.main)
  if (main) return main.word
  if (move.words.length > 0) return move.words[0]!.word
  // No words recorded: fall back to the placed letters.
  return move.tiles.map((t) => t.letter).join('')
}

function bestMove(plays: readonly PlayMove[]): BestMove | null {
  let best: PlayMove | null = null
  for (const m of plays) if (best === null || m.score > best.score) best = m
  return best && { word: moveWord(best), score: best.score }
}

function playerResult(state: GameState, player: Player): Omit<PlayerResult, 'rank'> {
  const plays = playsBy(state.moves, player.id)
  const turns = state.moves.filter((m) => m.playerId === player.id).length
  const base = plays.reduce((sum, m) => sum + m.score, 0)
  const adjustment = state.endAdjustments?.[player.id] ?? 0
  return {
    playerId: player.id,
    name: player.name,
    baseScore: base,
    adjustment,
    finalScore: base + adjustment,
    turns,
    plays: plays.length,
    bingos: plays.filter((m) => m.bingo).length,
    bestMove: bestMove(plays),
    avgPerTurn: turns === 0 ? 0 : Math.round((base / turns) * 10) / 10,
    playedMoves: plays,
  }
}

/**
 * Final results / stats for a game (works for in-progress games too; endedAt falls back to Date.now()).
 * Ranks by finalScore desc; ties share a rank (1,1,3). bestMove = highest-scoring play
 * (word = its main word's text, or the first word if there's no main word).
 */
export function computeResults(state: GameState): GameResult {
  // Stable sort keeps turn order among tied players.
  const sorted = state.players
    .map((p) => playerResult(state, p))
    .sort((a, b) => b.finalScore - a.finalScore)

  const players: PlayerResult[] = sorted.map((r) => ({
    ...r,
    rank: 1 + sorted.filter((o) => o.finalScore > r.finalScore).length,
  }))

  return {
    gameId: state.id,
    startedAt: state.startedAt,
    endedAt: state.endedAt ?? Date.now(),
    players,
    winnerIds: players.filter((p) => p.rank === 1).map((p) => p.playerId),
  }
}
