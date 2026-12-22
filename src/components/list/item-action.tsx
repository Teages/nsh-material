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
import { RenderIconSlot } from '../../foundation/icon-slot'
import { createRipple } from '../../foundation/ripple'
import { useCompTokens } from '../../foundation/token/component-tokens'
import { listFocusIndicator } from './colors'
import { MIN_TOUCH_TARGET } from './constants'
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
  /** The pressed row's opacity: the ink's alpha. */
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
      {...(props.itemRef === undefined && props.action.ref === undefined
        ? {}
        : {
            // The list's roving binding and the caller's anchor both take this one node.
            ref: (node: ViewRef) => {
              props.itemRef?.(node)
              props.action.ref?.(node)
            },
          })}
      role="button"
      disabled={disabled()}
      focusable={props.tabStop}
      accessibilityLabel={props.action.accessibilityLabel}
      accessibilityState={props.action.expanded === undefined
        ? undefined
        : { expanded: props.action.expanded }}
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
        : ripple.wrapOnPress(() => props.action.onPress?.())}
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
      {ripple.ink({
        color: props.color,
        opacity: props.pressedOpacity,
      })}
      <RenderIconSlot slot={props.action.content} size={props.size} color={props.color} />
    </View>
  )
}
