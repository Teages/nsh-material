/**
 * MD3 Navigation bar: the Expressive flexible (short) bar — vertical items with
 * an active indicator, plus the horizontal item and centered arrangement —
 * and the BASELINE bar (`variant="baseline"`: the legacy 80dp
 * `md.comp.navigation-bar` set, vertical items only, its own focus indicator;
 * tokens in ./baseline-tokens.ts).
 *
 * References:
 * - .agents/skills/material-design/references/components/navigation-bar/
 *   {specs,guidelines,accessibility}.md
 * - .agents/skills/material-3/references/androidx-material3/
 *   {NavigationBar.kt,ShortNavigationBar.kt,NavigationItem.kt}
 * - .agents/skills/material-3/references/androidx-material3/tokens/
 *   {NavigationBar,NavigationBarVerticalItem,NavigationBarHorizontalItem}Tokens.kt
 *
 * Badges: `NavigationBarItem.badge` is a caller ELEMENT (custom badges; its
 * spoken text is `badgeLabel`); `NavigationBarItem.badgeValue` is a VALUE
 * object the family draws (`{ count?, dot?, showZero?, label?, unread? }`).
 * `unread: true` is the hub's unread-notification rule —
 * badges/accessibility.md §Interaction & style "When a badge is used to
 * indicate an unread notification, the badge gets hidden once it's selected":
 * the family stops drawing AND speaking the badge while its destination is
 * selected. (The two forms are separate fields, not one union: the
 * navigation-suite's item contract still declares `badge?: JSX.Element`, and
 * widening the bar's property would break every caller that hands bar items
 * to the suite, e.g. the library's App.tsx. A value badge is an extra optional
 * field, so a NavigationBarItem stays assignable to that item type; the
 * coordinator may merge the forms when the suite's contract is widened.)
 *
 * Selected icons follow the page's §Icons rule (“Use a filled icon for the
 * active destination … If an icon doesn't have a filled version, apply
 * semibold weight”, guidelines.md:113-117): `activeIcon` is the caller's
 * filled-asset channel, and without it a selected BUILT-IN icon's Canvas
 * stroke rises one house step (`navigationBarIconState`,
 * `SELECTED_ICON_STROKE_WIDTH`). An SVG/Iconify asset cannot be reweighted, so
 * it keeps its own asset. One `iconBox()` paints every variant (horizontal,
 * vertical and baseline), so the rule cannot drift between them.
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
 * The selected-icon weight step: the page asks for **semibold** weight (and
 * "the icon's weight must increase") but publishes no number
 * (navigation-bar/guidelines.md §Icons:113-117), so this is a HOUSE DECISION —
 * one step above the 2-grid-unit build stroke, the same step the button
 * family's toggle uses. Kept local: families do not depend on each other.
 */
export const SELECTED_ICON_STROKE_WIDTH = 2.5

/**
 * Badge pin measured from the icon box, the same edges as the badge
 * family's `pinSlot` (badges specs §Measurements: the large pill overlaps
 * the icon 14×12dp and hangs 2dp above it; the dot is inset 6dp). Named
 * here because a percentage `bottom`/`left` pin does not land on that
 * corner in this host — the bar places the badge with these lengths.
 */
const BADGE_DOT_INSET = 6
const BADGE_LARGE_HORIZONTAL_INSET = 12
const BADGE_LARGE_VERTICAL_OVERLAP = 14
const BADGE_LARGE_SIZE = 16

/**
 * Expressive keyboard focus ring. The flexible set publishes no
 * `focus.indicator` row; the states figure draws a ring around the
 * indicator, and the baseline row is 3dp secondary. Placed outside the
 * capsule (the briefing's outer ring).
 */
const EXPRESSIVE_FOCUS_RING = 3

