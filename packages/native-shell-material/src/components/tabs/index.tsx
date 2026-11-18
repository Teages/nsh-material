/**
 * MD3 tabs: one `Tabs` component with a `variant` prop — "primary" renders the hub's
 * `md.comp.primaryNavigationTab` set, "secondary" the `md.comp.secondaryNavigationTab` set.
 * The row closes with the standalone Divider and carries one sliding active indicator.
 *
 * References:
 * - .agents/skills/material-design/references/components/tabs/
 *   {specs,guidelines,accessibility}.md
 * - .agents/skills/material-3/references/androidx-material3/{Tab,TabRow}.kt
 * - .agents/skills/material-3/references/androidx-material3/tokens/
 *   {Primary,Secondary}NavigationTabTokens.kt
 *
 * The hub's `divider.*` rows redirect to the standalone Divider component, so no tabs-local
 * divider token exists. Neither set publishes a disabled row: the disabled treatment
 * projects the md.sys disabled content opacity onto the rest content colors. nsh limits:
 * width is not an animatable style, so the indicator keeps the first measured width and
 * springs `scaleX` from its leading edge.
 */

import type { Bounds, JSX, ScrollRef, ViewRef, ViewStyle } from 'nsh'
import type { IconSource } from '../../foundation/icon'
import type { AnimatedColor, ComponentTokenTree } from '../../foundation/token/component-tokens'

import type { TokenNode } from '../../foundation/token/material-theme'
import type { PrimaryNavigationTabTokenContract, SecondaryNavigationTabTokenContract } from './tokens'
import {
  cleanup,
  computed,
  createAnimatedValue,
  effect,
  keymap,
  LayoutAnimation,
  platform,
  reduceMotion,
  Scroll,
  signal,
  Text,
  View,
} from 'nsh'
import { Icon, iconData, iconName, isIconSource } from '../../foundation/icon'
import { layoutAnimationAllowed, springPresetFrom, springTo } from '../../foundation/motion'
import { createRipple } from '../../foundation/ripple'
import { blend, withAlpha } from '../../foundation/style'
import { useCompTokens } from '../../foundation/token/component-tokens'
import { useMaterialTheme } from '../../foundation/token/material-theme'
import { BadgeSlot } from '../badge'
import { Divider } from '../divider'
import {
  PRIMARY_NAVIGATION_TAB_TOKENS,

  SECONDARY_NAVIGATION_TAB_TOKENS,

  TABS_TOKEN_NAMES,
} from './tokens'

export * from './tokens'

export type TabsVariant = 'primary' | 'secondary'

/** An icon slot: a name from ./icon (sized + colored by the tab) or a caller element. */
export type TabIcon = IconSource | JSX.Element

/** Where a tab's icon sits: stacked above the label (default) or leading it in a row. */
export type TabIconPosition = 'top' | 'leading'

export interface TabItem {
  id: string
  /** The visible label; optional for an icon-only tab, where `accessibilityLabel` names it. */
  label?: string
  /** The tab's accessible name; required when `label` is absent, and overrides the visible label. */
  accessibilityLabel?: string
  /** Optional icon (name or element). A STACKED icon on a primary tab raises the row to 64dp. */
  icon?: TabIcon
  /** Stacked (default) or leading composition. */
  iconPosition?: TabIconPosition
  /**
   * A caller element at the anatomy position: on a STACKED tab with an icon it pins to the
   * icon's top-trailing corner (typically `<Badge pin …/>`); otherwise it rides after the label.
   */
  badge?: JSX.Element
  /**
   * The badge's SPOKEN text, composed after the tab's visible label (the tab is ONE element,
   * so the badge element cannot be read). Compute it with `badgeAnnouncement(...)`.
   */
  badgeLabel?: string
  /** Rejects presses, drops the tab from the arrow walk and dims the content to 0.38. */
  disabled?: boolean
}

/** One tab's measured frame in tablist coordinates (androidx TabPosition's left/width). */
export interface TabPosition {
  id: string
  /** Left edge in the tablist's coordinate space (per-tab onLayout origin). */
  x: number
  width: number
}

