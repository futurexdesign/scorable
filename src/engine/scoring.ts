// OWNER: Task A
import { getTile } from './board'
import { BINGO_BONUS, RACK_SIZE, letterValue } from './constants'
import type { Board, Direction, PlacedTile, ScoredWord } from './types'
import { findWords } from './words'

export interface PlayEvaluation {
  words: ScoredWord[]
  /** True when exactly RACK_SIZE (7) new tiles were placed. */
  bingo: boolean
  /** Sum of word scores + BINGO_BONUS if bingo. */
  score: number
}

const LETTER_MULT: Record<string, number> = { DL: 2, TL: 3 }
const WORD_MULT: Record<string, number> = { DW: 2, TW: 3 }

/**
 * Score one word. `board` is the board BEFORE the move; `newTiles` are the tiles
 * being placed this move. Letter values come from letterValue() (blanks = 0).
 * Premiums (TL/DL letter multipliers, DW/TW word multipliers) apply ONLY on cells
 * covered by a new tile. Word multipliers multiply together (e.g. two DW = ×4).
 */
export function scoreWord(
  board: Board,
  word: { cells: readonly { row: number; col: number }[] },
  newTiles: readonly PlacedTile[],
): number {
  let sum = 0
  let wordMult = 1
  for (const { row, col } of word.cells) {
    const placed = newTiles.find((t) => t.row === row && t.col === col)
    const tile = placed ?? getTile(board, row, col)
    if (!tile) continue
    const premium = placed ? board[row][col].premium : null
    sum += letterValue(tile.letter, tile.blank) * (premium ? (LETTER_MULT[premium] ?? 1) : 1)
    wordMult *= premium ? (WORD_MULT[premium] ?? 1) : 1
  }
  return sum * wordMult
}

/** findWords() + scoreWord() for each + bingo. */
export function evaluatePlay(board: Board, tiles: readonly PlacedTile[], dir: Direction): PlayEvaluation {
  const words = findWords(board, tiles, dir).map((w) => ({ ...w, score: scoreWord(board, w, tiles) }))
  const bingo = tiles.length === RACK_SIZE
  const score = words.reduce((n, w) => n + w.score, 0) + (bingo ? BINGO_BONUS : 0)
  return { words, bingo, score }
}
