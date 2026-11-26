# Bigger Board and Tap-to-Mark Blanks Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Make the board as large as the screen allows on an iPad or a laptop. Make word typing case-insensitive, with blanks marked by tapping a tile after the word is typed.

**Architecture:**
- A new pure helper module, `src/ui/blankMarks.ts`, turns the user's letters plus a set of blank positions into the existing internal "typed" format: uppercase is a normal tile, lowercase is a blank. It also describes the tile row shown under the word box.
- `WordEntry.vue` uses this module. The store, the engine and saved games are unchanged.
- The layout moves `WordEntry` into the right-hand column and sizes the board to the viewport height.

**Tech Stack:** Vue 3 + Vuetify 3 + TypeScript, Pinia, Vitest, Playwright (scripted UI checks).

**Spec:** `docs/superpowers/specs/2026-11-26-board-size-and-blank-entry-design.md`

## Global Constraints
- No change to the rules engine's behaviour, scoring, the store API, or the saved-game format (`GameState`, `PlayMove.typed` stays "lowercase = blank").
- Tapping the board keeps its current meaning (choose the square, then the direction). Blanks are marked only in the word entry area.
- Breakpoint at 900px: wider means two columns, narrower means stacked (board, word entry, scoreboard).
- The right column is about 320px.
- Tile-row hint copy: "Tap a tile to mark it as a blank".
- Over-use hint copy: " If a blank was used, tap the tile to mark it as a blank."
- No horizontal page scroll at 360px.
- `npm run lint`, `npm run typecheck`, `npm test` and `npm run build` must all pass (CI runs them).

## Review Focus
1. **Typing in lowercase:** iPad keyboards default to lowercase. Lowercase typing must never create a blank; the only way to get a blank is a tap.
2. **Marks on letters already on the board:** if the selection or direction changes so that a marked position now falls on a tile already on the board, that mark must not reach the store. Only new tiles can be blanks.
3. **Editing the word:** marks past the new end of the word are dropped. Clearing the word, a commit, Pass, Exchange or changing the selection clears all marks.
4. **iPad held sideways (1024×768 and 1180×820):** the board is at least 600px wide and the word entry is visible without scrolling.
5. **Pasted or odd input:** spaces and digits are not stripped. They reach the engine and produce its existing "letters A–Z" error rather than a crash or silent mangling.

---

### Task 1: Blank-marking helper and hint copy

**Files:**
- Create: `src/ui/blankMarks.ts`
- Create: `src/ui/__tests__/blankMarks.test.ts`
- Modify: `src/engine/tilebag.ts` (`BLANK_HINT` constant and its JSDoc)
- Modify: `src/engine/__tests__/tilebag.test.ts` (the `HINT` constant on line 11)

**Interfaces:**
- Consumes: `getTile(board, row, col)`, `step(coord, dir, n)` and `inBounds` from `src/engine/board.ts`, and `letterValue` from `src/engine/constants.ts`.
- Produces:
  - `normalizeLetters(input: string): string`: uppercases the input; nothing else changes.
  - `composeTyped(letters: string, blanks: ReadonlySet<number>): string`: the character at each index in `blanks` becomes lowercase; all others stay uppercase.
  - `pruneBlanks(blanks: ReadonlySet<number>, length: number, existing: ReadonlySet<number>): Set<number>`: drops indexes that are `>= length` or that appear in `existing`.
  - `interface TileSlot { index: number; letter: string; existing: boolean; blank: boolean; value: number }`
  - `tileRow(board: Board, anchor: Coord, dir: Direction, letters: string, blanks: ReadonlySet<number>): TileSlot[]`:
    - one slot per character;
    - `existing` = the board already has a tile at that step, or the step is off the board;
    - `blank` = in `blanks` and not `existing`;
    - `value` = 0 for a blank, otherwise `letterValue(letter)`.

- [ ] **Step 1: Write the failing tests** in `src/ui/__tests__/blankMarks.test.ts`. Use `buildBoard` and `play` from `src/engine/__tests__/helpers.ts` (CAT at H8 across).
  - `normalizeLetters('caTs')` → `'CATS'`. `normalizeLetters('c a1')` → `'C A1'` (non-letters kept).
  - `composeTyped('CATS', new Set([1]))` → `'CaTS'`. `composeTyped('CATS', new Set())` → `'CATS'`.
  - `pruneBlanks(new Set([0, 2, 5]), 3, new Set([0]))` → `Set {2}`.
  - `tileRow(withCat, at('H8'), 'down', 'COX', new Set([0, 2]))`:
    - slot 0 is `{letter:'C', existing:true, blank:false, value:3}`;
    - slot 2 is `{letter:'X', existing:false, blank:true, value:0}`.
  - `tileRow(empty, at('H8'), 'across', 'QUIZ', new Set())`: every slot has `existing:false`, and slot 0 has `value` 10.
  - `tileRow(empty, at('O8'), 'across', 'AB', new Set([1]))`: slot 1 is off the board, so `existing:true` and `blank:false`.
- [ ] **Step 2: Run** `npx vitest run src/ui`. Expected: FAIL (module not found).
- [ ] **Step 3: Implement** `src/ui/blankMarks.ts` with the signatures above. It must be pure, with no Vue imports.
- [ ] **Step 4: Change** `BLANK_HINT` in `src/engine/tilebag.ts` to `' If a blank was used, tap the tile to mark it as a blank.'`. Update its JSDoc, and the `HINT` constant in `tilebag.test.ts`, to match.
- [ ] **Step 5: Run** `npx vitest run src/ui src/engine`. Expected: all PASS.
- [ ] **Step 6: Commit**: `git add src/ui src/engine/tilebag.ts src/engine/__tests__/tilebag.test.ts && git commit -m "feat: blank-marking helper; update blank hint copy"`

