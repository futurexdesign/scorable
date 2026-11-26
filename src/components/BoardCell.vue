<script setup lang="ts">
import { computed } from 'vue'
import type { Cell, Direction, Tile } from '../engine/types'
import { coordLabel, letterValue } from '../engine/constants'
import '../styles/tiles.css'

const props = defineProps<{
  cell: Cell
  last: boolean
  preview: Tile | null
  arrow: Direction | null
  error: boolean
  interactive: boolean
}>()
defineEmits<{ click: [] }>()

const PREMIUM_NAMES = {
  TW: 'triple word',
  DW: 'double word',
  TL: 'triple letter',
  DL: 'double letter',
} as const

const shown = computed(() => props.cell.tile ?? props.preview)
const isCenter = computed(() => props.cell.row === 7 && props.cell.col === 7)

const label = computed(() => {
  const at = coordLabel(props.cell)
  let s: string
  if (props.cell.tile) {
    s = `${at}, tile ${props.cell.tile.letter}${props.cell.tile.blank ? ' (blank)' : ''}`
  } else {
    s = `${at}, ${props.cell.premium ? PREMIUM_NAMES[props.cell.premium] : 'empty'}`
    if (props.preview) s += `, preview ${props.preview.letter}`
  }
  if (props.arrow) s += `, selected ${props.arrow}`
  return s
})
</script>

<template>
  <button
    type="button"
    class="sb-cell"
    :class="[
      cell.premium ? `sb-p-${cell.premium.toLowerCase()}` : 'sb-p-none',
      {
        'sb-cell--interactive': interactive,
        'sb-cell--selected': !!arrow,
        'sb-cell--error': error && (arrow || (preview && !cell.tile)),
      },
    ]"
    :aria-label="label"
    :disabled="!interactive"
    @click="interactive && $emit('click')"
  >
    <template v-if="!cell.tile && !preview">
      <span v-if="isCenter" class="sb-star">★</span>
      <template v-else>
        <span v-if="cell.premium" class="sb-plabel">{{ cell.premium }}</span>
      </template>
    </template>
    <span
      v-if="shown"
      class="sb-tile sb-tile-face"
      :class="{
        'sb-tile--blank': shown.blank,
        'sb-tile--last': last && !!cell.tile,
        'sb-tile--ghost': !cell.tile,
        'sb-tile--error': !cell.tile && error,
      }"
    >
      <span class="sb-letter">{{ shown.letter }}</span>
      <span v-if="!shown.blank" class="sb-value">{{ letterValue(shown.letter) }}</span>
    </span>
    <span v-if="arrow" class="sb-arrow" :class="`sb-arrow--${arrow}`" aria-hidden="true">
      {{ arrow === 'across' ? '→' : '↓' }}
    </span>
  </button>
</template>

<style scoped>
.sb-cell {
  position: relative;
  display: block;
  padding: 0;
  margin: 0;
  border: 0;
  border-radius: 8%;
  aspect-ratio: 1;
  width: 100%;
  min-width: 0;
  background: var(--sb-square);
  box-shadow: inset 0 0 0 1px var(--sb-square-edge);
  color: var(--sb-prem-ink-dark);
  font: inherit;
  cursor: default;
  overflow: visible;
  transition: filter 0.12s;
}
.sb-cell:disabled { opacity: 1; }
.sb-p-tw { background: var(--sb-tw); box-shadow: inset 0 0 0 1px rgba(0,0,0,.18); }
.sb-p-dw { background: var(--sb-dw); box-shadow: inset 0 0 0 1px rgba(0,0,0,.12); color: var(--sb-prem-ink-light); }
.sb-p-tl { background: var(--sb-tl); box-shadow: inset 0 0 0 1px rgba(0,0,0,.18); }
.sb-p-dl { background: var(--sb-dl); box-shadow: inset 0 0 0 1px rgba(0,0,0,.1); color: var(--sb-prem-ink-light); }

