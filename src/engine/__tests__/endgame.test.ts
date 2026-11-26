import { afterEach, describe, expect, it, vi } from 'vitest'
import {
  computeEndAdjustments,
  computeResults,
  computeScores,
  consecutiveScorelessTurns,
  hasGoneOut,
  rackValue,
  validateRemainingRacks,
} from '../endgame'
import type { BagState, Move } from '../types'
import { exchange, gameState, pass, play, players, withWords } from './helpers'

describe('consecutiveScorelessTurns', () => {
  it('is 0 for no moves or after a scoring play', () => {
    expect(consecutiveScorelessTurns([])).toBe(0)
    expect(consecutiveScorelessTurns([pass('a'), pass('b'), play('a', 'H8', 'across', 'AT', 4)])).toBe(0)
  })

  it('counts trailing passes, exchanges and zero-score plays', () => {
    const moves: Move[] = [play('a', 'H8', 'across', 'CAT', 10), pass('b'), exchange('a'), play('b', 'H9', 'across', 'ab', 0)]
    expect(consecutiveScorelessTurns(moves)).toBe(3)
  })

  it('resets the streak on a scoring play', () => {
    const moves: Move[] = [pass('a'), pass('b'), pass('a'), play('b', 'H8', 'across', 'GO', 6), pass('a')]
    expect(consecutiveScorelessTurns(moves)).toBe(1)
  })

  it('reaches six with six passes', () => {
    expect(consecutiveScorelessTurns(Array.from({ length: 6 }, (_, i) => pass(i % 2 ? 'b' : 'a')))).toBe(6)
  })
})

describe('hasGoneOut', () => {
  it('requires both an empty bag and an empty rack', () => {
    expect(hasGoneOut({ bag: 0, racks: { a: 0, b: 3 } }, 'a')).toBe(true)
    expect(hasGoneOut({ bag: 0, racks: { a: 0, b: 3 } }, 'b')).toBe(false)
    expect(hasGoneOut({ bag: 2, racks: { a: 0, b: 3 } }, 'a')).toBe(false)
    expect(hasGoneOut({ bag: 0, racks: { a: 0 } }, 'zzz')).toBe(false)
  })
})

describe('rackValue', () => {
  it('sums letter values with blanks worth 0, case- and space-insensitive', () => {
    expect(rackValue('')).toBe(0)
    expect(rackValue('Q?')).toBe(10)
    expect(rackValue('q ? e')).toBe(11)
    expect(rackValue(' a e i o u ')).toBe(5)
    expect(rackValue('ZXJK')).toBe(31)
    expect(rackValue('??')).toBe(0)
  })
})

describe('validateRemainingRacks', () => {
  // Q and one blank are on the board.
  const moves: Move[] = [play('a', 'H8', 'across', 'QaT')]
  const bag: BagState = { bag: 0, racks: { a: 0, b: 3, c: 4 } }

  it('accepts valid entries (case/space-insensitive, missing entries allowed)', () => {
    expect(validateRemainingRacks(moves, bag, { a: '', b: 'a e ?', c: 'z' }, 'a')).toBeNull()
    expect(validateRemainingRacks(moves, bag, {}, null)).toBeNull()
  })

  it('rejects a went-out player unless the bag and their rack are empty', () => {
    expect(validateRemainingRacks(moves, bag, { b: 'a' }, 'b')).toMatch(/go out/)
    expect(validateRemainingRacks(moves, { bag: 2, racks: { a: 0, b: 3 } }, {}, 'a')).toMatch(/go out/)
    expect(validateRemainingRacks(moves, bag, { b: 'EEE', c: 'EEEE' }, null)).toBeNull()
  })

  it('rejects characters other than letters and ?', () => {
    expect(validateRemainingRacks(moves, bag, { b: 'A5' }, null)).toBe(
      'Racks may contain only letters A–Z and ? for a blank ("5" is not allowed).',
    )
  })

  it('requires the player who went out to have an empty rack', () => {
    expect(validateRemainingRacks(moves, bag, { a: 'E' }, 'a')).toBe(
      'The player who went out has no tiles left, so their rack must be empty.',
    )
  })

  it('rejects more letters than the tracked rack size', () => {
    expect(validateRemainingRacks(moves, bag, { b: 'ABCD' }, null)).toBe(
      'One rack has 4 tiles entered, but that player has only 3 tiles left.',
    )
    expect(validateRemainingRacks(moves, { bag: 0, racks: { b: 1 } }, { b: 'AB' }, null)).toBe(
      'One rack has 2 tiles entered, but that player has only 1 tile left.',
    )
  })

  it('rejects letters that are all on the board', () => {
    expect(validateRemainingRacks(moves, bag, { b: 'Q' }, null)).toBe(
      'Too many Q tiles entered: none are unaccounted for.',
    )
  })

  it('checks letter counts combined across players', () => {
    expect(validateRemainingRacks(moves, bag, { b: 'Z', c: 'z' }, null)).toBe(
      'Too many Z tiles entered: only 1 is unaccounted for.',
    )
    expect(validateRemainingRacks([], { bag: 0, racks: { b: 3, c: 4 } }, { b: '??', c: '?' }, null)).toBe(
      'Too many blank tiles entered: only 2 are unaccounted for.',
    )
    expect(validateRemainingRacks(moves, bag, { b: '?', c: '?' }, null)).toBe(
      'Too many blank tiles entered: only 1 is unaccounted for.',
    )
  })
})

