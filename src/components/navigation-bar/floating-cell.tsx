/**
 * One floating navigation destination: a role="tab" press host whose full-content pill
 * indicator encloses BOTH the icon and the label (androidx `FullIndicatorNavigationItem`
 * driven by `FloatingNavigationBarItem`).
 *
 * The press host is the pill frame: the indicator layer fills it behind the content, the
 * state layer (hover / focus overlays + pressed ink) fills it above the indicator, and the
 * keyboard focus ring (3dp, `focusVisibleStyle`) outlines it.
 *
 * References:
 * - .agents/skills/material-implementation/source/androidx-material3/FloatingNavigationBar.kt
 * - .agents/skills/material-implementation/source/androidx-material3/NavigationItem.kt
 */

import type { ViewStyle } from 'nsh'
import type { ComponentTokenTree } from '../../foundation/token/component-tokens'
import type { FloatingNavigationBarTokenContract } from './floating-tokens'
import type { FloatingNavigationBarItemProps } from './types'

import { createAnimatedValue, effect, signal, Text, View } from 'nsh'
import { RenderIconSlot } from '../../foundation/icon-slot'
import { springPresetFrom, springTo } from '../../foundation/motion'
import { createRipple } from '../../foundation/ripple'
import { withAlpha } from '../../foundation/style'
import { useCompTokens } from '../../foundation/token/component-tokens'
import { useMaterialTheme } from '../../foundation/token/material-theme'
import { cornerRadiusFrom } from '../../foundation/token/read'
import { Badge, BadgeSlot } from '../badge'
import { navigationBarBadgeState } from './badge-state'
import { navigationBarIconState } from './data'
import {
  FLOATING_NAVIGATION_BAR_TOKEN_NAME,
  FLOATING_NAVIGATION_BAR_TOKENS,
} from './floating-tokens'
import { navigationBarBadgeStyle, navigationBarIconBoxStyle } from './layout'

/** The colours one floating destination paints for its selection/disabled state. */
function floatingItemColors(
  state: {
    selected: boolean
    disabled: boolean
  },
  tokens: ComponentTokenTree<FloatingNavigationBarTokenContract>,
) {
  const rows = state.selected
    ? tokens.item.active
    : tokens.item.inactive
  const hovered = rows.hovered.stateLayer()
  const focused = rows.focused.stateLayer()
  const pressed = rows.pressed.stateLayer()
  if (state.disabled) {
    // androidx dims the inactive content colours to 0.38; the indicator stays undimmed.
    return {
      indicator: tokens.item.active.indicator.color(),
      icon: tokens.item.disabled.icon.color(),
      label: tokens.item.disabled.labelText.color(),
      hoverOverlay: 'transparent',
      focusOverlay: 'transparent',
      pressed,
    }
  }
  return {
    indicator: tokens.item.active.indicator.color(),
    icon: rows.icon.color(),
    label: rows.labelText.color(),
    // Translucent, so a selected pill shows through; an opaque blend would hide it.
    hoverOverlay: withAlpha(hovered.color, hovered.opacity),
    focusOverlay: withAlpha(focused.color, focused.opacity),
    pressed,
  }
}

/** The 3dp keyboard focus ring, read from the floating bar's focus rows. */
function floatingFocusRing(
  tokens: ComponentTokenTree<FloatingNavigationBarTokenContract>,
): ViewStyle {
  const thickness = tokens.focus.indicator.thickness()
  const offset = tokens.focus.indicator.outlineOffset()
  if (thickness === null || offset === null)
    return {}
  return {
    outlineWidth: thickness,
    outlineColor: tokens.focus.indicator.color(),
    outlineOffset: offset,
    outlineStyle: 'solid',
  }
}