.sb-cell--interactive { cursor: pointer; }
.sb-cell--interactive:hover { filter: brightness(1.08); box-shadow: inset 0 0 0 0.25cqw var(--sb-focus); z-index: 2; }
.sb-cell:focus-visible { outline: 0.5cqw solid var(--sb-focus); outline-offset: -0.3cqw; z-index: 3; }

.sb-plabel {
  position: absolute; inset: 0;
  display: flex; align-items: center; justify-content: center;
  font-size: max(6.5px, 2.1cqw);
  font-weight: 800;
  letter-spacing: 0.02em;
  pointer-events: none;
}
.sb-star {
  position: absolute; inset: 0;
  display: flex; align-items: center; justify-content: center;
  font-size: 4.4cqw; color: var(--sb-prem-ink-dark);
  pointer-events: none;
}
.sb-star--over { font-size: 2.6cqw; align-items: flex-end; padding-bottom: 0.2cqw; opacity: .85; }

.sb-tile {
  position: absolute; inset: 6%;
  display: block;
  container-type: size;
  pointer-events: none;
}
.sb-letter {
  position: absolute; inset: 0;
  display: flex; align-items: center; justify-content: center;
  font-family: 'Georgia', 'Iowan Old Style', 'Palatino Linotype', serif;
  font-weight: 800;
  font-size: 60cqh;
  line-height: 1;
  padding: 0 10% 12% 0;
}
.sb-value {
  position: absolute; right: 6%; bottom: 4%;
  letter-spacing: -0.04em;
  font-family: system-ui, sans-serif;
  font-weight: 700;
  font-size: 24cqh;
  line-height: 1;
}
.sb-tile--blank .sb-letter { color: var(--sb-blank-ink); font-weight: 600; }
.sb-tile--blank { box-shadow:
    inset 0 0 0 0.06em rgba(154, 59, 44, 0.45),
    inset 0 0.08em 0 rgba(255,255,255,.75),
    0 0 0 1px var(--sb-tile-edge),
    0 0.12em 0.22em rgba(0,0,0,.4);
}
.sb-tile--last {
  box-shadow:
    0 0 0 0.35cqw var(--sb-last),
    0 0 2cqw 0.5cqw color-mix(in srgb, var(--sb-last) 70%, transparent),
    inset 0 0.08em 0 rgba(255,255,255,.75),
    0 0.12em 0.22em rgba(0,0,0,.4);
}
.sb-tile--ghost {
  opacity: 0.68;
  background: linear-gradient(155deg, var(--sb-tile-top), var(--sb-tile-bottom));
  box-shadow: 0 0 0 0.3cqw var(--sb-focus), 0 0.1em 0.2em rgba(0,0,0,.25);
  outline: 0;
}
.sb-tile--error {
  background: linear-gradient(155deg, #ffd9d4, #f1a49b);
  box-shadow: 0 0 0 0.3cqw var(--sb-error), 0 0.1em 0.2em rgba(0,0,0,.25);
  opacity: 0.85;
}

.sb-arrow {
  position: absolute;
  top: -1.2cqw; right: -1.2cqw;
  width: 3.6cqw; height: 3.6cqw;
  display: flex; align-items: center; justify-content: center;
  border-radius: 50%;
  background: var(--sb-arrow);
  color: var(--sb-arrow-ink);
  font-size: 2.8cqw; font-weight: 900; line-height: 1;
  box-shadow: 0 0.2cqw 0.6cqw rgba(0,0,0,.45);
  z-index: 4;
  pointer-events: none;
}
.sb-cell--selected { box-shadow: inset 0 0 0 0.45cqw var(--sb-arrow); z-index: 1; }
.sb-cell--error .sb-arrow { background: var(--sb-error); color: #fff; }
.sb-cell--selected.sb-cell--error { box-shadow: inset 0 0 0 0.45cqw var(--sb-error); }
</style>
