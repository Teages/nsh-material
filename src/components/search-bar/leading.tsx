/**
 * The search bar's leading slot: the search glyph (or the caller's icon) centred on the contained
 * layout's action target, or on the icon's own box in the divided style.
 *
 * References:
 * - .agents/skills/material-design/references/components/search/{specs,guidelines}.md
 * - .agents/skills/material-implementation/source/androidx-material3/SearchBar.kt
 */

import type { SearchBarModel } from './model'

import { View } from 'nsh'
import { renderIconSlot } from './icon-slot'

export function SearchBarLeading(props: { model: SearchBarModel }) {
  const m = props.model
  const target = () => (m.contained()
    ? m.actionTarget()
    : m.iconSize())
  return (
    <If when={m.hasLeading()}>
      <View
        style={{
          width: target(),
          height: target(),
          alignItems: 'center',
          justifyContent: 'center',
        }}
      >
        {renderIconSlot(
          m.leading(),
          m.iconSize(),
          m.leadingIconColor(),
        )}
      </View>
    </If>
  )
}
