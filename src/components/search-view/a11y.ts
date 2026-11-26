/**
 * SearchView's accessibility passes: the open focus pass and the polite result announcement.
 *
 * References:
 * - .agents/skills/material-design/references/components/search/accessibility.md
 * - .agents/skills/material-implementation/source/androidx-material3/SearchBar.kt
 */

import type { SearchViewModel } from './model'

import { announce, effect, setAccessibilityFocus } from 'nsh'

export function bindSearchViewFocus(model: SearchViewModel) {
  const { props, nodes } = model
  // TODO(nsh): The native dialog leaves initial focus unset. Use the query field
  // with the back button as fallback — remove when the dialog can set keyboard and AT focus on open.
  effect(() => {
    if (!props.open)
      return
    const node = nodes.field ?? nodes.barInput ?? nodes.back
    if (node === undefined)
      return
    setAccessibilityFocus(node)
    node.focus()
  })
}

export function bindSearchViewAnnouncements(model: SearchViewModel) {
  const { props } = model
  // NOTE: Announce result changes without moving focus. Async callers can change the message when the query stays the same.
  let lastAnnouncedQuery: string | undefined
  let lastAnnouncedMessage: string | undefined
  let hadResults = false
  effect(() => {
    if (!model.hasResults()) {
      hadResults = false
      return
    }
    const query = props.query
    const message = props.resultsAnnouncement ?? 'Search results updated'
    if (hadResults && query === lastAnnouncedQuery && message === lastAnnouncedMessage)
      return
    hadResults = true
    lastAnnouncedQuery = query
    lastAnnouncedMessage = message
    announce(message)
  })
}
