/**
 * SearchView's back affordance: the named close action both header layouts share.
 *
 * References:
 * - .agents/skills/material-design/references/components/search/{specs,guidelines,overview,accessibility}.md
 * - .agents/skills/material-implementation/source/androidx-material3/SearchBar.kt
 * - .agents/skills/material-implementation/source/androidx-material3/tokens/{SearchView,Scrim}Tokens.kt
 */

import type { SearchViewModel } from './model'

import { SearchActionTarget } from './action-target'

export function SearchBackAffordance(props: { model: SearchViewModel }) {
  const m = props.model
  return (
    <SearchActionTarget
      ref={node => (m.nodes.back = node)}
      icon="arrow-back"
      iconSize={m.barTokens.icon.size()}
      color={m.tokens.header.leadingIcon.color()}
      accessibilityLabel="Back"
      onPress={m.props.onClose}
      testID={m.testIDOf('back')}
    />
  )
}
