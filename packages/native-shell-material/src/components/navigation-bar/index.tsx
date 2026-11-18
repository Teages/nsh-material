/**
 * MD3 navigation bar: the Expressive flexible (short) bar — vertical items with
 * an active indicator, plus the horizontal item and the centered arrangement —
 * and the BASELINE bar (`variant="baseline"`, tokens in ./baseline-tokens.ts).
 *
 * References:
 * - .agents/skills/material-design/references/components/navigation-bar/
 *   {specs,guidelines,accessibility}.md
 * - .agents/skills/material-3/references/androidx-material3/
 *   {NavigationBar.kt,ShortNavigationBar.kt,NavigationItem.kt}
 * - .agents/skills/material-3/references/androidx-material3/tokens/
 *   {NavigationBar,NavigationBarVerticalItem,NavigationBarHorizontalItem}Tokens.kt
 *
 * NOTE: `badge` (a caller element) and `badgeValue` (a value the family draws,
 * so it can apply the unread rule) are separate fields, not one union: the
 * navigation-suite's item contract still declares `badge?: JSX.Element`, and a
 * union would break every caller handing bar items to the suite.
 */

import type { JSX } from 'nsh'
import type { IconSource } from '../../foundation/icon'
import type { AnimatedColor, ComponentTokenTree, StaticColor } from '../../foundation/token/component-tokens'

import type {
  NavigationBarBaselineTokenContract,
} from './baseline-tokens'
import type { NavigationBarTokenContract } from './tokens'
import { computed, createAnimatedValue, effect, platform, signal, Text, View } from 'nsh'
import { Icon, iconData, iconName } from '../../foundation/icon'
import { springPresetFrom, springTo } from '../../foundation/motion'
import { createRipple } from '../../foundation/ripple'
import { blend, withAlpha } from '../../foundation/style'
import { useCompTokens } from '../../foundation/token/component-tokens'
import { useMaterialTheme } from '../../foundation/token/material-theme'
import { cornerRadiusFrom } from '../../foundation/token/read'
import { Badge, badgeAnnouncement, BadgeSlot } from '../badge'
import {
  NAVIGATION_BAR_BASELINE_TOKEN_NAME,
  NAVIGATION_BAR_BASELINE_TOKENS,
} from './baseline-tokens'
import {
  NAVIGATION_BAR_TOKEN_NAME,
  NAVIGATION_BAR_TOKENS,

} from './tokens'

export * from './tokens'

/**
 * NOTE: the page asks for **semibold** weight but publishes no number
 * (guidelines.md §Icons:113-117), so 2.5 is a house step above the 2-grid build
 * stroke — the same step the button family's toggle uses.
 */
export const SELECTED_ICON_STROKE_WIDTH = 2.5

/**
 * NOTE: a percentage `bottom`/`left` pin does not land on the icon's corner in
 * this host, so the badge is placed with these lengths (badges specs §Measurements:
 * the pill overlaps 14×12dp, the dot is inset 6dp).
 */
const BADGE_DOT_INSET = 6
const BADGE_LARGE_HORIZONTAL_INSET = 12
const BADGE_LARGE_VERTICAL_OVERLAP = 14
const BADGE_LARGE_SIZE = 16

/**
 * NOTE: the flexible set publishes no `focus.indicator` row; the hub's states
 * figure rings the indicator, and the baseline row is 3dp secondary.
 */
const EXPRESSIVE_FOCUS_RING = 3

/** The icon a destination paints, and the weight its Canvas glyph takes. */
export interface NavigationBarIconState {
  readonly icon: IconSource
  /** A Canvas-only weight approximation; `undefined` leaves the icon unchanged. */
  readonly strokeWidth: number | undefined
}

