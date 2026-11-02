/**
 * MD3 tabs for nsh — primary and secondary tab rows, rebuilt on the
 * token-data architecture (L1 component tokens ./tokens.ts +
 * ./tokens.json's non-color columns + sys.json → L2 ../../foundation/theme.ts →
 * this renderer; ../button/index.tsx is the reference implementation this
 * follows). `Tabs` is ONE component with a
 * `variant` prop: "primary" (default) renders the hub's
 * md.comp.primaryNavigationTab set, "secondary" renders
 * md.comp.secondaryNavigationTab — the same split androidx drew when it
 * deprecated the merged TabRow in favor of PrimaryTabRow/SecondaryTabRow.
 * The two sets are separate override addresses (TABS_TOKEN_NAMES); every
 * hub token row is a leaf of ./tokens.ts, while ./tokens.json keeps only the
 * non-token Measurements, the behavior records and the disabled projection
 * opacity.
 *
 * ── Where every value comes from ────
 * - Container: `container.color` (surface), `container.shape` (corner none),
 *   `container.elevation` (level0) and `container.height` (48dp) from the
 *   selected set — 64dp via the primary set's
 *   `withIconAndLabelText.container.height` when any tab carries a STACKED
 *   icon+label (the legacy build's fixed 64/48 heights are superseded). The
 *   standalone Divider component (`md.comp.divider.*`: outline-variant, 1dp)
 *   closes the row's bottom edge (a non-optional anatomy element the legacy
 *   build never drew), with the active indicator layered ON TOP of it
 *   (androidx placement).
 * - Tabs: title-small labels on BOTH variants; 24dp icons. Primary
 *   active content = primary / inactive = on-surface-variant, darkening
 *   to on-surface under any interaction; secondary active = on-surface
 *   (the legacy primary-colored secondary row is superseded — the legacy
 *   build also dropped secondary icons; the secondary set has icon rows).
 * - Indicator: `activeIndicator.height` / `.color` / `.shape` per set —
 *   primary = 3dp bar inset 2dp on each side of the tab (min 24, the
 *   non-token §Measurements rows), top corners rounded 3; secondary = 2dp
 *   bar across the whole tab (the set publishes no shape row). The legacy
 *   fixed-64dp rounded-full bar is superseded.
 * - State layers (sys rates 8/10/10): primary tabs layer with PRIMARY
 *   when active and ON-SURFACE when inactive — except PRESSED, which is
 *   primary in BOTH states (the hub's swapped pressed pair, the same
 *   pattern the checkbox/radio rebuilds applied). Secondary layers with
 *   on-surface in every state. The opacities are the sets' own
 *   `<state>.stateLayer.opacity` rows (the sys state tokens). Hover/focus
 *   are flat blends on the cell; the PRESSED feedback is the ink ripple
 *   (below). The hub's `focus.indicator.*` rows are wired through the native
 *   outline channel (`tabsFocusIndicator`); the sys thickness/offset are null
 *   by default, so no ring is drawn until a theme assigns them.
 *
 * ── Single press-feedback strategy (engine-verified) ───────────────────
 * The press host is the tab CELL (androidx makes the whole Tab
 * selectable). Android draws the native `android.ripple` at the pressed
 * state-layer alpha — primary tabs ripple primary in both states,
 * secondary tabs on-surface; every other platform renders the ported
 * ./ripple ink from the press point, clipped by the cell frame
 * (overflow:hidden). Hover/focus stay state layers on every platform.
 *
 * ── Indicator motion (androidx DefaultSpatial; engine constraints) ────
 * androidx animates the indicator's offset AND width on the default
 * spatial spring. ONE absolute bar slides on that spring here
 * (translateX — UI-thread AnimatedValue); its WIDTH follows each
 * selected tab by SNAP (AnimatedValue cannot bind width, and native
 * transitions have no width — the navigation-rail engine finding), which
 * is only observable in scrollable rows (fixed slots are equal-width).
 * Before the selected tab's first layout the bar renders INSIDE the
 * active tab instead — the inline fallback, remounting with a spring
 * LayoutAnimation. Per-tab onLayout origins (parent-relative frames)
 * drive the slide in fixed AND scrollable rows, replacing the legacy
 * row-width slot math. (Current engine builds fire onLayout in headless
 * tests too, so the measured machinery is what tests observe; the inline
 * fallback remains the real-device pre-first-layout path.)
 *
 * ── Custom indicator (androidx `indicator` param) ──────────────────────
 * androidx's Primary/SecondaryTabRow take an `indicator` composable slot
 * (TabIndicatorScope): the caller renders the selected-tab marker and "it
 * should internally take care of sizing and positioning" — the default is
 * TabRowDefaults.PrimaryIndicator/SecondaryIndicator. `indicator` maps
 * that slot: a function of TabsIndicatorState (selection + measured
 * tabPositions, androidx TabPosition's left/width) whose element renders
 * in an absolute layer FILLING the tablist (row coordinates, travels with
 * scroll content). While provided, the default machinery is fully
 * suppressed — the sliding bar AND the unmeasured inline fallback (the
 * caller owns motion and the pre-layout state; androidx always has
 * positions, nsh has none until the selected row's first layout pass —
 * a real first frame on device; callers must tolerate the empty list).
 * The divider is a separate anatomy element and stays (androidx keeps the
 * divider slot beside the indicator).
 *
 * ── Interaction content colors (checkbox precedent) ────────────────────
 * The hub swaps inactive content colors under hover/focus/pressed (→
 * on-surface). A child view cannot carry the host's state styles, so
 * those rows ride JS interaction signals on the cell (onHoverIn/
 * onFocus/onPressDown folded into the resolver read); the state-LAYER
 * backgrounds stay on native StateStyleProps (hoverStyle/focusStyle).
 *
 * ── Compositions, badge, disabled (additive, backward compatible) ──────
 * `item.icon` accepts a NAME (rendered at 24dp in the state's content
 * color) or an element (caller owns size/color) — the Button icon
 * contract. `item.iconPosition: "leading"` renders androidx
 * LeadingIconTab (row layout, 16dp side padding, 8dp icon→label gap,
 * 48dp height). `item.badge` pins a caller element (typically ./badge)
 * at the anatomy position: overlapping a stacked icon's top-trailing
 * corner (6dp protrusion per edge, hub §Measurements) or 4dp after an
 * inline label. `item.disabled` rejects presses and dims the content to
 * the md.sys disabled-content-opacity projection (./tokens.json's `disabled`
 * block — no hub/androidx rows exist).
 *
 * ── Keyboard + a11y (legacy machinery, kept) ───────────────────────────
 * The tablist is the single keyboard focus stop (a no-op press host per
 * types.d.ts); cells are focusable={false}. While the tablist holds
 * focus, keymap arrows/home/end move the selection (automatic
 * activation), skipping disabled tabs and clamping at the ends. Cells
 * report role tab + accessibilityState.selected; `panelId` rides the
 * tablist's accessibilityLabel (nsh has no aria-controls equivalent).
 *
 * Reactivity: nsh re-evaluates JSX EXPRESSIONS, not component bodies
 * (the body runs once per mount) — the component token tree is bound once
 * in the body and every token/signal read lives in a JSX expression or a
 * `computed()` it calls, so theme, appearance and selection changes
 * re-resolve the colors.
 */

