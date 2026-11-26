import { describe, it, expect } from 'vitest'
import { Dictionary } from '../dictionary'

describe('Dictionary.fromText', () => {
  it('handles \\r\\n, blank lines, whitespace and mixed case', () => {
    const dict = Dictionary.fromText('cat\r\n\r\n  Dog \r\n\nBiRd\n')
    expect(dict.size).toBe(3)
    expect(dict.has('CAT')).toBe(true)
    expect(dict.has('dog')).toBe(true)
    expect(dict.has('bird')).toBe(true)
  })
})

describe('Dictionary.has', () => {
  it('is case-insensitive and rejects unknown words', () => {
    const dict = Dictionary.fromText('zebra')
    expect(dict.has('Zebra')).toBe(true)
    expect(dict.has('ZEBRA')).toBe(true)
    expect(dict.has('zebras')).toBe(false)
    expect(dict.has('')).toBe(false)
  })
})

describe('Dictionary.load', () => {
  it('loads and parses a successful response', async () => {
    const calls: string[] = []
    const fakeFetch = (async (url: string) => {
      calls.push(String(url))
      return new Response('apple\r\nbanana\r\n', { status: 200 })
    }) as typeof fetch
    const dict = await Dictionary.load('./words/enable.txt', fakeFetch)
    expect(calls).toEqual(['./words/enable.txt'])
    expect(dict.size).toBe(2)
    expect(dict.has('APPLE')).toBe(true)
  })

  it('rejects on HTTP 404', async () => {
    const fakeFetch = (async () => new Response('nope', { status: 404 })) as typeof fetch
    await expect(Dictionary.load('./missing.txt', fakeFetch)).rejects.toBeInstanceOf(Error)
  })
})
