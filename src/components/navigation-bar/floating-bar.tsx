/**
 * The floating navigation bar: a rounded pill container holding full-content
 * indicator destinations (`FloatingNavigationBarItem`).
 *
 * Selection follows the family's controlled shape (`items` + `value` + `onChange`); omitting
 * `value` selects uncontrolled, starting from `defaultValue` (or the first enabled
 * destination). The destinations are ONE Tab stop (foundation/roving-focus): Left/Right move
 * the focus, Home/End jump to the ends, and Enter/Space presses the focused destination.
 *
 * References:
 * - .agents/skills/material-implementation/source/androidx-material3/FloatingNavigationBar.kt
 *   (FloatingNavigationBarItem; the bar composes full-indicator items)
 * - .agents/skills/material-design/references/components/navigation-bar/
 *   {specs,guidelines,accessibility}.md
 */

import type { FloatingNavigationBarTokenContract } from './floating-tokens'
import type { FloatingNavigationBarProps } from './types'

import { signal, View } from 'nsh'
import { rovingFocus, rovingWebHandoff } from '../../foundation/roving-focus'
import { useCompTokens } from '../../foundation/token/component-tokens'
import { useMaterialTheme } from '../../foundation/token/material-theme'
import { cornerRadiusFrom } from '../../foundation/token/read'
import { FloatingNavigationBarItem } from './floating-cell'
import {
  FLOATING_NAVIGATION_BAR_TOKEN_NAME,
  FLOATING_NAVIGATION_BAR_TOKENS,
} from './floating-tokens'

/** The floating pill bar of full-content indicator destinations. */
export function FloatingNavigationBar(props: FloatingNavigationBarProps) {
  const tokens = useCompTokens<FloatingNavigationBarTokenContract>(
    FLOATING_NAVIGATION_BAR_TOKEN_NAME,
    FLOATING_NAVIGATION_BAR_TOKENS,
  )
  const md = useMaterialTheme()
  /** Uncontrolled selection, written by a press when the caller omits `value`. */
  const uncontrolled = signal<string | undefined>(undefined)
  const firstEnabledId = () => props.items.find(item => item.disabled !== true)?.id
  const selectedId = () => props.value !== undefined
    ? props.value
    : (uncontrolled() ?? props.defaultValue ?? firstEnabledId() ?? '')
  const select = (id: string) => {
    if (props.value === undefined)
      uncontrolled.set(id)
    props.onChange?.(id)
  }

  // ONE Tab stop: Left/Right move the focus (disabled destinations skipped), Home/End reach
  // the ends. Enter/Space activates the focused destination through its press host.
  const roving = rovingFocus({
    count: () => props.items.length,
    // The destination's identity: a re-ordered bar keeps the stop on its destination.
    id: index => props.items[index]?.id,
    orientation: 'horizontal',
    disabled: index => props.items[index]?.disabled === true,
  })
  const handoff = rovingWebHandoff(roving)

  const containerRadius = () => cornerRadiusFrom(
    md,
    tokens.container.shape(),
    tokens.container.height(),
  )
  const elevation = () => tokens.container.elevation()

  return (
    <View
      role="tablist"
      testID={props.testID}
      class={props.class}
      style={[
        {
          flexDirection: 'row',
          alignItems: 'center',
          alignSelf: 'center',
          minHeight: tokens.container.height(),
          paddingStart: tokens.container.horizontalPadding(),
          paddingEnd: tokens.container.horizontalPadding(),
          columnGap: tokens.container.betweenSpace(),
          backgroundColor: tokens.container.color(),
          boxShadow: elevation().boxShadow ?? undefined,
          borderRadius: containerRadius(),
        },
        props.style,
      ]}
    >
      <Each of={props.items} key={item => item.id}>
        {(item, index) => {
          const at = index()
          const rovingItem = handoff.itemProps(at, {})
          return (
            <FloatingNavigationBarItem
              item={item()}
              selected={selectedId() === item().id}
              onPress={select}
              testID={props.testID}
              focusable={roving.isStop(at)}
              ref={rovingItem.ref}
              onFocus={rovingItem.onFocus}
              onBlur={rovingItem.onBlur}
            />
          )
        }}
      </Each>
    </View>
  )
}
