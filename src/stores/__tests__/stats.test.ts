// @vitest-environment jsdom
import { describe, it, expect, beforeEach } from 'vitest'
import { createPinia, setActivePinia } from 'pinia'
import { useStatsStore, normalizeName, HISTORY_KEY, PLAYER_STATS_KEY } from '../stats'
import type { GameResult, PlayerResult } from '../../engine/types'

function player(
  playerId: string,
  name: string,
  finalScore: number,
  extra: Partial<PlayerResult> = {},
): PlayerResult {
  return {
    playerId,
    name,
    baseScore: finalScore,
    adjustment: 0,
    finalScore,
    rank: 1,
    turns: 3,
    plays: 2,
    bingos: 0,
    bestMove: null,
    avgPerTurn: 0,
    playedMoves: [],
    ...extra,
  }
}

function game(gameId: string, players: PlayerResult[], winnerIds: string[]): GameResult {
  return { gameId, startedAt: 1000, endedAt: 2000, players, winnerIds }
}

beforeEach(() => {
  localStorage.clear()
  setActivePinia(createPinia())
})

describe('normalizeName', () => {
  it('trims, lowercases and collapses inner whitespace', () => {
    expect(normalizeName('  Bob   Smith ')).toBe('bob smith')
  })
})

describe('useStatsStore', () => {
  it('aggregates stats over two games', () => {
    const store = useStatsStore()
    store.recordGame(
      game(
        'g1',
        [
          player('p1', 'Alice', 300, {
            bingos: 1,
            bestMove: { word: 'QUIZ', score: 60 },
          }),
          player('p2', 'Bob', 250, { bestMove: { word: 'JAM', score: 30 } }),
        ],
        ['p1'],
      ),
    )
    store.recordGame(
      game(
        'g2',
        [
          player('p1', 'alice ', 200, { bestMove: { word: 'HI', score: 20 } }),
          player('p2', 'BOB', 400, { bingos: 2, bestMove: { word: 'ZAX', score: 45 } }),
        ],
        ['p2'],
      ),
    )

    expect(store.history).toHaveLength(2)
    expect(store.history[0].gameId).toBe('g2')
    expect(store.history[0].winnerNames).toEqual(['BOB'])
    expect(store.history[0].bestMove).toEqual({ word: 'ZAX', score: 45, playerName: 'BOB' })
    expect(store.history[1].bestMove).toEqual({ word: 'QUIZ', score: 60, playerName: 'Alice' })

    const alice = store.players['alice']
    expect(alice.name).toBe('alice')
    expect(alice.gamesPlayed).toBe(2)
    expect(alice.wins).toBe(1)
    expect(alice.totalPoints).toBe(500)
    expect(alice.highGame).toBe(300)
    expect(alice.bingos).toBe(1)
    expect(alice.bestMove).toEqual({ word: 'QUIZ', score: 60 })

    const bob = store.players['bob']
    expect(bob.wins).toBe(1)
    expect(bob.totalPoints).toBe(650)
    expect(bob.highGame).toBe(400)
    expect(bob.bingos).toBe(2)
    expect(bob.bestMove).toEqual({ word: 'ZAX', score: 45 })
  })

  it('counts a tie as a win for every winner', () => {
    const store = useStatsStore()
    store.recordGame(
      game(
        'tie',
        [player('p1', 'Ann', 300), player('p2', 'Ben', 300)],
        ['p1', 'p2'],
      ),
    )
    expect(store.players['ann'].wins).toBe(1)
    expect(store.players['ben'].wins).toBe(1)
    expect(store.history[0].winnerNames).toEqual(['Ann', 'Ben'])
  })

  it('ignores a game recorded twice', () => {
    const store = useStatsStore()
    const g = game('dup', [player('p1', 'Ann', 100)], ['p1'])
    store.recordGame(g)
    store.recordGame(g)
    expect(store.history).toHaveLength(1)
    expect(store.players['ann'].gamesPlayed).toBe(1)
    expect(store.players['ann'].wins).toBe(1)
  })

  it('persists and reloads with a new pinia instance', () => {
    const store = useStatsStore()
    store.recordGame(game('g1', [player('p1', 'Ann', 100)], ['p1']))
    expect(localStorage.getItem(HISTORY_KEY)).not.toBeNull()
    expect(localStorage.getItem(PLAYER_STATS_KEY)).toBeNull() // legacy key, no longer written

    setActivePinia(createPinia())
    const reloaded = useStatsStore()
    expect(reloaded.history).toHaveLength(1)
    expect(reloaded.players['ann'].totalPoints).toBe(100)
  })

  it('treats corrupt JSON in storage as empty', () => {
    localStorage.setItem(HISTORY_KEY, '{not json')
    localStorage.setItem(PLAYER_STATS_KEY, '{also bad')
    const store = useStatsStore()
    expect(store.history).toEqual([])
    expect(store.players).toEqual({})
    expect(store.playerList).toEqual([])
  })

  it('clearAll empties state and removes both keys', () => {
    const store = useStatsStore()
    store.recordGame(game('g1', [player('p1', 'Ann', 100)], ['p1']))
    store.clearAll()
    expect(store.history).toEqual([])
    expect(store.players).toEqual({})
    expect(localStorage.getItem(HISTORY_KEY)).toBeNull()
    expect(localStorage.getItem(PLAYER_STATS_KEY)).toBeNull()
  })

  it('sorts playerList by wins then games played', () => {
    const store = useStatsStore()
    store.recordGame(
      game('g1', [player('p1', 'Ann', 100), player('p2', 'Ben', 90)], ['p2']),
    )
    store.recordGame(
      game('g2', [player('p1', 'Ann', 100), player('p3', 'Cy', 80)], ['p1']),
    )
    store.recordGame(
      game('g3', [player('p1', 'Ann', 100), player('p2', 'Ben', 90)], ['p1']),
    )
    // Ann: 3 wins, Ben: 1 win / 2 games, Cy: 0 wins / 1 game
    expect(store.playerList.map((p) => p.name)).toEqual(['Ann', 'Ben', 'Cy'])

    // Tiebreak on equal wins: more games played ranks first.
    store.clearAll()
    store.recordGame(game('a', [player('p1', 'Xe', 1), player('p2', 'Yu', 1)], ['p1']))
    store.recordGame(game('b', [player('p2', 'Yu', 1)], ['p2']))
    store.recordGame(game('c', [player('p2', 'Yu', 1), player('p3', 'Zed', 1)], ['p3']))
    // Xe: 1 win / 1 game; Yu: 1 win / 3 games; Zed: 1 win / 1 game
    expect(store.playerList.map((p) => p.name)).toEqual(['Yu', 'Xe', 'Zed'])
  })

  it('re-recording a game replaces it instead of double counting', () => {
    const store = useStatsStore()
    store.recordGame(game('g1', [player('p1', 'Ann', 300), player('p2', 'Bo', 280, { rank: 2 })], ['p1']))
    store.recordGame(game('g1', [player('p2', 'Bo', 320), player('p1', 'Ann', 300, { rank: 2 })], ['p2']))
    expect(store.history).toHaveLength(1)
    expect(store.players['ann']).toMatchObject({ gamesPlayed: 1, wins: 0, totalPoints: 300 })
    expect(store.players['bo']).toMatchObject({ gamesPlayed: 1, wins: 1, totalPoints: 320 })
  })

  it('removeGame drops the game from history and player stats', () => {
    const store = useStatsStore()
    store.recordGame(game('g1', [player('p1', 'Ann', 100)], ['p1']))
    store.recordGame(game('g2', [player('p1', 'Ann', 50)], ['p1']))
    store.removeGame('g1')
    expect(store.history.map((g) => g.gameId)).toEqual(['g2'])
    expect(store.players['ann']).toMatchObject({ gamesPlayed: 1, wins: 1, totalPoints: 50, highGame: 50 })
    setActivePinia(createPinia())
    expect(useStatsStore().history).toHaveLength(1)
  })
})

