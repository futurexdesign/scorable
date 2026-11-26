/**
 * Shared engine types. This file is a CONTRACT shared by all modules —
 * do not change it without coordinating.
 *
 * Coordinates are 0-based: row 0..14 (top to bottom), col 0..14 (left to right).
 * Human labels use the standard notation: column letter A–O + row number 1–15,
 * e.g. { row: 7, col: 7 } === "H8" (the centre square).
 */

export type Direction = 'across' | 'down'

export interface Coord {
  row: number
  col: number
}

export type Premium = 'TW' | 'DW' | 'TL' | 'DL'

/** A physical tile. `letter` is always uppercase A–Z (for a blank, the letter it represents). */
export interface Tile {
  letter: string
  blank: boolean
}

export interface PlacedTile extends Tile, Coord {}

export interface Cell extends Coord {
  premium: Premium | null
  tile: Tile | null
  /** Index into GameState.moves of the move that placed this tile, or null if empty. */
  moveIndex: number | null
}

/** board[row][col] */
export type Board = Cell[][]

/** A word formed by a play (main word or cross word). */
export interface FormedWord {
  /** Uppercase word text. */
  word: string
  /** Cells of the word in reading order. */
  cells: Coord[]
  /** True for the word along the play direction. */
  main: boolean
}

export interface ScoredWord extends FormedWord {
  score: number
}

/** A scored word plus its dictionary verdict, as stored in a committed move. */
export interface CheckedWord extends ScoredWord {
  /** Dictionary result; false words were accepted only via override. */
  valid: boolean
}

export interface Player {
  id: string
  name: string
}

interface MoveBase {
  playerId: string
  /** Epoch ms when the move was committed. */
  at: number
}

export interface PlayMove extends MoveBase {
  type: 'play'
  anchor: Coord
  dir: Direction
  /** Exactly what the user typed (lowercase = blank). */
  typed: string
  /** Only the NEWLY placed tiles. */
  tiles: PlacedTile[]
  words: CheckedWord[]
  /** Total points for the move, including bingo bonus. */
  score: number
  bingo: boolean
  /** True if any word failed the dictionary and the user overrode it. */
  overridden: boolean
}

export interface PassMove extends MoveBase {
  type: 'pass'
}

export interface ExchangeMove extends MoveBase {
  type: 'exchange'
}

export type Move = PlayMove | PassMove | ExchangeMove

export type GameStatus = 'playing' | 'ended'

export interface GameState {
  version: 1
  id: string
  startedAt: number
  endedAt: number | null
  /** In turn order. The current player is players[moves.length % players.length]. */
  players: Player[]
  moves: Move[]
  status: GameStatus
  /** Set when the game ends. Points added (+) or deducted (−) per player id. */
  endAdjustments: Record<string, number> | null
  /** Id of the player who went out (emptied their rack after the bag was empty), if any. */
  wentOutId: string | null
  /** Remaining rack letters entered at game end, per player id ('?' = blank). */
  remainingRacks: Record<string, string> | null
}

/** Tile bag / rack tracking derived from the move list. */
export interface BagState {
  /** Tiles left in the bag. */
  bag: number
  /** Tiles on each player's rack, by player id. */
  racks: Record<string, number>
}

/** Per-letter counts. Keys 'A'..'Z' plus '?' for blanks. */
export type LetterCounts = Record<string, number>

export interface BestMove {
  /** The main word of the move (or the longest word for single-tile plays). */
  word: string
  score: number
}

export interface PlayerResult {
  playerId: string
  name: string
  /** Sum of move scores. */
  baseScore: number
  /** End-game rack adjustment (0 if none). */
  adjustment: number
  finalScore: number
  /** 1-based; tied players share a rank. */
  rank: number
  /** Turns taken (plays + passes + exchanges). */
  turns: number
  plays: number
  bingos: number
  bestMove: BestMove | null
  /** baseScore / turns, 0 if no turns. */
  avgPerTurn: number
  /** Every play by this player, in order. */
  playedMoves: PlayMove[]
}

export interface GameResult {
  gameId: string
  startedAt: number
  endedAt: number
  /** Sorted by rank (best first). */
  players: PlayerResult[]
  /** Player ids with rank 1. */
  winnerIds: string[]
}
