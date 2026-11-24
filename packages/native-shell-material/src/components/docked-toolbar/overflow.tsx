/**
 * The docked run's overflow layer: the MoreVert trigger as the run's last roving item, and the menu
 * carrying the actions the capacity hid.
 *
 * References:
 * - .agents/skills/material-design/references/components/toolbars/
 *   {specs,guidelines,accessibility}.md
 * - .agents/skills/material-3/references/androidx-material3/AppBar.kt
 *   (FlexibleBottomAppBar, BottomAppBarDefaults)
 */

import type { ViewRef } from 'nsh'
import type { DockedToolbarActionItem } from './item-model'
import type { ToolbarTokenContract } from './tokens'
import type { DockedToolbarVariant } from './types'

import { platform, signal, View } from 'nsh'
import { Icon } from '../../foundation/icon'
import { createRipple } from '../../foundation/ripple'
import { useCompTokens } from '../../foundation/token/component-tokens'
import { Menu, MenuItem } from '../menu'
import { dockedToolbarColors } from './data'
import { dockedToolbarHoverLayer, dockedToolbarOverflowCell, ITEM_CELL, ITEM_ICON_SIZE } from './layout'
import { TOOLBAR_TOKEN_NAME, TOOLBAR_TOKENS, toolbarHoverInk } from './tokens'

/** Android draws the native ripple; other platforms render the ported ./ripple ink. */
const IS_ANDROID = platform.os === 'android'

export function DockedToolbarOverflow(props: {
  hiddenItems: () => DockedToolbarActionItem[]
  variant: () => DockedToolbarVariant
  selected: (id: string) => boolean | undefined
  disabled: (id: string) => boolean
  onPress: (id: string) => void
  testID: string
  /** Roving: the trigger is the run's LAST item, right after the actions. */
  tabStop: () => boolean
  triggerRef: (node: ViewRef) => void
  triggerOnFocus: () => void
  triggerOnBlur: () => void
}) {
  const open = signal(false)
  const ripple = createRipple()
  const hovered = signal(false)
  let cell: ViewRef | undefined
  const tokens = useCompTokens<ToolbarTokenContract>(TOOLBAR_TOKEN_NAME, TOOLBAR_TOKENS)
  const colors = () => dockedToolbarColors({
    variant: props.variant(),
  }, tokens)
  return (
    <View
      testID={props.testID}
      ref={node => (cell = node)}
      style={{ position: 'relative', width: ITEM_CELL, height: ITEM_CELL }}
    >
      <View
        ref={node => props.triggerRef(node)}
        role="button"
        focusable={props.tabStop()}
        accessibilityLabel="More actions"
        accessibilityState={{
          expanded: open(),
        }}
        onMouseEnter={() => hovered.set(true)}
        onMouseLeave={() => hovered.set(false)}
        onFocus={props.triggerOnFocus}
        onBlur={props.triggerOnBlur}
        testID={`${props.testID}-button`}
        onPress={() => open.set(!open())}
        onTouchStart={ripple.touchProps.onTouchStart}
        onPressDown={ripple.touchProps.onPressDown}
        onPressUp={ripple.touchProps.onPressUp}
        onLayout={ripple.touchProps.onLayout}
        android={{
          ripple: {
            color: colors().ripple,
            foreground: true,
          },
        }}
        style={dockedToolbarOverflowCell(colors().container)}
        focusStyle={{ backgroundColor: colors().focusBackground }}
      >
        {hovered()
          ? (
              <View
                style={dockedToolbarHoverLayer(toolbarHoverInk(tokens[props.variant()], false))}
              />
            )
          : null}
        {IS_ANDROID
          ? null
          : ripple.ink(colors().stateLayer)}
        <Icon name="more-vert" size={ITEM_ICON_SIZE} color={colors().content} />
      </View>
      <Menu
        anchor={cell}
        open={open()}
        onDismiss={() => open.set(false)}
        align="top"
        testID={`${props.testID}-menu`}
      >
        <Each of={props.hiddenItems()} key={item => item.id}>
          {item => (
            <MenuItem
              // The hidden action keeps its accessible name (`accessibilityLabel` over `label`).
              label={item().accessibilityLabel ?? item().label ?? item().id}
              icon={item().icon}
              selected={props.selected(item().id)}
              disabled={props.disabled(item().id)}
              testID={`${props.testID}-menu-${item().id}`}
              // Toolbar actions are at least 48dp; the menu row's own minimum is shorter.
              style={{ minHeight: ITEM_CELL }}
              onPress={() => {
                props.onPress(item().id)
                open.set(false)
              }}
            />
          )}
        </Each>
      </Menu>
    </View>
  )
}
