/**
 * SearchView's contained header: the embedded SearchBar with the back affordance and the caller's
 * trailing slot.
 *
 * References:
 * - .agents/skills/material-design/references/components/search/{specs,guidelines,overview,accessibility}.md
 * - .agents/skills/material-implementation/source/androidx-material3/SearchBar.kt
 * - .agents/skills/material-implementation/source/androidx-material3/tokens/{SearchView,Scrim}Tokens.kt
 */

import type { SearchViewModel } from './model'

import { SearchBar } from '../search-bar'
import { SearchBackAffordance } from './back-affordance'
import { searchDockedBarRadius } from './data'
import { searchContainedHeaderBox } from './layout'

export function SearchBarHeader(props: { model: SearchViewModel }) {
  const m = props.model
  const { tokens, barTokens } = m
  return (
    <SearchBar
      testID={m.baseID()}
      variant="contained"
      value={m.props.query}
      onChange={m.props.onChange}
      placeholder={m.props.placeholder}
      inputRef={node => (m.nodes.barInput = node)}
      leadingIcon={<SearchBackAffordance model={m} />}
      trailingIcon={m.props.trailing}
      onSubmit={q => m.props.onSubmit?.(q)}
      onFocusChange={f => m.props.onFocusChange?.(f)}
      accessibilityLabel={m.props.accessibilityLabel}
      // NOTE: The standalone clamp would cap the full-screen header at 720dp. The docked column already clamps its width.
      constrainWidth={false}
      style={searchContainedHeaderBox({
        docked: m.docked(),
        leadingMargin: tokens.contained.leadingMargin(),
        trailingMargin: tokens.contained.trailingMargin(),
        leadingSpace: tokens.leadingSpace(),
        trailingSpace: tokens.trailingSpace(),
        height: tokens.contained.fullScreen.bar.container.height(),
        radius: searchDockedBarRadius(m.md, tokens, barTokens),
      })}
    />
  )
}
