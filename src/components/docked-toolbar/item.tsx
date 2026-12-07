/**
 * The docked run's action cell: the 48dp icon button with its interaction state layers and ink, or
 * the button family's own `IconButton` when the action carries an `emphasis`/`width`.
 *
 * References:
 * - .agents/skills/material-design/references/components/toolbars/
 *   {specs,guidelines,accessibility}.md
 * - .agents/skills/material-implementation/source/androidx-material3/AppBar.kt
 *   (FlexibleBottomAppBar, BottomAppBarDefaults)
 */

import type { Bounds, JSX, ViewRef } from 'nsh'
import type { DockedToolbarActionItem } from './item-model'
import type { ToolbarItemInteraction, ToolbarTokenContract } from './tokens'
import type { DockedToolbarVariant } from './types'

import { signal, View } from 'nsh'
import { Icon, iconData, iconName, isIconSource } from '../../foundation/icon'
import { createRipple } from '../../foundation/ripple'
import { useCompTokens } from '../../foundation/token/component-tokens'
import { useMaterialTheme } from '../../foundation/token/material-theme'
import { cornerRadiusFrom } from '../../foundation/token/read'
import { IconButton } from '../button'
import { dockedToolbarColors } from './data'
import { dockedToolbarActionCell, dockedToolbarHoverLayer, ITEM_CELL, ITEM_ICON_SIZE, toolbarFocusRing } from './layout'
import { TOOLBAR_TOKEN_NAME, TOOLBAR_TOKENS, toolbarHoverInk } from './tokens'

export function DockedToolbarActionCell(props: {
  item: () => DockedToolbarActionItem
  variant: () => DockedToolbarVariant
  selected: () => boolean
  /** Selection mode: the item is one of the toolbar's toggle buttons. */
  selectable: () => boolean
  disabled: () => boolean
  testID: () => string
  onPress: (id: string) => void
  /** Docked between-item spacing after this cell (0 after the last action). */
  trailingSpace: () => number
  onItemLayout?: (id: string, bounds: Bounds) => void
  /** Roving: whether this STANDARD cell is the run's single Tab stop. */
  tabStop?: () => boolean
  itemRef?: (node: ViewRef) => void
  itemOnFocus?: () => void
  itemOnBlur?: () => void
}) {
  const ripple = createRipple()
  const tokens = useCompTokens<ToolbarTokenContract>(TOOLBAR_TOKEN_NAME, TOOLBAR_TOKENS)
  const md = useMaterialTheme()
  const hovered = signal(false)
  const focused = signal(false)
  const pressed = signal(false)
  const interaction = (): ToolbarItemInteraction =>
    pressed()
      ? 'pressed'
      : focused()
        ? 'focused'
        : hovered()
          ? 'hovered'
          : 'rest'
  const colors = () =>
    dockedToolbarColors(
      {
        variant: props.variant(),
        selected: props.selected(),
        disabled: props.disabled(),
        interaction: interaction(),
      },
      tokens,
    )
  const a11yLabel = () =>
    props.item().accessibilityLabel
    ?? props.item().label
    ?? iconName(props.item().icon)?.replace(/-/g, ' ')
    ?? 'action'
  /**
   * An emphasized action is the button family's own `IconButton` with the caller's
   * variant/width; it stays a roving item through IconButton's additive focus channels.
   */
  const emphasized = () =>
    props.item().emphasis !== undefined || props.item().width !== undefined

  if (emphasized()) {
    return (
      <View
        style={{
          marginRight: props.trailingSpace(),
          flexShrink: 0,
        }}
        onLayout={({ bounds }) => props.onItemLayout?.(props.item().id, bounds)}
      >
        <IconButton
          variant={props.item().emphasis ?? 'standard'}
          width={props.item().width ?? 'default'}
          icon={props.item().icon}
          accessibilityLabel={a11yLabel()}
          {...(props.selectable()
            ? {
                selected: props.selected(),
              }
            : {})}
          disabled={props.disabled()}
          focusable={props.tabStop?.()}
          {...(props.itemRef === undefined
            ? {}
            : { ref: props.itemRef })}
          {...(props.itemOnFocus === undefined
            ? {}
            : { onFocus: props.itemOnFocus })}
          {...(props.itemOnBlur === undefined
            ? {}
            : { onBlur: props.itemOnBlur })}
          onPress={() => {
            if (props.disabled())
              return
            props.onPress(props.item().id)
          }}
          testID={props.testID()}
        />
      </View>
    )
  }

  return (
    <View
      // Spread, never `ref={props.itemRef}`: the compiler writes a ref value that is
      // neither a signal nor a function back into `props`, which is read-only — the write throws.
      {...(props.itemRef === undefined
        ? {}
        : { ref: props.itemRef })}
      role="button"
      focusable={props.tabStop?.()}
      disabled={props.disabled()}
      accessibilityLabel={a11yLabel()}
      // A selectable item is a toggle button: `pressed` is the button role's state
      // (aria-pressed; `selected` would be aria-selected, which a button does not take).
      accessibilityState={props.selectable()
        ? {
            pressed: props.selected(),
          }
        : undefined}
      testID={props.testID()}
      onPress={props.disabled()
        ? undefined
        : ripple.wrapOnPress(() => props.onPress(props.item().id))}
      onTouchStart={(e) => {
        if (!props.disabled())
          ripple.touchProps.onTouchStart(e)
      }}
      onMouseEnter={() => {
        if (!props.disabled())
          hovered.set(true)
      }}
      onMouseLeave={() => {
        hovered.set(false)
      }}
      onFocus={() => {
        if (!props.disabled())
          focused.set(true)
        props.itemOnFocus?.()
      }}
      onBlur={() => {
        focused.set(false)
        props.itemOnBlur?.()
      }}
      onPressDown={(e) => {
        if (props.disabled())
          return
        pressed.set(true)
        ripple.touchProps.onPressDown(e)
      }}
      onPressUp={() => {
        pressed.set(false)
        ripple.touchProps.onPressUp()
      }}
      onLayout={({ bounds }) => {
        ripple.touchProps.onLayout({ bounds })
        props.onItemLayout?.(props.item().id, bounds)
      }}
      style={dockedToolbarActionCell({
        trailingSpace: props.trailingSpace(),
        container: colors().container,
        radius: cornerRadiusFrom(md, 'full', ITEM_CELL),
      })}
      // The layer and the 3dp secondary ring both follow `focus-visible:`: the focus a
      // press leaves behind draws neither. The bar itself draws none: every interaction
      // belongs to the elements inside it (toolbars/accessibility.md §Interaction & style).
      focusVisibleStyle={{
        backgroundColor: colors().focusBackground,
        ...toolbarFocusRing(md),
      }}
    >
      {hovered() && !pressed()
        ? (
            <View
              style={dockedToolbarHoverLayer(
                toolbarHoverInk(tokens[props.variant()], props.selected()),
              )}
            />
          )
        : null}
      {ripple.ink(colors().pressed)}
      {isIconSource(props.item().icon)
        ? (
            <Icon
              name={iconName(props.item().icon)}
              icon={iconData(props.item().icon)}
              size={ITEM_ICON_SIZE}
              color={colors().content}
            />
          )
        : props.disabled()
          ? (
              <View style={{
                opacity: tokens.standard.disabled.icon.opacity(),
              }}
              >
                {props.item().icon as JSX.Element}
              </View>
            )
          : (
              (props.item().icon as JSX.Element)
            )}
    </View>
  )
}
