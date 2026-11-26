// OWNER: Task A
import type { Board, Direction, PlacedTile, ScoredWord } from './types'

export interface PlayEvaluation {
  words: ScoredWord[]
  /** True when exactly RACK_SIZE (7) new tiles were placed. */
  bingo: boolean
  /** Sum of word scores + BINGO_BONUS if bingo. */
  score: number
}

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
  void board; void word; void newTiles
  throw new Error('TODO')
}

/** findWords() + scoreWord() for each + bingo. */
export function evaluatePlay(board: Board, tiles: readonly PlacedTile[], dir: Direction): PlayEvaluation {
  void board; void tiles; void dir
  throw new Error('TODO')
}
