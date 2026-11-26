/**
 * The search bar's avatar slot: the caller's content clipped to the 30dp circle staged in the
 * contained layout's action target.
 *
 * References:
 * - .agents/skills/material-design/references/components/search/{specs,guidelines}.md
 * - .agents/skills/material-implementation/source/androidx-material3/SearchBar.kt
 * - .agents/skills/material-implementation/source/androidx-material3/tokens/SearchBarTokens.kt
 */

import type { SearchBarModel } from './model'

import { View } from 'nsh'

export function SearchBarAvatar(props: { model: SearchBarModel }) {
  const m = props.model
  const p = m.props
  return (
    <If when={p.avatar !== undefined}>
      <View
        testID={p.testID != null
          ? `${p.testID}-avatar`
          : undefined}
        style={{
          width: m.actionTarget(),
          height: m.actionTarget(),
          alignItems: 'center',
          justifyContent: 'center',
        }}
      >
        <View
          style={{
            width: m.avatarSize(),
            height: m.avatarSize(),
            borderRadius: m.avatarRadius(),
            overflow: 'hidden',
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          {p.avatar}
        </View>
      </View>
    </If>
  )
}
