// OWNER: Task F
import { defineStore } from 'pinia'
import type {
  BagState, Board, CheckedWord, Coord, Direction, GameResult, GameState, LetterCounts,
  PlacedTile, Player, PlayMove,
} from '../engine/types'

export const CURRENT_GAME_KEY = 'scorable.currentGame.v1'

export type DictionaryStatus = 'idle' | 'loading' | 'ready' | 'error'

/** Result of previewing a play without committing it. */
export type PlayPreview =
  | {
      ok: true
      tiles: PlacedTile[]
      /** Scored words with dictionary verdicts (valid=false for every word if the dictionary is not ready). */
      words: CheckedWord[]
      score: number
      bingo: boolean
      /** Uppercase words that failed the dictionary. If the dictionary is not 'ready', this lists ALL words. */
      invalidWords: string[]
    }
  | { ok: false; error: string }

export type CommitResult =
  | { ok: true; move: PlayMove }
  /** needsOverride: the play is legal but has invalid words — call again with override: true. */
  | { ok: false; error: string; needsOverride?: boolean; invalidWords?: string[] }

/**
 * Game store. All derived data is computed from `game.moves` (never stored), so undo = pop.
 *
 * State:
 *   game: GameState | null          — null when no game has been started
 *   dictionaryStatus: DictionaryStatus
 *
 * Getters (all safe when game is null: return empty/neutral values):
 *   board: Board                     — buildBoard(moves)
 *   players: Player[]
 *   currentPlayer: Player | null     — players[moves.length % n] while playing; null otherwise
 *   scores: Record<id, number>       — computeScores(game)
 *   bag: BagState                    — computeBagState
 *   unseen: LetterCounts
 *   lastPlay: PlayMove | null        — most recent move of type 'play'
 *   lastPlayIndex: number | null     — its index in moves (board cells compare moveIndex to this)
 *   bagEmpty: boolean                — playing && bag.bag === 0  ("final round" indicator)
 *   scorelessStreak: number
 *   canExchange: boolean             — playing && bag.bag >= MIN_BAG_FOR_EXCHANGE
 *   isPlaying: boolean
 *   result: GameResult | null        — computeResults(game) once ended
 *   pendingEnd: { reason: 'wentOut', playerId: string } | { reason: 'scoreless' } | null
 *       — set by the store after a move when hasGoneOut(prev mover) or streak >= SCORELESS_TURN_LIMIT;
 *         the UI shows a confirm and then calls endGame(...) or dismissPendingEnd().
 *
 * Actions:
 *   loadDictionary(): Promise<void>  — idempotent; sets dictionaryStatus
 *   newGame(names: string[]): void   — trims names, assigns ids, status 'playing'; replaces any game
 *   previewPlay(anchor: Coord, dir: Direction, typed: string): PlayPreview
 *       — resolvePlacement (maxTiles = current player's rack) → checkTileAvailability → evaluatePlay →
 *         error if no words formed → dictionary check.
 *   commitPlay(anchor, dir, typed, opts?: { override?: boolean }): CommitResult
 *   pass(): void
 *   exchange(): boolean              — false (no-op) if !canExchange
 *   undo(): void                     — pops last move; if game had ended, reopens it (clears end fields)
 *   endGame(remainingRacks: Record<id,string> | null, wentOutId: string | null): string | null
 *       — validates (validateRemainingRacks) unless remainingRacks is null; returns error or null;
 *         sets endAdjustments/wentOutId/remainingRacks/endedAt/status 'ended'; records stats via
 *         useStatsStore().recordGame(result).
 *   dismissPendingEnd(): void
 *   clearGame(): void                — game = null, remove storage key
 *
 * Persistence: game is saved to CURRENT_GAME_KEY on every change ($subscribe / watch deep) and
 * restored on store creation. Data with a different `version` or that fails a basic shape check
 * is discarded (and `restoreError` set to a message so the UI can tell the user).
 */
export const useGameStore = defineStore('game', () => {
  throw new Error('TODO')
  // eslint-disable-next-line no-unreachable
  return {} as {
    game: GameState | null
    dictionaryStatus: DictionaryStatus
    restoreError: string | null
    board: Board
    players: Player[]
    currentPlayer: Player | null
    scores: Record<string, number>
    bag: BagState
    unseen: LetterCounts
    lastPlay: PlayMove | null
    lastPlayIndex: number | null
    bagEmpty: boolean
    scorelessStreak: number
    canExchange: boolean
    isPlaying: boolean
    result: GameResult | null
    pendingEnd: { reason: 'wentOut'; playerId: string } | { reason: 'scoreless' } | null
    loadDictionary: () => Promise<void>
    newGame: (names: string[]) => void
    previewPlay: (anchor: Coord, dir: Direction, typed: string) => PlayPreview
    commitPlay: (anchor: Coord, dir: Direction, typed: string, opts?: { override?: boolean }) => CommitResult
    pass: () => void
    exchange: () => boolean
    undo: () => void
    endGame: (remainingRacks: Record<string, string> | null, wentOutId: string | null) => string | null
    dismissPendingEnd: () => void
    clearGame: () => void
  }
})
