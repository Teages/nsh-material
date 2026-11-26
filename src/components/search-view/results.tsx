/**
 * SearchView's results layer: the scroll area around the caller's results or the built-in rows.
 *
 * References:
 * - .agents/skills/material-design/references/components/search/{specs,guidelines,overview,accessibility}.md
 * - .agents/skills/material-implementation/source/androidx-material3/SearchBar.kt
 * - .agents/skills/material-implementation/source/androidx-material3/tokens/{SearchView,Scrim}Tokens.kt
 */

import type { SearchViewModel } from './model'

import { Scroll } from 'nsh'
import { searchResultsScrollBox } from './layout'
import { SearchResultRows } from './result-rows'

export function SearchResults(props: { model: SearchViewModel, fill: boolean }) {
  const m = props.model
  return (
    <If when={m.hasResults()}>
      <Scroll
        testID={m.testIDOf('results')}
        style={searchResultsScrollBox(props.fill)}
      >
        <If
          when={m.props.results !== undefined}
          else={<SearchResultRows model={m} />}
        >
          {m.props.results}
        </If>
      </Scroll>
    </If>
  )
}
