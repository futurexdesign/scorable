import { describe, expect, it } from 'vitest'
import { buildBoard, createEmptyBoard } from '../board'
import { evaluatePlay, scoreWord } from '../scoring'
import type { Board, Direction, PlacedTile } from '../types'
import { at, play } from './helpers'

function tiles(start: string, dir: Direction, pattern: string): PlacedTile[] {
  return play('x', start, dir, pattern).tiles
}

/** Evaluate and return { score, words: [[word, score], ...] }. */
function evalPlay(board: Board, start: string, dir: Direction, pattern: string) {
  const e = evaluatePlay(board, tiles(start, dir, pattern), dir)
  return { score: e.score, bingo: e.bingo, words: e.words.map((w) => [w.word, w.score]) }
}

const empty = createEmptyBoard()
const withCat = buildBoard([play('p1', 'H8', 'across', 'CAT')]) // H8 is DW (already used)

describe('scoring: first move', () => {
  it('CAT across from H8: (3+1+1) × DW = 10', () => {
    expect(evalPlay(empty, 'H8', 'across', 'CAT')).toEqual({ score: 10, bingo: false, words: [['CAT', 10]] })
  })

  it('a 7-tile first move gets the bingo bonus: RETAINS H8–N8', () => {
    // 7 × 1, I on L8 (DL) +1 = 8; × DW = 16; + 50 = 66
    expect(evalPlay(empty, 'H8', 'across', 'RETAINS')).toEqual({
      score: 66,
      bingo: true,
      words: [['RETAINS', 16]],
    })
  })

  it('a 6-tile play is not a bingo', () => {
    expect(evalPlay(empty, 'H8', 'across', 'RETAIN').bingo).toBe(false)
  })
})

describe('scoring: premiums only on new tiles', () => {
  it('CAT + S = CATS scores 6 (H8 DW not counted again)', () => {
    expect(evalPlay(withCat, 'K8', 'across', 'S')).toEqual({ score: 6, bingo: false, words: [['CATS', 6]] })
  })

  it('prefix ending next to an existing word: TH + AT = THAT = 7', () => {
    const board = buildBoard([play('p1', 'H8', 'across', 'AT')])
    // T1 + H4 + A1 + T1, F8/G8 have no premium
    expect(evalPlay(board, 'F8', 'across', 'TH')).toEqual({ score: 7, bingo: false, words: [['THAT', 7]] })
  })

  it('single tile whose only word is perpendicular to dir', () => {
    expect(evalPlay(withCat, 'K8', 'down', 'S')).toEqual({ score: 6, bingo: false, words: [['CATS', 6]] })
  })
})

describe('scoring: cross words', () => {
  it('parallel play forming several 2-letter words', () => {
    // ATE on H9–J9; I9 is DL.
    // ATE = 1 + 1×2 + 1 = 4; CA = 3+1 = 4; AT = 1 + 1×2 = 3; TE = 1+1 = 2 → 13
    expect(evalPlay(withCat, 'H9', 'across', 'ATE')).toEqual({
      score: 13,
      bingo: false,
      words: [
        ['ATE', 4],
        ['CA', 4],
        ['AT', 3],
        ['TE', 2],
      ],
    })
  })

  it('single tile forming words in both directions, DL counted in both', () => {
    const board = buildBoard([play('p1', 'H8', 'across', 'CAT'), play('p2', 'J7', 'down', 'A.E')])
    // S on I9 (DL): SE = 2 + 1 = 3; AS = 1 + 2 = 3
    expect(evalPlay(board, 'I9', 'across', 'S')).toEqual({
      score: 6,
      bingo: false,
      words: [
        ['SE', 3],
        ['AS', 3],
      ],
    })
  })

  it('TL under a tile shared by main and cross word counts in both', () => {
    // Board: CAT (H8–J8), A on K9, I on K10.
    const board = buildBoard([play('p1', 'H8', 'across', 'CAT'), play('p2', 'K9', 'down', 'AI')])
    // TOX down from J8: O on J9 (none), X on J10 (TL).
    // TOX = 1 + 1 + 8×3 = 26; OA = 1 + 1 = 2; XI = 24 + 1 = 25 → 53
    expect(evalPlay(board, 'J8', 'down', '.OX')).toEqual({
      score: 53,
      bingo: false,
      words: [
        ['TOX', 26],
        ['OA', 2],
        ['XI', 25],
      ],
    })
  })
})

