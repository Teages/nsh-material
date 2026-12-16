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
 * The title cell's content. The title is read ONCE, here where it is placed: an element title is a
 * prop getter that builds it again on every read. The header text — `undefined` for an element — is
 * reported to the model, for the invisible text probes to measure.
 */
export function renderTopAppBarTitle(
  m: TopAppBarModel,
  text: (title: string) => JSX.Element,
): JSX.Element {
  const title = m.props.title
  const header = typeof title === 'string'
    ? title
    : undefined
  m.titleText.set(header)
  return header === undefined
    ? title
    : text(header)
}
