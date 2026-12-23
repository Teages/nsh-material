/**
 * SearchView's back affordance: the named close action both header layouts share.
 *
 * References:
 * - .agents/skills/material-design/references/components/search/{specs,guidelines,overview,accessibility}.md
 * - .agents/skills/material-implementation/source/androidx-material3/SearchBar.kt
 * - .agents/skills/material-implementation/source/androidx-material3/tokens/{SearchView,Scrim}Tokens.kt
 */

import type { JSX } from 'nsh'
import type { IconProps } from '../../foundation/icon-slot'
import type { SearchViewModel } from './model'

import { InternalGlyph } from '../../foundation/internal-glyph'
import { SearchActionTarget } from './action-target'

/** The back affordance: the house arrow-back glyph, as an icon constructor. */
function BACK_ICON(p: IconProps): JSX.Element {
  return <InternalGlyph name="arrow-back" size={p.size} color={p.color} />
}

export function SearchBackAffordance(props: { model: SearchViewModel }) {
  const m = props.model
  return (
    <SearchActionTarget
      ref={node => (m.nodes.back = node)}
      icon={BACK_ICON}
      iconSize={m.barTokens.icon.size()}
      color={m.tokens.header.leadingIcon.color()}
      accessibilityLabel="Back"
      onPress={m.props.onClose}
      testID={m.testIDOf('back')}
    />
  )
}
