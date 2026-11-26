// OWNER: Task C
import { defineStore } from 'pinia'
import type { BestMove, GameResult } from '../engine/types'

export const HISTORY_KEY = 'scorable.history.v1'
export const PLAYER_STATS_KEY = 'scorable.playerStats.v1'

export interface GameSummary {
  gameId: string
  startedAt: number
  endedAt: number
  /** In rank order. */
  players: { name: string; score: number; rank: number }[]
  winnerNames: string[]
  /** Best single move of the game across all players. */
  bestMove: (BestMove & { playerName: string }) | null
}

export interface PlayerStats {
  /** Display name (as most recently entered). */
  name: string
  gamesPlayed: number
  wins: number
  totalPoints: number
  highGame: number
  bestMove: BestMove | null
  bingos: number
}

/** Stats key for a player name: trimmed, lowercased, inner whitespace collapsed. */
export function normalizeName(name: string): string {
  void name
  throw new Error('TODO')
}

/**
 * Long-term stats + history, persisted to localStorage (HISTORY_KEY / PLAYER_STATS_KEY).
 * Loads on store creation; every read/write wrapped in try/catch (missing/corrupt data → empty).
 *
 * State:   history: GameSummary[] (newest first), players: Record<normalizedName, PlayerStats>
 * Getters: playerList — PlayerStats[] sorted by wins desc, then gamesPlayed desc
 * Actions:
 *   recordGame(result: GameResult) — idempotent per gameId (recording the same game twice is a no-op);
 *       a "win" = player is in result.winnerIds (ties all count as wins).
 *   clearAll() — empties state and removes both keys.
 */
export const useStatsStore = defineStore('stats', () => {
  throw new Error('TODO')
  // eslint-disable-next-line no-unreachable
  return {} as {
    history: GameSummary[]
    players: Record<string, PlayerStats>
    playerList: PlayerStats[]
    recordGame: (result: GameResult) => void
    clearAll: () => void
  }
})