describe('scoring: word multipliers', () => {
  it('two DW in one word multiply to ×4', () => {
    // Existing ELATE on F5–J5; RELATED from E5 adds R on E5 (DW) and D on K5 (DW).
    const board = buildBoard([play('p1', 'F5', 'across', 'ELATE')])
    // R1 E1 L1 A1 T1 E1 D2 = 8 × 4 = 32
    expect(evalPlay(board, 'E5', 'across', 'R.....D')).toEqual({
      score: 32,
      bingo: false,
      words: [['RELATED', 32]],
    })
  })

  it('TW triples the word', () => {
    // CAT on L8–N8 (L8 DL already used); S on O8 (TW): (3+1+1+1) × 3 = 18
    const board = buildBoard([play('p1', 'L8', 'across', 'CAT')])
    expect(evalPlay(board, 'O8', 'across', 'S')).toEqual({ score: 18, bingo: false, words: [['CATS', 18]] })
  })

  it('two TW in one word multiply to ×9', () => {
    // Row 1: A1 TW, D1 DL, H1 TW. Existing BSOLUT on B1–G1 (D1 DL already used).
    const board = buildBoard([play('p1', 'B1', 'across', 'BSOLUT')])
    // A on A1 (TW), E on H1 (TW): A1 B3 S1 O1 L1 U1 T1 E1 = 10 × 9 = 90
    expect(evalPlay(board, 'A1', 'across', 'A......E')).toEqual({
      score: 90,
      bingo: false,
      words: [['ABSOLUTE', 90]],
    })
  })
})

describe('scoring: blanks', () => {
  it('blank scores 0 but the word multiplier still applies', () => {
    // cAT from H8: 0 + 1 + 1 = 2 × DW = 4
    expect(evalPlay(empty, 'H8', 'across', 'cAT')).toEqual({ score: 4, bingo: false, words: [['CAT', 4]] })
  })

  it('blank on a letter premium scores 0', () => {
    // A on I8 existing, blank s on I9 (DL): AS = 1 + 0 = 1
    expect(evalPlay(withCat, 'I8', 'down', '.s')).toEqual({ score: 1, bingo: false, words: [['AS', 1]] })
  })

  it('blank on TL shared by main and cross word scores 0 in both', () => {
    const board = buildBoard([play('p1', 'H8', 'across', 'CAT'), play('p2', 'K9', 'down', 'AI')])
    // TOx: 1 + 1 + 0 = 2; OA = 2; xI = 0 + 1 = 1 → 5
    expect(evalPlay(board, 'J8', 'down', '.Ox').score).toBe(5)
  })

  it('existing blank on board scores 0 in later words', () => {
    const board = buildBoard([play('p1', 'H8', 'across', 'cAT')])
    expect(evalPlay(board, 'K8', 'across', 'S').score).toBe(3)
  })

  it('a 7-tile play with blanks still gets the bingo bonus', () => {
    // RETAINs: S blank on N8 → 6 + 1 (I on L8 DL) = 7 × 2 = 14 + 50 = 64
    expect(evalPlay(empty, 'H8', 'across', 'RETAINs').score).toBe(64)
  })
})

describe('scoreWord', () => {
  it('scores arbitrary cells against new tiles', () => {
    const newTiles = tiles('K8', 'across', 'S')
    expect(scoreWord(withCat, { cells: [at('H8'), at('I8'), at('J8'), at('K8')] }, newTiles)).toBe(6)
  })

  it('scores a word with no new tiles at face value', () => {
    expect(scoreWord(withCat, { cells: [at('H8'), at('I8'), at('J8')] }, [])).toBe(5)
  })
})
