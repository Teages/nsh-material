/**
 * The search bar's pill: the container surface, the focus ring the query field's signal drives, the
 * slot padding and the row of leading slot, query field, trailing group and avatar.
 *
 * References:
 * - .agents/skills/material-design/references/components/search/{specs,guidelines,overview}.md
 * - .agents/skills/material-implementation/source/androidx-material3/SearchBar.kt
 * - .agents/skills/material-implementation/source/androidx-material3/tokens/SearchBarTokens.kt
 */

import type { SearchBarModel } from './model'

import { View } from 'nsh'
import { SearchBarAvatar } from './avatar'
import { SearchBarInput } from './input'
import { searchBarWidthBudget } from './layout'
import { SearchBarLeading } from './leading'
import { SearchBarTrailing } from './trailing'

export function SearchBarBar(props: { model: SearchBarModel }) {
  const m = props.model
  const p = m.props
  const budget = () => searchBarWidthBudget(m.slotWidth(), m.margin())
  /** The clamped box inside the measuring slot, or the variant's own margins when the host sizes it. */
  const box = () => (m.clampWidth()
    ? {
        marginLeft: budget().margin,
        marginRight: budget().margin,
        width: budget().width,
      }
    : {
        marginLeft: m.margin(),
        marginRight: m.margin(),
      })
  return (
    <View
      testID={p.testID}
      class={m.clampWidth()
        ? undefined
        : p.class}
      // The pill is the input's press target: a press on its padding or its leading icon lands
      // the caret in the query field. It is neither a focus stop nor an element (the Input
      // inside is both), and `focusable={false}` keeps a press from blurring a focused input.
      accessible={false}
      focusable={false}
      disabled={p.disabled}
      onPress={p.disabled
        ? undefined
        : () => m.input.node?.focus()}
      style={[
        {
          height: m.barHeight(),
          cursor: p.disabled
            ? undefined
            : 'text',
          borderRadius: m.barRadius(),
          backgroundColor: m.containerColor(),
          ...box(),
          ...(m.containerElevation().boxShadow === null
            ? {}
            : { boxShadow: m.containerElevation().boxShadow }),
          flexDirection: 'row',
          alignItems: 'center',
          paddingLeft: m.hasLeading()
            ? m.slotLeadingSpace()
            : m.bareLeadingSpace(),
          paddingRight: m.hasTrailing()
            ? m.slotTrailingSpace()
            : m.bareTrailingSpace(),
          // NOTE: The non-focusable pill draws the ring from the input's focus signal.
          ...(m.focused()
            ? m.focusRing()
            : {
                outlineWidth: 0,
                outlineStyle: 'none' as const,
              }),
        },
        p.style,
      ]}
      hoverStyle={{
        backgroundColor: m.hoverColor(),
      }}
      // TODO(nsh): Input exposes no per-state placeholder colour, so the bar tracks hover — remove when Input supports it.
      onMouseEnter={() => m.hovered.set(true)}
      onMouseLeave={() => m.hovered.set(false)}
    >
      <SearchBarLeading model={m} />
      <View style={{
        width: m.iconLabelGap(),
      }}
      />
      <SearchBarInput model={m} />
      <View style={{
        width: m.labelTrailingGap(),
      }}
      />
      <SearchBarTrailing model={m} />
      <SearchBarAvatar model={m} />
    </View>
  )
}
