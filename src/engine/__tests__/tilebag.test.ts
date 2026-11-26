import { describe, expect, it } from 'vitest'
import { TILE_SET } from '../constants'
import { boardLetterCounts, checkTileAvailability, computeBagState, unseenCounts } from '../tilebag'
import type { Move, Tile } from '../types'
import { exchange, pass, play, players } from './helpers'

/** A play of n tiles (letters irrelevant for bag tracking). */
const playN = (id: string, n: number) => play(id, 'A1', 'across', 'E'.repeat(n))
const t = (letter: string, blank = false): Tile => ({ letter, blank })

const HINT = ' If a blank was used, tap the tile to mark it as a blank.'

describe('boardLetterCounts / unseenCounts', () => {
  it('has all 27 keys at zero / full counts for an empty board', () => {
    const board = boardLetterCounts([])
    expect(Object.keys(board)).toHaveLength(27)
    expect(Object.values(board).every((n) => n === 0)).toBe(true)
    const unseen = unseenCounts([])
    for (const [k, { count }] of Object.entries(TILE_SET)) expect(unseen[k]).toBe(count)
  })

  it('counts blanks under ? and ignores passes/exchanges', () => {
    const moves: Move[] = [play('a', 'H8', 'across', 'CAT'), pass('b'), play('a', 'H7', 'down', 'c.T'), exchange('b')]
    const board = boardLetterCounts(moves)
    expect(board.C).toBe(1)
    expect(board.A).toBe(1) // the '.' skips the existing C, so no second C is counted
    expect(board.T).toBe(2)
    expect(board['?']).toBe(1)
    const unseen = unseenCounts(moves)
    expect(unseen.C).toBe(1)
    expect(unseen.T).toBe(4)
    expect(unseen['?']).toBe(1)
    expect(unseen.A).toBe(8)
  })
})

describe('computeBagState', () => {
  it.each([
    [2, 86],
    [3, 79],
    [4, 72],
  ])('starts with full racks; %i players -> bag %i', (n, bag) => {
    const ps = players(...['a', 'b', 'c', 'd'].slice(0, n))
    const state = computeBagState(ps, [])
    expect(state.bag).toBe(bag)
    for (const p of ps) expect(state.racks[p.id]).toBe(7)
  })

  it('draws replace played tiles and shrink the bag', () => {
    const state = computeBagState(players('a', 'b'), [playN('a', 3), playN('b', 7)])
    expect(state).toEqual({ bag: 76, racks: { a: 7, b: 7 } })
  })

  it('passes and exchanges change nothing', () => {
    const state = computeBagState(players('a', 'b'), [pass('a'), exchange('b'), pass('a')])
    expect(state).toEqual({ bag: 86, racks: { a: 7, b: 7 } })
  })

  it('handles the partial draw that empties the bag, then shrinking racks', () => {
    const ps = players('a', 'b')
    const moves: Move[] = []
    for (let i = 0; i < 11; i++) moves.push(playN(i % 2 ? 'b' : 'a', 7)) // 77 drawn -> bag 9
    moves.push(playN('b', 6)) // bag 3
    expect(computeBagState(ps, moves)).toEqual({ bag: 3, racks: { a: 7, b: 7 } })

    moves.push(playN('a', 5)) // a: 7 - 5 + 3 = 5, bag 0
    expect(computeBagState(ps, moves)).toEqual({ bag: 0, racks: { a: 5, b: 7 } })

    moves.push(playN('b', 4)) // no draw
    expect(computeBagState(ps, moves)).toEqual({ bag: 0, racks: { a: 5, b: 3 } })

    moves.push(playN('a', 5))
    expect(computeBagState(ps, moves)).toEqual({ bag: 0, racks: { a: 0, b: 3 } })
  })
})

describe('checkTileAvailability', () => {
  const xOnBoard: Move[] = [play('a', 'H8', 'across', 'AX')]

  it('accepts tiles that are available', () => {
    expect(checkTileAvailability([], [t('Q'), t('U'), t('I')])).toBeNull()
    expect(checkTileAvailability(xOnBoard, [t('A'), t('X', true)])).toBeNull()
  })

  it('rejects a single-copy letter already on the board, with the blank hint', () => {
    expect(checkTileAvailability(xOnBoard, [t('X')])).toBe(
      "The set has only 1 X tile, and it's already on the board." + HINT,
    )
  })

  it('omits the hint when both blanks are on the board', () => {
    const moves = [...xOnBoard, play('b', 'G7', 'down', 'ab')]
    expect(checkTileAvailability(moves, [t('X')])).toBe("The set has only 1 X tile, and it's already on the board.")
  })

  it('omits the hint when the move itself uses the last unseen blank', () => {
    const moves = [...xOnBoard, play('b', 'G7', 'down', 'a')]
    expect(checkTileAvailability(moves, [t('X'), t('E', true)])).toBe(
      "The set has only 1 X tile, and it's already on the board.",
    )
  })

  it('counts new tiles cumulatively (two Zs in one move)', () => {
    expect(checkTileAvailability([], [t('Z'), t('A'), t('Z')])).toBe(
      'This play uses 2 Z tiles, but the set has only 1.' + HINT,
    )
  })

  it('reports partial availability when some copies are on the board', () => {
    const moves = [play('a', 'H8', 'across', 'HA')]
    expect(checkTileAvailability(moves, [t('H'), t('H')])).toBe(
      "This play uses 2 H tiles, but only 1 of the set's 2 is not already on the board." + HINT,
    )
  })

  it('handles two-copy and many-copy letters fully on the board', () => {
    expect(checkTileAvailability([play('a', 'H8', 'across', 'HH')], [t('H')])).toBe(
      'The set has only 2 H tiles and both are already on the board.' + HINT,
    )
    expect(checkTileAvailability([play('a', 'H8', 'across', 'DDDD')], [t('D')])).toBe(
      'The set has only 4 D tiles and all 4 are already on the board.' + HINT,
    )
  })

  it('rejects blanks once both are on the board, without a hint', () => {
    const moves = [play('a', 'H8', 'across', 'aB'), play('b', 'G9', 'across', 'e')]
    expect(checkTileAvailability(moves, [t('S', true)])).toBe(
      'The set has only 2 blank tiles and both are already on the board.',
    )
    expect(checkTileAvailability([], [t('A', true), t('B', true), t('C', true)])).toBe(
      'This play uses 3 blank tiles, but the set has only 2.',
    )
  })
})
