/**
 * The docked run's overflow layer: the MoreVert trigger as the run's last roving item, and the menu
 * carrying the actions the capacity hid.
 *
 * References:
 * - .agents/skills/material-design/references/components/toolbars/
 *   {specs,guidelines,accessibility}.md
 * - .agents/skills/material-implementation/source/androidx-material3/AppBar.kt
 *   (FlexibleBottomAppBar, BottomAppBarDefaults)
 */

import type { ViewRef } from 'nsh'
import type { DockedToolbarActionItem } from './item-model'
import type { ToolbarTokenContract } from './tokens'
import type { DockedToolbarVariant } from './types'

import { signal, View } from 'nsh'
import { InternalGlyph } from '../../foundation/internal-glyph'
import { createRipple } from '../../foundation/ripple'
import { useCompTokens } from '../../foundation/token/component-tokens'
import { useMaterialTheme } from '../../foundation/token/material-theme'
import { Menu, MenuItem } from '../menu'
import { dockedToolbarColors } from './data'
import { dockedToolbarHoverLayer, dockedToolbarOverflowCell, ITEM_CELL, ITEM_ICON_SIZE, toolbarFocusRing } from './layout'
import { TOOLBAR_TOKEN_NAME, TOOLBAR_TOKENS, toolbarHoverInk } from './tokens'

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
  const md = useMaterialTheme()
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
        onPress={ripple.wrapOnPress(() => open.set(!open()))}
        onTouchStart={ripple.touchProps.onTouchStart}
        onPressDown={ripple.touchProps.onPressDown}
        onPressUp={ripple.touchProps.onPressUp}
        onLayout={ripple.touchProps.onLayout}
        style={dockedToolbarOverflowCell(colors().container)}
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
                style={dockedToolbarHoverLayer(toolbarHoverInk(tokens[props.variant()], false))}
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