import type { Bounds, JSX, ViewStyle } from 'nsh'
import type { AnimatedColor, ComponentTokenTree } from '../../foundation/component-tokens'
import type { IconName } from '../../foundation/icon'

import type { TokenNode } from '../../foundation/material-theme'
import type { PrimaryNavigationTabTokenContract, SecondaryNavigationTabTokenContract } from './tokens'
import {
  cleanup,
  computed,
  createAnimatedValue,
  effect,
  keymap,
  LayoutAnimation,
  platform,
  Scroll,
  signal,
  Text,
  View,
} from 'nsh'
import { useCompTokens } from '../../foundation/component-tokens'
import { Icon } from '../../foundation/icon'
import { useMaterialTheme } from '../../foundation/material-theme'
import { springPresetFrom } from '../../foundation/motion'
import { createRipple } from '../../foundation/ripple'
import { blend, withAlpha } from '../../foundation/theme'
import { Divider } from '../divider'
import {
  PRIMARY_NAVIGATION_TAB_TOKENS,

  SECONDARY_NAVIGATION_TAB_TOKENS,

  TABS_TOKEN_NAMES,
} from './tokens'
import data from './tokens.json'

export * from './tokens'

export type TabsVariant = 'primary' | 'secondary'

/**
 * An icon slot: a name from ./icon (sized + colored by the tab) or a
 * caller-built element (caller owns size and color).
 */
export type TabIcon = IconName | JSX.Element

/**
 * Where a tab's icon sits: stacked above the label (default — the hub
 * anatomy) or leading it in a row (androidx LeadingIconTab).
 */
export type TabIconPosition = 'top' | 'leading'

export interface TabItem {
  id: string
  label: string
  /**
   * Optional icon (name or element). A STACKED icon on a primary tab
   * raises the row to the 64dp icon-and-label height; secondary rows stay
   * 48dp (their set defines no icon-and-label height).
   */
  icon?: TabIcon
  /** Stacked (default) or leading composition. */
  iconPosition?: TabIconPosition
  /**
   * A caller element (typically `<Badge/>`) pinned at the anatomy
   * position: overlapping a stacked icon's top-trailing corner, or 4dp
   * after the label in leading composition.
   */
  badge?: JSX.Element
  /**
   * Rejects presses, drops the tab from the arrow walk and dims the
   * content to the disabled projection (md.sys 0.38 — no hub rows).
   */
  disabled?: boolean
}

/**
 * One tab's measured frame in tablist coordinates (androidx TabPosition's
 * left/width — nsh measures no content width, the inset/minimum-length
 * rules being the DEFAULT indicator's business, not the caller's).
 */
export interface TabPosition {
  /** The tab's id (items order). */
  id: string
  /** Left edge in the tablist's coordinate space (per-tab onLayout origin). */
  x: number
  /** The tab's width. */
  width: number
}

/**
 * What a custom `indicator` receives (androidx TabIndicatorScope mapped
 * to data): the selection and the measured tab frames.
 */
export interface TabsIndicatorState {
  /** The selected tab's id (`value`). */
  selectedId: string
  /** The selected tab's index in `items` (androidx selectedTabIndex). */
  selectedIndex: number
  /**
   * Measured frames in items order; EMPTY until the selected row's first
   * layout pass (a real device's first frame) — callers must tolerate the
   * empty list and provide their own pre-layout state.
   */
  tabPositions: TabPosition[]
}