/** The icon a destination paints, and the weight its Canvas glyph takes. */
export interface NavigationBarIconState {
  readonly icon: IconSource
  /**
   * A Canvas-only weight approximation; `undefined` leaves the icon unchanged
   * (an asset keeps its own stroke).
   */
  readonly strokeWidth: number | undefined
}

/**
 * The selected-icon RULE (navigation-bar/guidelines.md §Icons: filled icon for
 * the active destination; "If an icon doesn't have a filled version, apply
 * semibold weight"): the selected destination prefers the caller's
 * `activeIcon`; without it, a built-in name's Canvas stroke rises one house
 * step. `activeIcon`-supplied and SVG/Iconify asset cases report `undefined` —
 * there is nothing to reweight.
 */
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

/**
 * The VALUE form of `NavigationBarItem.badge`: the family draws it with the
 * badge family's `Badge` and derives its spoken text (`badgeAnnouncement`),
 * so it can honor the unread-notification rule. An ELEMENT badge stays the
 * caller's own.
 */
interface NavigationBarBadgeValue {
  /** Count shown in the pill (capped at the hub's four characters, "999+"); leave out for a dot. */
  count?: number
  /** Force the 6dp dot regardless of `count`. */
  dot?: boolean
  /** Show the pill even when the count is 0. */
  showZero?: boolean
  /** Spoken instead of the derived count / "New notification". */
  label?: string
  /**
   * An UNREAD-notification badge: hidden and unspoken while this destination
   * is selected (badges/accessibility.md §Interaction & style).
   */
  unread?: boolean
}

export interface NavigationBarItem {
  id: string
  label: string
  /**
   * Icon name for the unselected destination, drawn at 24dp in the
   * state's content color. (Kept name-only from the legacy API — the
   * Button icon-element escape hatch is NOT widened here because
   * ./navigation-drawer renders `item.icon` straight into `<Icon name>`;
   * widening is a one-line follow-up there, recorded in the wave notes.)
   */
  icon: IconSource
  /**
   * Icon name for the SELECTED destination — the filled/outline active
   * pair (hub guidelines; falls back to `icon`).
   */
  activeIcon?: IconSource
  /**
   * Element anchored to the icon's top-trailing corner — a `<Badge>` (leave
   * `pin` off; the bar places it) or any custom element, which gets that
   * corner as-is. The item is ONE element, so this JSX cannot be read on
   * its own: its spoken text is `badgeLabel`. The family cannot classify a
   * custom element, so its lifetime stays the caller's; for a badge the
   * family owns (the unread rule, and a dot vs a count anchor), use
   * `badgeValue`.
   */
  badge?: JSX.Element
  /**
   * A badge VALUE the family draws and announces: `{ count?, dot?, showZero?,
   * label?, unread? }` (count/dot/showZero as in the badge family's `BadgeProps`;
   * `label` here is the SPOKEN override, not the badge's visible text;
   * `unread`). The family renders `<Badge …/>` at the icon's top-trailing
   * corner and derives the spoken text with `badgeAnnouncement(...)`.
   *
   * `unread: true` marks an UNREAD-NOTIFICATION badge: while this destination
   * is selected the badge is hidden AND not spoken (badges/accessibility.md
   * §Interaction & style: "When a badge is used to indicate an unread
   * notification, the badge gets hidden once it's selected."). A value badge
   * without `unread` persists through selection like any count badge.
   *
   * Use one form: `badge` (the caller's element) wins if both are set.
   */
  badgeValue?: NavigationBarBadgeValue
  /**
   * The badge's SPOKEN text, composed into this item's one accessibility label
   * AFTER the destination name (badges/accessibility.md §Labeling elements:
   * "The accessibility label for a badge item will be read after its
   * navigation destination. Any numerical badges will have their number read,
   * while non-counting badges will simply announce New notification."). For an
   * ELEMENT badge feed it `badgeAnnouncement({ count, dot, showZero,
   * accessibilityLabel })` from ./badge — "7", "999+", "New notification", or ''
   * when the badge draws nothing. A VALUE badge derives this itself (its
   * `label` is the `badgeAnnouncement` override); an explicit `badgeLabel`
   * still wins. Omitted or '' ⇒ the badge is decoration to screen readers.
   */
  badgeLabel?: string
  /**
   * What screen readers read for the destination. Defaults to `label`; pass a
   * more descriptive one when the visible text is ambiguous (hub
   * accessibility §Labeling elements: a destination visibly labelled
   * "Library" announced as "Music library").
   */
  accessibilityLabel?: string
  /**
   * Keep the label visible on unselected items (default true — androidx
   * NavigationBarItem.alwaysShowLabel); false shows the label on the
   * selected item only.
   */
  alwaysShowLabel?: boolean
  /**
   * Rejects presses and dims this item's content to the disabled
   * treatment (androidx: the inactive colors at 0.38; a selected item
   * keeps its undimmed indicator). No hub rows exist; androidxDelta.
   */
  disabled?: boolean
  /**
   * Icon position (androidx NavigationItemIconPosition): "top" (default —
   * the vertical/compact-window item: icon above the label, 56×32 pill)
   * or "start" (the horizontal/medium-window item, md.comp.nav-bar.item
   * .horizontal.*: icon before the label in a content-wrapping 40dp-tall
   * pill). The selected label is secondary in both positions
   * (`item.active.label-text.color`; the horizontal set publishes no
   * other label color).
   */
  iconPosition?: 'top' | 'start'
}

