# Bigger board and tap-to-mark blanks: design

## Why
Moves are entered on an iPad or a laptop. The board feels cramped, and it is worst on an iPad held sideways: the "keep the word box on screen" rule shrinks the board to its 420px minimum. Blanks are marked by letter case, so every real tile has to be typed in capitals. That is unnatural, and lowercase typing (the iPad keyboard default) creates blanks by accident.

## Goals
- The board is as large as the screen allows on an iPad (either way up) and on a laptop.
- Typing is case-insensitive. A blank is marked by tapping (or clicking) the tile that was the blank, after typing the word.

## Non-goals
- No change to the rules engine, the scoring, or the saved-game format.
- Tapping the board keeps its current meaning (choose the square, then the direction). Blanks are marked only in the word entry area.
- No keyboard shortcut for blanks for now. A click on the tile works on a laptop.

## Approaches considered
**Board size**
- **A. Move the word entry into the right column, with the board at full height (chosen).** This gives the biggest board on both devices. The cost is that the word box no longer sits directly under the board.
- B. Keep the word box under the board and slim it to one line. The board gains only about 100px.

**Blanks**
- **1. Type the word, then tap the tile that was the blank (chosen).** This matches what happens at the table, and a mistake is fixed with one tap.
- 2. A Blank button that applies to the next letter typed. You have to decide before typing that letter, and fixing a mistake means retyping.

## Design
**Layout (wider than 900px, which covers an iPad held sideways and laptops)**
- Left: the board alone, square, sized to `min(available width, viewport height − app bar − padding)`. The old 760px cap and the fit-under-the-board rule are removed.
- Right column, about 320px: the word entry (who's to play, word box, tile row, preview, Play, Pass, Exchange, Undo) on top, then the scoreboard and recent turns.
- Narrower than 900px (an iPad held upright, phones): stacked as now. The board is full width, then the word entry, then the scoreboard.

**Word entry**
- The text box accepts letters in either case and shows them in capitals.
- Under the box, a row of small tiles shows the typed word:
  - Letters already on the board along the word's path are shown muted and can't be tapped.
  - Newly placed letters can be tapped to toggle "blank". A blank uses the board's blank style: tinted letter, no point value.
  - Hint: "Tap a tile to mark it as a blank".
- Blank marks are kept by position in the word. When the word is edited, marks past the new end are dropped. (My call: this keeps things simple, and editing the middle of a word is rare.)
- Inside the app, the word is still passed to the game store as uppercase, with lowercase for marked blanks. The engine, saved games and the existing tests are therefore unchanged.
- The board preview, the scores and the over-use error ("type it in lowercase") update to match. The engine's hint text changes to "tap the tile to mark it as a blank".

## Left to the builder
- Exact tile-row sizing and spacing, and the column widths between 900 and 1100px.
- How to tell which typed letters land on existing tiles. Use the preview's placed tiles, or walk the board from the anchor.