export interface TabsProps {
  /** The tabs, in order. */
  items: TabItem[]
  /** The selected tab's id. */
  value: string
  /** Called with the pressed (or arrow-moved-to) tab's id. */
  onChange?: (id: string) => void
  /**
   * `"primary"` (default: md.comp.primary-navigation-tab — icons, 3dp
   * inset indicator) or `"secondary"` (md.comp.secondary-navigation-tab
   * — on-surface active content, 2dp full-width indicator).
   */
  variant?: TabsVariant
  /**
   * Wraps the row in a horizontal `Scroll`: tabs shrink-wrap their
   * content (min 90dp) behind a 52dp leading edge offset and may run past
   * the edges (hub guidelines; the divider + indicator travel with the
   * content).
   */
  scrollable?: boolean
  /**
   * The id of the tab panel this tablist controls, recorded in the
   * tablist's accessibilityLabel ("Tabs, controls: …") — nsh has no
   * aria-controls attribute.
   */
  panelId?: string
  /**
   * A custom active-indicator slot (androidx `indicator`): called with
   * the selection + measured tab positions (TabsIndicatorState), its
   * element renders in an absolute layer filling the tablist — the caller
   * owns sizing, positioning and motion, and the pre-layout state
   * (tabPositions is empty until the selected row's first layout pass; a
   * real device's first frame has no positions yet). While set, the
   * default indicator machinery (sliding bar and the unmeasured inline
   * fallback) is fully suppressed; the divider stays.
   */
  indicator?: (state: TabsIndicatorState) => JSX.Element
  /** Extra classes, merged after the component's own (can override). */
  class?: string
  /** Extra style, merged over the component's own (wins). */
  style?: any
  /** Test id of the tab row; each tab gets `<testID>-<id>`. */
  testID?: string
}

/**
 * How far an interaction has gone on a cell (the hub's per-state rows;
 * pressed wins over focus over hover — the checkbox resolver order).
 */
export type TabInteraction = 'rest' | 'hover' | 'focus' | 'pressed'

/**
 * Typed view over the JSON data (JSON values arrive widened to string;
 * the cast documents the schema, which is ours and reviewed by tests). Every
 * hub TOKEN row is a component token (./tokens.ts) — the JSON carries only
 * the hub §Measurements values that are not token rows, the disabled
 * projection's opacity, the indicator motion and behavior.
 */
interface TabsData {
  measurement: {
    activeIndicatorInset: number
    activeIndicatorMinLength: number
    horizontalTextPadding: number
    stackedIconLabelSpace: number
    inlineIconLabelSpace: number
    scrollableMinTabWidth: number
    scrollableEdgePadding: number
    badgeInlineGap: number
    badgeStackedOverlap: number
  }
  disabled: { contentOpacity: number }
}

const D = data as unknown as TabsData

/**
 * Android gets its pressed feedback from the native ripple (see the
 * header); other platforms render the ported ink.
 */
const IS_ANDROID = platform.os === 'android'

/**
 * Whether a tab renders its icon STACKED above the label (drives the
 * 64dp primary row height and the badge anchor).
 */
function stackedIcon(tab: TabItem): boolean {
  return tab.icon !== undefined && (tab.iconPosition ?? 'top') === 'top'
}

/**
 * The two component-token trees the renderer works over — one per hub set
 * (`md.comp.primaryNavigationTab.*` / `md.comp.secondaryNavigationTab.*`).
 * The `variant` prop picks which one a given row reads.
 */
export interface TabsTokenTrees {
  primary: ComponentTokenTree<PrimaryNavigationTabTokenContract>
  secondary: ComponentTokenTree<SecondaryNavigationTabTokenContract>
}

/**
 * The row height for a variant + items: primary grows to its
 * `withIconAndLabelText.container.height` when any tab stacks an icon over its
 * label; secondary stays at its `container.height` (its set defines no
 * icon-and-label height row).
 */
export function tabRowHeight(
  variant: TabsVariant,
  items: TabItem[],
  tokens: TabsTokenTrees,
): number {
  if (variant === 'primary' && items.some(stackedIcon)) {
    return tokens.primary.withIconAndLabelText.container.height()
  }
  return variant === 'secondary'
    ? tokens.secondary.container.height()
    : tokens.primary.container.height()
}

/**
 * The primary indicator's length for a tab slot: the tab width minus the
 * 2dp inset on each side, at least 24dp (hub §Measurements).
 */
export function primaryIndicatorLength(tabWidth: number): number {
  return Math.max(
    tabWidth - 2 * D.measurement.activeIndicatorInset,
    D.measurement.activeIndicatorMinLength,
  )
}

/**
 * The `focus.indicator.*` ring as an nsh OUTLINE (the native channel for a
 * line outside the border — the Switch / SegmentedButton precedent). The
 * pinned snapshots publish no numeric thickness/offset, so the sys rows read
 * null and no ring is drawn; a theme that assigns them gets a real ring.
 */
export function tabsFocusIndicator(variant: TabsVariant, tokens: TabsTokenTrees): ViewStyle {
  const indicator = variant === 'secondary'
    ? tokens.secondary.focus.indicator
    : tokens.primary.focus.indicator
  const thickness = indicator.thickness()
  const offset = indicator.outline.offset()
  if (thickness === null || offset === null)
    return {}
  return {
    outlineWidth: thickness,
    outlineColor: indicator.color(),
    outlineOffset: offset,
    outlineStyle: 'solid',
  }
}

