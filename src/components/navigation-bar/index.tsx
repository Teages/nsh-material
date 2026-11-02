/**
 * MD3 navigation bar for nsh — the bottom destination switcher of phone
 * layouts, rebuilt on the token-data architecture (L1
 * ./navigation-bar/tokens.ts + ./token-data.ts + sys.json → L2
 * ../../foundation/theme.ts → this renderer). The hub marks the old BASELINE bar (80dp, 64×32 pill,
 * on-surface active label — what the pre-rebuild build rendered)
 * "not recommended": this build applies the FLEXIBLE md.comp.nav-bar.*
 * sets (64dp bar, 56×32 indicator, secondary active label). The legacy
 * API is kept; additions are per-item `disabled`, `alwaysShowLabel`,
 * `badge` and `iconPosition`, plus the bar-level `arrangement`.
 * (The Button icon-element escape hatch is NOT widened onto items:
 * ./navigation-drawer renders `item.icon` straight into `<Icon name>` —
 * a one-line guard there, or its rebuild, unblocks it.)
 *
 * ── Short-bar axes (androidx ShortNavigationBar, expressive) ───────────
 * The flexible bar IS the Expressive "short" bar (hub specs: the flexible
 * nav bar "is shorter and supports horizontal navigation items"; the
 * 80dp baseline it replaced lives in the data's deprecated block, and
 * androidx ShortNavigationBar passes the same ContainerHeight = 64dp).
 * The androidx component exposes two knobs, adopted by name:
 * - `arrangement` "equalWeight" | "centered" (ShortNavigationBarArrangement;
 *   default EqualWeight — the compact-window recommendation). Centered is
 *   the medium-window recommendation: the item group is centered on the
 *   bar and occupies 10·(count+3)% of its width (60/70/80/90% at
 *   3/4/5/6 items — androidx calculateCenteredContentHorizontalPadding),
 *   the ends take the rest. Rendered as flex spacers flanking the group
 *   row, so the published percentages are exact flex ratios (no percent
 *   strings, no measurement).
 * - per-item `iconPosition` "top" | "start" (NavigationItemIconPosition):
 *   "start" is the horizontal item (md.comp.nav-bar.item.horizontal.*):
 *   icon before a label-medium label in a 40dp-tall pill (16dp
 *   leading/trailing spaces, 8dp vertical, 4dp icon-label gap) whose
 *   SELECTED label color is the active-icon color (androidx
 *   selectedTextColorStartIconPosition = ItemActiveIconColor; androidx
 *   itself TODOs the missing token — the hub publishes no per-position
 *   label row). Horizontal pills wrap their content like androidx's
 *   StartIconMeasurePolicy; the same scaleX/opacity spring pair animates
 *   them.
 * ShortNavigationBarItem also always displays its labels (selected and
 * unselected — the androidx contract); that is this API's `alwaysShowLabel`
 * default (true), so the short-bar configuration is the defaults. A bar
 * of default items with labels always on IS the short bar.
 *
 * ── Where every value comes from ─────────────────────────
 * - Container: surface-container, 64dp MIN height (hub a11y: the bar
 *   grows with scaled text), corner none, elevation level2 (androidx
 *   rests at level0 — hub wins, delta recorded).
 * - Item (vertical): equal-width slots (hub: items "equally fit the
 *   container"), 6dp top/bottom padding, 56×32 corner-full indicator
 *   around a 24dp icon, 4dp indicator→label gap, label-medium text.
 * - Rows: COMPONENT TOKENS (md.comp.navBar.*) in ./navigation-bar/tokens.ts
 *   under the hub's own row names — active icon on-secondary-container /
 *   label SECONDARY (the flexible set's row — the baseline on-surface row
 *   is deprecated); inactive icon+label on-surface-variant; indicator
 *   secondary-container; EVERY selection state has its own
 *   hovered/focused/pressed state-layer color + opacity rows
 *   (on-secondary-container at the sys 8/10/10 rates); the geometry
 *   (container height/shape/elevation, icon size, both pills, the paddings
 *   and both label TYPOGRAPHY rows) is addressable there too. The source
 *   deltas live in the token file's header.
 * - Disabled: no hub rows — androidx treatment (inactive colors at
 *   0.38, indicator undimmed), the explicit androidx-extension rows
 *   comp.navBar.item.disabled.{icon,labelText}.color.
 *
 * ── Indicator motion (hub guidelines; replaces the legacy slide) ──────
 * "The active indicator expands from the center of the icon when
 * switching between destinations … only on one axis." Each item owns a
 * resident pill that scaleX-springs 0↔1 (fast spatial, center origin)
 * while fading (fast effects) — the androidx pair (sizeAnimationProgress
 * FastSpatial + alphaAnimationProgress DefaultEffects). One AnimatedValue
 * pair per item, created once per row mount; springs run on the UI
 * thread. No measurement, no fallback: nothing depends on layout.
 *
 * ── Press feedback (single ripple strategy, ./ripple header) ──────────
 * The press host is the item CELL (the whole touch target — androidx
 * makes the entire item selectable, Role.Tab). Android draws the native
 * ripple at the pressed state-layer alpha (on-secondary-container @10%,
 * the hub flexible row for BOTH item states); other platforms render the
 * ported ink from the press point, clipped by the cell frame
 * (overflow:hidden). Hover/focus are flat state-layer blends on the cell
 * on every platform. androidx bounds the ripple to the indicator pill
 * (MappedInteractionSource coordinate remap) — not expressible here;
 * recorded as an androidxDelta in the data (behavior.rippleBounds).
 *
 * ── Badge slot ─────────────────────────────────────────────────────────
 * An item's `badge` element (typically a standalone `<Badge …/>` from
 * ./badge — the hub retired the nav-bar badge rows in favor of
 * md.comp.badge.*) is pinned to the icon's top-trailing corner (the
 * anatomy position): the dot lands exactly on the corner, a count pill
 * pins its trailing edge there (the wrapped mode's −2/−4 offsets are
 * Badge's own wrapped geometry and stay out of this component).
 *
 * Reactivity: component (and Each row) bodies run once per mount — every
 * md.sys.color/state read lives in a JSX expression or a `computed()` it calls,
 * so theme and selection changes re-resolve the colors.
 */