/** One destination: full-content pill indicator, icon (with its badge anchor) and label. */
export function FloatingNavigationBarItem(props: FloatingNavigationBarItemProps) {
  const tokens = useCompTokens<FloatingNavigationBarTokenContract>(
    FLOATING_NAVIGATION_BAR_TOKEN_NAME,
    FLOATING_NAVIGATION_BAR_TOKENS,
  )
  const md = useMaterialTheme()
  const ripple = createRipple()
  const hovered = signal(false)
  const focused = signal(false)
  const pressed = signal(false)

  const item = () => props.item
  const selected = () => props.selected === true
  const disabled = () => item().disabled === true
  // `iconPosition: 'start'` puts the icon before the label; default stacks them.
  const horizontal = () => item().iconPosition === 'start'
  const indicator = () => tokens.item.activeIndicator
  const radius = () => cornerRadiusFrom(md, indicator().shape(), indicator().height())
  const colors = () => floatingItemColors(
    {
      selected: selected(),
      disabled: disabled(),
    },
    tokens,
  )
  const badge = () => navigationBarBadgeState(item(), selected())
  /** The item is ONE element: the badge's text joins its name AFTER the destination. */
  const accessibilityName = () => {
    const name = item().accessibilityLabel ?? item().label
    const text = badge().text
    return text === ''
      ? name
      : `${name}, ${text}`
  }
  const iconState = () => navigationBarIconState({
    icon: item().icon,
    activeIcon: item().activeIcon,
    selected: selected(),
  })
  const iconSize = () => tokens.item.icon.size()
  const cellTestID = () => props.testID
    ? `${props.testID}-${item().id}`
    : item().id

  // The pill expands from its centre (scaleX) while fading, on androidx's spatial/effects
  // pair; `springTo` lands at once under reduced motion.
  const expand = createAnimatedValue(selected()
    ? 1
    : 0)
  const appear = createAnimatedValue(selected()
    ? 1
    : 0)
  effect(() => {
    const on = selected()
    void springTo(expand, on ? 1 : 0, springPresetFrom(md, 'fastSpatial'))
    void springTo(appear, on ? 1 : 0, springPresetFrom(md, 'fastEffects'))
  })

  /** The badge slot's child: the caller's element or the family-drawn value. */
  const badgeElement = () => {
    const value = item().badgeValue
    if (item().badge !== undefined || value === undefined)
      return item().badge
    return (
      <Badge
        count={value.count}
        dot={value.dot}
        showZero={value.showZero}
        accessibilityLabel={value.label}
      />
    )
  }

  return (
    <View
      ref={props.ref}
      role="tab"
      focusable={props.focusable ?? true}
      disabled={disabled()}
      accessibilityLabel={accessibilityName()}
      accessibilityState={disabled()
        ? {
            selected: selected(),
            disabled: true,
          }
        : {
            selected: selected(),
          }}
      testID={cellTestID()}
      class={props.class}
      onPress={disabled()
        ? undefined
        : ripple.wrapOnPress(() => props.onPress?.(item().id))}
      onTouchStart={(e) => {
        if (!disabled())
          ripple.touchProps.onTouchStart(e)
      }}
      onMouseEnter={() => {
        if (!disabled())
          hovered.set(true)
      }}
      onMouseLeave={() => {
        hovered.set(false)
      }}
      onFocus={() => {
        if (!disabled())
          focused.set(true)
        props.onFocus?.()
      }}
      onBlur={() => {
        focused.set(false)
        props.onBlur?.()
      }}
      onPressDown={(e) => {
        if (disabled())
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
        {
          position: 'relative',
          flexShrink: 0,
          // The indicator fills the minimum interactive frame (androidx defaultMinSize).
          minWidth: indicator().minWidth(),
          minHeight: indicator().height(),
          flexDirection: horizontal()
            ? 'row'
            : 'column',
          alignItems: 'center',
          justifyContent: 'center',
          // The indicator's padding around its whole content block.
          paddingTop: indicator().verticalPadding(),
          paddingBottom: indicator().verticalPadding(),
          paddingStart: horizontal()
            ? indicator().startIconHorizontalPadding()
            : indicator().topIconHorizontalPadding(),
          paddingEnd: horizontal()
            ? indicator().startIconHorizontalPadding()
            : indicator().topIconHorizontalPadding(),
          columnGap: horizontal()
            ? indicator().startIconLabelSpace()
            : 0,
          rowGap: horizontal()
            ? 0
            : indicator().topIconLabelSpace(),
          borderRadius: radius(),
        },
        props.style,
      ]}
      focusVisibleStyle={disabled()
        ? {}
        : floatingFocusRing(tokens)}
    >
      {/* The full-content pill indicator: behind BOTH the icon and the label. */}
      <View
        accessibilityElementsHidden
        testID={`${cellTestID()}-indicator`}
        style={{
          pointerEvents: 'none',
          position: 'absolute',
          top: 0,
          right: 0,
          bottom: 0,
          left: 0,
          borderRadius: radius(),
          backgroundColor: colors().indicator,
          opacity: appear,
          transform: [
            { scaleX: expand },
          ],
        }}
      />
      {/* The state layer over the indicator: focus outranks hover; the pressed ink is the ripple below. */}
      <View
        style={{
          pointerEvents: 'none',
          position: 'absolute',
          top: 0,
          right: 0,
          bottom: 0,
          left: 0,
          overflow: 'hidden',
          borderRadius: radius(),
          backgroundColor: disabled()
            ? 'transparent'
            : focused()
              ? colors().focusOverlay
              : hovered() && !pressed()
                ? colors().hoverOverlay
                : 'transparent',
        }}
      >
        {ripple.ink(colors().pressed)}
      </View>
      <If
        when={badge().shown}
        else={(
          <RenderIconSlot
            slot={iconState().icon}
            size={iconSize()}
            color={colors().icon}
            strokeWidth={iconState().strokeWidth}
          />
        )}
      >
        <View style={navigationBarIconBoxStyle(iconSize())}>
          <RenderIconSlot
            slot={iconState().icon}
            size={iconSize()}
            color={colors().icon}
            strokeWidth={iconState().strokeWidth}
          />
          <View
            accessibilityElementsHidden
            importantForAccessibility="no-hide-descendants"
            style={badge().placed
              ? navigationBarBadgeStyle({
                  size: iconSize(),
                  dot: badge().dot,
                })
              : undefined}
          >
            {badge().placed
              ? badgeElement()
              : <BadgeSlot>{badgeElement()}</BadgeSlot>}
          </View>
        </View>
      </If>
      <Text style={[
        tokens.item.labelText.type(),
        { color: colors().label },
      ]}
      >
        {item().label}
      </Text>
    </View>
  )
}