/**
 * The resolved colors of one tab for a variant + state, read from the two
 * component token trees (`md.comp.primaryNavigationTab.*` /
 * `md.comp.secondaryNavigationTab.*`).
 *
 * This is the SAME resolver the component runs and the same paths a theme
 * overrides, so a caller cannot observe a different value than the one
 * painted. Exported because the headless tests can only read TEXT spans
 * (spanStyle) — the indicator, divider, container and icons are Views/Canvas —
 * so the fixture binds probe Texts to this same resolver and passes the trees
 * it bound in its body; the CDP probe is the visual cross-check. The
 * interaction rows (the hub's per-state label/icon colors) ride the
 * `interaction` field, and the state-layer OPACITY tokens ride the layer
 * reads. Pure data resolution: call it inside JSX/computed when it must be
 * reactive (each token read is tracked).
 */
export function tabColors(
  variant: TabsVariant,
  state: {
    selected?: boolean
    disabled?: boolean
    interaction?: TabInteraction
  },
  tokens: TabsTokenTrees,
): {
  /** STATIC: the label rows ride the disabled `withAlpha` projection. */
  label: string
  /** STATIC: the disabled projection AND the Icon's Canvas color. */
  icon: string
  /**
   * ANIMATED: the sliding bar's and the inline fallback's View
   * `backgroundColor` (its only consumers).
   */
  indicator: AnimatedColor
  /**
   * The hover state-layer color for the state (full alpha) — what
   * hoverStyle blends over the surface container. STATIC: a `blend(...)`
   * input.
   */
  stateLayer: string
  /** The hover state-layer OPACITY token (`state.hover.state-layer-opacity`). */
  stateLayerOpacity: number
  /**
   * The PRESSED layer color (full alpha) — the hub's swapped pressed row
   * (primary tabs: primary in BOTH states); the ported ink's base. STATIC:
   * the `withAlpha` ripple composite and the ink read it.
   */
  pressedLayer: string
  /** The pressed state-layer OPACITY token. */
  pressedOpacity: number
  /** pressedLayer at the pressed state-layer alpha (the android bag). */
  ripple: string
  /**
   * Flat hover/focus composites over the surface container (the state
   * layer sandwich for an opaque container, theme.blend semantics).
   */
  hoverBackground: string
  focusBackground: string
} {
  const selected = state.selected ?? false
  const disabled = state.disabled === true
  const interaction = disabled
    ? 'rest'
    : (state.interaction ?? 'rest')

  // Rest content rows, per set. The disabled projection paints THESE rows (the
  // hub publishes no disabled content rows).
  const restLabel: TokenNode<string> = variant === 'secondary'
    ? (selected ? tokens.secondary.active.labelText.color : tokens.secondary.inactive.labelText.color)
    : (selected
        ? tokens.primary.withLabelText.active.labelText.color
        : tokens.primary.withLabelText.inactive.labelText.color)
  const restIcon: TokenNode<string> = variant === 'secondary'
    ? (selected ? tokens.secondary.withIcon.active.icon.color : tokens.secondary.withIcon.inactive.icon.color)
    : (selected
        ? tokens.primary.withIcon.active.icon.color
        : tokens.primary.withIcon.inactive.icon.color)
  const interacted = () => !disabled && interaction !== 'rest'

  let label: TokenNode<string> = restLabel
  let icon: TokenNode<string> = restIcon
  if (interacted()) {
    if (variant === 'secondary') {
      // ONE interaction row set covering both selection states.
      const s = tokens.secondary
      if (interaction === 'hover') {
        label = s.hover.labelText.color
        icon = s.withIcon.hover.icon.color
      }
      else if (interaction === 'focus') {
        label = s.focus.labelText.color
        icon = s.withIcon.focus.icon.color
      }
      else {
        label = s.pressed.labelText.color
        icon = s.withIcon.pressed.icon.color
      }
    }
    else {
      // The primary set splits the interaction rows by selection state.
      const p = tokens.primary
      const labelRow = selected ? p.withLabelText.active : p.withLabelText.inactive
      const iconRow = selected ? p.withIcon.active : p.withIcon.inactive
      if (interaction === 'hover') {
        label = labelRow.hover.labelText.color
        icon = iconRow.hover.icon.color
      }
      else if (interaction === 'focus') {
        label = labelRow.focus.labelText.color
        icon = iconRow.focus.icon.color
      }
      else {
        label = labelRow.pressed.labelText.color
        icon = iconRow.pressed.icon.color
      }
    }
  }

  // The state-layer rows (color + the sys opacity token) for the hover and
  // focus backgrounds; pressed has its own row (the primary set's swapped
  // pressed pair makes this selection-aware).
  const hoverRow = variant === 'secondary'
    ? tokens.secondary.hover
    : (selected ? tokens.primary.active.hover : tokens.primary.inactive.hover)
  const focusRow = variant === 'secondary'
    ? tokens.secondary.focus
    : (selected ? tokens.primary.active.focus : tokens.primary.inactive.focus)
  const pressedRow = variant === 'secondary'
    ? tokens.secondary.pressed
    : (selected ? tokens.primary.active.pressed : tokens.primary.inactive.pressed)

  const container = variant === 'secondary'
    ? tokens.secondary.container.color()
    : tokens.primary.container.color()
  // The projection: the state's REST content colors at md.sys's disabled
  // content opacity (./tokens.json's `disabled` block — the hub has no row).
  const disabledOpacity = D.disabled.contentOpacity
  const hoverColor = hoverRow.stateLayer.color()
  const hoverOpacity = hoverRow.stateLayer.opacity()
  const focusColor = focusRow.stateLayer.color()
  const focusOpacity = focusRow.stateLayer.opacity()
  const pressedColor = pressedRow.stateLayer.color()
  const pressedOpacity = pressedRow.stateLayer.opacity()
  return {
    label: disabled
      ? withAlpha(label(), disabledOpacity)
      : label(),
    icon: disabled
      ? withAlpha(icon(), disabledOpacity)
      : icon(),
    indicator: variant === 'secondary'
      ? tokens.secondary.activeIndicator.color()
      : tokens.primary.activeIndicator.color(),
    stateLayer: hoverColor,
    stateLayerOpacity: hoverOpacity,
    pressedLayer: pressedColor,
    pressedOpacity,
    ripple: withAlpha(pressedColor, pressedOpacity),
    hoverBackground: blend(container, hoverColor, hoverOpacity),
    focusBackground: blend(container, focusColor, focusOpacity),
  }
}