/** What a custom `indicator` receives: the selection and the measured tab frames. */
export interface TabsIndicatorState {
  selectedId: string
  selectedIndex: number
  /** Measured frames in items order; EMPTY until the selected row's first layout pass. */
  tabPositions: TabPosition[]
}

export interface TabsProps {
  items: TabItem[]
  value: string
  onChange?: (id: string) => void
  /** `"primary"` (default: icons, 3dp inset indicator) or `"secondary"` (2dp full-width indicator). */
  variant?: TabsVariant
  /** Wraps the row in a horizontal `Scroll`: tabs shrink-wrap their content (min 90dp). */
  scrollable?: boolean
  /** Fixed-row alignment of the tab group (default `"start"`); scrollable rows ignore it. */
  align?: 'start' | 'center'
  /** Observational: the scrollable row's real horizontal offset (the component scrolls into view). */
  onScroll?: (x: number) => void
  /** Observational: a tab label's real laid-out frame, relative to the tab cell. */
  onLabelLayout?: (id: string, bounds: Bounds) => void
  /**
   * A custom active-indicator slot (androidx `indicator`): called with the selection +
   * measured tab positions, its element renders in an absolute layer filling the tablist.
   * While set, the default indicator machinery is suppressed; the divider stays.
   */
  indicator?: (state: TabsIndicatorState) => JSX.Element
  class?: string
  style?: any
  /** Test id of the tab row; each tab gets `<testID>-<id>`. */
  testID?: string
}

/** How far an interaction has gone on a cell (pressed wins over focus over hover). */
export type TabInteraction = 'rest' | 'hover' | 'focus' | 'pressed'

/** The hub's §Measurements values and androidx's constants that are not token rows. */
const indicatorInset = 2
/** androidx clamps the indicator at the same 24dp floor. */
const indicatorMinLength = 24
const tabPaddingH = 16
/** No hub row exists for the stacked icon→label gap (androidx uses baseline math). */
const stackedIconLabelSpace = 4
const inlineIconLabelSpace = 8
/** androidx `TabRowDefaults.ScrollableTabRowMinTabWidth`. */
const scrollableMinTabWidth = 90
/** The scrollable row's leading edge offset (hub guidelines; androidx agrees). */
const scrollableEdgePadding = 52
const badgeInlineGap = 4
/** specs.md Focused › Focus indicator: secondary, 3dp, inner offset −3dp (the sys rows are null). */
const FOCUS_RING_THICKNESS = 3
const FOCUS_RING_OFFSET = -3
/** Neither hub set nor androidx defines a disabled row: the treatment projects the md.sys opacity. */
const DISABLED_CONTENT_OPACITY = 0.38

/** Android gets its pressed feedback from the native ripple; other platforms render the ink. */
const IS_ANDROID = platform.os === 'android'

/** Whether a tab renders its icon STACKED above the label (drives the 64dp row height). */
function stackedIcon(tab: TabItem): boolean {
  return tab.icon !== undefined && (tab.iconPosition ?? 'top') === 'top'
}

/** The two component-token trees the renderer works over — one per hub set. */
export interface TabsTokenTrees {
  primary: ComponentTokenTree<PrimaryNavigationTabTokenContract>
  secondary: ComponentTokenTree<SecondaryNavigationTabTokenContract>
}

/** The row height for a variant + items: primary grows to 64dp when any tab stacks an icon. */
export function tabRowHeight(
  variant: TabsVariant,
  items: TabItem[],
  tokens: TabsTokenTrees,
): number {
  if (variant === 'primary' && items.some(tab => tab.label !== undefined && stackedIcon(tab))) {
    return tokens.primary.withIconAndLabelText.container.height()
  }
  return variant === 'secondary'
    ? tokens.secondary.container.height()
    : tokens.primary.container.height()
}

/** The primary indicator's length for a tab slot: the tab width minus 2dp per side, at least 24dp. */
export function primaryIndicatorLength(tabWidth: number): number {
  return Math.max(
    tabWidth - 2 * indicatorInset,
    indicatorMinLength,
  )
}

/**
 * The `focus.indicator.*` ring as an nsh OUTLINE; the pinned sys rows are null, so it falls
 * back to the specs.md 3dp / −3dp measurements.
 */
