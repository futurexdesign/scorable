import { describe, expect, it } from 'vitest'
import {
  buildBoard,
  createEmptyBoard,
  getTile,
  inBounds,
  isBoardEmpty,
  perpendicular,
  sameCoord,
  step,
  withTiles,
} from '../board'
import { at, exchange, pass, play } from './helpers'

describe('createEmptyBoard', () => {
  it('is 15×15 with coordinates, premiums and no tiles', () => {
    const b = createEmptyBoard()
    expect(b).toHaveLength(15)
    b.forEach((cells, r) => {
      expect(cells).toHaveLength(15)
      cells.forEach((cell, c) => {
        expect(cell).toMatchObject({ row: r, col: c, tile: null, moveIndex: null })
      })
    })
    expect(b[7][7].premium).toBe('DW')
    expect(b[0][0].premium).toBe('TW')
    expect(b[5][5].premium).toBe('TL')
    expect(b[7][3].premium).toBe('DL')
    expect(b[7][8].premium).toBeNull()
  })

  it('returns independent boards', () => {
    const a = createEmptyBoard()
    a[0][0].tile = { letter: 'A', blank: false }
    expect(createEmptyBoard()[0][0].tile).toBeNull()
  })
})

describe('buildBoard', () => {
  it('applies plays in order, skipping pass/exchange, recording moveIndex', () => {
    const moves = [play('p1', 'H8', 'across', 'CAT'), pass('p2'), exchange('p1'), play('p2', 'J7', 'down', 'a.E')]
    const b = buildBoard(moves)
    expect(b[7][7].tile).toEqual({ letter: 'C', blank: false })
    expect(b[7][7].moveIndex).toBe(0)
    expect(b[6][9].tile).toEqual({ letter: 'A', blank: true })
    expect(b[6][9].moveIndex).toBe(3)
    expect(b[7][9].moveIndex).toBe(0) // existing T was skipped by '.'
    expect(b[8][9].tile?.letter).toBe('E')
    expect(b[0][0].tile).toBeNull()
  })

  it('returns an empty board for no moves', () => {
    expect(isBoardEmpty(buildBoard([]))).toBe(true)
  })

  it('does not mutate the moves', () => {
    const moves = [play('p1', 'H8', 'across', 'CAT')]
    const snapshot = JSON.stringify(moves)
    buildBoard(moves)
    expect(JSON.stringify(moves)).toBe(snapshot)
  })
})

describe('inBounds / getTile / isBoardEmpty', () => {
  it('inBounds', () => {
    expect(inBounds(0, 0)).toBe(true)
    expect(inBounds(14, 14)).toBe(true)
    expect(inBounds(-1, 0)).toBe(false)
    expect(inBounds(0, 15)).toBe(false)
    expect(inBounds(15, 0)).toBe(false)
  })

  it('getTile returns tile, null when empty or off-board', () => {
    const b = buildBoard([play('p1', 'H8', 'across', 'CAT')])
    expect(getTile(b, 7, 8)).toEqual({ letter: 'A', blank: false })
    expect(getTile(b, 0, 0)).toBeNull()
    expect(getTile(b, -1, 7)).toBeNull()
    expect(getTile(b, 7, 15)).toBeNull()
  })

  it('isBoardEmpty', () => {
    expect(isBoardEmpty(createEmptyBoard())).toBe(true)
    expect(isBoardEmpty(buildBoard([play('p1', 'H8', 'across', 'AT')]))).toBe(false)
  })
})

describe('withTiles', () => {
  it('places tiles on a copy without touching the original', () => {
    const b = createEmptyBoard()
    const next = withTiles(b, [{ ...at('H8'), letter: 'Q', blank: false }], 4)
    expect(next[7][7].tile).toEqual({ letter: 'Q', blank: false })
    expect(next[7][7].moveIndex).toBe(4)
    expect(next[7][7].premium).toBe('DW')
    expect(b[7][7].tile).toBeNull()
    expect(b[7][7].moveIndex).toBeNull()
  })
})

describe('coord helpers', () => {
  it('sameCoord', () => {
    expect(sameCoord(at('H8'), { row: 7, col: 7 })).toBe(true)
    expect(sameCoord(at('H8'), at('H9'))).toBe(false)
  })

  it('step and perpendicular', () => {
    expect(step(at('H8'), 'across')).toEqual(at('I8'))
    expect(step(at('H8'), 'down', 2)).toEqual(at('H10'))
    expect(step(at('H8'), 'across', -1)).toEqual(at('G8'))
    expect(perpendicular('across')).toBe('down')
    expect(perpendicular('down')).toBe('across')
  })
})