/** The icon to paint and the stroke it takes: `activeIcon` wins, else a built-in name is reweighted. */
export function navigationBarIconState(state: {
  icon: IconSource
  activeIcon?: IconSource
  selected?: boolean
}): NavigationBarIconState {
  const selected = state.selected === true
  const icon = selected
    ? (state.activeIcon ?? state.icon)
    : state.icon
  const strokeWidth = selected
    && state.activeIcon === undefined
    && iconName(icon) !== undefined
    ? SELECTED_ICON_STROKE_WIDTH
    : undefined
  return { icon, strokeWidth }
}

/** The VALUE form of `badge`: the family draws and announces it, so it can honor the unread rule. */
interface NavigationBarBadgeValue {
  /** Count shown in the pill (capped at the hub's four characters, "999+"); leave out for a dot. */
  count?: number
  /** Force the 6dp dot regardless of `count`. */
  dot?: boolean
  /** Show the pill even when the count is 0. */
  showZero?: boolean
  /** Spoken instead of the derived count / "New notification". */
  label?: string
  /** An UNREAD-notification badge: hidden and unspoken while selected (badges/accessibility.md). */
  unread?: boolean
}

export interface NavigationBarItem {
  id: string
  label: string
  /** Icon for the unselected destination, drawn at 24dp in the state's content color. */
  icon: IconSource
  /** Icon for the SELECTED destination (the filled half of the pair; falls back to `icon`). */
  activeIcon?: IconSource
  /** Element at the icon's top-trailing corner: a `<Badge>` (leave `pin` off, the bar places it). */
  badge?: JSX.Element
  /** A badge value the family draws and announces (see `NavigationBarBadgeValue`); `badge` wins. */
  badgeValue?: NavigationBarBadgeValue
  /** The badge's spoken text, read AFTER the destination name; omitted or '' ⇒ decoration. */
  badgeLabel?: string
  /** What screen readers read; defaults to `label`. Use it when the visible text is ambiguous. */
  accessibilityLabel?: string
  /** Keep the label visible on unselected items (default true); false shows it on the selected one only. */
  alwaysShowLabel?: boolean
  /** Rejects presses and dims the content to 0.38; a selected item keeps its undimmed indicator. */
  disabled?: boolean
  /** "top" (default, icon over the label) or "start" (icon before it, the horizontal item). */
  iconPosition?: 'top' | 'start'
}

export interface NavigationBarProps {
  /** The destinations, in order (the hub recommends 3–5). */
  items: NavigationBarItem[]
  /** The selected destination's id. */
  value: string
  /** Called with the pressed destination's id. */
  onChange?: (id: string) => void
  /** "expressive" (default: the 64dp short bar) or "baseline" (the legacy 80dp set, vertical items only). */
  variant?: 'expressive' | 'baseline'
  /** "equalWeight" (default: items share the width) or "centered" (the group takes 60–90%, the ends the rest). */
  arrangement?: 'equalWeight' | 'centered'
  /** Layout-only; visual overrides go through `style`, which merges last. */
  class?: string
  /** Extra style, merged over the component's own (wins). */
  style?: any
  /** Test id of the bar; each item gets `<testID>-<id>` (a bare item id when omitted). */
  testID?: string
}

const IS_ANDROID = platform.os === 'android'

