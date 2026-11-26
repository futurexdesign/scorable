import { describe, expect, it } from 'vitest'
import { buildBoard, createEmptyBoard } from '../board'
import { resolvePlacement } from '../placement'
import { at, play } from './helpers'

const empty = createEmptyBoard()
const withCat = buildBoard([play('p1', 'H8', 'across', 'CAT')]) // H8 C, I8 A, J8 T

function errorOf(result: ReturnType<typeof resolvePlacement>): string | undefined {
  return result.ok ? undefined : result.error
}

describe('resolvePlacement: first move', () => {
  it('places CAT across from H8', () => {
    expect(resolvePlacement(empty, at('H8'), 'across', 'CAT', 7)).toEqual({
      ok: true,
      tiles: [
        { ...at('H8'), letter: 'C', blank: false },
        { ...at('I8'), letter: 'A', blank: false },
        { ...at('J8'), letter: 'T', blank: false },
      ],
    })
  })

  it('places down words and accepts a word ending on H8', () => {
    const r = resolvePlacement(empty, at('H6'), 'down', 'CAT', 7)
    expect(r.ok && r.tiles.map((t) => [t.row, t.col])).toEqual([[5, 7], [6, 7], [7, 7]])
  })

  it('lowercase letters become blanks stored uppercase', () => {
    const r = resolvePlacement(empty, at('G8'), 'across', 'cAt', 7)
    expect(r.ok && r.tiles.map((t) => [t.letter, t.blank])).toEqual([
      ['C', true],
      ['A', false],
      ['T', true],
    ])
  })

  it('must cover the centre square', () => {
    expect(errorOf(resolvePlacement(empty, at('A1'), 'across', 'CAT', 7))).toBe(
      'The first word must cover the centre square (H8)',
    )
    expect(errorOf(resolvePlacement(empty, at('I8'), 'across', 'CAT', 7))).toBe(
      'The first word must cover the centre square (H8)',
    )
  })

  it('must be at least 2 letters', () => {
    expect(errorOf(resolvePlacement(empty, at('H8'), 'across', 'A', 7))).toBe(
      'The first word must be at least 2 letters long',
    )
  })
})

describe('resolvePlacement: input errors', () => {
  it('rejects empty input', () => {
    expect(errorOf(resolvePlacement(empty, at('H8'), 'across', '', 7))).toBe('Type a word to play')
  })

  it.each(['C4T', 'CA T', 'CAT!', 'CAÉ', 'CA?'])('rejects non-letters: %s', (typed) => {
    expect(errorOf(resolvePlacement(empty, at('H8'), 'across', typed, 7))).toBe(
      'The word can only contain letters A–Z',
    )
  })

  it('rejects words that run off the board', () => {
    expect(resolvePlacement(withCat, at('L8'), 'across', 'DOGS', 7).ok).toBe(false) // disconnected, but in bounds
    expect(errorOf(resolvePlacement(withCat, at('L8'), 'across', 'DOGSS', 7))).toBe('The word runs off the board')
    expect(errorOf(resolvePlacement(withCat, at('J13'), 'down', 'TOES', 7))).toBe('The word runs off the board')
  })

  it('rejects an anchor off the board', () => {
    expect(errorOf(resolvePlacement(empty, { row: 15, col: 0 }, 'across', 'AT', 7))).toBe(
      'The starting square is off the board',
    )
  })

  it('rejects more tiles than the rack holds', () => {
    expect(errorOf(resolvePlacement(empty, at('H8'), 'across', 'RETAINS', 5))).toBe(
      'You only have 5 tiles on your rack',
    )
    expect(errorOf(resolvePlacement(empty, at('H8'), 'across', 'AT', 1))).toBe('You only have 1 tile on your rack')
  })

  it('counts only new tiles against the rack', () => {
    // CATS through existing CAT places just S.
    expect(resolvePlacement(withCat, at('H8'), 'across', 'CATS', 1).ok).toBe(true)
  })
})

describe('resolvePlacement: existing tiles', () => {
  it('matches existing letters case-insensitively and places only new tiles', () => {
    expect(resolvePlacement(withCat, at('H8'), 'across', 'cats', 7)).toEqual({
      ok: true,
      tiles: [{ ...at('K8'), letter: 'S', blank: true }],
    })
  })

  it('passes through an existing letter in the middle', () => {
    const r = resolvePlacement(withCat, at('I7'), 'down', 'BAT', 7)
    expect(r.ok && r.tiles).toEqual([
      { ...at('I7'), letter: 'B', blank: false },
      { ...at('I9'), letter: 'T', blank: false },
    ])
  })

  it('reports a mismatched letter with its square', () => {
    expect(errorOf(resolvePlacement(withCat, at('H8'), 'across', 'CUT', 7))).toBe('Square I8 already has A, not U')
    expect(errorOf(resolvePlacement(withCat, at('J7'), 'down', 'arm', 7))).toBe('Square J8 already has T, not R')
  })

  it('rejects a word that places no new tiles', () => {
    expect(errorOf(resolvePlacement(withCat, at('H8'), 'across', 'CAT', 7))).toBe(
      'The word must place at least one new tile',
    )
    expect(errorOf(resolvePlacement(withCat, at('I8'), 'across', 'AT', 7))).toBe(
      'The word must place at least one new tile',
    )
  })
})

describe('resolvePlacement: connectivity on later moves', () => {
  it('rejects a disconnected word', () => {
    expect(errorOf(resolvePlacement(withCat, at('A1'), 'across', 'DOG', 7))).toBe(
      'The word must connect to tiles already on the board',
    )
    // Diagonal contact is not a connection.
    expect(errorOf(resolvePlacement(withCat, at('K9'), 'across', 'DO', 7))).toBe(
      'The word must connect to tiles already on the board',
    )
  })

  it('does not require covering the centre after the first move', () => {
    expect(resolvePlacement(withCat, at('K8'), 'across', 'S', 7).ok).toBe(true)
  })

  it('accepts a single tile adjacent to the board', () => {
    expect(resolvePlacement(withCat, at('K8'), 'down', 'S', 7)).toEqual({
      ok: true,
      tiles: [{ ...at('K8'), letter: 'S', blank: false }],
    })
  })

  it('accepts a parallel play touching existing tiles', () => {
    const r = resolvePlacement(withCat, at('H9'), 'across', 'ATE', 7)
    expect(r.ok && r.tiles).toHaveLength(3)
  })

  it('accepts a prefix ending next to an existing word', () => {
    const ok = resolvePlacement(withCat, at('F8'), 'across', 'SO', 7)
    expect(ok.ok && ok.tiles).toEqual([
      { ...at('F8'), letter: 'S', blank: false },
      { ...at('G8'), letter: 'O', blank: false },
    ])
  })

  it('accepts a word passing through an existing tile', () => {
    expect(resolvePlacement(withCat, at('J6'), 'down', 'ANTE', 7).ok).toBe(true)
  })
})
