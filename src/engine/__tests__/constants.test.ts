import { describe, expect, it } from 'vitest'
import { BOARD_SIZE, PREMIUM_LAYOUT, TILE_SET, TOTAL_TILES, coordLabel } from '../constants'

describe('constants', () => {
  it('has 100 tiles', () => expect(TOTAL_TILES).toBe(100))
  it('has 27 tile kinds', () => expect(Object.keys(TILE_SET)).toHaveLength(27))
  it('premium layout counts', () => {
    const counts: Record<string, number> = {}
    PREMIUM_LAYOUT.flat().forEach((p) => p && (counts[p] = (counts[p] ?? 0) + 1))
    expect(counts).toEqual({ TW: 8, DW: 17, TL: 12, DL: 24 })
  })
  it('premium layout is symmetric in all 4 ways', () => {
    const n = BOARD_SIZE - 1
    for (let r = 0; r <= n; r++)
      for (let c = 0; c <= n; c++) {
        const p = PREMIUM_LAYOUT[r][c]
        expect(PREMIUM_LAYOUT[c][r]).toBe(p)
        expect(PREMIUM_LAYOUT[n - r][c]).toBe(p)
        expect(PREMIUM_LAYOUT[r][n - c]).toBe(p)
      }
  })
  it('centre is DW and labelled H8', () => {
    expect(PREMIUM_LAYOUT[7][7]).toBe('DW')
    expect(coordLabel({ row: 7, col: 7 })).toBe('H8')
  })
})
