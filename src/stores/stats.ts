// OWNER: Task C
import { defineStore } from 'pinia'
import { computed, ref } from 'vue'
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
  return name.trim().replace(/\s+/g, ' ').toLowerCase()
}

function readJson<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key)
    if (raw === null) return fallback
    const parsed: unknown = JSON.parse(raw)
    return parsed === null || typeof parsed !== 'object' ? fallback : (parsed as T)
  } catch {
    return fallback
  }
}

function writeJson(key: string, value: unknown): void {
  try {
    localStorage.setItem(key, JSON.stringify(value))
  } catch {
    // Storage unavailable or full; state remains in memory.
  }
}

function removeKey(key: string): void {
  try {
    localStorage.removeItem(key)
  } catch {
    // ignore
  }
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
  const history = ref<GameSummary[]>(readJson<GameSummary[]>(HISTORY_KEY, []))
  if (!Array.isArray(history.value)) history.value = []
  const players = ref<Record<string, PlayerStats>>(
    readJson<Record<string, PlayerStats>>(PLAYER_STATS_KEY, {}),
  )

  const playerList = computed<PlayerStats[]>(() =>
    Object.values(players.value).sort(
      (a, b) => b.wins - a.wins || b.gamesPlayed - a.gamesPlayed,
    ),
  )

  function persist(): void {
    writeJson(HISTORY_KEY, history.value)
    writeJson(PLAYER_STATS_KEY, players.value)
  }

  function recordGame(result: GameResult): void {
    if (history.value.some((g) => g.gameId === result.gameId)) return

    let bestOverall: GameSummary['bestMove'] = null
    for (const p of result.players) {
      if (p.bestMove && (!bestOverall || p.bestMove.score > bestOverall.score)) {
        bestOverall = { ...p.bestMove, playerName: p.name }
      }
    }

    const summary: GameSummary = {
      gameId: result.gameId,
      startedAt: result.startedAt,
      endedAt: result.endedAt,
      players: result.players.map((p) => ({ name: p.name, score: p.finalScore, rank: p.rank })),
      winnerNames: result.players
        .filter((p) => result.winnerIds.includes(p.playerId))
        .map((p) => p.name),
      bestMove: bestOverall,
    }
    history.value = [summary, ...history.value]

    for (const p of result.players) {
      const key = normalizeName(p.name)
      const prev = players.value[key]
      const isWinner = result.winnerIds.includes(p.playerId)
      let bestMove: BestMove | null = prev?.bestMove ?? null
      if (p.bestMove && (!bestMove || p.bestMove.score > bestMove.score)) {
        bestMove = { word: p.bestMove.word, score: p.bestMove.score }
      }
      players.value[key] = {
        name: p.name,
        gamesPlayed: (prev?.gamesPlayed ?? 0) + 1,
        wins: (prev?.wins ?? 0) + (isWinner ? 1 : 0),
        totalPoints: (prev?.totalPoints ?? 0) + p.finalScore,
        highGame: Math.max(prev?.highGame ?? p.finalScore, p.finalScore),
        bestMove,
        bingos: (prev?.bingos ?? 0) + p.bingos,
      }
    }

    persist()
  }

  function clearAll(): void {
    history.value = []
    players.value = {}
    removeKey(HISTORY_KEY)
    removeKey(PLAYER_STATS_KEY)
  }

  return { history, players, playerList, recordGame, clearAll }
})
