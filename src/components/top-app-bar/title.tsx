/**
 * The top app bar's visible title cell: a string title is the page `header` the cell builds in the
 * phase's type scale; an element title is the caller's own content, placed as is.
 *
 * References:
 * - .agents/skills/material-design/references/components/app-bars/
 *   {specs,guidelines,overview,accessibility}.md
 * - .agents/skills/material-implementation/source/androidx-material3/AppBar.kt
 */

import type { JSX } from 'nsh'
import type { TopAppBarModel } from './model'

/**
 * The title cell's content. The model's memoized title read is the one reader of the prop (an
 * element title is a prop getter that builds it again on every read): the cell places that value,
 * and the invisible text probes read the string form (`titleText`) the model derives from it.
 */
export function renderTopAppBarTitle(
  m: TopAppBarModel,
  text: (title: string) => JSX.Element,
): JSX.Element {
  const header = m.titleText()
  return header === undefined
    ? m.title()
    : text(header)
}