/**
 * Renders an icon slot per the icon contract (name → sized at the set's
 * `withIcon.icon.size` + colored by the tab; element → untouched).
 */
function renderIconSlot(
  spec: TabIcon | undefined,
  size: number,
  color: string,
): JSX.Element | null {
  if (spec === undefined)
    return null
  return typeof spec === 'string'
    ? (
        <Icon name={spec as IconName} size={size} color={color} />
      )
    : (
        spec
      )
}

/**
 * One tab cell: the press host (role tab) carrying the state layers +
 * ink/ripple, the icon/badge/label composition and the inline indicator
 * fallback. A component of its own so the per-cell interaction signals
 * and ripple are created exactly once per row mount (Each keeps rows by
 * id).
 */
function TabCell(props: {
  tab: () => TabItem
  active: () => boolean
  variant: () => TabsVariant
  scrollable: () => boolean
  selectedWithoutLayout: () => boolean
  /**
   * A custom `indicator` is mounted: the default machinery (including
   * this cell's inline fallback) stands down — the caller owns the mark.
   */
  customIndicator: () => boolean
  /**
   * The row's two component token trees, bound once by Tabs (a context read
   * belongs in a component body, not in a resolver).
   */
  tokens: TabsTokenTrees
  onSelect: (id: string) => void
  reportLayout: (id: string, bounds: Bounds) => void
  testID: string
}) {
  const tab = props.tab
  const variant = props.variant
  const ripple = createRipple()

  // Interaction signals feeding the per-state CONTENT color rows (a child
  // view cannot carry the host's state styles — see the header). The
  // state LAYER backgrounds stay on StateStyleProps (native, no JS).
  const hovered = signal(false)
  const focused = signal(false)
  const pressed = signal(false)

  const disabled = () => tab().disabled === true
  const leading = () => tab().icon !== undefined && tab().iconPosition === 'leading'

  // Every color the cell touches, folded into one reactive read — props
  // (variant/selection/disabled) AND the interaction signals track
  // through it (checkbox resolver pattern).
  const colors = computed(() =>
    tabColors(
      variant(),
      {
        selected: props.active(),
        disabled: disabled(),
        interaction: pressed()
          ? 'pressed'
          : focused()
            ? 'focus'
            : hovered()
              ? 'hover'
              : 'rest',
      },
      props.tokens,
    ),
  )

  /**
   * The set's label typography: the hub's five-column `label-text` row with
   * its derived `type` aggregate (title-small on BOTH sets).
   */
  const labelType = () => variant() === 'secondary'
    ? props.tokens.secondary.labelText.type()
    : props.tokens.primary.withLabelText.labelText.type()

  /** The set's named-icon size (`with-icon.icon.size`). */
  const iconSize = () => variant() === 'secondary'
    ? props.tokens.secondary.withIcon.icon.size()
    : props.tokens.primary.withIcon.icon.size()

  /**
   * The label: title-small on both variants; the text BOX carries the
   * 16dp horizontal padding in stacked/label-only composition (androidx
   * pads the text), leading composition pads the cell instead.
   */
  const labelText = (padded: boolean) => (
    <Text
      style={[
        labelType(),
        {
          color: colors().label,
          ...(padded
            ? {
                paddingLeft: D.measurement.horizontalTextPadding,
                paddingRight: D.measurement.horizontalTextPadding,
              }
            : {}),
        },
      ]}
    >
      {tab().label}
    </Text>
  )

  /**
   * The icon slot. In leading composition a badge rides the row (the 4dp
   * label gap above); stacked, it overlaps the icon's top-trailing corner
   * with the hub's 6dp protrusion per edge (§Measurements).
   */
  const iconSlot = () => {
    const icon = renderIconSlot(tab().icon, iconSize(), colors().icon)
    if (icon === null)
      return null
    if (leading())
      return icon
    if (tab().badge === undefined)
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
        <View
          pointerEvents="none"
          style={{
            position: 'absolute',
            top: -D.measurement.badgeStackedOverlap,
            right: -D.measurement.badgeStackedOverlap,
          }}
        >
          {tab().badge}
        </View>
      </View>
    )
  }

  // The inline indicator fallback: until the selected tab reports its
  // first layout (a real device's first frame), the active tab carries
  // the bar itself — the inset rows applied as left/right offsets
  // (primary) or full width (secondary). pointerEvents none so presses
  // pass through to the cell. Suppressed while a custom indicator slot is
  // mounted; the `-indicator` testID lets headless tests pin its presence
  // (the bars are Views — no text of their own).
  /** The set's `active-indicator.height` (3dp primary / 2dp secondary). */
  const indicatorHeight = () => variant() === 'secondary'
    ? props.tokens.secondary.activeIndicator.height()
    : props.tokens.primary.activeIndicator.height()
  /**
   * The primary set's `active-indicator.shape` (top corners 3); the secondary
   * set publishes no shape row, so its bar stays square.
   */
  const indicatorRadius = () => variant() === 'primary'
    ? props.tokens.primary.activeIndicator.shape()
    : 0

  const inlineIndicator = () =>
    props.active() && props.selectedWithoutLayout() && !props.customIndicator()
      ? (
          <View
            pointerEvents="none"
            testID={`${props.testID}-indicator`}
            style={{
              position: 'absolute',
              bottom: 0,
              left: variant() === 'secondary'
                ? 0
                : D.measurement.activeIndicatorInset,
              right: variant() === 'secondary'
                ? 0
                : D.measurement.activeIndicatorInset,
              height: indicatorHeight(),
              backgroundColor: colors().indicator,
              ...(variant() === 'primary'
                ? {
                    borderTopLeftRadius: indicatorRadius(),
                    borderTopRightRadius: indicatorRadius(),
                  }
                : {}),
            }}
          />
        )
      : null

  return (
    <View
      role="tab"
      accessibilityLabel={tab().label}
      accessibilityState={disabled()
        ? {
            selected: props.active(),
            disabled: true,
          }
        : {
            selected: props.active(),
          }}
      disabled={disabled()}
      testID={props.testID}
      focusable={false}
      onPress={disabled()
        ? undefined
        : () => props.onSelect(tab().id)}
      onHoverIn={() => {
        if (!disabled())
          hovered.set(true)
      }}
      onHoverOut={() => {
        hovered.set(false)
        ripple.touchProps.onHoverOut()
      }}
      onHoverMove={ripple.touchProps.onHoverMove}
      onFocus={() => {
        if (!disabled())
          focused.set(true)
      }}
      onBlur={() => {
        focused.set(false)
      }}
      onTouchStart={(e) => {
        if (!disabled())
          ripple.touchProps.onTouchStart(e)
      }}
      onPressDown={() => {
        if (!disabled()) {
          pressed.set(true)
          ripple.touchProps.onPressDown()
        }
      }}
      onPressUp={() => {
        pressed.set(false)
        ripple.touchProps.onPressUp()
      }}
      onLayout={(bounds) => {
        props.reportLayout(tab().id, bounds)
        ripple.touchProps.onLayout(bounds)
      }}
      android={{
        ripple: {
          // The hub's pressed row at the pressed alpha — primary tabs
          // ripple primary in BOTH states (the swapped pressed pair).
          color: colors().ripple,
          foreground: true,
        },
      }}
      style={{
        // Fixed rows divide the container into equal slots (hub);
        // scrollable tabs shrink-wrap their content at the 90dp floor.
        ...(props.scrollable()
          ? { flexShrink: 0, minWidth: D.measurement.scrollableMinTabWidth }
          : { flex: 1 }),
        flexDirection: leading()
          ? 'row'
          : 'column',
        alignItems: 'center',
        justifyContent: 'center',
        rowGap: leading()
          ? 0
          : D.measurement.stackedIconLabelSpace,
        // LeadingIconTab pads the whole row; stacked tabs pad the label.
        paddingLeft: leading()
          ? D.measurement.horizontalTextPadding
          : 0,
        paddingRight: leading()
          ? D.measurement.horizontalTextPadding
          : 0,
        // The cell clips its own pressed ink (the ripple contract).
        overflow: 'hidden',
      }}
      hoverStyle={{ backgroundColor: colors().hoverBackground }}
      // The hub's `focus.indicator.*` ring rides the native outline channel
      // (no invented thickness/offset — both sys rows are null by default).
      focusStyle={{
        backgroundColor: colors().focusBackground,
        ...tabsFocusIndicator(variant(), props.tokens),
      }}
    >
      {/* The pressed ink (non-Android): clipped by this cell's frame
          (overflow:hidden above); color = the swapped pressed row. */}
      {IS_ANDROID
        ? null
        : ripple.ink(colors().pressedLayer)}
      {/* The composition: leading = a row (androidx LeadingIconTab — the
          icon→label gap is an explicit spacer so the badge wrapper below
          owns its own 4dp offset); stacked/label-only = the column with
          the padded label. */}
      {iconSlot()}
      {leading()
        ? (
            <View style={{ width: D.measurement.inlineIconLabelSpace, flexShrink: 0 }} />
          )
        : null}
      {leading()
        ? labelText(false)
        : labelText(true)}
      {leading() && tab().badge !== undefined
        ? (
            <View pointerEvents="none" style={{ marginLeft: D.measurement.badgeInlineGap }}>
              {tab().badge}
            </View>
          )
        : null}
      {/* A stacked tab WITHOUT an icon has no icon corner to anchor on —
          its badge rides inline after the label (the 4dp gap). */}
      {!leading() && tab().icon === undefined && tab().badge !== undefined
        ? (
            <View pointerEvents="none" style={{ marginLeft: D.measurement.badgeInlineGap }}>
              {tab().badge}
            </View>
          )
        : null}
      {inlineIndicator()}
    </View>
  )
}

