// OWNER: Task C
import { defineStore } from 'pinia'
import { computed, ref } from 'vue'
import type { BestMove, GameResult } from '../engine/types'

export const HISTORY_KEY = 'scorable.history.v1'
/** Legacy key (player stats are now derived from history); removed on load. */
export const PLAYER_STATS_KEY = 'scorable.playerStats.v1'

export interface GameSummary {
  gameId: string
  startedAt: number
  endedAt: number
  /** In rank order. */
  players: { name: string; score: number; rank: number; won?: boolean; bingos?: number; bestMove?: BestMove | null }[]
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
 * Long-term stats + history, persisted to localStorage (HISTORY_KEY).
 * Player stats are DERIVED from history, so a game can be removed or re-recorded
 * (e.g. reopened with Undo and finished again) without stats drifting.
 *
 * State:   history: GameSummary[] (newest first)
 * Getters: players: Record<normalizedName, PlayerStats>;
 *          playerList — PlayerStats[] sorted by wins desc, then gamesPlayed desc
 * Actions:
 *   recordGame(result) — replaces any existing entry with the same gameId.
 *   removeGame(gameId) — drops a game from history (and therefore from player stats).
 *   clearAll() — empties state and removes stored data.
 */
export const useStatsStore = defineStore('stats', () => {
  const loaded = readJson<GameSummary[]>(HISTORY_KEY, [])
  const history = ref<GameSummary[]>(Array.isArray(loaded) ? loaded : [])
  // Player stats used to be stored separately; they are now derived from history.
  removeKey(PLAYER_STATS_KEY)

  const players = computed<Record<string, PlayerStats>>(() => {
    const out: Record<string, PlayerStats> = {}
    // Oldest first, so the most recent spelling of a name wins.
    for (const g of [...history.value].reverse()) {
      for (const p of g.players) {
        const key = normalizeName(p.name)
        const prev = out[key]
        const best = p.bestMove ?? null
        out[key] = {
          name: p.name.trim(),
          gamesPlayed: (prev?.gamesPlayed ?? 0) + 1,
          wins: (prev?.wins ?? 0) + ((p.won ?? g.winnerNames.includes(p.name)) ? 1 : 0),
          totalPoints: (prev?.totalPoints ?? 0) + p.score,
          highGame: Math.max(prev?.highGame ?? p.score, p.score),
          bestMove: best && (!prev?.bestMove || best.score > prev.bestMove.score) ? best : (prev?.bestMove ?? null),
          bingos: (prev?.bingos ?? 0) + (p.bingos ?? 0),
        }
      }
    }
    return out
  })

  const playerList = computed<PlayerStats[]>(() =>
    Object.values(players.value).sort((a, b) => b.wins - a.wins || b.gamesPlayed - a.gamesPlayed),
  )

  function persist(): void {
    writeJson(HISTORY_KEY, history.value)
  }

  function recordGame(result: GameResult): void {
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
      players: result.players.map((p) => ({
        name: p.name,
        score: p.finalScore,
        rank: p.rank,
        won: result.winnerIds.includes(p.playerId),
        bingos: p.bingos,
        bestMove: p.bestMove ? { word: p.bestMove.word, score: p.bestMove.score } : null,
      })),
      winnerNames: result.players.filter((p) => result.winnerIds.includes(p.playerId)).map((p) => p.name),
      bestMove: bestOverall,
    }
    history.value = [summary, ...history.value.filter((g) => g.gameId !== result.gameId)]
    persist()
  }

  function removeGame(gameId: string): void {
    if (!history.value.some((g) => g.gameId === gameId)) return
    history.value = history.value.filter((g) => g.gameId !== gameId)
    persist()
  }

  function clearAll(): void {
    history.value = []
    removeKey(HISTORY_KEY)
    removeKey(PLAYER_STATS_KEY)
  }

  return { history, players, playerList, recordGame, removeGame, clearAll }
})