export function tabsFocusIndicator(variant: TabsVariant, tokens: TabsTokenTrees): ViewStyle {
  const indicator = variant === 'secondary'
    ? tokens.secondary.focus.indicator
    : tokens.primary.focus.indicator
  const thickness = indicator.thickness() ?? FOCUS_RING_THICKNESS
  const offset = indicator.outline.offset() ?? FOCUS_RING_OFFSET
  return {
    outlineWidth: thickness,
    outlineColor: indicator.color(),
    outlineOffset: offset,
    outlineStyle: 'solid',
  }
}

/**
 * The resolved colors of one tab for a variant + state, read from the two component token
 * trees. Pure data: call it inside JSX/computed when it must be reactive.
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
  label: string
  icon: string
  /** ANIMATED: the sliding bar's and the inline fallback's `backgroundColor`. */
  indicator: AnimatedColor
  /** The hover state-layer color (full alpha) — what hoverStyle blends over the container. */
  stateLayer: string
  stateLayerOpacity: number
  /** The PRESSED layer color (full alpha) — the hub's swapped pressed row; the ink's base. */
  pressedLayer: string
  pressedOpacity: number
  ripple: string
  /** Flat hover/focus/pressed composites over the surface container. */
  hoverBackground: string
  focusBackground: string
  pressedBackground: string
} {
  const selected = state.selected ?? false
  const disabled = state.disabled === true
  const interaction = disabled
    ? 'rest'
    : (state.interaction ?? 'rest')

  // Rest content rows, per set. The disabled projection paints THESE rows.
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

  // The state-layer rows (color + the sys opacity token) for the hover and focus backgrounds.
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
  // The projection: the state's rest content colors at the md.sys disabled opacity.
  const disabledOpacity = DISABLED_CONTENT_OPACITY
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
    pressedBackground: blend(container, pressedColor, pressedOpacity),
  }
}

/** Renders an icon slot per the icon contract (name → sized + colored; element → untouched). */
function renderIconSlot(
  spec: TabIcon | undefined,
  size: number,
  color: string,
): JSX.Element | null {
  if (spec === undefined)
    return null
  return isIconSource(spec)
    ? (
        <Icon name={iconName(spec)} icon={iconData(spec)} size={size} color={color} />
      )
    : (
        spec
      )
}

