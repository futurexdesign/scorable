import type { Coord, Direction } from '../engine/types'

export type Selection = { anchor: Coord; dir: Direction } | null

/** Click on a cell: new cell -> across; same cell across -> down; same cell down -> cleared. */
export function nextSelection(current: Selection, c: Coord): Selection {
  if (!current || current.anchor.row !== c.row || current.anchor.col !== c.col) {
    return { anchor: { row: c.row, col: c.col }, dir: 'across' }
  }
  return current.dir === 'across' ? { anchor: current.anchor, dir: 'down' } : null
}