/**
 * A row of primary or secondary tabs with the bottom active indicator.
 *
 * See the file header for the token sources, the indicator motion and
 * its engine constraints, the ripple strategy and the keyboard model.
 */
export function Tabs(props: TabsProps) {
  const variant = () => props.variant ?? 'primary'
  /**
   * The Tabs' own component tokens — BOTH hub sets
   * (`md.comp.primaryNavigationTab.*` / `md.comp.secondaryNavigationTab.*`),
   * bound to the nearest theme. Bound here, in the body, because a context
   * lookup happens once; this is also why an UNREGISTERED tabs row still
   * renders: the defaults live in the component's definitions, not in the
   * app's theme.
   */
  const tokens: TabsTokenTrees = {
    primary: useCompTokens<PrimaryNavigationTabTokenContract>(
      TABS_TOKEN_NAMES.primary,
      PRIMARY_NAVIGATION_TAB_TOKENS,
    ),
    secondary: useCompTokens<SecondaryNavigationTabTokenContract>(
      TABS_TOKEN_NAMES.secondary,
      SECONDARY_NAVIGATION_TAB_TOKENS,
    ),
  }
  // The reading scope for the indicator spring (sys.motion.spring overrides).
  const md = useMaterialTheme()
  // Scrollable is mount-time configuration (structural, not reactive).
  const scrollable = () => props.scrollable ?? false
  // Whether the tablist holds the keyboard focus (drives the arrow
  // bindings below; the framework's Tab cycling delivers onFocus/onBlur
  // to press-taking views on macOS and the web).
  const focused = signal(false)
  // Per-tab layout origins (parent-relative frames — types.d.ts Bounds).
  // Drives the sliding indicator; empty until the first layout pass
  // (a device's first frame has no onLayout yet → the inline fallback
  // renders).
  const layouts = signal<Record<string, Bounds>>({})
  // The sliding bar's width (snaps per selected tab — see the header).
  const barWidth = signal(0)
  // The one bar's x offset, animated on the UI thread.
  const x = createAnimatedValue(0)
  // Spring only after the first placement (no slide-in on mount).
  let placed = false

  const reportLayout = (id: string, bounds: Bounds) => {
    layouts.update(all => ({ ...all, [id]: bounds }))
  }

  // The custom indicator's measured frames (androidx TabPosition list):
  // laid-out tabs in items order, tablist coordinates. Empty until the
  // first layout pass (an unmeasured first frame) — the caller owns the
  // pre-layout fallback.
  const positions = computed<TabPosition[]>(() => {
    const all = layouts()
    const out: TabPosition[] = []
    for (const tab of props.items) {
      const bounds = all[tab.id]
      if (bounds !== undefined) {
        out.push({ id: tab.id, x: bounds.origin.x, width: bounds.size.width })
      }
    }
    return out
  })

  // Slide the bar to the selected tab: its measured origin + the variant
  // geometry (inset 2dp per side for primary; full width for secondary).
  // Width snaps, position springs (androidx DefaultSpatial) — the engine
  // constraints are recorded in the JSON's indicator.motion.
  effect(() => {
    const bounds = layouts()[props.value]
    if (bounds === undefined)
      return
    const target
      = variant() === 'secondary'
        ? bounds.origin.x
        : bounds.origin.x + D.measurement.activeIndicatorInset
    const width
      = variant() === 'secondary'
        ? bounds.size.width
        : primaryIndicatorLength(bounds.size.width)
    barWidth.set(width)
    if (placed) {
      x.spring(target, springPresetFrom(md, 'defaultSpatial')) // interrupts the running spring, keeping its velocity
    }
    else {
      placed = true
      x.set(target)
    }
  })

  // Selection from a press or an arrow key. While the row is unmeasured
  // (inline fallback) the bar remounts inside the active tab — animate
  // the remount with a spring (animation.md §LayoutAnimation); the
  // sliding bar doesn't need it, and a custom indicator owns its own
  // motion entirely (nothing of the default machinery remounts).
  const select = (id: string) => {
    if (!props.indicator && layouts()[id] === undefined)
      LayoutAnimation.spring()
    props.onChange?.(id)
  }

  // Arrow-key selection while the tablist has keyboard focus. Bindings
  // are app-global, so they exist only while focused (effect + cleanup).
  // Disabled tabs are skipped (androidx enabled=false is unselectable);
  // movement clamps at the ends (no wrap — the hub discourages looping
  // tab sets). Handlers read `props` at call time, so the effect never
  // rebinds on mere value changes.
  effect(() => {
    if (!focused())
      return
    const step = (from: number, delta: number): number => {
      let i = from
      while (i + delta >= 0 && i + delta < props.items.length) {
        i += delta
        if (!props.items[i].disabled)
          return i
      }
      return from
    }
    const move = (delta: number) => {
      if (props.items.length === 0)
        return
      const current = Math.max(0, props.items.findIndex(t => t.id === props.value))
      const next = step(current, delta)
      if (next !== current)
        select(props.items[next].id)
    }
    const unbind = keymap.bind({
      left: () => move(-1),
      right: () => move(1),
      home: () => {
        const first = props.items.findIndex(t => !t.disabled)
        if (first >= 0)
          select(props.items[first].id)
      },
      end: () => {
        for (let i = props.items.length - 1; i >= 0; i--) {
          if (!props.items[i].disabled) {
            select(props.items[i].id)
            return
          }
        }
      },
    })
    cleanup(unbind)
  })

  // The sliding bar renders once the SELECTED tab has a layout; before
  // that (and in the inline fallback) it stays unmounted.
  const selectedHasLayout = () => layouts()[props.value] !== undefined

  const tablist = (
    <View
      role="tablist"
      testID={props.testID}
      // The no-op press makes the container a "view that takes presses",
      // i.e. a keyboard focus stop (types.d.ts `focusable`); the tabs
      // themselves opt out below so the tablist is the one Tab stop.
      onPress={() => {}}
      onFocus={() => focused.set(true)}
      onBlur={() => focused.set(false)}
      // aria-controls approximation: the controlled panel recorded on the
      // tablist's label (framework has no aria-relationship attribute).
      accessibilityLabel={props.panelId
        ? `Tabs, controls: ${props.panelId}`
        : undefined}
      class={props.class}
      style={[
        {
          flexDirection: 'row',
          height: tabRowHeight(variant(), props.items, tokens),
          backgroundColor:
            variant() === 'secondary'
              ? tokens.secondary.container.color()
              : tokens.primary.container.color(),
          borderRadius:
            variant() === 'secondary'
              ? tokens.secondary.container.shape()
              : tokens.primary.container.shape(),
          // level0 draws no shadow; the whole elevation ROW is the token.
          boxShadow:
            (variant() === 'secondary'
              ? tokens.secondary.container.elevation()
              : tokens.primary.container.elevation()
            ).boxShadow ?? undefined,
        },
        props.style,
      ]}
    >
      {/* The 52dp leading edge offset of scrollable rows (hub guidelines)
          — a spacer INSIDE the scroll content so the per-tab origins and
          the absolute bar share one coordinate space. */}
      {scrollable()
        ? (
            <View style={{ width: D.measurement.scrollableEdgePadding, flexShrink: 0 }} />
          )
        : null}
      <Each of={props.items} key={tab => tab.id}>
        {tab => (
          <TabCell
            tab={tab}
            tokens={tokens}
            active={() => props.value === tab().id}
            variant={variant}
            scrollable={scrollable}
            selectedWithoutLayout={() => layouts()[props.value] === undefined}
            customIndicator={() => props.indicator !== undefined}
            onSelect={select}
            reportLayout={reportLayout}
            testID={props.testID
              ? `${props.testID}-${tab().id}`
              : tab().id}
          />
        )}
      </Each>
      {/* The divider closes the row's bottom edge and travels with the
          scroll content; the bar below paints ON TOP of it (androidx
          placement: indicator "on top of the divider"). */}
      <Divider
        testID={props.testID
          ? `${props.testID}-divider`
          : undefined}
        style={{
          position: 'absolute',
          bottom: 0,
          left: 0,
          right: 0,
        }}
      />
      {/* The ONE sliding indicator (see the header for the motion and the
          fallback; geometry per variant in the JSON) — suppressed while a
          custom indicator slot is mounted (androidx: the caller's
          `indicator` replaces the default). The `-default-indicator`
          testID lets headless tests pin its presence/absence (it renders
          no text of its own). */}
      {!props.indicator && selectedHasLayout()
        ? (
            <View
              pointerEvents="none"
              testID={props.testID
                ? `${props.testID}-default-indicator`
                : undefined}
              style={{
                position: 'absolute',
                bottom: 0,
                left: 0,
                width: barWidth(),
                height:
              variant() === 'secondary'
                ? tokens.secondary.activeIndicator.height()
                : tokens.primary.activeIndicator.height(),
                backgroundColor:
              variant() === 'secondary'
                ? tokens.secondary.activeIndicator.color()
                : tokens.primary.activeIndicator.color(),
                ...(variant() === 'primary'
                  ? {
                      borderTopLeftRadius: tokens.primary.activeIndicator.shape(),
                      borderTopRightRadius: tokens.primary.activeIndicator.shape(),
                    }
                  : {}),
                transform: [
                  { translateX: x },
                ],
              }}
            />
          )
        : null}
      {/* The custom indicator slot: an absolute layer FILLING the tablist
          (androidx "indicator will be placed to fill the entire TabRow")
          — the caller's element positions itself in row coordinates from
          TabsIndicatorState and travels with scroll content. The state
          object is built inside the JSX so the slots re-invoke on
          selection and layout changes. pointerEvents none: the marker
          never takes presses (androidx places the indicator last and
          under the tabs' input model). Like the sliding bar it paints on
          top of the divider and the cells (androidx places indicator
          placeables last). */}
      {props.indicator
        ? (
            <View
              pointerEvents="none"
              style={{
                position: 'absolute',
                top: 0,
                left: 0,
                right: 0,
                bottom: 0,
              }}
            >
              {props.indicator({
                selectedId: props.value,
                selectedIndex: Math.max(
                  0,
                  props.items.findIndex(t => t.id === props.value),
                ),
                tabPositions: positions(),
              })}
            </View>
          )
        : null}
    </View>
  )

  // Scrollable: the row rides in a horizontal Scroll (the Scroll shows no
  // bar of its own; arrows stay bound to selection while the tablist holds
  // focus). scrollable is read once — mount-time configuration.
  return scrollable()
    ? (
        <Scroll horizontal scrollbar={false}>
          {tablist}
        </Scroll>
      )
    : (
        tablist
      )
}
