/**
 * SearchView's keyboard input: the Escape binding that closes the surface while the field holds focus.
 *
 * References:
 * - .agents/skills/material-design/references/components/search/accessibility.md
 * - .agents/skills/material-implementation/source/androidx-material3/SearchBar.kt
 */

import type { SearchViewProps } from './types'

import { cleanup, effect, keymap } from 'nsh'

export function bindSearchViewKeys(props: SearchViewProps, close: () => void) {
  // TODO(nsh): The focused query input can swallow the modal's Escape
  // — remove the always-on binding when Escape reaches onDismissAttempt during editing.
  effect(() => {
    if (!props.open)
      return
    const unbind = keymap.bind('escape', close, { when: 'always' })
    cleanup(unbind)
  })
}