/** The colors of one `md.comp.navBar.*` item for a state; call it inside JSX/computed to stay reactive. */
export function navigationBarItemColors(
  state: {
    selected?: boolean
    disabled?: boolean
  },
  tokens: ComponentTokenTree<NavigationBarTokenContract>,
): {
  indicator: AnimatedColor
  icon: StaticColor
  /** One label row serves both item positions; the disabled dim is a string. */
  label: AnimatedColor
  stateLayer: StaticColor
  /** `stateLayer` at the pressed alpha (native ripple / ported ink). */
  ripple: string
  /** The state layers pre-blended over the bar fill (theme stateLayerBackground semantics). */
  hoverBackground: string
  focusBackground: string
  /** The same state layers as their own alpha, painted ON the indicator. */
  hoverOverlay: string
  focusOverlay: string
} {
  const selected = state.selected ?? false
  const container = tokens.container.color()
  const rows = selected ? tokens.item.active : tokens.item.inactive
  const hovered = rows.hovered.stateLayer()
  const focused = rows.focused.stateLayer()
  const pressed = rows.pressed.stateLayer()
  const hoverBackground = blend(container, hovered.color, hovered.opacity)
  const focusBackground = blend(container, focused.color, focused.opacity)
  // Translucent, so a selected pill shows through; an opaque blend would hide it.
  const hoverOverlay = withAlpha(hovered.color, hovered.opacity)
  const focusOverlay = withAlpha(focused.color, focused.opacity)
  const ripple = withAlpha(pressed.color, pressed.opacity)
  if (state.disabled) {
    // androidx dims the unselected content colors to 0.38; the indicator stays undimmed.
    return {
      indicator: tokens.item.active.indicator.color(),
      icon: tokens.item.disabled.icon.color(),
      label: tokens.item.disabled.labelText.color(),
      stateLayer: pressed.color,
      ripple,
      hoverBackground,
      focusBackground,
      hoverOverlay,
      focusOverlay,
    }
  }
  return {
    indicator: tokens.item.active.indicator.color(),
    icon: selected
      ? tokens.item.active.icon.color()
      : tokens.item.inactive.icon.color(),
    label: selected
      ? tokens.item.active.labelText.color()
      : tokens.item.inactive.labelText.color(),
    stateLayer: pressed.color,
    ripple,
    hoverBackground,
    focusBackground,
    hoverOverlay,
    focusOverlay,
  }
}

/** The BASELINE bar's item colors, in the same shape as `navigationBarItemColors` (the cell reads one shape). */
function baselineItemColors(
  state: { selected?: boolean, disabled?: boolean },
  tokens: ComponentTokenTree<NavigationBarBaselineTokenContract>,
): ReturnType<typeof navigationBarItemColors> {
  const selected = state.selected ?? false
  const container = tokens.container.color()
  const rows = selected ? tokens.active : tokens.inactive
  const hovered = {
    color: rows.hover.stateLayer.color(),
    opacity: tokens.hover.stateLayer.opacity(),
  }
  const focused = {
    color: rows.focus.stateLayer.color(),
    opacity: tokens.focus.stateLayer.opacity(),
  }
  const pressed = {
    color: rows.pressed.stateLayer.color(),
    opacity: tokens.pressed.stateLayer.opacity(),
  }
  const hoverBackground = blend(container, hovered.color, hovered.opacity)
  const focusBackground = blend(container, focused.color, focused.opacity)
  const hoverOverlay = withAlpha(hovered.color, hovered.opacity)
  const focusOverlay = withAlpha(focused.color, focused.opacity)
  const ripple = withAlpha(pressed.color, pressed.opacity)
  if (state.disabled) {
    return {
      indicator: tokens.activeIndicator.color(),
      icon: tokens.disabled.icon.color(),
      label: tokens.disabled.labelText.color(),
      stateLayer: pressed.color,
      ripple,
      hoverBackground,
      focusBackground,
      hoverOverlay,
      focusOverlay,
    }
  }
  return {
    indicator: tokens.activeIndicator.color(),
    icon: selected
      ? tokens.active.icon.color()
      : tokens.inactive.icon.color(),
    label: selected
      ? tokens.active.labelText.color()
      : tokens.inactive.labelText.color(),
    stateLayer: pressed.color,
    ripple,
    hoverBackground,
    focusBackground,
    hoverOverlay,
    focusOverlay,
  }
}

