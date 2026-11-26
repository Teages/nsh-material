/**
 * `ChipGroup`: a set of chips with ONE Tab stop, the arrow keys roving between them.
 *
 * References:
 * - .agents/skills/material-design/references/components/chips/
 *   {specs,guidelines,overview,accessibility}.md
 * - .agents/skills/material-implementation/source/androidx-material3/Chip.kt
 * - .agents/skills/material-implementation/source/androidx-material3/tokens/
 *   {Assist,Filter,Input,Suggestion}ChipTokens.kt
 * - .agents/skills/material-implementation/source/androidx-material3/tokens/ChipsTokens.kt
 */

import type { ChipGroupProps } from './types'
import { View } from 'nsh'
import { rovingFocus, rovingWebHandoff } from '../../foundation/roving-focus'
import { Chip } from './chip'

/** The hub's "Padding between elements 8dp" as the group's default gap. */
const CHIP_GROUP_GAP = 8

/** A group of chips with ONE Tab stop: the arrow keys move focus and the group never selects. */
export function ChipGroup(props: ChipGroupProps) {
  const orientation = () => props.orientation ?? 'horizontal'
  const roving = rovingFocus({
    count: () => props.items.length,
    // The chip's identity — the same value `Each` keys the rows by, so a
    // re-ordered group keeps the stop and the focus on the same chip.
    id: index => props.items[index]?.id ?? props.items[index]?.label,
    orientation: orientation(),
    wrap: props.wrap ?? false,
    disabled: index => props.items[index]?.disabled === true,
  })
  const handoff = rovingWebHandoff(roving)
  return (
    <View
      role="group"
      accessibilityLabel={props.label}
      testID={props.testID}
      class={props.class}
      style={[
        {
          flexDirection: orientation() === 'vertical'
            ? 'column'
            : 'row',
          // accessibility.md §Horizontal overflow: the group wraps; a caller can override with `style`.
          flexWrap: 'wrap',
          alignItems: 'center',
          columnGap: CHIP_GROUP_GAP,
          rowGap: CHIP_GROUP_GAP,
        },
        props.style,
      ]}
    >
      <Each of={props.items} key={item => item.id ?? item.label}>
        {(itemAccessor, index) => {
          const item = itemAccessor
          const { id: _key, ...config } = item()
          const rovingItem = handoff.itemProps(index(), {
            onFocus: () => item().onFocus?.(),
            onBlur: () => item().onBlur?.(),
          })
          const callerRef = config.ref
          return (
            <Chip
              {...config}
              ref={(node) => {
                rovingItem.ref(node)
                if (typeof callerRef === 'function')
                  callerRef(node)
              }}
              focusable={roving.isStop(index())}
              onFocus={rovingItem.onFocus}
              onBlur={rovingItem.onBlur}
            />
          )
        }}
      </Each>
    </View>
  )
}
