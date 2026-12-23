/**
 * The site search's scoring, apart from the modal that renders it: a
 * multi-term, case-insensitive match over the generated index. A term is
 * compared against every field of a page — its symbols, its title, its
 * headings, its group, its description and its section — and the page's score
 * for the term is the sum of the best comparison per field, so a page several
 * fields of which match outranks one a single field of which matches better:
 *
 * - an exact symbol name (`SnackbarHost`, `BUTTON_TOKENS`) ranks above a
 *   symbol prefix, a substring, or one of the words of an identifier
 *   (`createColorScheme` matches `color`); a symbol the page only mentions
 *   counts for less than one it documents, and never in addition to it;
 * - a query in plain words (`elevation`, `icon button`, `icon-button`) weighs
 *   what a page is called, its headings and its group double, over the symbols
 *   it mentions; a whole word of a title outranks a substring inside one.
 *
 * A page is a result only when every term matches something in it; the page's
 * score is the sum of its terms, with a bonus when the whole query is the
 * page's title or one of its symbols. Ties list the page whose title matched
 * more terms first, then keep the index's order.
 */
type SearchItem = NshSearchItem
type SearchHeading = NshSearchHeading
export type { SearchHeading, SearchItem }

export interface SearchResult {
  item: SearchItem
  score: number
  /** The symbols a term matched, best first. */
  symbols: string[]
  /** The heading a term matched, to scroll to once the page opens. */
  heading?: SearchHeading
}

/** The most results the modal lists. */
export const SEARCH_LIMIT = 24

/** How much a symbol the page only mentions scores, relative to one it documents. */
const MENTIONED = 0.6

/** How much a title, heading or group match counts for when the query is plain words. */
const NAMED = 2

/** The weights of a comparison against one field: exact, prefix, substring, word. */
type Weights = [exact: number, prefix: number, substring: number, word: number]

/** The words of an identifier: `ICON_BUTTON_TOKENS` and `useMaterialTheme` both split. */
export function wordsOf(name: string): string[] {
  return name
    .replace(/([a-z0-9])([A-Z])/g, '$1 $2')
    .toLowerCase()
    .split(/[^a-z0-9]+/)
    .filter(Boolean)
}

/**
 * How well `text` matches a term: the whole text, its prefix, one of its
 * words, a substring, a word's prefix, a substring of a word — in that order.
 */
function textScore(term: string, text: string, weights: Weights): number {
  const lower = text.toLowerCase()
  if (lower === term)
    return weights[0]
  if (lower.startsWith(term))
    return weights[1]
  const words = wordsOf(text)
  if (words.includes(term))
    return weights[3]
  if (lower.includes(term))
    return weights[2]
  if (words.some(word => word.startsWith(term)))
    return weights[3]
  if (words.some(word => word.includes(term)))
    return Math.round(weights[3] / 2)
  return 0
}

/** The best of `texts` against a term: its score, and the text that scored. */
function bestOf<T>(term: string, texts: T[], text: (item: T) => string, weights: Weights): { score: number, match?: T } {
  let best: { score: number, match?: T } = { score: 0 }
  for (const item of texts) {
    const score = textScore(term, text(item), weights)
    if (score > best.score)
      best = { score, match: item }
  }
  return best
}

interface TermMatch {
  score: number
  /** The symbol that scored, if one did. */
  symbol?: string
  /** The heading that scored, if one did. */
  heading?: SearchHeading
  /** The term matched the page's title. */
  fromTitle: boolean
}

/** The score of one term against a page, and what it hit. */
function termMatch(term: string, item: SearchItem, plain: boolean): TermMatch {
  const named = (score: number) => (plain
    ? Math.round(score * NAMED)
    : score)
  const documented = bestOf(term, item.symbols, symbol => symbol, [120, 80, 55, 45])
  const mentioned = bestOf(term, item.mentions ?? [], symbol => symbol, [120, 80, 55, 45])
  const mentionedScore = Math.round(mentioned.score * MENTIONED)
  const symbol = documented.score >= mentionedScore
    ? documented
    : { score: mentionedScore, match: mentioned.match }
  const title = named(textScore(term, item.title, [100, 60, 35, 30]))
  const heading = bestOf(term, item.headings, candidate => candidate.text, [30, 30, 22, 18])
  const group = item.group
    ? named(textScore(term, item.group, [12, 12, 8, 8]))
    : 0
  const description = item.description.toLowerCase().includes(term)
    ? 6
    : 0
  const section = item.section.toLowerCase().includes(term)
    ? 4
    : 0
  return {
    score: symbol.score + title + named(heading.score) + group + description + section,
    symbol: symbol.match,
    heading: heading.match,
    fromTitle: title > 0,
  }
}

/** The pages matching `query`, best first. */
export function searchDocs(items: SearchItem[], query: string, limit = SEARCH_LIMIT): SearchResult[] {
  // `icon-button` and `BUTTON_TOKENS` ask for `icon` and `button`, `button` and `tokens`.
  const terms = query.toLowerCase().split(/[\s_-]+/).filter(Boolean)
  if (terms.length === 0)
    return []
  const whole = query.toLowerCase().trim()
  const plain = /^[a-z]+(?:[\s_-]+[a-z]+)*$/.test(whole)
  const ranked: (SearchResult & { titleHits: number, order: number })[] = []
  items.forEach((item, order) => {
    let score = 0
    let titleHits = 0
    const symbols: string[] = []
    let heading: SearchHeading | undefined
    for (const term of terms) {
      const match = termMatch(term, item, plain)
      if (match.score === 0)
        return
      score += match.score
      if (match.fromTitle)
        titleHits += 1
      if (match.symbol && !symbols.includes(match.symbol))
        symbols.push(match.symbol)
      heading ??= match.heading
    }
    if (item.title.toLowerCase() === whole)
      score += 80
    if (item.symbols.some(symbol => symbol.toLowerCase() === whole))
      score += 60
    ranked.push({
      item,
      score,
      titleHits,
      order,
      symbols,
      heading,
    })
  })
  return ranked
    .sort((a, b) => b.score - a.score || b.titleHits - a.titleHits || a.order - b.order)
    .slice(0, limit)
    .map(({ item, score, symbols, heading }) => ({ item, score, symbols, heading }))
}