/** One destination cell: press host, state layers and ripple, indicator pill, icon and label. */
function NavigationBarItemCell(props: {
  item: () => NavigationBarItem
  value: () => string
  onChange?: (id: string) => void
  testID?: string
  variant?: 'expressive' | 'baseline'
}) {
  const item = props.item
  const ripple = createRipple()
  const tokens = useCompTokens<NavigationBarTokenContract>(
    NAVIGATION_BAR_TOKEN_NAME,
    NAVIGATION_BAR_TOKENS,
  )
  /** The BASELINE set, read only when `variant === 'baseline'`. */
  const baselineTokens = useCompTokens<NavigationBarBaselineTokenContract>(
    NAVIGATION_BAR_BASELINE_TOKEN_NAME,
    NAVIGATION_BAR_BASELINE_TOKENS,
  )
  const md = useMaterialTheme()
  const baseline = () => props.variant === 'baseline'
  const active = () => props.value() === item().id
  const disabled = () => item().disabled === true
  // The horizontal (start-icon) item; the baseline set has no horizontal rows.
  const horizontal = () => !baseline() && item().iconPosition === 'start'
  const colors = computed(() =>
    baseline()
      ? baselineItemColors(
          {
            selected: active(),
            disabled: disabled(),
          },
          baselineTokens,
        )
      : navigationBarItemColors(
          {
            selected: active(),
            disabled: disabled(),
          },
          tokens,
        ),
  )
  // NOTE: the ShortNavigationBarItem contract has no alwaysShowLabel switch (ShortNavigationBar.kt:222-223).
  const showLabel = () => horizontal() || item().alwaysShowLabel !== false || active()
  // Only the value form can classify an unread notification; `badge` wins if both are set.
  const badgeUnread = () => item().badgeValue?.unread === true
  /** badges/accessibility.md: an unread badge is hidden once selected — neither drawn nor spoken. */
  const badgeShown = () => (item().badge !== undefined || item().badgeValue !== undefined)
    && !(badgeUnread() && active())
  /** The badge's spoken text: `badgeLabel`, else the value form's own `badgeAnnouncement`. */
  const badgeText = () => {
    if (!badgeShown())
      return ''
    const value = item().badgeValue
    if (value === undefined)
      return item().badgeLabel ?? ''
    return item().badgeLabel ?? badgeAnnouncement({
      count: value.count,
      dot: value.dot,
      showZero: value.showZero,
      accessibilityLabel: value.label,
    })
  }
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
  /** The item is ONE element, so the badge's text joins its name AFTER the destination. */
  const accessibilityName = () => {
    const name = item().accessibilityLabel ?? item().label
    const badge = badgeText()
    return badge === ''
      ? name
      : `${name}, ${badge}`
  }

  // androidx's size/alpha pair: scaleX on fast-spatial plus a fast-effects fade; a
  // mount starts at its target, so it never animates in.
  const expand = createAnimatedValue(active()
    ? 1
    : 0)
  const appear = createAnimatedValue(active()
    ? 1
    : 0)
  effect(() => {
    const on = active()
    void springTo(expand, on ? 1 : 0, springPresetFrom(md, 'fastSpatial'))
    appear.spring(on ? 1 : 0, springPresetFrom(md, 'fastEffects'))
  })

  const iconSize = () => baseline()
    ? baselineTokens.icon.size()
    : tokens.item.icon.size()
  const pill = () => baseline()
    ? baselineTokens.activeIndicator()
    : tokens.item.vertical.activeIndicator()
  const horizontalPill = () => tokens.item.horizontal.activeIndicator()
  const pillShape = () => baseline()
    ? baselineTokens.activeIndicator.shape()
    : tokens.item.activeIndicator.shape()
  const pillRadius = () => cornerRadiusFrom(md, pillShape(), pill().height)
  const horizontalPillRadius = () => cornerRadiusFrom(md, pillShape(), horizontalPill().height)
  // androidx StartIconIndicatorVerticalPadding = (height − icon)/2: no token row exists.
  const horizontalPillPadding = () => (horizontalPill().height - iconSize()) / 2
  // The baseline centers its content in the 80dp bar instead (no hub between-space row).
  const verticalPadding = () => baseline()
    ? 0
    : tokens.item.vertical.container.betweenSpace()
  /** The baseline's active label rides its own weight-700 `type`; every other cell uses the item row. */
  const labelType = () => baseline()
    ? (active()
        ? baselineTokens.active.labelText.type()
        : baselineTokens.labelText.type())
    : (horizontal()
        ? tokens.item.horizontal.labelText.type()
        : tokens.item.vertical.labelText.type())
  const focused = signal(false)
  const hovered = signal(false)
  /** The state layer's own alpha, drawn ON the indicator (specs §States): focus wins over hover. */
  const overlayColor = () => {
    if (disabled() || (!hovered() && !focused()))
      return 'transparent'
    const paint = colors()
    return focused()
      ? paint.focusOverlay
      : paint.hoverOverlay
  }
  /**
   * The ring sits on the indicator overlay so it follows the pill, not the item's
   * wider box: an overlay frame cannot carry `focusVisibleStyle`, so the item's
   * `focused` signal is the gate (a press never focuses it).
   */
  const focusRingStyle = () => {
    if (!focused() || disabled())
      return {}
    if (baseline()) {
      return {
        outlineWidth: baselineTokens.focus.indicator.thickness(),
        outlineColor: baselineTokens.focus.indicator.color(),
        outlineOffset: baselineTokens.focus.indicator.outlineOffset(),
        outlineStyle: 'solid' as const,
      }
    }
    return {
      outlineWidth: EXPRESSIVE_FOCUS_RING,
      outlineColor: md.sys.color.secondary(),
      outlineOffset: EXPRESSIVE_FOCUS_RING,
      outlineStyle: 'solid' as const,
    }
  }
  /**
   * An unselected vertical item uses the states figure's reduced capsule: a circle
   * the indicator's height, centered in the pill's slot (the page publishes no width).
   */
  const stateLayer = (frame: {
    top: number
    left?: number
    right?: number
    bottom?: number
    width?: number
    height?: number
    borderRadius: number
  }) => (
    <View
      onLayout={ripple.touchProps.onLayout}
      style={{
        pointerEvents: 'none',
        position: 'absolute',
        overflow: 'hidden',
        backgroundColor: overlayColor(),
        ...frame,
        ...focusRingStyle(),
      }}
    >
      {IS_ANDROID
        ? null
        : ripple.ink(colors().stateLayer)}
    </View>
  )

  /** The icon with its badge anchor: a 24dp relative box. */
  const iconBox = () => {
    const iconState = () => navigationBarIconState({
      icon: item().icon,
      activeIcon: item().activeIcon,
      selected: active(),
    })
    const icon = (
      <Icon
        name={iconName(iconState().icon)}
        icon={iconData(iconState().icon)}
        size={iconSize()}
        color={colors().icon}
        {...(iconState().strokeWidth === undefined
          ? {}
          : { strokeWidth: iconState().strokeWidth })}
      />
    )
    if (!badgeShown())
      return icon
    // A value badge is placed with lengths (see BADGE_*); an element keeps its own `pin`.
    const valuePlaced = item().badge === undefined && item().badgeValue !== undefined
    const anchor = () => {
      const size = iconSize()
      const value = item().badgeValue
      const dot = value?.dot === true || value?.count === undefined
      return dot
        ? { top: 0, start: size - BADGE_DOT_INSET }
        : {
            top: BADGE_LARGE_VERTICAL_OVERLAP - BADGE_LARGE_SIZE,
            start: size - BADGE_LARGE_HORIZONTAL_INSET,
          }
    }
    return (
      <View
        style={{
          position: 'relative',
          width: iconSize(),
          height: iconSize(),
          alignItems: 'center',
          justifyContent: 'center',
        }}
      >
        {icon}
        {/* The badge's text is already in the item's name: hiding the subtree keeps
            Android from exposing it as a second stop inside the tab. */}
        <View
          accessibilityElementsHidden
          importantForAccessibility="no-hide-descendants"
          style={valuePlaced
            ? {
                pointerEvents: 'none',
                position: 'absolute',
                top: anchor().top,
                start: anchor().start,
              }
            : undefined}
        >
          {valuePlaced
            ? badgeElement()
            : <BadgeSlot>{badgeElement()}</BadgeSlot>}
        </View>
      </View>
    )
  }

  return (
    <View
      role="tab"
      accessibilityLabel={accessibilityName()}
      accessibilityState={
        disabled()
          ? {
              selected: active(),
              disabled: true,
            }
          : {
              selected: active(),
            }
      }
      disabled={disabled()}
      testID={props.testID
        ? `${props.testID}-${item().id}`
        : item().id}
      onPress={disabled()
        ? undefined
        : () => props.onChange?.(item().id)}
      onTouchStart={(e) => {
        if (!disabled())
          ripple.touchProps.onTouchStart(e)
      }}
      onPressDown={(e) => {
        if (!disabled())
          ripple.touchProps.onPressDown(e)
      }}
      onPressUp={ripple.touchProps.onPressUp}
      onMouseEnter={() => {
        if (!disabled())
          hovered.set(true)
      }}
      onMouseLeave={() => hovered.set(false)}
      onFocus={() => focused.set(true)}
      onBlur={() => focused.set(false)}
      android={{
        ripple: { color: colors().ripple, foreground: true },
      }}
      style={{
        // Horizontal items keep their content width: flexShrink 0 stops a narrow bar
        // from clipping the label.
        flexGrow: 1,
        flexShrink: horizontal()
          ? 0
          : 1,
        flexBasis: horizontal()
          ? 'auto'
          : 0,
        flexDirection: horizontal()
          ? 'row'
          : 'column',
        alignItems: 'center',
        justifyContent: 'center',
        // The horizontal item carries no cell padding (androidx 0): its pill provides the spaces.
        paddingTop: horizontal()
          ? 0
          : verticalPadding(),
        paddingBottom: horizontal()
          ? 0
          : verticalPadding(),
        // The vertical item's own icon-label space row (androidx's 4dp for the baseline).
        rowGap: horizontal()
          ? 0
          : pill().iconLabelSpace,
      }}
    >
      {horizontal()
        ? (
      /* The horizontal item: the pill WRAPS the icon+label row (16dp leading/
            trailing, derived vertical, 4dp gap) and is an absolute layer inside an
            unpadded host, so it spans the full pill frame under either box semantics. */
            <View style={{ position: 'relative', flexDirection: 'row', alignItems: 'center' }}>
              <View
                style={{
                  pointerEvents: 'none',
                  position: 'absolute',
                  top: 0,
                  left: 0,
                  right: 0,
                  bottom: 0,
                  borderRadius: horizontalPillRadius(),
                  backgroundColor: colors().indicator,
                  opacity: appear,
                  transform: [
                    { scaleX: expand },
                  ],
                }}
              />
              {stateLayer({
                top: 0,
                left: 0,
                right: 0,
                bottom: 0,
                borderRadius: horizontalPillRadius(),
              })}
              <View
                style={{
                  flexDirection: 'row',
                  alignItems: 'center',
                  columnGap: horizontalPill().iconLabelSpace,
                  // LEADING/TRAILING rows must stay logical: nsh mirrors start/end with
                  // the layout direction, so physical left/right breaks RTL.
                  paddingStart: horizontalPill().leadingSpace,
                  paddingEnd: horizontalPill().trailingSpace,
                  paddingTop: horizontalPillPadding(),
                  paddingBottom: horizontalPillPadding(),
                }}
              >
                {iconBox()}
                {showLabel()
                  ? (
                      <Text style={[
                        labelType(),
                        { color: colors().label },
                      ]}
                      >
                        {item().label}
                      </Text>
                    )
                  : null}
              </View>
            </View>
          )
        : (
            <>
              {/* The indicator slot (56×32 expressive / 64×32 baseline): the resident
              pill under the icon, animating its own transform and opacity. */}
              <View
                style={{
                  position: 'relative',
                  width: pill().width,
                  height: pill().height,
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
              >
                <View
                  style={{
                    pointerEvents: 'none',
                    position: 'absolute',
                    top: 0,
                    left: 0,
                    right: 0,
                    bottom: 0,
                    borderRadius: pillRadius(),
                    backgroundColor: colors().indicator,
                    opacity: appear,
                    transform: [
                      { scaleX: expand },
                    ],
                  }}
                />
                {stateLayer(active()
                  ? {
                      top: 0,
                      left: 0,
                      width: pill().width,
                      height: pill().height,
                      borderRadius: pillRadius(),
                    }
                  : {
                      top: 0,
                      left: (pill().width - pill().height) / 2,
                      width: pill().height,
                      height: pill().height,
                      borderRadius: pillRadius(),
                    })}
                {iconBox()}
              </View>
              {/* A selected destination always shows its label; `alwaysShowLabel: false`
              hides the unselected ones. */}
              {showLabel()
                ? (
                    <Text style={[
                      labelType(),
                      { color: colors().label },
                    ]}
                    >
                      {item().label}
                    </Text>
                  )
                : null}
            </>
          )}
    </View>
  )
}

/** The centered split (androidx calculateCenteredContentHorizontalPadding): 10·(count+3)% of the width, ends even. */
export function navigationBarCenteredArrangement(itemCount: number): {
  group: number
  side: number
} {
  const group = itemCount > 6
    ? 100
    : Math.min(10 * (itemCount + 3), 100)
  return { group, side: (100 - group) / 2 }
}

/** The bottom destination bar of phone layouts. The caller owns the safe area (pad the bottom via `style`). */
export function NavigationBar(props: NavigationBarProps) {
  const tokens = useCompTokens<NavigationBarTokenContract>(
    NAVIGATION_BAR_TOKEN_NAME,
    NAVIGATION_BAR_TOKENS,
  )
  const baselineTokens = useCompTokens<NavigationBarBaselineTokenContract>(
    NAVIGATION_BAR_BASELINE_TOKEN_NAME,
    NAVIGATION_BAR_BASELINE_TOKENS,
  )
  const md = useMaterialTheme()
  const baseline = () => props.variant === 'baseline'
  // The baseline set has no centered arrangement (androidx's baseline Row has none).
  const centered = () => !baseline() && (props.arrangement ?? 'equalWeight') === 'centered'
  const flex = () => navigationBarCenteredArrangement(props.items.length)
  const containerHeight = () => baseline()
    ? baselineTokens.container.height()
    : tokens.container.height()
  const containerColor = () => baseline()
    ? baselineTokens.container.color()
    : tokens.container.color()
  const containerElevation = () => baseline()
    ? baselineTokens.container.elevation()
    : tokens.container.elevation()
  const containerShape = () => baseline()
    ? baselineTokens.container.shape()
    : tokens.container.shape()
  const betweenSpace = () => baseline()
    ? baselineTokens.betweenSpace()
    : tokens.item.betweenSpace()
  const cells = () => (
    <Each of={props.items} key={item => item.id}>
      {item => (
        <NavigationBarItemCell
          item={item}
          value={() => props.value}
          onChange={props.onChange}
          testID={props.testID}
          variant={props.variant}
        />
      )}
    </Each>
  )
  return (
    <View
      role="tablist"
      testID={props.testID}
      class={props.class}
      style={[
        {
          minHeight: containerHeight(),
          flexDirection: 'row',
          // alignItems keeps its "stretch" default: every cell fills the bar's height.
          backgroundColor: containerColor(),
          // The container elevation ROW (dp + the nsh boxShadow channel) in both sets.
          boxShadow: containerElevation().boxShadow ?? undefined,
          // `container.shape` = corner.none (0); the row stays the radius channel.
          borderRadius: cornerRadiusFrom(md, containerShape(), containerHeight()),
          // Expressive `item.between-space` (0dp); baseline androidx's 8dp.
          columnGap: betweenSpace(),
        },
        props.style,
      ]}
    >
      {centered()
        ? (
            <>
              <View style={{ flex: flex().side }} />
              <View style={{ flex: flex().group, flexDirection: 'row' }}>{cells()}</View>
              <View style={{ flex: flex().side }} />
            </>
          )
        : (
            cells()
          )}
    </View>
  )
}
