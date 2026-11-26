// OWNER: Task C
/** Pure word-list dictionary. No Vue dependency. */
export class Dictionary {
  private readonly words: ReadonlySet<string>
  private constructor(words: ReadonlySet<string>) {
    this.words = words
  }

  /** Build from a newline-separated list (handles \r\n, blank lines, surrounding whitespace; any case). */
  static fromText(text: string): Dictionary {
    const words = new Set<string>()
    for (const line of text.split(/\r?\n/)) {
      const word = line.trim().toUpperCase()
      if (word) words.add(word)
    }
    return new Dictionary(words)
  }

  /** Fetch a word list (e.g. './words/enable.txt') and build. Rejects on network/HTTP error. */
  static async load(url: string, fetchImpl: typeof fetch = fetch): Promise<Dictionary> {
    const response = await fetchImpl(url)
    if (!response.ok) {
      throw new Error(`Failed to load word list ${url}: HTTP ${response.status}`)
    }
    return Dictionary.fromText(await response.text())
  }

  /** Case-insensitive membership test. */
  has(word: string): boolean {
    return this.words.has(word.trim().toUpperCase())
  }

  get size(): number {
    return this.words.size
  }
}

/** Default word list location (relative so it works under any base path). */
export const DEFAULT_WORD_LIST_URL = './words/enable.txt'
