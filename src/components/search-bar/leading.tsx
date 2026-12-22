/**
 * The search bar's leading slot: the house search glyph (or the caller's icon slot) centred on the
 * contained layout's action target, or on the icon's own box in the divided style.
 *
 * References:
 * - .agents/skills/material-design/references/components/search/{specs,guidelines}.md
 * - .agents/skills/material-implementation/source/androidx-material3/SearchBar.kt
 */

import type { SearchBarModel } from './model'

import { View } from 'nsh'
import { RenderIconSlot } from '../../foundation/icon-slot'
import { InternalGlyph } from '../../foundation/internal-glyph'

export function SearchBarLeading(props: { model: SearchBarModel }) {
  const m = props.model
  const target = () => (m.slotted()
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
        {/* A slot the caller gave goes through the icon contract; without one, the house glyph. */}
        <If
          when={m.leading() !== undefined}
          else={<InternalGlyph name="search" size={m.iconSize()} color={m.leadingIconColor()} />}
        >
          <RenderIconSlot slot={m.leading()} size={m.iconSize()} color={m.leadingIconColor()} />
        </If>
      </View>
    </If>
  )
}
