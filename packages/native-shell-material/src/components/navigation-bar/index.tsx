/**
 * MD3 Navigation bar: the Expressive flexible (short) bar — vertical items with
 * an active indicator, plus the horizontal item and centered arrangement.
 *
 * References:
 * - .agents/skills/material-design/references/components/navigation-bar/
 *   {specs,guidelines,accessibility}.md
 * - .agents/skills/material-3/references/androidx-material3/
 *   {NavigationBar.kt,ShortNavigationBar.kt,NavigationItem.kt}
 * - .agents/skills/material-3/references/androidx-material3/tokens/
 *   {NavigationBar,NavigationBarVerticalItem,NavigationBarHorizontalItem}Tokens.kt
 *
 * // UNIMPLEMENTED(variant): the BASELINE navigation bar (80dp, the
 * // `md.comp.navigation-bar.*` set with its 32×64 indicator and focus ring,
 * // vertical items only) — the family ships the flexible `md.comp.nav-bar`
 * // bar. .agents/skills/material-design/references/components/navigation-bar/
 * // specs.md §Variants "Baseline navigation bar is no longer recommended"
 * // (M3 column: Available).
 * // UNIMPLEMENTED(behavior): the selected-icon weight fallback ("If a filled
 * // version of an icon is unavailable, the icon's weight must increase",
 * // guidelines.md §Icons) — the icon family is name-addressed glyphs with no
 * // weight axis, so the caller supplies a heavier glyph as `activeIcon`; the
 * // component cannot detect a missing filled variant.
 */

import type { JSX } from 'nsh'
import type { IconSource } from '../../foundation/icon'
import type { AnimatedColor, ComponentTokenTree, StaticColor } from '../../foundation/token/component-tokens'

import type { NavigationBarTokenContract } from './tokens'
import { computed, createAnimatedValue, effect, platform, Text, View } from 'nsh'
import { Icon, iconData, iconName } from '../../foundation/icon'
import { springPresetFrom, springTo } from '../../foundation/motion'
import { createRipple } from '../../foundation/ripple'
import { blend, withAlpha } from '../../foundation/style'
import { useCompTokens } from '../../foundation/token/component-tokens'
import { useMaterialTheme } from '../../foundation/token/material-theme'
import { cornerRadiusFrom } from '../../foundation/token/read'
import { BadgeSlot } from '../badge'
import {
  NAVIGATION_BAR_TOKEN_NAME,
  NAVIGATION_BAR_TOKENS,

} from './tokens'