/** One tab cell: the press host (role tab) with the state layers + ink, the composition and the fallback. */
function TabCell(props: {
  tab: () => TabItem
  active: () => boolean
  variant: () => TabsVariant
  scrollable: () => boolean
  selectedWithoutLayout: () => boolean
  /** A custom `indicator` is mounted: the default machinery stands down. */
  customIndicator: () => boolean
  /** The row's two component token trees, bound once by Tabs. */
  tokens: TabsTokenTrees
  fixedWidth: () => number
  onSelect: (id: string) => void
  onLabelLayout?: (id: string, bounds: Bounds) => void
  reportLayout: (id: string, bounds: Bounds) => void
  registerNode: (id: string, node: ViewRef | undefined) => void
  onFocusChange: (id: string, focused: boolean) => void
  testID: string
}) {
  const tab = props.tab
  const variant = props.variant
  const ripple = createRipple()

  // Interaction signals feeding the per-state CONTENT color rows (a child view cannot carry
  // the host's state styles). The state LAYER backgrounds stay on StateStyleProps.
  const hovered = signal(false)
  const focused = signal(false)
  const pressed = signal(false)

  const disabled = () => tab().disabled === true
  const leading = () => tab().icon !== undefined && tab().iconPosition === 'leading'
  /** The tab's ONE accessible name: the visible label (or the icon-only override) plus the badge. */
  const accessibleName = () => {
    const label = tab().label !== undefined && tab().label !== ''
      ? tab().label
      : undefined
    const override = tab().accessibilityLabel !== undefined && tab().accessibilityLabel !== ''
      ? tab().accessibilityLabel
      : undefined
    if (label === undefined && override === undefined)
      throw new Error('Tabs: a TabItem needs a label or an accessibilityLabel')
    const name = override ?? label!
    return tab().badgeLabel
      ? `${name}, ${tab().badgeLabel}`
      : name
  }

  // Every color the cell touches, folded into one reactive read.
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

  /** The set's label typography: the hub's five-column `label-text` row with its derived `type`. */
  const labelType = () => variant() === 'secondary'
    ? props.tokens.secondary.labelText.type()
    : props.tokens.primary.withLabelText.labelText.type()

  /** The set's named-icon size (`with-icon.icon.size`). */
  const iconSize = () => variant() === 'secondary'
    ? props.tokens.secondary.withIcon.icon.size()
    : props.tokens.primary.withIcon.icon.size()

  /** The label: title-small; the text BOX carries the 16dp padding in stacked composition. */
  const labelText = (padded: boolean) => (
    <Text
      onLayout={({ bounds }) => props.onLabelLayout?.(tab().id, bounds)}
      style={[
        labelType(),
        {
          color: colors().label,
          // One row with an ellipsis when the fixed cell is narrower than the label.
          maxWidth: '100%',
          flexShrink: 1,
          numberOfLines: 1,
          textOverflow: 'ellipsis',
          ...(padded
            ? {
                paddingLeft: tabPaddingH,
                paddingRight: tabPaddingH,
              }
            : {}),
        },
      ]}
    >
      {tab().label}
    </Text>
  )

  /** The icon slot; stacked, a badge pins to the icon's top-trailing corner through BadgeSlot. */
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
        <BadgeSlot>{tab().badge}</BadgeSlot>
      </View>
    )
  }

  // The inline indicator fallback: until the selected tab reports its first layout, the active
  // tab carries the bar itself. Suppressed while a custom indicator slot is mounted.
  /** The set's `active-indicator.height` (3dp primary / 2dp secondary). */
  const indicatorHeight = () => variant() === 'secondary'
    ? props.tokens.secondary.activeIndicator.height()
    : props.tokens.primary.activeIndicator.height()
  /** The primary set's `active-indicator.shape`; the secondary set publishes no shape row. */
  const indicatorRadius = () => variant() === 'primary'
    ? props.tokens.primary.activeIndicator.shape()
    : 0

  const inlineIndicator = () =>
    props.active() && props.selectedWithoutLayout() && !props.customIndicator()
      ? (
          <View
            testID={`${props.testID}-indicator`}
            style={{
              pointerEvents: 'none',
              position: 'absolute',
              bottom: 0,
              left: variant() === 'secondary'
                ? 0
                : indicatorInset,
              right: variant() === 'secondary'
                ? 0
                : indicatorInset,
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
      ref={node => props.registerNode(tab().id, node)}
      role="tab"
      // The tab is ONE element: the badge is built in the caller's items array and cannot be
      // read, so its SPOKEN text is composed into this label after the destination label.
      accessibilityLabel={accessibleName()}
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
      // Pressable → a Tab stop (the tablist is a pure container).
      onPress={disabled()
        ? undefined
        : () => props.onSelect(tab().id)}
      onMouseEnter={() => {
        if (!disabled())
          hovered.set(true)
      }}
      onMouseLeave={() => {
        hovered.set(false)
      }}
      onFocus={() => {
        if (!disabled()) {
          focused.set(true)
          props.onFocusChange(tab().id, true)
        }
      }}
      onBlur={() => {
        focused.set(false)
        props.onFocusChange(tab().id, false)
      }}
      onTouchStart={(e) => {
        if (!disabled())
          ripple.touchProps.onTouchStart(e)
      }}
      onPressDown={(e) => {
        if (!disabled()) {
          pressed.set(true)
          ripple.touchProps.onPressDown(e)
        }
      }}
      onPressUp={() => {
        pressed.set(false)
        ripple.touchProps.onPressUp()
      }}
      onLayout={({ bounds }) => {
        props.reportLayout(tab().id, bounds)
        ripple.touchProps.onLayout({ bounds })
      }}
      android={{
        ripple: {
          // The hub's pressed row at the pressed alpha (primary tabs ripple primary in BOTH states).
          color: colors().ripple,
          foreground: true,
        },
      }}
      style={{
        // Fixed rows share the measured widest width; scrollable tabs shrink-wrap at 90dp.
        ...(props.scrollable()
          ? { flexShrink: 0, minWidth: scrollableMinTabWidth }
          : {
              flexGrow: 0,
              flexShrink: 0,
              width: props.fixedWidth() > 0
                ? props.fixedWidth()
                : undefined,
            }),
        flexDirection: leading()
          ? 'row'
          : 'column',
        alignItems: 'center',
        justifyContent: 'center',
        rowGap: leading()
          ? 0
          : stackedIconLabelSpace,
        // LeadingIconTab pads the whole row; stacked tabs pad the label.
        paddingLeft: leading()
          ? tabPaddingH
          : 0,
        paddingRight: leading()
          ? tabPaddingH
          : 0,
        // The cell clips its own pressed ink (the ripple contract).
        overflow: 'hidden',
      }}
      hoverStyle={{ backgroundColor: colors().hoverBackground }}
      // Pressed replaces the hover layer (active outranks hover).
      activeStyle={{ backgroundColor: colors().pressedBackground }}
      focusStyle={{
        backgroundColor: colors().focusBackground,
      }}
      focusVisibleStyle={tabsFocusIndicator(variant(), props.tokens)}
    >
      {/* The pressed ink (non-Android), clipped by this cell's frame. */}
      {IS_ANDROID
        ? null
        : ripple.ink(colors().pressedLayer)}
      {/* The composition: leading = a row (the icon→label gap is an explicit spacer);
          stacked/label-only = the column with the padded label. */}
      {iconSlot()}
      {leading() && tab().label !== undefined
        ? (
            <View style={{ width: inlineIconLabelSpace, flexShrink: 0 }} />
          )
        : null}
      {tab().label !== undefined
        ? (
            leading()
              ? labelText(false)
              : labelText(true)
          )
        : null}
      {leading() && tab().badge !== undefined
        ? (
            <View style={{ pointerEvents: 'none', marginLeft: badgeInlineGap }}>
              {tab().badge}
            </View>
          )
        : null}
      {/* A stacked tab WITHOUT an icon has no icon corner to anchor on — its badge
          rides inline after the label. */}
      {!leading() && tab().icon === undefined && tab().badge !== undefined
        ? (
            <View style={{ pointerEvents: 'none', marginLeft: badgeInlineGap }}>
              {tab().badge}
            </View>
          )
        : null}
      {inlineIndicator()}
    </View>
  )
}

/** A row of primary or secondary tabs with the bottom active indicator. */
export function Tabs(props: TabsProps) {
  const variant = () => props.variant ?? 'primary'
  /** The Tabs' own component tokens — BOTH hub sets, bound to the nearest theme. */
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
  const md = useMaterialTheme()
  // Scrollable is mount-time configuration (structural, not reactive).
  const scrollable = () => props.scrollable ?? false
  const align = () => props.align ?? 'start'
  const justify = () => scrollable()
    ? undefined
    : align() === 'center'
      ? 'center'
      : 'flex-start'
  // The horizontal Scroll's real state (scrollable rows only): viewport width, offset, and
  // the last focused/selected tab waiting for a layout.
  const viewportWidth = signal(0)
  const scrollX = signal(0)
  const pendingScroll = signal<string | null>(scrollable()
    ? props.value
    : null)
  let scrollNode: ScrollRef | undefined
  const requestScroll = (id: string) => {
    if (scrollable())
      pendingScroll.set(id)
  }
  // Which tab holds the keyboard focus (drives the arrow bindings). The tablist itself is a
  // pure container and not a stop — a labelled/pressable non-container tablist would be ONE
  // accessibility element on iOS and hide every tab.
  const focusedId = signal<string | null>(null)
  // The tab cells' root views: the arrow keys move the real keyboard focus with them.
  const tabNodes: Record<string, ViewRef | undefined> = {}
  const registerNode = (id: string, node: ViewRef | undefined) => {
    tabNodes[id] = node
  }
  const focusTab = (id: string) => tabNodes[id]?.focus()
  const onTabFocusChange = (id: string, isFocused: boolean) => {
    if (isFocused) {
      focusedId.set(id)
      requestScroll(id)
    }
    else if (focusedId() === id) {
      focusedId.set(null)
    }
  }
  // Per-tab layout origins (parent-relative frames). Drives the sliding indicator; empty until
  // the first layout pass (the inline fallback renders).
  const layouts = signal<Record<string, Bounds>>({})
  // The first (natural) width of each fixed tab; the fixed row caps every tab at the widest.
  const intrinsicWidths = signal<Record<string, number>>({})
  const rowWidth = signal(0)
  // The sliding bar's layout width. Width is not animatable, so this stays the first measured
  // length and `barScale` springs the visual width.
  const barWidth = signal(0)
  // The one bar's x offset and width scale, animated on the UI thread.
  const x = createAnimatedValue(0)
  const barScale = createAnimatedValue(1)
  // Spring only after the first placement (no slide-in on mount).
  let placed = false
  // Layout width the scale is relative to, and the scale already requested.
  let widthBasis = 0
  let scaleTarget = 1

  const reportLayout = (id: string, bounds: Bounds) => {
    // The first pass measures the natural (un-capped) cell width; later onLayouts report the
    // capped fixed width and must not feed back into it.
    if (!scrollable() && intrinsicWidths()[id] === undefined)
      intrinsicWidths.update(all => ({ ...all, [id]: bounds.size.width }))
    layouts.update(all => ({ ...all, [id]: bounds }))
  }

  /** Fixed-row tab width: the widest intrinsic tab, capped by the row slot. */
  const fixedWidth = computed(() => {
    if (scrollable() || rowWidth() <= 0 || props.items.length === 0)
      return 0
    let widest = 0
    for (const item of props.items) {
      const intrinsic = intrinsicWidths()[item.id]
      if (intrinsic === undefined)
        return 0
      widest = Math.max(widest, intrinsic)
    }
    return Math.min(widest, rowWidth() / props.items.length)
  })

  // The custom indicator's measured frames: laid-out tabs in items order, tablist coordinates.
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

  // Slide the bar to the selected tab: its measured origin + the variant geometry. Position
  // springs on translateX; width is not animatable, so scaleX springs with the same preset.
  effect(() => {
    const bounds = layouts()[props.value]
    if (bounds === undefined)
      return
    const target
      = variant() === 'secondary'
        ? bounds.origin.x
        : bounds.origin.x + indicatorInset
    const width
      = variant() === 'secondary'
        ? bounds.size.width
        : primaryIndicatorLength(bounds.size.width)
    if (width <= 0)
      return
    const preset = springPresetFrom(md, 'defaultSpatial')
    if (!placed || widthBasis <= 0) {
      placed = true
      widthBasis = width
      scaleTarget = 1
      barWidth.set(width)
      barScale.set(1)
      x.set(target)
      return
    }
    const nextScale = width / widthBasis
    if (nextScale !== scaleTarget) {
      scaleTarget = nextScale
      void springTo(barScale, nextScale, preset)
    }
    // Retargets a running spring (keeps its velocity).
    void springTo(x, target, preset)
  })

  // Selection from a press or an arrow key. While the row is unmeasured (inline fallback) the
  // bar remounts inside the active tab — animate the remount with a spring.
  const select = (id: string) => {
    if (!props.indicator && layouts()[id] === undefined && layoutAnimationAllowed())
      LayoutAnimation.spring()
    props.onChange?.(id)
    requestScroll(id)
  }

  // A controlled value change (not only a press/arrow) also brings the newly selected tab into view.
  let lastSelected = props.value
  effect(() => {
    const id = props.value
    if (id === lastSelected)
      return
    lastSelected = id
    requestScroll(id)
  })

  // Minimal scroll-into-view: once the requested tab and the viewport are measured, move only
  // when the tab's frame is outside the visible range. Centering is deliberately not attempted.
  effect(() => {
    const id = pendingScroll()
    if (id === null || !scrollable())
      return
    const bounds = layouts()[id]
    const viewport = viewportWidth()
    if (bounds === undefined || viewport <= 0)
      return
    const current = scrollX()
    const left = bounds.origin.x
    const right = left + bounds.size.width
    let target = current
    if (left < current)
      target = left
    else if (right > current + viewport)
      target = right - viewport
    if (target !== current) {
      scrollNode?.scrollTo({
        x: Math.max(0, target),
        animated: !reduceMotion(),
      })
    }
    pendingScroll.set(null)
  })

  // Arrow-key navigation while a TAB has keyboard focus (the tablist is not a stop). Bindings
  // are app-global, so they exist only while focusedId is set. The arrows move the real focus
  // to the next tab AND select it; disabled tabs are skipped; Home/End go to the first/last
  // enabled; movement clamps at the ends (no wrap).
  effect(() => {
    if (focusedId() === null)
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
    const jump = (index: number) => {
      const item = props.items[index]
      if (item === undefined)
        return
      focusTab(item.id)
      select(item.id)
    }
    const move = (delta: number) => {
      if (props.items.length === 0)
        return
      const from = focusedId() ?? props.value
      const current = Math.max(0, props.items.findIndex(t => t.id === from))
      const next = step(current, delta)
      if (next !== current)
        jump(next)
    }
    const unbind = keymap.bind({
      left: () => move(-1),
      right: () => move(1),
      home: () => jump(props.items.findIndex(t => !t.disabled)),
      end: () => {
        for (let i = props.items.length - 1; i >= 0; i--) {
          if (!props.items[i].disabled) {
            jump(i)
            return
          }
        }
      },
    })
    cleanup(unbind)
  })

  // The sliding bar renders once the SELECTED tab has a layout.
  const selectedHasLayout = () => layouts()[props.value] !== undefined

  const tablist = (
    <View
      role="tablist"
      testID={props.testID}
      onLayout={({ bounds: b }) => {
        if (b.size.width > 0)
          rowWidth.set(b.size.width)
      }}
      // A PURE container: no press, no label. A labelled non-container view is ONE accessibility
      // element on iOS and hid every tab; nsh also has no aria-controls and no `tabpanel` role.
      class={props.class}
      style={[
        {
          flexDirection: 'row',
          justifyContent: justify(),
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
      {/* The 52dp leading edge offset of scrollable rows — a spacer INSIDE the scroll
          content so the per-tab origins and the absolute bar share one coordinate space. */}
      {scrollable()
        ? (
            <View style={{ width: scrollableEdgePadding, flexShrink: 0 }} />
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
            fixedWidth={fixedWidth}
            onLabelLayout={props.onLabelLayout}
            selectedWithoutLayout={() => layouts()[props.value] === undefined}
            customIndicator={() => props.indicator !== undefined}
            onSelect={select}
            reportLayout={reportLayout}
            registerNode={registerNode}
            onFocusChange={onTabFocusChange}
            testID={props.testID
              ? `${props.testID}-${tab().id}`
              : tab().id}
          />
        )}
      </Each>
      {/* The divider closes the row's bottom edge; the bar below paints ON TOP of it. */}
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
      {/* The ONE sliding indicator (position and width share one spatial spring) —
          suppressed while a custom indicator slot is mounted. */}
      {!props.indicator && selectedHasLayout()
        ? (
            <View
              testID={props.testID
                ? `${props.testID}-default-indicator`
                : undefined}
              style={{
                pointerEvents: 'none',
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
                // scaleX is listed after translateX so it applies first around the leading edge.
                transformOrigin: 'left center',
                transform: [
                  { translateX: x },
                  { scaleX: barScale },
                ],
              }}
            />
          )
        : null}
      {/* The custom indicator slot: an absolute layer FILLING the tablist — the caller's
          element positions itself in row coordinates from TabsIndicatorState. The state
          object is built inside the JSX so the slots re-invoke on selection/layout changes. */}
      {props.indicator
        ? (
            <View
              style={{
                pointerEvents: 'none',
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

  // Scrollable: the row rides in a horizontal Scroll (the Scroll shows no bar of its own).
  return scrollable()
    ? (
        <Scroll
          ref={node => (scrollNode = node)}
          horizontal
          scrollbar={false}
          onLayout={({ bounds: b }) => {
            if (b.size.width > 0)
              viewportWidth.set(b.size.width)
          }}
          onScroll={(e) => {
            scrollX.set(e.offset.x)
            props.onScroll?.(e.offset.x)
          }}
        >
          {tablist}
        </Scroll>
      )
    : (
        tablist
      )
}