export interface NavigationBarProps {
  /** The destinations, in order (the hub recommends 3–5). */
  items: NavigationBarItem[]
  /** The selected destination's id. */
  value: string
  /** Called with the pressed destination's id. */
  onChange?: (id: string) => void
  /**
   * "expressive" (default — the flexible short bar, `md.comp.nav-bar`: 64dp,
   * vertical or horizontal items, the centered arrangement) or "baseline"
   * (the legacy M3 bar, `md.comp.navigation-bar` in ./baseline-tokens.ts:
   * 80dp, a 64×32 active indicator, its own focus indicator, VERTICAL items
   * only). `arrangement` and `iconPosition` are expressive-only and ignored
   * by the baseline presentation (the hub's baseline set has no horizontal
   * item rows and no centered arrangement; androidx's baseline Row has no
   * arrangement either — NavigationBar.kt:124-134).
   */
  variant?: 'expressive' | 'baseline'
  /**
   * Item arrangement (androidx ShortNavigationBarArrangement):
   * "equalWeight" (default — the compact-window recommendation: items
   * equally distributed) or "centered" (the medium-window recommendation:
   * the item group is centered on the bar, occupying 60/70/80/90% of the
   * width at 3/4/5/6 items — the ends take the rest).
   */
  arrangement?: 'equalWeight' | 'centered'
  /**
   * Layout-only classes for the caller (visual overrides go through
   * `style`, which merges after the component's own styles).
   */
  class?: string
  /** Extra style, merged over the component's own (wins). */
  style?: any
  /**
   * Test id of the bar; each item gets `<testID>-<id>` (a bare item id
   * when omitted).
   */
  testID?: string
}

/**
 * Android gets its pressed feedback from the native ripple (see the
 * header); other platforms render the ported ink.
 */
const IS_ANDROID = platform.os === 'android'

/**
 * The resolved colors of one item for a state, read from the component
 * token tree (md.comp.navBar.*). Exported because the headless tests
 * can only read TEXT spans (spanStyle) — the pill, container and icons are
 * Views/Canvas — so the fixture binds probe Texts to this same resolver; the
 * CDP probe is the visual cross-check.
 * The layer backgrounds pre-blend over the bar container (theme
 * stateLayerBackground semantics). Pure data resolution: call it inside
 * JSX/computed when it must be reactive. `tokens` is required — the component
 * passes the tree it bound in its body, the fixture binds its own (a context
 * read belongs in a component body, not a parameter default).
 */