describe('computeEndAdjustments', () => {
  const ps = players('a', 'b', 'c')

  it('gives the player who went out the sum of the others\' racks', () => {
    expect(computeEndAdjustments(ps, { a: '', b: 'Q?', c: 'ee' }, 'a')).toEqual({ a: 12, b: -10, c: -2 })
  })

  it('deducts every rack when nobody went out', () => {
    expect(computeEndAdjustments(ps, { a: 'X', b: 'Q?', c: 'EE' }, null)).toEqual({ a: -8, b: -10, c: -2 })
  })

  it('includes every player, with 0 (not -0) for empty or missing racks', () => {
    const adj = computeEndAdjustments(ps, { b: '??' }, null)
    expect(adj).toEqual({ a: 0, b: 0, c: 0 })
    expect(Object.is(adj.a, 0)).toBe(true)
    expect(computeEndAdjustments(ps, { b: '', c: '' }, 'a')).toEqual({ a: 0, b: 0, c: 0 })
  })
})

describe('computeScores', () => {
  const ps = players('a', 'b', 'c')
  const moves: Move[] = [
    play('a', 'H8', 'across', 'CAT', 10),
    play('b', 'H9', 'across', 'AT', 20),
    pass('c'),
    play('a', 'H10', 'across', 'GO', 5),
  ]

  it('sums play scores for every player', () => {
    expect(computeScores(gameState(ps, moves))).toEqual({ a: 15, b: 20, c: 0 })
  })

  it('adds end adjustments when present', () => {
    const state = gameState(ps, moves, { endAdjustments: { a: 3, b: -3 } })
    expect(computeScores(state)).toEqual({ a: 18, b: 17, c: 0 })
  })
})

describe('computeResults', () => {
  afterEach(() => vi.restoreAllMocks())

  const ps = players('a', 'b', 'c')
  const moves: Move[] = [
    withWords(play('a', 'H2', 'down', 'QUIXOTE', 30), [['QUIXOTE', true], ['AX', false]]), // bingo
    withWords(play('b', 'A1', 'across', 'FIRST', 20), [['FIRST', true]]),
    pass('c'),
    withWords(play('a', 'A3', 'across', 'TO', 10), [['TO', true]]),
    withWords(play('b', 'A5', 'across', 'LATER', 20), [['LATER', true]]),
    withWords(play('c', 'A7', 'across', 'S', 25), [['CATS', false], ['SO', false]]),
    pass('a'),
  ]

  it('ranks with shared ranks for ties and computes stats', () => {
    const r = computeResults(gameState(ps, moves))
    expect(r.gameId).toBe('g1')
    expect(r.startedAt).toBe(1000)
    expect(r.endedAt).toBe(2000)
    expect(r.players.map((p) => [p.playerId, p.finalScore, p.rank])).toEqual([
      ['a', 40, 1],
      ['b', 40, 1],
      ['c', 25, 3],
    ])
    expect(r.winnerIds).toEqual(['a', 'b'])

    const [a, b, c] = r.players
    expect(a).toMatchObject({
      name: 'A', baseScore: 40, adjustment: 0, turns: 3, plays: 2, bingos: 1,
      bestMove: { word: 'QUIXOTE', score: 30 }, avgPerTurn: 13.3,
    })
    expect(a!.playedMoves).toEqual([moves[0], moves[3]])
    // Tied best moves: the first one wins.
    expect(b).toMatchObject({ turns: 2, plays: 2, bingos: 0, bestMove: { word: 'FIRST', score: 20 }, avgPerTurn: 20 })
    // No main word: falls back to the first word.
    expect(c).toMatchObject({ turns: 2, plays: 1, bestMove: { word: 'CATS', score: 25 }, avgPerTurn: 12.5 })
  })

  it('applies end adjustments to final score and rank', () => {
    const r = computeResults(gameState(ps, moves, { endAdjustments: { a: -5, b: 5, c: 0 } }))
    expect(r.players.map((p) => [p.playerId, p.baseScore, p.adjustment, p.finalScore, p.rank])).toEqual([
      ['b', 40, 5, 45, 1],
      ['a', 40, -5, 35, 2],
      ['c', 25, 0, 25, 3],
    ])
    expect(r.winnerIds).toEqual(['b'])
  })

  it('handles a game with no moves (all tied, no best move) and falls back to now', () => {
    vi.spyOn(Date, 'now').mockReturnValue(5555)
    const r = computeResults(gameState(ps, [], { endedAt: null }))
    expect(r.endedAt).toBe(5555)
    expect(r.players.map((p) => p.rank)).toEqual([1, 1, 1])
    expect(r.winnerIds).toEqual(['a', 'b', 'c'])
    expect(r.players[0]).toMatchObject({ turns: 0, avgPerTurn: 0, bestMove: null, playedMoves: [] })
  })

  it('ranks 1,2,2 when the tie is below the top', () => {
    const r = computeResults(gameState(ps, [play('a', 'H8', 'across', 'AB', 9), play('b', 'H9', 'across', 'C', 3), play('c', 'H10', 'across', 'D', 3)]))
    expect(r.players.map((p) => p.rank)).toEqual([1, 2, 2])
  })
})
