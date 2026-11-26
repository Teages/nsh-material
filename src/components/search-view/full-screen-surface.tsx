/**
 * SearchView's full-screen surface: the window-filling container with the header, the divided
 * rule and the results scroll.
 *
 * References:
 * - .agents/skills/material-design/references/components/search/{specs,guidelines,overview,accessibility}.md
 * - .agents/skills/material-implementation/source/androidx-material3/SearchBar.kt
 * - .agents/skills/material-implementation/source/androidx-material3/tokens/{SearchView,Scrim}Tokens.kt
 */

import type { Motion } from 'nsh'
import type { SearchViewModel } from './model'

import { View } from 'nsh'
import { SearchBarHeader } from './bar-header'
import { searchFullScreenRadius } from './data'
import { SearchDividedHeader } from './divided-header'
import { SearchViewDivider } from './divider'
import { searchFillBox } from './layout'
import { SearchResults } from './results'

export function SearchFullScreenSurface(props: { model: SearchViewModel, surface: Motion }) {
  const m = props.model
  const { tokens, md } = m
  return (
    <View
      testID={m.testIDOf('surface')}
      class={`flex-col pt-[env(safe-area-inset-top)] pb-[env(safe-area-inset-bottom)] ${
        m.props.class ?? ''
      }`}
      style={[
        searchFillBox(),
        props.surface.style,
        {
          backgroundColor: m.contained()
            ? tokens.contained.background.color()
            : tokens.container.color(),
          borderRadius: searchFullScreenRadius(md, tokens),
        },
        m.props.style,
      ]}
    >
      <If
        when={m.contained()}
        else={<SearchDividedHeader model={m} />}
      >
        <SearchBarHeader model={m} />
      </If>
      <If when={!m.contained()}>
        <SearchViewDivider model={m} />
      </If>
      <SearchResults model={m} fill />
    </View>
  )
}