export function navigationBarItemColors(
  state: {
    selected?: boolean
    disabled?: boolean
  },
  tokens: ComponentTokenTree<NavigationBarTokenContract>,
): {
  /** The indicator pill's View background (animatable). */
  indicator: AnimatedColor
  /** The item icon's color (the static `Icon` paint). */
  icon: StaticColor
  /**
   * The label's Text color (animatable; the disabled dim is a string).
   * specs.md prints one `item.active.label-text.color` (secondary) for
   * both item positions; the horizontal set adds no label color.
   */
  label: AnimatedColor
  /** The hub state-layer color (the ripple/ink base, full alpha). */
  stateLayer: StaticColor
  /**
   * The native ripple / ported ink color: stateLayer at the pressed
   * state-layer alpha.
   */
  ripple: string
  /** The pre-blended hover/focus backgrounds over the bar fill. */
  hoverBackground: string
  focusBackground: string
  /** The hover/focus state layer as its own alpha, painted on the indicator. */
  hoverOverlay: string
  focusOverlay: string
} {
  const selected = state.selected ?? false
  const container = tokens.container.color()
  // The spec prints the interaction rows PER SELECTION STATE, and each row
  // owns its color AND its opacity leaf: read the state's own three rows so an
  // override of one state (say `inactive.focused.stateLayer.opacity`) reaches
  // exactly what that state paints.
  const rows = selected ? tokens.item.active : tokens.item.inactive
  const hovered = rows.hovered.stateLayer()
  const focused = rows.focused.stateLayer()
  const pressed = rows.pressed.stateLayer()
  // The layer backgrounds pre-blend over the bar container (theme
  // stateLayerBackground semantics).
  const hoverBackground = blend(container, hovered.color, hovered.opacity)
  const focusBackground = blend(container, focused.color, focused.opacity)
  // Translucent layers, so a selected pill shows through them. An opaque
  // blend over the bar would paint the whole cell and hide the indicator.
  const hoverOverlay = withAlpha(hovered.color, hovered.opacity)
  const focusOverlay = withAlpha(focused.color, focused.opacity)
  // The native ripple / ported ink: the pressed row's color at its own alpha.
  const ripple = withAlpha(pressed.color, pressed.opacity)
  if (state.disabled) {
    // androidx disabled pair: the UNSELECTED content colors at 0.38 for
    // selected and unselected items alike; the indicator stays undimmed.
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

/**
 * The BASELINE bar's resolved item colors (`md.comp.navigationBar.*`), in the
 * same shape as `navigationBarItemColors` (the cell reads one shape). The
 * baseline set has ONE state-layer opacity row per interaction and an
 * on-surface layer color in both selection states; the indicator is
 * undimmed for a disabled item (the androidx pair dims content only).
 */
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

/**
 * One destination cell: the press host (role tab) carrying the state
 * layers + ripple, with the resident indicator pill, icon pair and label.
 * A component of its own so the per-item animated values and effects are
 * created exactly once per row mount (Each keeps rows by id).
 */
function NavigationBarItemCell(props: {
  item: () => NavigationBarItem
  value: () => string
  onChange?: (id: string) => void
  testID?: string
  variant?: 'expressive' | 'baseline'
}) {
  const item = props.item
  const ripple = createRipple()
  /**
   * The bar's own component tokens (md.comp.navBar.*), bound to the
   * nearest theme. Bound here, in the body, because a context lookup happens
   * once; an UNREGISTERED bar still renders (the defaults live in the
   * definition).
   */
  const tokens = useCompTokens<NavigationBarTokenContract>(
    NAVIGATION_BAR_TOKEN_NAME,
    NAVIGATION_BAR_TOKENS,
  )
  /**
   * The BASELINE set (md.comp.navigationBar.*): bound alongside the expressive
   * tree and read only when `variant === 'baseline'`; an override of either
   * namespace reaches exactly its variant.
   */
  const baselineTokens = useCompTokens<NavigationBarBaselineTokenContract>(
    NAVIGATION_BAR_BASELINE_TOKEN_NAME,
    NAVIGATION_BAR_BASELINE_TOKENS,
  )
  const md = useMaterialTheme()
  const baseline = () => props.variant === 'baseline'
  const active = () => props.value() === item().id
  const disabled = () => item().disabled === true
  // The horizontal item (iconPosition "start" — the expressive short bar's
  // row cell). The BASELINE set has no horizontal item rows and no centered
  // arrangement (the hub's baseline configurations are vertical), so
  // `iconPosition` is ignored there and the item stays vertical.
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
  // Horizontal (start-icon) items always show their label: the
  // ShortNavigationBarItem contract has no alwaysShowLabel switch
  // ("An ShortNavigationBarItem always displays labels (if they exist) when
  // selected and unselected", ShortNavigationBar.kt:222-223).
  const showLabel = () => horizontal() || item().alwaysShowLabel !== false || active()
  // The badge VALUE form (the family draws it) can classify an unread
  // notification; an ELEMENT badge stays the caller's to manage. The caller's
  // element wins if both fields are set.
  const badgeUnread = () => item().badgeValue?.unread === true
  /**
   * badges/accessibility.md §Interaction & style: "When a badge is used to
   * indicate an unread notification, the badge gets hidden once it's
   * selected." Only the VALUE form can carry that classification; a selected
   * unread badge is neither drawn nor spoken.
   */
  const badgeShown = () => (item().badge !== undefined || item().badgeValue !== undefined)
    && !(badgeUnread() && active())
  /**
   * The badge's spoken text: the caller's `badgeLabel` when given; otherwise
   * the value form's own `badgeAnnouncement` derivation (a value `label` is
   * its accessibility-label override). An element badge has no readable text
   * of its own (the item is ONE element), so it contributes only `badgeLabel`.
   */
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
  /**
   * The item is ONE element (role tab), so the badge's text joins its name
   * AFTER the destination — badges/accessibility.md §Labeling elements: "The
   * accessibility label for a badge item will be read after its navigation
   * destination."
   */
  const accessibilityName = () => {
    const name = item().accessibilityLabel ?? item().label
    const badge = badgeText()
    return badge === ''
      ? name
      : `${name}, ${badge}`
  }

  // The indicator's motion (see the header): one-axis expansion from the
  // icon's center (scaleX, fast spatial) + the fade (fast effects) — the
  // androidx size/alpha animation pair. Initial values = the mount state,
  // so mounting never animates; the springs interrupt cleanly (nsh
  // AnimatedValue.spring keeps the running velocity).
  const expand = createAnimatedValue(active()
    ? 1
    : 0)
  const appear = createAnimatedValue(active()
    ? 1
    : 0)
  effect(() => {
    const on = active()
    // The pill's width is spatial (scaleX); the icon swap is an opacity fade.
    void springTo(expand, on ? 1 : 0, springPresetFrom(md, 'fastSpatial'))
    appear.spring(on ? 1 : 0, springPresetFrom(md, 'fastEffects'))
  })

  // The geometry rows (md.comp.navBar.* / md.comp.navigationBar.*) are read
  // inside the JSX expressions (via these accessors) so a theme/appearance
  // change re-resolves them, the same rule every color read follows.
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
  // The vertical item's pill: corner-full of its own height (32dp in both
  // sets; the baseline row is 64×32).
  const pillRadius = () => cornerRadiusFrom(md, pillShape(), pill().height)
  // The horizontal item's pill: corner-full of its own 40dp height
  // (md.comp.nav-bar.item.horizontal.active-indicator.height).
  const horizontalPillRadius = () => cornerRadiusFrom(md, pillShape(), horizontalPill().height)
  // androidx StartIconIndicatorVerticalPadding = (height − icon)/2 — derived
  // from the published height + icon rows, no separate token exists.
  const horizontalPillPadding = () => (horizontalPill().height - iconSize()) / 2
  // md.comp.nav-bar.item.vertical.container.between-space = the expressive
  // cell padding; the baseline item centers its content in the 80dp bar (no
  // hub between-space row; the pinned baseline places the icon+label group
  // centrally, NavigationBar.kt:640-690).
  const verticalPadding = () => baseline()
    ? 0
    : tokens.item.vertical.container.betweenSpace()
  /**
   * The label's type row: the baseline's active label uses the prompt weight
   * (active.labelText.type, 700); every other cell uses the one item type.
   */
  const labelType = () => baseline()
    ? (active()
        ? baselineTokens.active.labelText.type()
        : baselineTokens.labelText.type())
    : (horizontal()
        ? tokens.item.horizontal.labelText.type()
        : tokens.item.vertical.labelText.type())
  /**
   * Keyboard focus draws an outline on the indicator. Baseline uses its
   * `focus.indicator.*` rows; the expressive set publishes none, so that
   * ring is 3dp secondary placed outside the capsule (the states figure).
   */
  const focused = signal(false)
  const hovered = signal(false)
  /**
   * The state layer's own alpha, drawn ON the indicator (specs §States).
   * Focus wins over hover when both are set (10% over 8%). Pressed is the
   * ripple, clipped to the same shape.
   */
  const overlayColor = () => {
    if (disabled() || (!hovered() && !focused()))
      return 'transparent'
    const paint = colors()
    return focused()
      ? paint.focusOverlay
      : paint.hoverOverlay
  }
  /**
   * The item's ring, on the indicator overlay rather than the item: the ring
   * follows the pill, not the item's wider box (a projected frame cannot carry
   * `focusVisibleStyle`, so the item's `focused` signal stands in for the
   * keyboard gate — a press never focuses it).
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
   * Hover, focus and the pressed ripple share the indicator's shape.
   * A vertical item that is not selected uses the reduced capsule from the
   * states figure: the indicator's height on both axes (a circle around the
   * icon), centered in the selected pill's slot. The page publishes no
   * width for that reduced state.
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

  /**
   * The icon pair with its badge anchor: a 24dp relative box. The badge
   * sits on the icon's top-trailing corner (badges specs §Measurements).
   */
  const iconBox = () => {
    /**
     * The selected-icon rule (§Icons): the caller's `activeIcon` when supplied,
     * otherwise the regular icon — whose Canvas stroke rises one house step
     * only for a built-in name (an asset cannot be reweighted).
     */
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
    // A value badge is placed with lengths. The badge family's percentage
    // pin (`bottom`/`left` at 100%) lands on the icon's bottom-leading edge
    // in this host and covers the label. An element badge keeps `BadgeSlot`
    // (its `pin` is the caller's).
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
        {/* The badge's text is already in the item's name (`badgeText()`):
            hiding the slot's subtree keeps Android from exposing the badge's
            own label as a second stop inside the tab. */}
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
        // Horizontal items keep their content width (specs: fixed width,
        // extra space at the bar's ends). flexShrink 0 stops a narrow bar
        // from clipping the label; flexBasis auto is that content width,
        // and leftover space is still shared when the group is wider.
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
        // The horizontal item carries NO cell padding (androidx
        // startIconItemPadding = 0 — its pill provides the spaces).
        paddingTop: horizontal()
          ? 0
          : verticalPadding(),
        paddingBottom: horizontal()
          ? 0
          : verticalPadding(),
        // The vertical item's own icon-label space row
        // (md.comp.nav-bar.item.vertical.active-indicator.icon-label-space;
        // the baseline's androidx 4dp row).
        rowGap: horizontal()
          ? 0
          : pill().iconLabelSpace,
      }}
    >
      {horizontal()
        ? (
      /* The horizontal item (md.comp.nav-bar.item.horizontal.*): the
            pill WRAPS the icon+label row — 16dp leading/trailing spaces,
            8dp vertical (androidx StartIconIndicatorVerticalPadding =
            (40−24)/2), 4dp icon-label gap — landing 40dp tall. The pill
            is an absolute layer inside an unpadded host so it spans the
            full pill frame under either absolute-box semantics. */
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
                  // The spec rows are the pill's LEADING/TRAILING spaces, so
                  // they are logical: nsh mirrors start/end with the layout
                  // direction (types.d.ts `direction`), and `flexDirection:
                  // "row"` mirrors its order with it too — physical
                  // left/right would leave RTL with the spaces on the wrong
                  // sides.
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
              {/* The indicator slot (56×32 expressive / 64×32 baseline):
              the resident pill under the icon. The pill is the SELECTION
              indicator (not an interaction state layer) — it animates its
              own transform/opacity values. */}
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
                      // Reduced capsule: a circle the indicator's height,
                      // centered in the selected pill's slot.
                      top: 0,
                      left: (pill().width - pill().height) / 2,
                      width: pill().height,
                      height: pill().height,
                      borderRadius: pillRadius(),
                    })}
                {iconBox()}
              </View>
              {/* A selected destination always shows its label (androidx
              contract); alwaysShowLabel=false hides the unselected ones. */}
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

/**
 * The centered arrangement's flex split, from androidx
 * calculateCenteredContentHorizontalPadding: the item group occupies
 * 10·(count+3)% of the bar width (60/70/80/90% at 3/4/5/6 items; beyond
 * 6 it fills the bar) and the two ends split the rest evenly. Exported
 * because the headless engine cannot read layout widths — the data pins
 * assert this pure function, and the bar renders the split as flex
 * spacers (group row = group flex, each spacer = side flex), so the
 * published percentages are exact flex ratios.
 */
export function navigationBarCenteredArrangement(itemCount: number): {
  group: number
  side: number
} {
  const group = itemCount > 6
    ? 100
    : Math.min(10 * (itemCount + 3), 100)
  return { group, side: (100 - group) / 2 }
}

/**
 * The bottom destination bar of phone layouts (the hub's flexible
 * md.comp.nav-bar — the Expressive SHORT bar): a surface-container strip,
 * 64dp min height at elevation level2. `arrangement` picks the androidx
 * ShortNavigationBarArrangement: "equalWeight" (default) distributes the
 * cells across the full width; "centered" centers the group at the
 * published width fraction, the ends taking the rest. The caller owns
 * the safe area (pad the bar's bottom via `class`/`style`, which merge
 * after the component's own styles).
 */
export function NavigationBar(props: NavigationBarProps) {
  /**
   * The bar's own component tokens: md.comp.navBar.* (Expressive, default) or
   * md.comp.navigationBar.* (baseline), bound to the nearest theme (the
   * container fill is a token leaf). Only the selected variant's rows paint;
   * each namespace keeps its own override address.
   */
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
  // The baseline set has no centered arrangement (the hub's baseline
  // configurations are equal-width vertical items; androidx's baseline Row
  // has no arrangement parameter).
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
          // alignItems keeps its "stretch" default: every cell fills the
          // bar's height, so label-less cells center their icon.
          backgroundColor: containerColor(),
          // `md.sys.elevation.level2` — the container elevation ROW (dp +
          // the nsh boxShadow channel) in both sets.
          boxShadow: containerElevation().boxShadow ?? undefined,
          // `container.shape` = corner.none (0) — the bar draws no rounding,
          // but the row stays the radius channel.
          borderRadius: cornerRadiusFrom(md, containerShape(), containerHeight()),
          // Expressive: md.comp.nav-bar.item.between-space (0dp).
          // Baseline: androidx NavigationBarItemHorizontalPadding (8dp).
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
