import { describe, expect, it } from 'vitest'
import { buildBoard, createEmptyBoard } from '../board'
import type { Board, Direction, PlacedTile } from '../types'
import { findWords } from '../words'
import { at, play } from './helpers'

/** New tiles laid out like helpers.play(): '.' skips an existing square. */
function tiles(start: string, dir: Direction, pattern: string): PlacedTile[] {
  return play('x', start, dir, pattern).tiles
}

const labels = (cells: { row: number; col: number }[]) =>
  cells.map(({ row, col }) => `${String.fromCharCode(65 + col)}${row + 1}`)

const summary = (board: Board, t: PlacedTile[], dir: Direction) =>
  findWords(board, t, dir).map((w) => ({ word: w.word, main: w.main, cells: labels(w.cells).join(' ') }))

const withCat = buildBoard([play('p1', 'H8', 'across', 'CAT')])

describe('findWords', () => {
  it('first move: main word only', () => {
    expect(findWords(createEmptyBoard(), tiles('H8', 'across', 'CAT'), 'across')).toEqual([
      { word: 'CAT', cells: [at('H8'), at('I8'), at('J8')], main: true },
    ])
  })

  it('down main word cells are top to bottom', () => {
    expect(summary(createEmptyBoard(), tiles('H6', 'down', 'DOG'), 'down')).toEqual([
      { word: 'DOG', main: true, cells: 'H6 H7 H8' },
    ])
  })

  it('returns nothing for no tiles', () => {
    expect(findWords(withCat, [], 'across')).toEqual([])
  })

  it('auto-extends the main word over existing tiles before the anchor (CAT + S)', () => {
    expect(summary(withCat, tiles('K8', 'across', 'S'), 'across')).toEqual([
      { word: 'CATS', main: true, cells: 'H8 I8 J8 K8' },
    ])
  })

  it('auto-extends over existing tiles after the typed end (prefix)', () => {
    const board = buildBoard([play('p1', 'H8', 'across', 'AT')])
    expect(summary(board, tiles('F8', 'across', 'TH'), 'across')).toEqual([
      { word: 'THAT', main: true, cells: 'F8 G8 H8 I8' },
    ])
  })

  it('extends on both sides and through existing tiles in the middle', () => {
    // existing CAT; typed "BAT" down from I7 places B@I7 and T@I9 -> BAT.
    expect(summary(withCat, tiles('I7', 'down', 'B.T'), 'down')).toEqual([
      { word: 'BAT', main: true, cells: 'I7 I8 I9' },
    ])
    // Existing tiles on both ends: C_T with gap at I8 filled.
    const gap = buildBoard([play('p1', 'H8', 'across', 'C.T')])
    expect(summary(gap, tiles('I8', 'across', 'A'), 'across')).toEqual([
      { word: 'CAT', main: true, cells: 'H8 I8 J8' },
    ])
  })

  it('parallel play forms several 2-letter cross words, in reading order', () => {
    expect(summary(withCat, tiles('H9', 'across', 'ATE'), 'across')).toEqual([
      { word: 'ATE', main: true, cells: 'H9 I9 J9' },
      { word: 'CA', main: false, cells: 'H8 H9' },
      { word: 'AT', main: false, cells: 'I8 I9' },
      { word: 'TE', main: false, cells: 'J8 J9' },
    ])
  })

  it('cross words only for new tiles that touch something', () => {
    // "TOAD" across row 9 from G9: G9 has nothing above, H9..J9 under CAT, K9 nothing.
    expect(summary(withCat, tiles('G9', 'across', 'TOAD'), 'across').map((w) => w.word)).toEqual([
      'TOAD',
      'CO',
      'AA',
      'TD',
    ])
  })

  it('a single tile forming words in both directions', () => {
    const board = buildBoard([play('p1', 'H8', 'across', 'CAT'), play('p2', 'J7', 'down', 'A.E')])
    expect(summary(board, tiles('I9', 'across', 'S'), 'across')).toEqual([
      { word: 'SE', main: true, cells: 'I9 J9' },
      { word: 'AS', main: false, cells: 'I8 I9' },
    ])
    expect(summary(board, tiles('I9', 'down', 'S'), 'down')).toEqual([
      { word: 'AS', main: true, cells: 'I8 I9' },
      { word: 'SE', main: false, cells: 'I9 J9' },
    ])
  })

  it('a single tile whose only word is perpendicular to dir yields only a cross word', () => {
    expect(summary(withCat, tiles('K8', 'down', 'S'), 'down')).toEqual([
      { word: 'CATS', main: false, cells: 'H8 I8 J8 K8' },
    ])
  })

  it('works at the board edges', () => {
    const board = buildBoard([play('p1', 'L8', 'across', 'CAT')])
    expect(summary(board, tiles('O8', 'across', 'S'), 'across')).toEqual([
      { word: 'CATS', main: true, cells: 'L8 M8 N8 O8' },
    ])
  })

  it('uses blank letters as the letter they represent', () => {
    expect(findWords(withCat, tiles('K8', 'across', 's'), 'across')[0].word).toBe('CATS')
  })
})
