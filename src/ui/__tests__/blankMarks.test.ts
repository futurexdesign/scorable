import { describe, expect, it } from 'vitest'
import { buildBoard } from '../../engine/board'
import { at, play } from '../../engine/__tests__/helpers'
import { composeTyped, normalizeLetters, pruneBlanks, tileRow } from '../blankMarks'

const empty = buildBoard([])
const withCat = buildBoard([play('p1', 'H8', 'across', 'CAT')])

describe('normalizeLetters', () => {
  it('uppercases letters', () => expect(normalizeLetters('caTs')).toBe('CATS'))
  it('keeps non-letters so the engine can report them', () => expect(normalizeLetters('c a1')).toBe('C A1'))
  it('drops trailing whitespace (e.g. from a keyboard suggestion)', () => expect(normalizeLetters('cats ')).toBe('CATS'))
})

describe('composeTyped', () => {
  it('lowercases only the marked positions', () => expect(composeTyped('CATS', new Set([1]))).toBe('CaTS'))
  it('leaves everything uppercase with no marks', () => expect(composeTyped('CATS', new Set())).toBe('CATS'))
  it('never turns lowercase input into blanks', () => expect(composeTyped('cats', new Set())).toBe('CATS'))
})

describe('pruneBlanks', () => {
  it('drops marks past the end and on existing tiles', () => {
    expect(pruneBlanks(new Set([0, 2, 5]), 3, new Set([0]))).toEqual(new Set([2]))
  })
})

describe('tileRow', () => {
  it('marks letters already on the board as existing and never blank', () => {
    const row = tileRow(withCat, at('H8'), 'down', 'COX', new Set([0, 2]))
    expect(row[0]).toEqual({ index: 0, letter: 'C', existing: true, blank: false, value: 3 })
    expect(row[2]).toEqual({ index: 2, letter: 'X', existing: false, blank: true, value: 0 })
  })
  it('treats every slot on an empty board as new', () => {
    const row = tileRow(empty, at('H8'), 'across', 'QUIZ', new Set())
    expect(row.every((s) => !s.existing)).toBe(true)
    expect(row[0]!.value).toBe(10)
  })
  it('treats off-board positions as not markable', () => {
    const row = tileRow(empty, at('O8'), 'across', 'AB', new Set([1]))
    expect(row[1]).toMatchObject({ existing: true, blank: false })
  })
})
