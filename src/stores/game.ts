// OWNER: Task F
import { defineStore } from 'pinia'
import { computed, ref, watch } from 'vue'
import type {
  BagState, Board, CheckedWord, Coord, Direction, GameResult, GameState, LetterCounts, Move,
  PlacedTile, Player, PlayMove,
} from '../engine/types'
import { buildBoard } from '../engine/board'
import { MIN_BAG_FOR_EXCHANGE, SCORELESS_TURN_LIMIT } from '../engine/constants'
import { Dictionary, DEFAULT_WORD_LIST_URL } from '../engine/dictionary'
import {
  computeEndAdjustments, computeResults, computeScores, consecutiveScorelessTurns, hasGoneOut,
  validateRemainingRacks,
} from '../engine/endgame'
import { resolvePlacement } from '../engine/placement'
import { evaluatePlay } from '../engine/scoring'
import { checkTileAvailability, computeBagState, unseenCounts } from '../engine/tilebag'
import { useStatsStore } from './stats'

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
export type PendingEnd = { reason: 'wentOut'; playerId: string } | { reason: 'scoreless' } | null

const RESTORE_ERROR =
  "Your saved game couldn't be restored (it was damaged or from an incompatible version), so it was discarded."

function newId(): string {
  try {
    if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') return crypto.randomUUID()
  } catch {
    // fall through
  }
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}-${Math.random().toString(36).slice(2, 10)}`
}

function isValidGame(data: unknown): data is GameState {
  if (data === null || typeof data !== 'object') return false
  const g = data as Partial<GameState>
  return (
    g.version === 1 &&
    typeof g.id === 'string' &&
    Array.isArray(g.players) &&
    Array.isArray(g.moves) &&
    typeof g.status === 'string'
  )
}

/** Restore the saved game. Returns the game (or null) and an error message if data was discarded. */
function restore(): { game: GameState | null; error: string | null } {
  let raw: string | null
  try {
    raw = localStorage.getItem(CURRENT_GAME_KEY)
  } catch {
    return { game: null, error: null }
  }
  if (raw === null) return { game: null, error: null }
  try {
    const parsed: unknown = JSON.parse(raw)
    if (isValidGame(parsed)) return { game: parsed, error: null }
  } catch {
    // corrupt JSON
  }
  try {
    localStorage.removeItem(CURRENT_GAME_KEY)
  } catch {
    // ignore
  }
  return { game: null, error: RESTORE_ERROR }
}

function save(game: GameState | null): void {
  try {
    if (game === null) localStorage.removeItem(CURRENT_GAME_KEY)
    else localStorage.setItem(CURRENT_GAME_KEY, JSON.stringify(game))
  } catch {
    // Storage unavailable or full; state remains in memory.
  }
}

export const useGameStore = defineStore('game', () => {
  const restored = restore()
  const game = ref<GameState | null>(restored.game)
  const restoreError = ref<string | null>(restored.error)
  const dictionaryStatus = ref<DictionaryStatus>('idle')
  const pendingEnd = ref<PendingEnd>(null)

  // Kept out of reactive state on purpose (≈173k words).
  let dictionary: Dictionary | null = null
  let dictionaryPromise: Promise<void> | null = null

  // flush: 'sync' so storage is always up to date, even right after an action returns.
  watch(game, (g) => save(g), { deep: true, flush: 'sync' })

  // ---- getters ----
  const moves = computed<Move[]>(() => game.value?.moves ?? [])
  const board = computed<Board>(() => buildBoard(moves.value))
  const players = computed<Player[]>(() => game.value?.players ?? [])
  const isPlaying = computed(() => game.value?.status === 'playing')
  const currentPlayer = computed<Player | null>(() => {
    if (!isPlaying.value || players.value.length === 0) return null
    return players.value[moves.value.length % players.value.length] ?? null
  })
  const scores = computed<Record<string, number>>(() => (game.value ? computeScores(game.value) : {}))
  const bag = computed<BagState>(() =>
    game.value ? computeBagState(game.value.players, game.value.moves) : { bag: 0, racks: {} },
  )
  const unseen = computed<LetterCounts>(() => unseenCounts(moves.value))
  const lastPlayIndex = computed<number | null>(() => {
    for (let i = moves.value.length - 1; i >= 0; i--) if (moves.value[i]!.type === 'play') return i
    return null
  })
  const lastPlay = computed<PlayMove | null>(() =>
    lastPlayIndex.value === null ? null : (moves.value[lastPlayIndex.value] as PlayMove),
  )
  const bagEmpty = computed(() => isPlaying.value && bag.value.bag === 0)
  const scorelessStreak = computed(() => consecutiveScorelessTurns(moves.value))
  const canExchange = computed(() => isPlaying.value && bag.value.bag >= MIN_BAG_FOR_EXCHANGE)
  const result = computed<GameResult | null>(() =>
    game.value && game.value.status === 'ended' ? computeResults(game.value) : null,
  )

  // ---- actions ----
  function loadDictionary(): Promise<void> {
    if (dictionaryStatus.value === 'ready') return Promise.resolve()
    if (dictionaryPromise) return dictionaryPromise
    dictionaryStatus.value = 'loading'
    dictionaryPromise = Dictionary.load(DEFAULT_WORD_LIST_URL)
      .then((d) => {
        dictionary = d
        dictionaryStatus.value = 'ready'
      })
      .catch(() => {
        dictionary = null
        dictionaryStatus.value = 'error'
        dictionaryPromise = null // allow a later retry
      })
    return dictionaryPromise
  }

  function newGame(names: string[]): void {
    pendingEnd.value = null
    game.value = {
      version: 1,
      id: newId(),
      startedAt: Date.now(),
      endedAt: null,
      players: names.map((name) => ({ id: newId(), name: name.trim() })),
      moves: [],
      status: 'playing',
      endAdjustments: null,
      wentOutId: null,
      remainingRacks: null,
    }
  }

  function previewPlay(anchor: Coord, dir: Direction, typed: string): PlayPreview {
    const g = game.value
    const player = currentPlayer.value
    if (!g || g.status !== 'playing' || !player) return { ok: false, error: 'No game in progress' }

    const placement = resolvePlacement(board.value, anchor, dir, typed, bag.value.racks[player.id] ?? 0)
    if (!placement.ok) return { ok: false, error: placement.error }
    const tiles = placement.tiles

    const availability = checkTileAvailability(g.moves, tiles)
    if (availability) return { ok: false, error: availability }

    const evaluation = evaluatePlay(board.value, tiles, dir)
    if (evaluation.words.length === 0) {
      return { ok: false, error: "That doesn't form a word of 2 or more letters" }
    }

    const dict = dictionaryStatus.value === 'ready' ? dictionary : null
    const words: CheckedWord[] = evaluation.words.map((w) => ({ ...w, valid: dict ? dict.has(w.word) : false }))
    const invalidWords = words.filter((w) => !w.valid).map((w) => w.word.toUpperCase())

    return { ok: true, tiles, words, score: evaluation.score, bingo: evaluation.bingo, invalidWords }
  }

  function updatePendingEnd(playerId: string): void {
    if (hasGoneOut(bag.value, playerId)) pendingEnd.value = { reason: 'wentOut', playerId }
    else if (scorelessStreak.value >= SCORELESS_TURN_LIMIT) pendingEnd.value = { reason: 'scoreless' }
    else pendingEnd.value = null
  }

  function commitPlay(
    anchor: Coord,
    dir: Direction,
    typed: string,
    opts?: { override?: boolean },
  ): CommitResult {
    const preview = previewPlay(anchor, dir, typed)
    if (!preview.ok) return { ok: false, error: preview.error }
    const { invalidWords } = preview
    if (invalidWords.length > 0 && !opts?.override) {
      const list = invalidWords.join(', ')
      const error =
        dictionaryStatus.value === 'ready'
          ? `Not in the dictionary: ${list}`
          : `The dictionary isn't loaded, so these words couldn't be checked: ${list}`
      return { ok: false, needsOverride: true, invalidWords, error }
    }
    const player = currentPlayer.value!
    const move: PlayMove = {
      type: 'play',
      playerId: player.id,
      at: Date.now(),
      anchor: { row: anchor.row, col: anchor.col },
      dir,
      typed,
      tiles: preview.tiles,
      words: preview.words,
      score: preview.score,
      bingo: preview.bingo,
      overridden: invalidWords.length > 0,
    }
    game.value!.moves.push(move)
    updatePendingEnd(player.id)
    return { ok: true, move }
  }

  function pushSimple(type: 'pass' | 'exchange'): void {
    const player = currentPlayer.value
    if (!game.value || !isPlaying.value || !player) return
    game.value.moves.push({ type, playerId: player.id, at: Date.now() })
    updatePendingEnd(player.id)
  }

  function pass(): void {
    pushSimple('pass')
  }

  function exchange(): boolean {
    if (!canExchange.value) return false
    pushSimple('exchange')
    return true
  }

  function undo(): void {
    const g = game.value
    if (!g) return
    pendingEnd.value = null
    if (g.status === 'ended') {
      // The result may change (or the game may be abandoned), so drop it from stats until it ends again.
      useStatsStore().removeGame(g.id)
      g.status = 'playing'
      g.endedAt = null
      g.endAdjustments = null
      g.wentOutId = null
      g.remainingRacks = null
      return
    }
    g.moves.pop()
  }

  function endGame(remainingRacks: Record<string, string> | null, wentOutId: string | null): string | null {
    const g = game.value
    if (!g) return 'No game in progress'
    if (g.status === 'ended') return 'The game has already ended'
    if (remainingRacks) {
      const error = validateRemainingRacks(g.moves, bag.value, remainingRacks, wentOutId)
      if (error) return error
    }
    g.endAdjustments = remainingRacks ? computeEndAdjustments(g.players, remainingRacks, wentOutId) : null
    g.remainingRacks = remainingRacks ? { ...remainingRacks } : null
    g.wentOutId = wentOutId
    g.endedAt = Date.now()
    g.status = 'ended'
    pendingEnd.value = null
    useStatsStore().recordGame(computeResults(g))
    return null
  }

  function dismissPendingEnd(): void {
    pendingEnd.value = null
  }

  function clearGame(): void {
    pendingEnd.value = null
    game.value = null
    save(null)
  }


  // Re-raise an end-of-game prompt that was pending when the page was reloaded.
  const restoredLast = game.value?.status === 'playing' ? game.value.moves.at(-1) : undefined
  if (restoredLast) updatePendingEnd(restoredLast.playerId)

  return {
    game,
    dictionaryStatus,
    restoreError,
    board,
    players,
    currentPlayer,
    scores,
    bag,
    unseen,
    lastPlay,
    lastPlayIndex,
    bagEmpty,
    scorelessStreak,
    canExchange,
    isPlaying,
    result,
    pendingEnd,
    loadDictionary,
    newGame,
    previewPlay,
    commitPlay,
    pass,
    exchange,
    undo,
    endGame,
    dismissPendingEnd,
    clearGame,
  }
})
