// @vitest-environment jsdom
import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest'
import { createPinia, setActivePinia } from 'pinia'
import { useGameStore, CURRENT_GAME_KEY } from '../game'
import { useStatsStore } from '../stats'
import { TILE_SET } from '../../engine/constants'
import type { Coord, GameState, Move, PlacedTile } from '../../engine/types'

const WORDS = ['CAT', 'CATS', 'AT', 'TA', 'QI', 'AS', 'AE', 'TE']
const H8: Coord = { row: 7, col: 7 }

function stubWordList(ok = true) {
  const fetchMock = vi.fn(async () =>
    ok ? new Response(WORDS.join('\n'), { status: 200 }) : new Response('nope', { status: 404 }),
  )
  vi.stubGlobal('fetch', fetchMock)
  return fetchMock
}

async function readyStore(names = ['Ann', 'Bob']) {
  stubWordList()
  const store = useGameStore()
  await store.loadDictionary()
  store.newGame(names)
  return store
}

/**
 * A saved 2-player game where the bag is empty: 90 tiles on the board (rows 0–5 full),
 * Ann (to move) holds C, A, T (rack 3) and Bob holds 7 Es.
 */
function endgameState(): GameState {
  const remaining: Record<string, number> = { C: 1, A: 1, T: 1, E: 7 }
  const letters: { letter: string; blank: boolean }[] = []
  for (const [key, { count }] of Object.entries(TILE_SET)) {
    for (let i = 0; i < count - (remaining[key] ?? 0); i++) {
      letters.push(key === '?' ? { letter: 'S', blank: true } : { letter: key, blank: false })
    }
  }
  expect(letters).toHaveLength(90)
  const cells: PlacedTile[] = letters.map((t, i) => ({ ...t, row: Math.floor(i / 15), col: i % 15 }))
  const sizes = [...Array(12).fill(7), 6]
  const moves: Move[] = []
  let pos = 0
  sizes.forEach((k, i) => {
    const tiles = cells.slice(pos, pos + k)
    pos += k
    moves.push({
      type: 'play', playerId: i % 2 === 0 ? 'a' : 'b', at: 1, anchor: tiles[0]!, dir: 'across',
      typed: tiles.map((t) => t.letter).join(''), tiles, words: [], score: 10, bingo: false, overridden: false,
    })
  })
  moves.push({ type: 'pass', playerId: 'b', at: 2 })
  return {
    version: 1, id: 'g-end', startedAt: 1, endedAt: null,
    players: [{ id: 'a', name: 'Ann' }, { id: 'b', name: 'Bob' }],
    moves, status: 'playing', endAdjustments: null, wentOutId: null, remainingRacks: null,
  }
}

async function endgameStore() {
  localStorage.setItem(CURRENT_GAME_KEY, JSON.stringify(endgameState()))
  stubWordList()
  const store = useGameStore()
  await store.loadDictionary()
  return store
}

beforeEach(() => {
  localStorage.clear()
  setActivePinia(createPinia())
})

afterEach(() => {
  vi.unstubAllGlobals()
})

