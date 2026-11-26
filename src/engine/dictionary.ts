// OWNER: Task C
/** Pure word-list dictionary. No Vue dependency. */
export class Dictionary {
  private readonly words: ReadonlySet<string>
  private constructor(words: ReadonlySet<string>) {
    this.words = words
  }

  /** Build from a newline-separated list (handles \r\n, blank lines, surrounding whitespace; any case). */
  static fromText(text: string): Dictionary {
    void text
    throw new Error('TODO')
  }

  /** Fetch a word list (e.g. './words/enable.txt') and build. Rejects on network/HTTP error. */
  static async load(url: string, fetchImpl: typeof fetch = fetch): Promise<Dictionary> {
    void url; void fetchImpl
    throw new Error('TODO')
  }

  /** Case-insensitive membership test. */
  has(word: string): boolean {
    void word
    throw new Error('TODO')
  }

  get size(): number {
    return this.words.size
  }
}

/** Default word list location (relative so it works under any base path). */
export const DEFAULT_WORD_LIST_URL = './words/enable.txt'
