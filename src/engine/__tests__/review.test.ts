// Independent reviewer checks (hand-computed positions, written separately from Task A tests).
import { describe, expect, it } from 'vitest'
import { buildBoard } from '../board'
import { resolvePlacement } from '../placement'
import { evaluatePlay } from '../scoring'
import type { Board, Direction } from '../types'
import { at, play } from './helpers'

function score(board: Board, start: string, dir: Direction, typed: string) {
  const r = resolvePlacement(board, at(start), dir, typed, 7)
  if (!r.ok) throw new Error(r.error)
  return evaluatePlay(board, r.tiles, dir)
}
const empty = () => buildBoard([])
const withCat = () => buildBoard([play('p1', 'H8', 'across', 'CAT')])

describe('reviewer: scoring', () => {
  it('QUIZ down ending on centre = 44', () => expect(score(empty(), 'H5', 'down', 'QUIZ').score).toBe(44))
  it('RETAINS bingo first move = 66', () => {
    const e = score(empty(), 'H8', 'across', 'RETAINS')
    expect(e.bingo).toBe(true)
    expect(e.score).toBe(66)
  })
  it('blank on centre: cAT = 4', () => expect(score(empty(), 'H8', 'across', 'cAT').score).toBe(4))
  it('COX down through existing C = 12', () => expect(score(withCat(), 'H8', 'down', 'COX').score).toBe(12))
  it('AX down onto DL = 17', () => expect(score(withCat(), 'I8', 'down', 'AX').score).toBe(17))
  it('OX parallel play, DL counted in both words = 38', () => {
    const e = score(withCat(), 'H9', 'across', 'OX')
    expect(e.score).toBe(38)
    expect(e.words.map((w) => [w.word, w.score]).sort()).toEqual([['AX', 17], ['CO', 4], ['OX', 17]])
    expect(e.words[0].main).toBe(true)
  })
  it('auto-extend: S at K8 forms CATS = 6', () => {
    const e = score(withCat(), 'K8', 'across', 'S')
    expect(e.words.map((w) => w.word)).toEqual(['CATS'])
    expect(e.score).toBe(6)
  })
  it('covered DW not recounted: CATS typed from H8 = 6', () => expect(score(withCat(), 'H8', 'across', 'CATS').score).toBe(6))
})

describe('reviewer: placement errors', () => {
  it('first move off centre', () => expect(resolvePlacement(empty(), at('A1'), 'across', 'CAT', 7).ok).toBe(false))
  it('single-letter first move', () => expect(resolvePlacement(empty(), at('H8'), 'across', 'A', 7).ok).toBe(false))
  it('disconnected', () => expect(resolvePlacement(withCat(), at('A1'), 'across', 'DOG', 7).ok).toBe(false))
  it('mismatch mentions square', () => {
    const r = resolvePlacement(withCat(), at('H8'), 'down', 'BOX', 7)
    expect(r.ok).toBe(false)
    if (!r.ok) expect(r.error).toContain('H8')
  })
  it('rack limit', () => expect(resolvePlacement(withCat(), at('K8'), 'across', 'SXXXX', 3).ok).toBe(false))
  it('off board', () => expect(resolvePlacement(withCat(), at('J8'), 'down', 'T' + 'A'.repeat(8), 7).ok).toBe(false))
})
