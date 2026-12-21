/**
 * The floating pill's action cell: one 48dp icon (or icon + label) button with its interaction state
 * layers, its ink and its a11y name/state.
 *
 * References:
 * - .agents/skills/material-design/references/components/toolbars/
 *   {overview,specs,guidelines,accessibility}.md
 * - .agents/skills/material-implementation/source/androidx-material3/FloatingToolbar.kt
 * - .agents/skills/material-implementation/source/androidx-material3/tokens/FloatingToolbarTokens.kt
 */

import type { JSX, ViewRef } from 'nsh'
import type { FloatingToolbarIcon, FloatingToolbarItem } from '../toolbar/action-model'
import type { ToolbarItemInteraction, ToolbarTokenContract } from './tokens'
import type { FloatingToolbarVariant } from './types'

import { signal, Text, View } from 'nsh'
import { Icon, iconData, iconName, isIconSource } from '../../foundation/icon'
import { createRipple } from '../../foundation/ripple'
import { useCompTokens } from '../../foundation/token/component-tokens'
import { useMaterialTheme } from '../../foundation/token/material-theme'
import { floatingToolbarColors, floatingToolbarMorphTransition } from './data'
import { floatingToolbarHoverLayer, floatingToolbarInkClip, floatingToolbarItemBox, ITEM_ICON_SIZE, toolbarFocusRing } from './layout'
import { TOOLBAR_TOKEN_NAME, TOOLBAR_TOKENS, toolbarHoverInk } from './tokens'

/** An icon slot: a name becomes a sized, colored Icon; an element fades when disabled. */
function renderIconSlot(
  spec: FloatingToolbarIcon,
  size: number,
  color: string,
  disabled: boolean,
  disabledOpacity: number,
): JSX.Element {
  const icon
    = isIconSource(spec)
      ? <Icon name={iconName(spec)} icon={iconData(spec)} size={size} color={color} />
      : spec
  return disabled
    ? <View style={{ opacity: disabledOpacity }}>{icon}</View>
    : icon
}

/** One action row; module-level so the visible and scroll-mode rows share it. */
export function FloatingToolbarItemCell(props: {
  item: () => FloatingToolbarItem
  horiz: () => boolean
  expanded: () => boolean
  variant: () => FloatingToolbarVariant
  selected: () => boolean
  /** The toolbar owns a selection: the item reports aria-pressed. */
  selectable: () => boolean
  disabled: () => boolean
  testID: () => string
  onPress: (id: string) => void
  /** Arrow-key target; every enabled item stays its own Tab stop. */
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
  const label = () => props.item().label
  const a11yLabel = () =>
    props.item().accessibilityLabel
    ?? props.item().label
    ?? iconName(props.item().icon)?.replace(/-/g, ' ')
    ?? 'action'
  const colors = () =>
    floatingToolbarColors(
      {
        selected: props.selected(),
        disabled: props.disabled(),
        interaction: interaction(),
        variant: props.variant(),
      },
      tokens,
    )
  const showLabel = () => props.expanded() && label() != null

  return (
    <View
      {...(props.itemRef === undefined
        ? {}
        : { ref: props.itemRef })}
      role="button"
      disabled={props.disabled()}
      accessibilityLabel={a11yLabel()}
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
      onLayout={ripple.touchProps.onLayout}
      style={[
        floatingToolbarItemBox({
          horizontal: props.horiz(),
          labeled: showLabel(),
        }),
        {
          backgroundColor: colors().container,
          transitionProperty: 'backgroundColor',
          ...floatingToolbarMorphTransition(md),
        },
      ]}
      // The layer and the 3dp secondary ring both follow `focus-visible:`: the focus a
      // press leaves behind draws neither. The pill itself draws none: every interaction
      // belongs to the elements inside it (toolbars/accessibility.md §Interaction & style).
      focusVisibleStyle={{
        backgroundColor: colors().focusBackground,
        ...toolbarFocusRing(md),
      }}
    >
      {hovered() && !pressed()
        ? (
            <View
              style={floatingToolbarHoverLayer(
                toolbarHoverInk(tokens[props.variant()], props.selected()),
              )}
            />
          )
        : null}
      {ripple.ink(colors().pressed, floatingToolbarInkClip())}
      {renderIconSlot(
        props.item().icon,
        ITEM_ICON_SIZE,
        colors().content,
        props.disabled(),
        tokens.standard.disabled.icon.opacity(),
      )}
      {showLabel()
        ? (
            <Text
              style={[
                tokens.item.labelText.type(),
                {
                  color: colors().label,
                  textAlign: props.horiz()
                    ? undefined
                    : 'center',
                },
              ]}
            >
              {label() as string}
            </Text>
          )
        : null}
    </View>
  )
}
