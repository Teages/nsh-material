/**
 * ListItem's supplementary action layer: one trailing action of a multi-action row, with its own
 * press host, ripple and accessible name.
 *
 * References:
 * - .agents/skills/material-design/references/components/lists/
 *   {specs,guidelines,accessibility}.md
 * - .agents/skills/material-implementation/source/androidx-material3/
 *   {ListItem,ListItemDefaults,SwipeToDismissBox}.kt
 * - .agents/skills/material-implementation/source/androidx-material3/tokens/ListTokens.kt
 */

import type { ViewRef } from 'nsh'
import type { ListTokenContract } from './tokens'
import type { ListItemAction } from './types'

import { signal, View } from 'nsh'
import { createRipple } from '../../foundation/ripple'
import { useCompTokens } from '../../foundation/token/component-tokens'
import { listFocusIndicator } from './colors'
import { IS_ANDROID, MIN_TOUCH_TARGET } from './constants'
import { renderSlot } from './slot'
import { LIST_TOKEN_NAME, LIST_TOKENS } from './tokens'

/** One supplementary trailing action of a multi-action row: its own press host, ripple and name. */
export function ListItemActionButton(props: {
  action: ListItemAction
  color: string
  size: number
  /** The row's container height; the target fills it (specs.md Measurements). */
  rowHeight: number
  /** The row's vertical padding the target cancels so it reaches the row edges. */
  padY: number
  /** The pressed row's opacity: the ink's alpha (the native ripple keeps the opaque colour). */
  pressedOpacity: number
  rowDisabled?: boolean
  /** The element's flat-run Tab stop (a disabled action is never one). */
  tabStop?: boolean
  itemRef?: (node: ViewRef) => void
  itemOnFocus?: () => void
  itemOnBlur?: () => void
  testID?: string
}) {
  const ripple = createRipple()
  const tokens = useCompTokens<ListTokenContract>(LIST_TOKEN_NAME, LIST_TOKENS)
  const focused = signal(false)
  const disabled = () => props.rowDisabled === true || props.action.disabled === true
  const target = () => Math.max(MIN_TOUCH_TARGET, props.rowHeight)
  return (
    <View
      // An undefined `ref`/handler is not a no-op in the engine ("no setter for property").
      {...(props.itemRef === undefined
        ? {}
        : { ref: props.itemRef })}
      role="button"
      disabled={disabled()}
      focusable={props.tabStop}
      accessibilityLabel={props.action.accessibilityLabel}
      testID={props.testID}
      onFocus={() => {
        focused.set(true)
        props.itemOnFocus?.()
      }}
      onBlur={() => {
        focused.set(false)
        props.itemOnBlur?.()
      }}
      onPress={disabled()
        ? undefined
        : () => props.action.onPress?.()}
      onTouchStart={(e) => {
        if (!disabled())
          ripple.touchProps.onTouchStart(e)
      }}
      onPressDown={(e) => {
        if (!disabled())
          ripple.touchProps.onPressDown(e)
      }}
      onPressUp={ripple.touchProps.onPressUp}
      onLayout={ripple.touchProps.onLayout}
      // NOTE: the native ripple still takes the opaque icon colour (a full-strength
      // splash) while the ported ink follows the pressed row.
      android={{
        ripple: { color: props.color, foreground: true },
      }}
      style={{
        width: MIN_TOUCH_TARGET,
        height: target(),
        marginTop: -props.padY,
        marginBottom: -props.padY,
        alignItems: 'center',
        justifyContent: 'center',
        overflow: 'hidden',
        borderRadius: target() / 2,
      }}
      focusVisibleStyle={listFocusIndicator(tokens)}
    >
      {IS_ANDROID
        ? null
        : ripple.ink({
            color: props.color,
            opacity: props.pressedOpacity,
          })}
      {renderSlot(props.action.content, props.color, props.size)}
    </View>
  )
}