import type { JSX } from 'nsh'
import type { AnimatedColor, ComponentTokenTree, StaticColor } from '../../foundation/component-tokens'
import type { IconName } from '../../foundation/icon'

import type { NavigationBarTokenContract } from './tokens'
import { computed, createAnimatedValue, effect, platform, Text, View } from 'nsh'
import { useCompTokens } from '../../foundation/component-tokens'
import { Icon } from '../../foundation/icon'
import { useMaterialTheme } from '../../foundation/material-theme'
import { springPresetFrom } from '../../foundation/motion'
import { createRipple } from '../../foundation/ripple'
import { blend, cornerRadius, withAlpha } from '../../foundation/theme'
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
  icon: IconName
  /**
   * Icon name for the SELECTED destination — the filled/outline active
   * pair (hub guidelines; falls back to `icon`).
   */
  activeIcon?: IconName
  /**
   * Element (typically `<Badge …/>`) pinned to the icon's top-trailing
   * corner.
   */
  badge?: JSX.Element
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
  const showLabel = () => item().alwaysShowLabel !== false || active()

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
    expand.spring(on ? 1 : 0, springPresetFrom(md, 'fastSpatial'))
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
  const pillRadius = () => cornerRadius(pillShape(), verticalPill().height)
  // The horizontal item's pill: corner-full of its own 40dp height
  // (md.comp.nav-bar.item.horizontal.active-indicator.height).
  const horizontalPillRadius = () => cornerRadius(pillShape(), horizontalPill().height)
  // androidx StartIconIndicatorVerticalPadding = (height − icon)/2 — derived
  // from the published height + icon rows, no separate token exists.
  const horizontalPillPadding = () => (horizontalPill().height - iconSize()) / 2
  // md.comp.nav-bar.item.vertical.container.between-space = the cell padding.
  const verticalPadding = () => tokens.item.vertical.container.betweenSpace()

  /**
   * The icon pair with its badge anchor: a 24dp relative box centered in
   * the indicator slot; the badge pins to its top-trailing corner.
   */
  const iconBox = () => {
    const icon = (
      <Icon
        name={active()
          ? (item().activeIcon ?? item().icon)
          : item().icon}
        size={iconSize()}
        color={colors().icon}
      />
    )
    if (item().badge === undefined)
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
        <View pointerEvents="none" style={{ position: 'absolute', top: 0, right: 0 }}>
          {item().badge}
        </View>
      </View>
    )
  }

  return (
    <View
      role="tab"
      accessibilityLabel={item().label}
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
      onHoverMove={ripple.touchProps.onHoverMove}
      onHoverOut={ripple.touchProps.onHoverOut}
      onPressDown={() => {
        if (!disabled())
          ripple.touchProps.onPressDown()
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
                pointerEvents="none"
                style={{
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
                  paddingLeft: horizontalPill().leadingSpace,
                  paddingRight: horizontalPill().trailingSpace,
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
                  pointerEvents="none"
                  style={{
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
          borderRadius: cornerRadius(tokens.container.shape(), tokens.container.height()),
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