describe('game store', () => {
  it('has neutral getters with no game', () => {
    const store = useGameStore()
    expect(store.game).toBeNull()
    expect(store.board).toHaveLength(15)
    expect(store.players).toEqual([])
    expect(store.currentPlayer).toBeNull()
    expect(store.scores).toEqual({})
    expect(store.bag).toEqual({ bag: 0, racks: {} })
    expect(store.lastPlay).toBeNull()
    expect(store.isPlaying).toBe(false)
    expect(store.canExchange).toBe(false)
    expect(store.result).toBeNull()
    expect(store.previewPlay(H8, 'across', 'CAT').ok).toBe(false)
  })

  it('newGame trims names, assigns unique ids, and rotates the current player', async () => {
    const store = await readyStore(['  Ann ', 'Bob', 'Cy'])
    expect(store.players.map((p) => p.name)).toEqual(['Ann', 'Bob', 'Cy'])
    expect(new Set(store.players.map((p) => p.id)).size).toBe(3)
    expect(store.isPlaying).toBe(true)
    expect(store.bag.bag).toBe(100 - 21)
    expect(store.currentPlayer?.name).toBe('Ann')
    store.pass()
    expect(store.currentPlayer?.name).toBe('Bob')
    store.pass()
    store.pass()
    expect(store.currentPlayer?.name).toBe('Ann')
  })

  it('loadDictionary is idempotent and shares one fetch', async () => {
    const fetchMock = stubWordList()
    const store = useGameStore()
    const p1 = store.loadDictionary()
    const p2 = store.loadDictionary()
    expect(store.dictionaryStatus).toBe('loading')
    await Promise.all([p1, p2])
    await store.loadDictionary()
    expect(fetchMock).toHaveBeenCalledTimes(1)
    expect(store.dictionaryStatus).toBe('ready')
  })

  it('previewPlay reports errors', async () => {
    const store = await readyStore()
    expect(store.previewPlay({ row: 0, col: 0 }, 'across', 'CAT')).toMatchObject({ ok: false })
    expect(store.previewPlay(H8, 'across', 'C4T')).toMatchObject({ ok: false })
    expect(store.previewPlay(H8, 'across', 'CATSCATS')).toMatchObject({ ok: false }) // 8 > rack of 7
  })

  it('previews and commits CAT at H8 across for 10', async () => {
    const store = await readyStore()
    const preview = store.previewPlay(H8, 'across', 'CAT')
    expect(preview).toMatchObject({ ok: true, score: 10, bingo: false, invalidWords: [] })
    if (!preview.ok) throw new Error('unreachable')
    expect(preview.words.map((w) => [w.word, w.valid])).toEqual([['CAT', true]])
    expect(store.game!.moves).toHaveLength(0) // preview doesn't commit

    const res = store.commitPlay(H8, 'across', 'CAT')
    expect(res.ok).toBe(true)
    if (!res.ok) throw new Error('unreachable')
    expect(res.move).toMatchObject({ type: 'play', score: 10, overridden: false, typed: 'CAT' })
    const [ann, bob] = store.players
    expect(store.scores).toEqual({ [ann!.id]: 10, [bob!.id]: 0 })
    expect(store.lastPlayIndex).toBe(0)
    expect(store.lastPlay?.typed).toBe('CAT')
    expect(store.board[7]![7]!.tile).toEqual({ letter: 'C', blank: false })
    expect(store.board[7]![7]!.moveIndex).toBe(0)
    expect(store.bag.bag).toBe(86 - 3)
    expect(store.currentPlayer?.id).toBe(bob!.id)
    expect(store.unseen.C).toBe(1)
  })

  it('rejects typing over existing tiles without placing anything', async () => {
    const store = await readyStore()
    store.commitPlay(H8, 'across', 'CAT')
    expect(store.previewPlay(H8, 'across', 'CAT')).toMatchObject({ ok: false })
  })

  it('requires override for invalid words and marks the move overridden', async () => {
    const store = await readyStore()
    const res = store.commitPlay(H8, 'across', 'TAC')
    expect(res).toMatchObject({ ok: false, needsOverride: true, invalidWords: ['TAC'] })
    expect(store.game!.moves).toHaveLength(0)
    const forced = store.commitPlay(H8, 'across', 'TAC', { override: true })
    expect(forced.ok).toBe(true)
    if (!forced.ok) throw new Error('unreachable')
    expect(forced.move.overridden).toBe(true)
    expect(forced.move.words[0]).toMatchObject({ word: 'TAC', valid: false })
  })

  it('rejects over-use of a letter (two Qs)', async () => {
    const store = await readyStore()
    expect(store.commitPlay(H8, 'across', 'QI').ok).toBe(true)
    // Q above the I at I8 → QI down, but the only Q is already on the board
    const preview = store.previewPlay({ row: 6, col: 8 }, 'down', 'QI')
    expect(preview.ok).toBe(false)
    if (preview.ok) throw new Error('unreachable')
    expect(preview.error).toMatch(/Q/)
    // a blank Q is fine
    expect(store.previewPlay({ row: 6, col: 8 }, 'down', 'qI')).toMatchObject({ ok: true, invalidWords: [] })
  })

  it('pass and exchange record moves; exchange is refused when the bag has < 7 tiles', async () => {
    const store = await readyStore()
    store.pass()
    expect(store.canExchange).toBe(true)
    expect(store.exchange()).toBe(true)
    expect(store.game!.moves.map((m) => m.type)).toEqual(['pass', 'exchange'])
    expect(store.scorelessStreak).toBe(2)

    setActivePinia(createPinia())
    const end = await endgameStore()
    expect(end.bag.bag).toBe(0)
    expect(end.bagEmpty).toBe(true)
    expect(end.canExchange).toBe(false)
    const before = end.game!.moves.length
    expect(end.exchange()).toBe(false)
    expect(end.game!.moves).toHaveLength(before)
  })

  it('limits the play to the tracked rack size', async () => {
    const store = await endgameStore()
    expect(store.currentPlayer?.id).toBe('a')
    expect(store.bag.racks).toEqual({ a: 3, b: 7 })
    const tooMany = store.previewPlay({ row: 6, col: 0 }, 'across', 'CATE')
    expect(tooMany.ok).toBe(false)
    expect(store.previewPlay({ row: 6, col: 0 }, 'across', 'CAT').ok).toBe(true)
  })

  it('undo pops the last move', async () => {
    const store = await readyStore()
    store.commitPlay(H8, 'across', 'CAT')
    store.pass()
    store.undo()
    expect(store.game!.moves.map((m) => m.type)).toEqual(['play'])
    store.undo()
    expect(store.game!.moves).toHaveLength(0)
    store.undo() // no-op on empty
    expect(store.game!.moves).toHaveLength(0)
  })

  it('sets a scoreless pendingEnd after 6 scoreless turns', async () => {
    const store = await readyStore()
    for (let i = 0; i < 5; i++) store.pass()
    expect(store.pendingEnd).toBeNull()
    store.pass()
    expect(store.pendingEnd).toEqual({ reason: 'scoreless' })
    store.dismissPendingEnd()
    expect(store.pendingEnd).toBeNull()
    store.pass()
    expect(store.pendingEnd).toEqual({ reason: 'scoreless' })
    store.undo()
    expect(store.pendingEnd).toBeNull()
  })

  it('sets a wentOut pendingEnd and ends the game with rack adjustments + stats', async () => {
    const store = await endgameStore()
    const res = store.commitPlay({ row: 6, col: 0 }, 'across', 'CAT', { override: true })
    expect(res.ok).toBe(true)
    expect(store.bag.racks.a).toBe(0)
    expect(store.pendingEnd).toEqual({ reason: 'wentOut', playerId: 'a' })
    const baseA = store.scores.a!
    const baseB = store.scores.b!

    // invalid racks → error, game still playing
    expect(store.endGame({ a: '', b: 'ZZ' }, 'a')).toEqual(expect.any(String))
    expect(store.isPlaying).toBe(true)

    expect(store.endGame({ a: '', b: 'EEEEEEE' }, 'a')).toBeNull()
    expect(store.game!.status).toBe('ended')
    expect(store.game!.endAdjustments).toEqual({ a: 7, b: -7 })
    expect(store.game!.wentOutId).toBe('a')
    expect(store.game!.remainingRacks).toEqual({ a: '', b: 'EEEEEEE' })
    expect(store.game!.endedAt).toEqual(expect.any(Number))
    expect(store.pendingEnd).toBeNull()
    expect(store.scores).toEqual({ a: baseA + 7, b: baseB - 7 })
    expect(store.currentPlayer).toBeNull()
    expect(store.isPlaying).toBe(false)
    expect(store.result?.gameId).toBe('g-end')
    expect(store.result?.players[0]).toMatchObject({ playerId: 'a', adjustment: 7 })

    const stats = useStatsStore()
    expect(stats.history.map((g) => g.gameId)).toEqual(['g-end'])
  })

  it('first undo after ending reopens the game and removes it from stats; later undos pop moves', async () => {
    const store = await readyStore()
    store.commitPlay(H8, 'across', 'CAT')
    expect(store.endGame(null, null)).toBeNull()
    expect(store.game!.endAdjustments).toBeNull()
    expect(store.result).not.toBeNull()
    const stats = useStatsStore()
    expect(stats.history).toHaveLength(1)

    store.undo()
    expect(stats.history).toHaveLength(0)
    expect(store.game!.status).toBe('playing')
    expect(store.game!.endedAt).toBeNull()
    expect(store.game!.moves).toHaveLength(1)
    expect(store.result).toBeNull()

    store.undo()
    expect(store.game!.moves).toHaveLength(0)

    store.endGame(null, null)
    expect(stats.history).toHaveLength(1)
  })

  it('re-raises a pending went-out prompt after a reload', async () => {
    const store = await endgameStore()
    store.commitPlay({ row: 6, col: 0 }, 'across', 'CAT', { override: true })
    expect(store.pendingEnd).toEqual({ reason: 'wentOut', playerId: 'a' })
    setActivePinia(createPinia())
    expect(useGameStore().pendingEnd).toEqual({ reason: 'wentOut', playerId: 'a' })
  })

  it('rejects a went-out player who still has tiles', async () => {
    const store = await readyStore()
    const [ann] = store.players
    expect(store.endGame({ [ann!.id]: '' }, ann!.id)).toMatch(/go out/)
    expect(store.isPlaying).toBe(true)
  })

  it('stores wentOutId without adjustments when racks are null', async () => {
    const store = await readyStore()
    const [ann] = store.players
    expect(store.endGame(null, ann!.id)).toBeNull()
    expect(store.game!.wentOutId).toBe(ann!.id)
    expect(store.game!.endAdjustments).toBeNull()
  })

  it('persists and restores the game across pinia instances', async () => {
    const store = await readyStore()
    store.commitPlay(H8, 'across', 'CAT')
    store.pass()
    const id = store.game!.id
    expect(JSON.parse(localStorage.getItem(CURRENT_GAME_KEY)!).moves).toHaveLength(2)

    setActivePinia(createPinia())
    const again = useGameStore()
    expect(again.restoreError).toBeNull()
    expect(again.game!.id).toBe(id)
    expect(again.game!.moves).toHaveLength(2)
    expect(again.board[7]![8]!.tile?.letter).toBe('A')
    expect(again.currentPlayer?.name).toBe('Ann')

    again.clearGame()
    expect(again.game).toBeNull()
    expect(localStorage.getItem(CURRENT_GAME_KEY)).toBeNull()
  })

  it.each([
    ['corrupt JSON', '{not json'],
    ['wrong version', JSON.stringify({ version: 2, id: 'x', players: [], moves: [], status: 'playing' })],
    ['bad shape', JSON.stringify({ version: 1, id: 'x', players: 'nope', moves: [], status: 'playing' })],
  ])('discards %s and sets restoreError', (_label, raw) => {
    localStorage.setItem(CURRENT_GAME_KEY, raw)
    const store = useGameStore()
    expect(store.game).toBeNull()
    expect(store.restoreError).toEqual(expect.any(String))
    expect(localStorage.getItem(CURRENT_GAME_KEY)).toBeNull()
  })

  it("treats every word as invalid when the dictionary failed to load", async () => {
    stubWordList(false)
    const store = useGameStore()
    await expect(store.loadDictionary()).resolves.toBeUndefined()
    expect(store.dictionaryStatus).toBe('error')
    store.newGame(['Ann', 'Bob'])
    const preview = store.previewPlay(H8, 'across', 'CAT')
    expect(preview).toMatchObject({ ok: true, invalidWords: ['CAT'] })
    expect(store.commitPlay(H8, 'across', 'CAT')).toMatchObject({ ok: false, needsOverride: true })
    const forced = store.commitPlay(H8, 'across', 'CAT', { override: true })
    expect(forced.ok && forced.move.overridden).toBe(true)
  })

  it('treats every word as invalid before the dictionary is loaded', () => {
    const store = useGameStore()
    store.newGame(['Ann', 'Bob'])
    expect(store.dictionaryStatus).toBe('idle')
    expect(store.previewPlay(H8, 'across', 'CAT')).toMatchObject({ ok: true, invalidWords: ['CAT'] })
  })
})
