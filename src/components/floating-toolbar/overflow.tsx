/**
 * The floating pill's overflow layer: the 48dp MoreVert trigger and the menu carrying the actions the
 * capacity hid.
 *
 * References:
 * - .agents/skills/material-design/references/components/toolbars/
 *   {overview,specs,guidelines,accessibility}.md
 * - .agents/skills/material-implementation/source/androidx-material3/FloatingToolbar.kt
 * - .agents/skills/material-implementation/source/androidx-material3/tokens/FloatingToolbarTokens.kt
 */

import type { ViewRef } from 'nsh'
import type { FloatingToolbarItem } from '../toolbar/action-model'
import type { ToolbarTokenContract } from './tokens'
import type { FloatingToolbarVariant } from './types'

import { signal, View } from 'nsh'
import { InternalGlyph } from '../../foundation/internal-glyph'
import { createRipple } from '../../foundation/ripple'
import { useCompTokens } from '../../foundation/token/component-tokens'
import { useMaterialTheme } from '../../foundation/token/material-theme'
import { Menu, MenuItem } from '../menu'
import { floatingToolbarColors } from './data'
import { floatingToolbarHoverLayer, floatingToolbarOverflowAnchorBox, floatingToolbarOverflowCell, ITEM_CELL, ITEM_ICON_SIZE, toolbarFocusRing } from './layout'
import { TOOLBAR_TOKEN_NAME, TOOLBAR_TOKENS, toolbarHoverInk } from './tokens'

/** The trailing overflow trigger: a 48dp MoreVert pill opening the actions that do not fit. */
export function FloatingToolbarOverflowTrigger(props: {
  variant: () => FloatingToolbarVariant
  hiddenItems: () => FloatingToolbarItem[]
  selected: (id: string) => boolean
  disabled: (id: string) => boolean
  onPress: (id: string) => void
  testID: string
  /** Arrow-key target; the trigger stays its own Tab stop. */
  triggerRef: (node: ViewRef) => void
  triggerOnFocus: () => void
  triggerOnBlur: () => void
}) {
  const open = signal(false)
  const ripple = createRipple()
  const hovered = signal(false)
  let cell: ViewRef | undefined
  const md = useMaterialTheme()
  const tokens = useCompTokens<ToolbarTokenContract>(TOOLBAR_TOKEN_NAME, TOOLBAR_TOKENS)
  const colors = () => floatingToolbarColors({
    variant: props.variant(),
  }, tokens)

  return (
    <View
      testID={props.testID}
      ref={node => (cell = node)}
      style={floatingToolbarOverflowAnchorBox()}
    >
      <View
        ref={node => props.triggerRef(node)}
        role="button"
        accessibilityLabel="More actions"
        accessibilityState={{
          expanded: open(),
        }}
        testID={`${props.testID}-button`}
        onPress={ripple.wrapOnPress(() => open.set(!open()))}
        onMouseEnter={() => hovered.set(true)}
        onMouseLeave={() => hovered.set(false)}
        onFocus={props.triggerOnFocus}
        onBlur={props.triggerOnBlur}
        onTouchStart={ripple.touchProps.onTouchStart}
        onPressDown={ripple.touchProps.onPressDown}
        onPressUp={ripple.touchProps.onPressUp}
        onLayout={ripple.touchProps.onLayout}
        style={floatingToolbarOverflowCell(colors().container)}
        // The layer and the 3dp secondary ring both follow `focus-visible:`: the focus a
        // press leaves behind draws neither.
        focusVisibleStyle={{
          backgroundColor: colors().focusBackground,
          ...toolbarFocusRing(md),
        }}
      >
        {hovered()
          ? (
              <View
                style={floatingToolbarHoverLayer(toolbarHoverInk(tokens[props.variant()], false))}
              />
            )
          : null}
        {ripple.ink(colors().pressed)}
        <InternalGlyph name="more-vert" size={ITEM_ICON_SIZE} color={colors().content} />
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
              label={item().label ?? item().id}
              icon={item().icon}
              selected={props.selected(item().id)}
              disabled={props.disabled(item().id)}
              testID={`${props.testID}-menu-${item().id}`}
              // Toolbar actions are at least 48dp; the later style wins.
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
