// @vitest-environment jsdom
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { mount } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'
import { createVuetify } from 'vuetify'
import WordEntry from '../WordEntry.vue'
import { useGameStore } from '../../stores/game'

beforeEach(() => {
  localStorage.clear()
  vi.stubGlobal('ResizeObserver', class { observe() {} unobserve() {} disconnect() {} })
  setActivePinia(createPinia())
})

function mountEntry() {
  const store = useGameStore()
  store.newGame(['Ann', 'Bob'])
  const wrapper = mount(WordEntry, {
    props: { selection: { anchor: { row: 7, col: 7 }, dir: 'across' } },
    global: { plugins: [createVuetify()] },
  })
  return { store, wrapper }
}

describe('WordEntry tile row', () => {
  it('keeps focus in the word box when a tile is clicked (so Enter still plays)', async () => {
    const { wrapper } = mountEntry()
    await wrapper.find('input').setValue('cats')
    const tile = wrapper.findAll('.row-tile')[3]!
    const down = new MouseEvent('mousedown', { bubbles: true, cancelable: true })
    tile.element.dispatchEvent(down)
    expect(down.defaultPrevented).toBe(true)
  })
})
