/**
 * SearchView's divider: the 1dp rule under the divided header.
 *
 * References:
 * - .agents/skills/material-design/references/components/search/{specs,guidelines,overview,accessibility}.md
 * - .agents/skills/material-implementation/source/androidx-material3/SearchBar.kt
 * - .agents/skills/material-implementation/source/androidx-material3/tokens/{SearchView,Scrim}Tokens.kt
 */

import type { SearchViewModel } from './model'

import { View } from 'nsh'
import { searchDividerBox } from './layout'

export function SearchViewDivider(props: { model: SearchViewModel }) {
  return (
    <View
      style={searchDividerBox(props.model.tokens.divider.color())}
    />
  )
}