### Task 2: Word entry with case-insensitive typing and a tappable tile row

**Files:**
- Modify: `src/components/WordEntry.vue`

**Interfaces:**
- Consumes: from Task 1, `normalizeLetters`, `composeTyped`, `pruneBlanks`, `tileRow` and `TileSlot`; also `store.board`, `store.previewPlay(anchor, dir, typed)` and `store.commitPlay(anchor, dir, typed, opts)`.
- Produces: no API change. The props and emits (`selection`, `update:selection`, `preview`, `undo`) are unchanged, so `App.vue` keeps working.

- [ ] **Step 1: Replace the state.**
  - `typed` becomes `letters` (always shown uppercase): the text field's `@update:model-value` sets `letters = normalizeLetters(v)`.
  - Add `blanks = ref(new Set<number>())`.
  - Compute `slots = tileRow(store.board, sel.anchor, sel.dir, letters, blanks)` while there is a selection, otherwise `[]`.
  - Compute `existingIdx` = the indexes of slots with `existing: true`.
  - A watch on `[letters, selection]` sets `blanks = pruneBlanks(blanks, letters.length, existingIdx)`.
  - Every call to `previewPlay` and `commitPlay` passes `composeTyped(letters, blanks)`.
  - Every place that clears `typed` today also resets `blanks` to an empty set: after a commit, after a confirmed pass or exchange, and when the selection clears.
- [ ] **Step 2: Add the tile row** under the text field.
  - Render one small tile per slot, reusing the board tile look by importing `src/styles/tiles.css` and its `.sb-tile` classes; check `BoardCell.vue` for the class names.
  - Existing slots are muted, with `disabled` and `aria-disabled`.
  - New slots are `<button>`s labelled e.g. "S, tap to mark as blank" or "S, blank". Clicking toggles the index in `blanks`, replacing the Set so it stays reactive.
  - A blank slot uses the board's blank style: tinted letter, no value.
  - Show the caption "Tap a tile to mark it as a blank" when at least one slot is not existing.
- [ ] **Step 3: Update the copy.**
  - Field hint while a square is selected: "Type the full word, including letters already on the board."
  - Remove `autocapitalize="off"` (case no longer matters).
- [ ] **Step 4: Verify.** Run `npm run lint && npm run typecheck && npm test`. Expected: all pass.
- [ ] **Step 5: Scripted UI check.** Write a throwaway Playwright script in the scratchpad (follow the earlier e2e scripts, with the dev server on port 5180). Against a new two-player game:
  - Typing `cat` at H8 across previews **CAT 10**, with no blanks.
  - Typing `cats` and tapping the "S" tile previews the S as a blank (`value` 0, so the total stays 10 for CATS on a fresh board: 3+1+1+0=5, ×2).
  - Commit, then click H8 twice (down) and type `cox`: the "C" tile is disabled.
  - Shortening the word drops a mark past its end.
  - Typing `c a` shows the "letters A–Z" error.
- [ ] **Step 6: Commit**: `git add src/components/WordEntry.vue && git commit -m "feat: case-insensitive word entry with tap-to-mark blanks"`

### Task 3: Layout with a full-height board and word entry in the right column

**Files:**
- Modify: `src/App.vue` (move `<WordEntry>` from `.board-region` into `.side-region`, above `<Scoreboard>`)
- Modify: `src/styles/app.css`
- Modify: `src/components/GameBoard.vue` (remove `max-width: 760px` from `.sb-board-wrap`)

**Interfaces:**
- Consumes: the `WordEntry` component from Task 2 (unchanged props and emits).
- Produces: nothing for later tasks.

- [ ] **Step 1: Move `<WordEntry>`** into `.side-region`, above `<Scoreboard>`, keeping all its bindings. Below 900px the order must be board → word entry → scoreboard. With DOM order region-board then region-side, this already holds.
- [ ] **Step 2: CSS** in `app.css`:
  - `.side-region` becomes `flex: 0 0 320px`.
  - Replace the `min-width: 901px` rule with: `.board-region .sb-board-wrap { max-width: calc(100dvh - 64px - 32px); margin: 0 auto; }`. The 64px is the app bar and the 32px is the layout padding.
  - Remove `max-width: 1400px` from `.layout`, or raise it to 1800px, so wide laptops aren't capped.
  - Keep the `max-width: 900px` stacked rules as they are.
- [ ] **Step 3: Remove** `max-width: 760px` from `.sb-board-wrap` in `GameBoard.vue`.
- [ ] **Step 4: Verify.** Run `npm run lint && npm run typecheck && npm test && npm run build`. Expected: all pass.
- [ ] **Step 5: Scripted UI check** (Playwright, a game in progress). At each viewport, record the board's bounding width, whether the word input is in view (`isIntersectingViewport`) and `document.documentElement.scrollWidth`. Take screenshots and look at them.

  | Viewport | Expected |
  |---|---|
  | 1024×768 | board ≥ 600, input visible, no horizontal scroll |
  | 1180×820 | board ≥ 650, input visible |
  | 1440×900 | board ≥ 780, input visible |
  | 820×1180 | stacked; board ≈ full width |
  | 375×800 | stacked; scrollWidth = 375 |
- [ ] **Step 6: Commit**: `git add src/App.vue src/styles/app.css src/components/GameBoard.vue && git commit -m "feat: full-height board with word entry in side column"`
