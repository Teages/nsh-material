/**
 * `ChipGroup`: a set of chips with ONE Tab stop, the arrow keys roving between them.
 *
 * References:
 * - .agents/skills/material-design/references/components/chips/
 *   {specs,guidelines,overview,accessibility}.md
 * - .agents/skills/material-3/references/androidx-material3/Chip.kt
 * - .agents/skills/material-3/references/androidx-material3/tokens/
 *   {Assist,Filter,Input,Suggestion}ChipTokens.kt
 * - .agents/skills/material-3/references/androidx-material3/tokens/ChipsTokens.kt
 */

import type { ViewRef } from 'nsh'
import type { ChipGroupProps } from './types'
import { cleanup, effect, platform, View } from 'nsh'
import { rovingFocus } from '../../foundation/roving-focus'
import { Chip } from './chip'

/** Web hit-tests the border box; `hitSlop` never grows `elementFromPoint`. */
const IS_WEB = platform.os === 'web'

/** The hub's "Padding between elements 8dp" as the group's default gap. */
const CHIP_GROUP_GAP = 8

/** A group of chips with ONE Tab stop: the arrow keys move focus and the group never selects. */
export function ChipGroup(props: ChipGroupProps) {
  const orientation = () => props.orientation ?? 'horizontal'
  const roving = rovingFocus({
    count: () => props.items.length,
    orientation: orientation(),
    wrap: props.wrap ?? false,
    disabled: index => props.items[index]?.disabled === true,
  })
  /**
   * NOTE: web drops keyboard focus onto the body when a stop loses `focusable`, so refocus after the
   * commit; a handoff blur (active already moved) must not end the session.
   */
  const nodes: (ViewRef | undefined)[] = []
  let keyboardInside = false
  effect(() => {
    const index = roving.active()
    if (!IS_WEB || !keyboardInside || index < 0)
      return
    const node = nodes[index]
    if (node === undefined)
      return
    const timer = setTimeout(() => {
      if (!keyboardInside || roving.active() !== index)
        return
      node.focus()
    }, 0)
    cleanup(() => clearTimeout(timer))
  })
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
          const rovingItem = roving.itemProps(index())
          const callerRef = config.ref
          return (
            <Chip
              {...config}
              ref={(node) => {
                nodes[index()] = node
                rovingItem.ref(node)
                if (typeof callerRef === 'function')
                  callerRef(node)
              }}
              focusable={roving.isStop(index())}
              onFocus={() => {
                keyboardInside = true
                rovingItem.onFocus()
                item().onFocus?.()
              }}
              onBlur={() => {
                if (roving.active() !== index())
                  return
                keyboardInside = false
                rovingItem.onBlur()
                item().onBlur?.()
              }}
            />
          )
        }}
      </Each>
    </View>
  )
}