export * from './tokens'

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
   * Element pinned to the icon's top-trailing corner — typically
   * `<Badge pin …/>` (`pin` because an item badge is built in the caller's
   * items array, before the slot's provider exists), or any custom element,
   * which gets the corner as-is. The item is ONE element, so this JSX cannot
   * be read on its own: its spoken text is `badgeLabel`.
   */
  badge?: JSX.Element
  /**
   * The badge's SPOKEN text, composed into this item's one accessibility label
   * AFTER the destination name (badges/accessibility.md §Labeling elements:
   * "The accessibility label for a badge item will be read after its
   * navigation destination. Any numerical badges will have their number read,
   * while non-counting badges will simply announce New notification."). Feed
   * it `badgeAnnouncement({ count, dot, showZero, accessibilityLabel })` from
   * ./badge — "7", "99+", "New notification", or '' when the badge draws
   * nothing. Omitted or '' ⇒ the badge is decoration to screen readers.
   */
  badgeLabel?: string
  // UNIMPLEMENTED(behavior): hiding an UNREAD badge once its destination is
  // selected — badges/accessibility.md §Usage "When a badge is used to
  // indicate an unread notification, the badge gets hidden once it's
  // selected." The host cannot tell a count badge from an unread indicator:
  // `badge` is an element the caller builds in its items array, so the caller
  // omits it (and passes `badgeLabel: ''`) for the selected destination.
  // Deferred to the post-scan backfill.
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
   * pill; the selected label takes the active-icon color).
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
    /**
     * The item renders its icon at the START position (the horizontal
     * item): androidx ShortNavigationBarItemDefaults resolves a selected
     * start-position label to the ACTIVE ICON color (on-secondary-container)
     * instead of the top-position secondary row — the hub publishes no
     * per-position label row; applied verbatim (androidxAddition).
     */
    iconPositionStart?: boolean
  },
  tokens: ComponentTokenTree<NavigationBarTokenContract>,
): {
  /** The indicator pill's View background (animatable). */
  indicator: AnimatedColor
  /** The item icon's color (the static `Icon` paint). */
  icon: StaticColor
  /** The label's Text color (animatable; the disabled dim is a string). */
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
    }
  }
  const activeLabel = state.iconPositionStart
    ? tokens.item.active.icon.color()
    : tokens.item.active.labelText.color()
  return {
    indicator: tokens.item.active.indicator.color(),
    icon: selected
      ? tokens.item.active.icon.color()
      : tokens.item.inactive.icon.color(),
    label: selected
      ? activeLabel
      : tokens.item.inactive.labelText.color(),
    stateLayer: pressed.color,
    ripple,
    hoverBackground,
    focusBackground,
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
  const md = useMaterialTheme()
  const active = () => props.value() === item().id
  const disabled = () => item().disabled === true
  // The horizontal item (iconPosition "start" — see the header's short-bar
  // axes): a row cell whose pill wraps the icon+label content.
  const horizontal = () => item().iconPosition === 'start'
  const colors = computed(() =>
    navigationBarItemColors(
      {
        selected: active(),
        disabled: disabled(),
        iconPositionStart: horizontal(),
      },
      tokens,
    ),
  )
  // Horizontal (start-icon) items always show their label: the
  // ShortNavigationBarItem contract has no alwaysShowLabel switch
  // ("An ShortNavigationBarItem always displays labels (if they exist) when
  // selected and unselected", ShortNavigationBar.kt:222-223).
  const showLabel = () => horizontal() || item().alwaysShowLabel !== false || active()
  // The badge is the caller's element (see the item type's note): the host
  // only places it and composes its spoken text, so its lifetime — including
  // the hub's unread "hidden once selected" rule — is the caller's.
  const badgeShown = () => item().badge !== undefined
  /**
   * The item is ONE element (role tab), so the badge's text joins its name
   * AFTER the destination — badges/accessibility.md §Labeling elements: "The
   * accessibility label for a badge item will be read after its navigation
   * destination."
   */
  const accessibilityName = () => {
    const name = item().accessibilityLabel ?? item().label
    const badge = badgeShown()
      ? (item().badgeLabel ?? '')
      : ''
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

  // The geometry rows (md.comp.navBar.*) are read inside the JSX expressions
  // (via these accessors) so a theme/appearance change re-resolves them, the
  // same rule every color read follows.
  const iconSize = () => tokens.item.icon.size()
  const verticalPill = () => tokens.item.vertical.activeIndicator()
  const horizontalPill = () => tokens.item.horizontal.activeIndicator()
  const pillShape = () => tokens.item.activeIndicator.shape()
  // The vertical item's pill: corner-full of its own 32dp height.
  const pillRadius = () => cornerRadiusFrom(md, pillShape(), verticalPill().height)
  // The horizontal item's pill: corner-full of its own 40dp height
  // (md.comp.nav-bar.item.horizontal.active-indicator.height).
  const horizontalPillRadius = () => cornerRadiusFrom(md, pillShape(), horizontalPill().height)
  // androidx StartIconIndicatorVerticalPadding = (height − icon)/2 — derived
  // from the published height + icon rows, no separate token exists.
  const horizontalPillPadding = () => (horizontalPill().height - iconSize()) / 2
  // md.comp.nav-bar.item.vertical.container.between-space = the cell padding.
  const verticalPadding = () => tokens.item.vertical.container.betweenSpace()

  /**
   * The icon pair with its badge anchor: a 24dp relative box centered in
   * the indicator slot, holding the badge family's pin slot on its
   * top-trailing corner (the hub's §Measurements insets).
   */
  const iconBox = () => {
    const source = () => active()
      ? (item().activeIcon ?? item().icon)
      : item().icon
    const icon = (
      <Icon
        name={iconName(source())}
        icon={iconData(source())}
        size={iconSize()}
        color={colors().icon}
      />
    )
    if (!badgeShown())
      return icon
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
        {/* The badge's text is already in the item's name (`badgeLabel`):
            hiding the slot's subtree keeps Android from exposing the badge's
            own label as a second stop inside the tab. */}
        <View
          accessibilityElementsHidden
          importantForAccessibility="no-hide-descendants"
        >
          <BadgeSlot>{item().badge}</BadgeSlot>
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
      onLayout={ripple.touchProps.onLayout}
      android={{
        ripple: { color: colors().ripple, foreground: true },
      }}
      style={{
        flex: 1,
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
        // (md.comp.nav-bar.item.vertical.active-indicator.icon-label-space).
        rowGap: horizontal()
          ? 0
          : verticalPill().iconLabelSpace,
        // The cell clips its own pressed ink (the host-frame ripple bound,
        // data behavior.rippleBounds).
        overflow: 'hidden',
      }}
      hoverStyle={{ backgroundColor: colors().hoverBackground }}
      focusStyle={{ backgroundColor: colors().focusBackground }}
    >
      {/* The pressed ink (non-Android): clipped by this cell's frame
          (overflow:hidden above); color = the hub state-layer color. */}
      {IS_ANDROID
        ? null
        : ripple.ink(colors().stateLayer)}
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
                        tokens.item.horizontal.labelText.type(),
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
              {/* The indicator slot (56×32): the resident pill under the icon.
              The pill is the SELECTION indicator (not an interaction state
              layer) — it animates its own transform/opacity values. */}
              <View
                style={{
                  width: verticalPill().width,
                  height: verticalPill().height,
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
                {iconBox()}
              </View>
              {/* A selected destination always shows its label (androidx
              contract); alwaysShowLabel=false hides the unselected ones. */}
              {showLabel()
                ? (
                    <Text style={[
                      tokens.item.vertical.labelText.type(),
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
   * The bar's own component tokens (md.comp.navBar.*), bound to the
   * nearest theme (the container fill is a token leaf).
   */
  const tokens = useCompTokens<NavigationBarTokenContract>(
    NAVIGATION_BAR_TOKEN_NAME,
    NAVIGATION_BAR_TOKENS,
  )
  const md = useMaterialTheme()
  const centered = () => (props.arrangement ?? 'equalWeight') === 'centered'
  const flex = () => navigationBarCenteredArrangement(props.items.length)
  const cells = () => (
    <Each of={props.items} key={item => item.id}>
      {item => (
        <NavigationBarItemCell
          item={item}
          value={() => props.value}
          onChange={props.onChange}
          testID={props.testID}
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
          minHeight: tokens.container.height(),
          flexDirection: 'row',
          // alignItems keeps its "stretch" default: every cell fills the
          // bar's height, so label-less cells center their icon.
          backgroundColor: tokens.container.color(),
          // `md.sys.elevation.level2` — the container elevation ROW (dp +
          // the nsh boxShadow channel).
          boxShadow: tokens.container.elevation().boxShadow ?? undefined,
          // `container.shape` = corner.none (0) — the bar draws no rounding,
          // but the row stays the radius channel.
          borderRadius: cornerRadiusFrom(md, tokens.container.shape(), tokens.container.height()),
          // md.comp.nav-bar.item.between-space: the gap between cells.
          columnGap: tokens.item.betweenSpace(),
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
