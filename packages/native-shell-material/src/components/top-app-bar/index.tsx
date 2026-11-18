/**
 * MD3 Expressive app bars: the `TopAppBar` family. The hub renamed the
 * component to APP BAR; the active sets are `md.comp.app-bar` (common) plus
 * `.small`, `.medium-flexible` and `.large-flexible`, and this file keeps the
 * legacy top-app-bar name/API on top of them.
 *
 * References:
 * - .agents/skills/material-design/references/components/app-bars/
 *   {specs,guidelines,overview,accessibility}.md
 * - .agents/skills/material-3/references/androidx-material3/AppBar.kt
 * - .agents/skills/material-3/references/androidx-material3/tokens/
 *   AppBar{,Small,Medium,Large,MediumFlexible,LargeFlexible}Tokens.kt
 *
 * App-bar actions accept a DESCRIPTOR (`TopAppBarAction`) so an action can
 * carry a badge slot: the hub lists app bars among the badge hosts
 * (.../badges/guidelines.md "Badges are most commonly used within other
 * components, such as navigation bar, navigation rail, app bars, and tabs.")
 * and picks the small badge for them ("Use a small badge when spaces are
 * tightly constrained, such as app bars."). A descriptor makes the app bar
 * own the control (an IconButton), so its ONE name can carry the badge's
 * spoken text after the action name — the same `badgeLabel` /
 * `badgeAnnouncement` contract the navigation bar, rail and tabs use.
 *
 * The OVERFLOW TRIGGER reports its expanded state: menus/accessibility.md
 * §Screen reader support lists "Navigate to, open, and close a menu" as the
 * requirement, so the "More options" button carries
 * `accessibilityState.expanded` (the IconButton's `expanded` prop) driven by
 * the overflow Menu's open state — the element that owns the role, name and
 * press says whether its surface is open. The menu surface keeps reporting
 * its own `expanded` (../menu/index.tsx:1776).
 */

import type { Bounds, JSX, Signal, ViewRef } from 'nsh'
import type { IconSource } from '../../foundation/icon'

import type { TopAppBarTokenContract } from './tokens'
import { cleanup, effect, LayoutAnimation, signal, Text, View } from 'nsh'
import { Icon, iconData, iconName, isIconSource } from '../../foundation/icon'
import { layoutAnimationAllowed } from '../../foundation/motion'
import { useCompTokens } from '../../foundation/token/component-tokens'
import { useMaterialTheme } from '../../foundation/token/material-theme'
import { bezierFrom, cornerRadiusFrom, durationFrom } from '../../foundation/token/read'
import { BadgeSlot } from '../badge'
import { IconButton } from '../button'
import { Menu, MenuItem } from '../menu'
import { TOP_APP_BAR_TOKEN_NAME, TOP_APP_BAR_TOKENS } from './tokens'

export * from './tokens'

export type TopAppBarSize = 'small' | 'medium' | 'large'

/**
 * The scroll behaviors of the hub/androidx bar family:
 * - `none` (default): the legacy caller-controlled bar — `scrollValue`
 *   only drives the on-scroll tint/elevation (and `collapseOnScroll`'s
 *   phase flip); the bar never leaves its space.
 * - `pinned`: the bar stays in place while content scrolls under it; the
 *   offset drives the same tint/elevation (`PinnedScrollBehavior`:
 *   "A pinned app bar will stay fixed in place when content is scrolled
 *   and will not react to any drag gestures" — AppBar.kt ~1412).
 * - `enterAlways`: the bar's height follows the scroll offset
 *   (`EnterAlwaysScrollBehavior`, AppBar.kt ~3325/3400): it collapses as
 *   the content moves down and RE-ENTERS immediately as soon as the
 *   content moves back up. Needs `scrollOffset` (a scalar offset carries
 *   no direction; the bar derives the delta).
 */
export type TopAppBarScrollBehavior = 'none' | 'pinned' | 'enterAlways'

/**
 * An icon slot: a name from ./icon (rendered at the icon-size token in
 * the slot's color) or a caller-built element (caller owns size, color
 * and interaction — typically an IconButton).
 */
export type TopAppBarIcon = IconSource | JSX.Element

/**
 * An action DESCRIPTOR — the additive form for an action that needs its own
 * composed name or a badge slot. The legacy forms keep working: a name
 * renders the trailing icon, a JSX element is the caller's own control (the
 * app bar never introspects it). A descriptor makes the app bar render the
 * control (an IconButton), so the action stays ONE accessibility element
 * while `badgeLabel` joins its name.
 */
export interface TopAppBarAction {
  /** The visible icon: a name from ./icon, or a caller element (its size/color are the caller's). */
  icon: TopAppBarIcon
  /**
   * The action's spoken name. Defaults to `actionLabels[index]`, then the
   * icon name humanized, then `Action <n>` — the overflow rows' fallback.
   */
  accessibilityLabel?: string
  /** The press handler (the IconButton's `onPress`). */
  onPress?: () => void
  /**
   * The badge element pinned to the icon's top-trailing corner — typically
   * `<Badge count={7} pin />`. The hub's app-bar form is the SMALL badge
   * (.../badges/guidelines.md "Use a small badge when spaces are tightly
   * constrained, such as app bars."), which is also what the icon button's
   * clipped 40dp box fits; a wide count pill that must hang outside the
   * button needs the legacy element form with its own unclipped host.
   */
  badge?: JSX.Element
  /**
   * The badge's SPOKEN text, composed into this action's ONE accessibility
   * name AFTER the action name — badges/accessibility.md §Labeling elements:
   * "The accessibility label for a badge item will be read after its
   * navigation destination. Any numerical badges will have their number
   * read, while non-counting badges will simply announce New notification."
   * Feed it `badgeAnnouncement({ count, dot, showZero,
   * accessibilityLabel })` from ../badge ("7", "999+", "New notification", or
   * '' when the badge draws nothing). Omitted or '' ⇒ the badge is
   * decoration to screen readers.
   */
  badgeLabel?: string
  /** Reports `accessibilityState.disabled` and refuses the press. */
  disabled?: boolean
  /** The control's testID; defaults to `${bar testID}-action-<index>`. */
  testID?: string
}

/** An `actions` entry: the legacy icon form or a descriptor. */
export type TopAppBarActionItem = TopAppBarIcon | TopAppBarAction

/**
 * True for the descriptor form. A string/iconify object is an icon source and
 * a JSX element is a caller control, so the discriminant is the `icon` key on
 * a non-source object.
 */
function isActionDescriptor(spec: TopAppBarActionItem): spec is TopAppBarAction {
  return typeof spec === 'object' && spec !== null && 'icon' in spec && !isIconSource(spec)
}

export interface TopAppBarProps {
  /** The page title. */
  title: string
  /**
   * Optional subtitle under the title (hub anatomy; drives the
   * with-subtitle heights 136/152 on medium/large).
   */
  subtitle?: string
  /**
   * Leading element — a navigation icon NAME (the bar renders a labeled
   * 48dp button in the leading-icon color) or a caller-built element
   * (usually a menu/back `<IconButton>`, which owns its own press).
   */
  leading?: TopAppBarIcon
  /**
   * Press on a NAME leading icon (the bar's own button). An element
   * `leading` owns its press and ignores this.
   */
  onLeadingPress?: () => void
  /**
   * Spoken name of a NAME leading icon. Defaults to the navigation
   * convention: "menu" → Menu, "arrow-back" → Back, otherwise the
   * humanized icon name.
   */
  leadingAccessibilityLabel?: string
  /** testID of a NAME leading button. Defaults to `${testID}-leading`. */
  leadingTestID?: string
  /**
   * Trailing action elements (usually IconButtons), spaced with the
   * 0dp icon-button-space token. With `adaptiveActions` the actions that
   * do not fit move into the overflow menu (the hub Resizing rule).
   */
  actions?: TopAppBarActionItem[]
  /**
   * Adaptive actions (AppBarRow/OverflowMeasurePolicy): the actions row
   * measures the bar's width and moves trailing actions that no longer
   * fit into an overflow Menu — and they "become visible again at larger
   * sizes" (guidelines Adaptive design > Resizing). Off by default
   * (legacy bars render every action).
   */
  adaptiveActions?: boolean
  /**
   * The overflow menu's row labels, by action index — overflow rows need
   * a text label (androidx `ClickableAppBarItem(label)`); a missing entry
   * falls back to the icon NAME humanized ("arrow-back" → "arrow back"),
   * then `Action <n>`.
   */
  actionLabels?: string[]
  /**
   * Called with the action's index when a NAME action is pressed inline
   * or chosen from the OVERFLOW menu. A descriptor uses its own
   * `onPress`. A caller element owns its inline `onPress`; the menu path
   * cannot invoke it (a JSX element cannot be introspected), so the
   * index is reported instead.
   */
  onActionPress?: (index: number) => void
  /**
   * androidx AppBarRow's `maxItemCount`: the most actions that render in
   * the row before the rest move into the overflow menu. When it caps the
   * row, at most `maxVisibleActions - 1` items stay visible (the last
   * slot is the overflow indicator) — the androidx measure-policy rule.
   */
  maxVisibleActions?: number
  /** The scroll behavior (see `TopAppBarScrollBehavior`). Default "none". */
  scrollBehavior?: TopAppBarScrollBehavior
  /**
   * The caller's scroll offset in points (the nsh scroll-offset
   * contract: feed it from a `Scroll`'s `onScroll` —
   * `onScroll={(e) => offset.set(e.offset.y)}` — or from `scrollValue`
   * read through `onChange`). `pinned` uses it for the on-scroll
   * fill/elevation; `enterAlways` derives the direction from its deltas
   * (a scalar offset has none) and drives the bar's height.
   */
  scrollOffset?: number
  /**
   * A custom second row under the 64dp chrome row — the hub's "another
   * bar of controls, like a row of chips" (overview) / androidx
   * TwoRowsTopAppBar composition. The bar measures the row (onLayout) and
   * adds its height; the chrome row uses the small set's title styles.
   * The row is caller-composed, so AppBarColumn's vertical item overflow
   * stays with the caller.
   */
  secondRow?: JSX.Element
  /**
   * The second row's height in points; when omitted the bar uses the
   * row's measured height (onLayout).
   */
  secondRowHeight?: number
  /**
   * Reports the bar's real frame (the same measurement the adaptive
   * actions use; headless tests read frames through it).
   */
  onLayout?: (e: { bounds: Bounds }) => void
  /**
   * "small" 64 (default), "medium" 112/136 or "large" 120/152 high —
   * the hub's small / medium-flexible / large-flexible sets.
   */
  size?: TopAppBarSize
  /**
   * Centered title configuration (hub: the center-aligned top app bar
   * merged into the small bar's configuration; applied on ALL sizes —
   * androidx expressive centers every bar's title on request).
   */
  centerAligned?: boolean
  /**
   * A `Scroll`'s `scrollValue` (caller-owned): past 8dp of scroll the
   * bar tints `surface-container` and gains the level-2 elevation; with
   * `collapseOnScroll` it also drives the medium/large → small collapse.
   */
  scrollValue?: import('nsh').AnimatedValue
  /**
   * Collapse to the small phase on scroll: only effective on
   * medium/large bars that also receive `scrollValue` or `scrollOffset` — past
   * expandedHeight − 64 the bar springs to the small phase (64 high,
   * title-large title, label-medium subtitle) and scrolling back past
   * the threshold re-expands it. Ignored on small bars (nothing to
   * collapse) and without `scrollValue`.
   */
  collapseOnScroll?: boolean
  /** Extra classes, merged after the component's own (can override). */
  class?: string
  /** Extra style, merged over the component's own. */
  style?: any
  testID?: string
}

/**
 * androidx TopAppBarLayout measurements that are not token rows: the 4dp title
 * column padding, the 12dp start inset with no navigation icon (16 − 4) and the
 * expanded title's bottom padding per size (Medium/LargeTitleBottomPadding).
 */
const TITLE_HORIZONTAL_PADDING = 4
const TITLE_INSET = 12
const TITLE_BOTTOM_PADDING: Readonly<Record<'medium' | 'large', number>> = {
  medium: 24,
  large: 28,
}
/**
 * Flexible headlines wrap to two lines (guidelines Headline: "two lines
 * maximum") and the bar grows to keep that stack under the icon row.
 */
const FLEXIBLE_TITLE_LINES = 2
/**
 * The icon button's box. accessibility.md requires a 48dp target; the hub's
 * focus ring is 3dp secondary with a 2dp outer offset (the search-bar focus
 * indicator rows). `md.sys.state.focusIndicator` is null in the pinned theme,
 * so the ring lives here rather than reading that empty row.
 */
const TOUCH_TARGET = 48
const FOCUS_RING_THICKNESS = 3
const FOCUS_RING_OFFSET = 2
/**
 * The overflow indicator's width and an unmeasured action's estimate: both
 * are the touch target the bar's own buttons lay out at.
 */
const OVERFLOW_INDICATOR_WIDTH = TOUCH_TARGET
const ACTION_WIDTH_ESTIMATE = TOUCH_TARGET
/** No source publishes a scroll distance: the legacy 8dp tint/elevation threshold. */
const ELEVATE_THRESHOLD = 8

/**
 * Spoken name for a name-slot navigation icon. The common glyphs use the
 * action they perform (guidelines Leading button: Menu or Back).
 */
function navigationLabel(spec: IconSource): string {
  const name = iconName(spec)
  if (name === 'menu')
    return 'Menu'
  if (name === 'arrow-back')
    return 'Back'
  if (name === 'search')
    return 'Search'
  if (name === 'close')
    return 'Close'
  if (name === 'more-vert')
    return 'More'
  if (name === undefined)
    return 'Navigation'
  return name.replace(/-/g, ' ').replace(/\b\w/g, letter => letter.toUpperCase())
}

/**
 * An app-bar icon button: 48dp target, the slot's icon color, the focus
 * state layer (IconButton) plus the 3dp secondary ring on the focused
 * element itself.
 */
function AppBarIconButton(props: {
  icon: JSX.Element
  accessibilityLabel: string
  onPress?: () => void
  disabled?: boolean
  expanded?: boolean
  testID?: string
}) {
  const md = useMaterialTheme()
  const focused = signal(false)
  return (
    <IconButton
      variant="standard"
      icon={props.icon}
      accessibilityLabel={props.accessibilityLabel}
      disabled={props.disabled}
      expanded={props.expanded}
      onPress={props.onPress}
      onFocus={() => focused.set(true)}
      onBlur={() => focused.set(false)}
      testID={props.testID}
      style={{
        width: TOUCH_TARGET,
        height: TOUCH_TARGET,
        borderRadius: TOUCH_TARGET / 2,
        // On the control's own box through its `focused` signal: the app-bar
        // passes only `style` to the IconButton, and on the web that root is a
        // transparent hit host whose face is a child. A press never focuses an
        // icon button, so the ring stays the keyboard's.
        outlineWidth: focused()
          ? FOCUS_RING_THICKNESS
          : 0,
        outlineColor: md.sys.color.secondary(),
        outlineOffset: FOCUS_RING_OFFSET,
        outlineStyle: focused()
          ? 'solid'
          : 'none',
      }}
    />
  )
}

/**
 * Renders an icon slot per the icon contract (name → sized + colored
 * Icon; element → untouched). The size is the chrome row's icon token.
 */
function renderSlot(
  spec: TopAppBarIcon | undefined,
  color: string,
  iconSize: number,
): JSX.Element | null {
  if (spec === undefined)
    return null
  return isIconSource(spec)
    ? (
        <Icon name={iconName(spec)} icon={iconData(spec)} size={iconSize} color={color} />
      )
    : (
        spec
      )
}

/**
 * The overflow actions host: the more-options IconButton and its attached
 * menu in one anchored view — the menu's Overlay anchor (the panel shows
 * above the page content instead of under the bar's later siblings).
 */
function OverflowActions(props: {
  testID?: string
  overflowOpen: Signal<boolean>
  list: TopAppBarActionItem[]
  count: number
  actionLabel: (action: TopAppBarActionItem, index: number) => string
  onActionPress?: (index: number) => void
  icon: JSX.Element
}) {
  /** The host view: the overflow menu's overlay anchor. */
  let host: ViewRef | undefined
  return (
    <View
      ref={node => (host = node)}
      style={{ position: 'relative', flexDirection: 'row', alignItems: 'center' }}
    >
      <AppBarIconButton
        icon={props.icon}
        accessibilityLabel="More options"
        expanded={props.overflowOpen()}
        onPress={() => props.overflowOpen.update(open => !open)}
        testID={props.testID
          ? `${props.testID}-overflow`
          : undefined}
      />
      <Menu
        anchor={host}
        open={props.overflowOpen()}
        onDismiss={() => props.overflowOpen.set(false)}
        testID={props.testID
          ? `${props.testID}-overflow-panel`
          : undefined}
      >
        {props.list.slice(props.count).map((action, offset) => {
          const index = props.count + offset
          return (
            <MenuItem
              label={props.actionLabel(action, index)}
              // A descriptor keeps its badge in the overflow row too: the menu
              // row composes `badgeLabel` after its name (one element, the same
              // ", " join the inline control uses).
              badge={isActionDescriptor(action)
                ? action.badge
                : undefined}
              badgeLabel={isActionDescriptor(action)
                ? action.badgeLabel
                : undefined}
              icon={isActionDescriptor(action)
                ? action.icon as IconSource | JSX.Element
                : action as IconSource | JSX.Element}
              onPress={() => {
                props.overflowOpen.set(false)
                // A descriptor carries its own handler (the app bar owns its
                // control); a caller element's `onPress` cannot be
                // introspected, so the legacy forms keep reporting the index.
                if (isActionDescriptor(action))
                  action.onPress?.()
                else
                  props.onActionPress?.(index)
              }}
              testID={
                props.testID
                  ? `${props.testID}-overflow-item-${index}`
                  : undefined
              }
            />
          )
        })}
      </Menu>
    </View>
  )
}

/**
 * The top app bar of a screen: a title (and optional subtitle) with a
 * leading navigation icon and trailing actions, in the three Expressive
 * sizes, tinting/elevating on scroll and (medium/large, opted in)
 * collapsing to the small phase.
 *
 * Reactivity note: nsh re-evaluates JSX EXPRESSIONS, not component bodies
 * (the body runs once per mount) — every token read therefore lives directly
 * inside a JSX expression (colors, geometry, elevations and the title/
 * subtitle TYPOGRAPHY aggregates alike), so theme and appearance switches
 * re-resolve them.
 */
export function TopAppBar(props: TopAppBarProps) {
  /**
   * The bar's own component tokens (md.comp.appBar.*), bound to the nearest
   * theme — an unregistered bar still renders its defaults.
   */
  const tokens = useCompTokens<TopAppBarTokenContract>(
    TOP_APP_BAR_TOKEN_NAME,
    TOP_APP_BAR_TOKENS,
  )
  const md = useMaterialTheme()

  // ── The size token rows ─────────────────────────────────────────────
  // Every read below happens inside a JSX expression (or an effect running in
  // the reading scope), so a theme/appearance override re-resolves.
  const size = (): TopAppBarSize => props.size ?? 'small'

  /**
   * The chrome (small) row's icon size — `small.icon.size`, whose default
   * derives from the common `icon.size` row.
   */
  const chromeIconSize = () => tokens.small.icon.size()

  /** The small/chrome row height — the small set's container.height token. */
  const chromeHeight = () => tokens.small.container.height()

  /**
   * The expanded height of an API size: its set's container.height, or its
   * with-subtitle row when a subtitle is present (the small set has none).
   */
  const expandedHeightOf = (s: TopAppBarSize) => {
    if (s === 'small')
      return tokens.small.container.height()
    const flex = s === 'medium'
      ? tokens.mediumFlexible
      : tokens.largeFlexible
    return props.subtitle !== undefined
      ? flex.withSubtitle.container.height()
      : flex.container.height()
  }

  /** One size set's title TYPOGRAPHY aggregate (derived from its columns). */
  const titleType = (s: TopAppBarSize) =>
    s === 'small'
      ? tokens.small.title.type()
      : s === 'medium'
        ? tokens.mediumFlexible.title.type()
        : tokens.largeFlexible.title.type()

  /** One size set's subtitle TYPOGRAPHY aggregate. */
  const subtitleType = (s: TopAppBarSize) =>
    s === 'small'
      ? tokens.small.subtitle.type()
      : s === 'medium'
        ? tokens.mediumFlexible.subtitle.type()
        : tokens.largeFlexible.subtitle.type()

  /**
   * The fit-clamped bottom padding of an expanded title block: the androidx
   * constant, never exceeding what the row can hold (androidx measures from the
   * baseline; nsh projects it onto the line boxes).
   */
  const titleBottomPaddingOf = (s: TopAppBarSize) => {
    const token = s === 'small'
      ? 0
      : TITLE_BOTTOM_PADDING[s]
    const row = expandedHeightOf(s) - chromeHeight()
    const subtitleLh
      = props.subtitle !== undefined
        ? (subtitleType(s).lineHeight ?? 0)
        : 0
    const titleLh = titleType(s).lineHeight ?? 0
    return Math.max(0, Math.min(token, row - titleLh - subtitleLh))
  }

  // Elevated (scrolled past the threshold) — flips the box-shadow.
  const elevated = signal(false)

  // ── Adaptive actions (androidx AppBarRow measure policy) ────────────
  // The bar's own width, the leading slot's real width and each rendered
  // action's real width are captured through onLayout (the only geometry
  // channel nsh exposes to a component); the visible count then follows
  // the androidx OverflowMeasurePolicy loop. Unmeasured values fall back
  // to the data's projected estimate.
  const barWidth = signal(0)
  const leadingWidth = signal(0)
  const actionWidths = signal<number[]>([])
  const overflowOpen = signal(false)
  // Intrinsic single-line title width (adaptive actions reserve it before
  // fitting icons) and the wrapped flexible title stack's height.
  const titleWidth = signal(0)
  const titleStackHeight = signal(0)
  // The custom second row's measured height (when `secondRowHeight` is
  // not given).
  const secondRowHeight = signal(0)
  // The enterAlways height offset: 0 = fully expanded, negative = the bar
  // has yielded that many points (androidx TopAppBarState.heightOffset).
  const heightOffset = signal(0)
  // The previous caller offset — enterAlways derives the direction (the
  // delta) from consecutive offsets; a scalar offset carries none.
  let previousOffset = 0

  const recordActionWidth = (index: number, width: number) => {
    actionWidths.update((list) => {
      if (list[index] === width)
        return list
      const next = list.slice()
      next[index] = width
      return next
    })
  }
  // Collapsed (scrolled past the collapse threshold) — flips the bar's
  // layout phase (height + title styles). Only ever set when a
  // medium/large bar gets both `collapseOnScroll` and a scroll input
  // (`scrollValue` poll or `scrollOffset`), guarded at the write sites.
  const collapsed = signal(false)

  // Scroll-linked background, built once per instance: 0..threshold dp of
  // scroll maps surface → surface-container (the on-scroll rows), clamped
  // and evaluated on the UI thread. The color pair is sampled at MOUNT — an
  // appearance switch mid-scroll keeps the mounted pair until remount.
  const scrollBg = props.scrollValue
    ? props.scrollValue
        .diffClamp(0, ELEVATE_THRESHOLD)
        .interpolate({
          inputRange: [0, ELEVATE_THRESHOLD],
          outputRange: [
            tokens.container.color(),
            tokens.onScroll.container.color(),
          ],
        })
    : undefined

  // The shadow can't be bound (boxShadow is outside the bindable set) and
  // AnimatedValue has no change event, so poll `getValue()` every
  // duration short2 (100ms); the flip itself eases over short3 with the
  // standard easing. The same read drives the
  // collapse phase below — one poll, two threshold flips, no extra timer.
  effect(() => {
    const scrollValue = props.scrollValue
    if (!scrollValue)
      return
    let alive = true
    let timer: ReturnType<typeof setTimeout> | undefined
    const poll = async () => {
      // `alive` is flipped by the cleanup below, not inside the loop body.
      // eslint-disable-next-line no-unmodified-loop-condition
      while (alive) {
        const y = await scrollValue.getValue()
        if (!alive)
          return
        elevated.set(y >= ELEVATE_THRESHOLD)
        // Collapse phase flip (guidelines: flexible bars "can transform
        // into small app bars… until the page is scrolled back to the
        // top"): only when the bar opted in via `collapseOnScroll` and is
        // actually a medium/large bar. Reads of `props.*` here run after
        // the first `await`, outside the effect's tracking scope, so a
        // prop change is picked up per tick without re-subscribing.
        const collapsingSize
          = props.collapseOnScroll && (props.size === 'medium' || props.size === 'large')
            ? props.size
            : undefined
        if (collapsingSize) {
          const next
            = y >= expandedHeightOf(collapsingSize) - chromeHeight()
          if (next !== collapsed()) {
            // CSS can't morph continuously between the two phases (the
            // height and the title styles swap in one commit), so the
            // switch is a phase flip: configure the spring for the NEXT
            // commit (animation.md §LayoutAnimation), then flip. Reduced
            // motion flips without the layout spring.
            if (layoutAnimationAllowed())
              LayoutAnimation.spring()
            collapsed.set(next)
          }
        }
        await new Promise<void>((resolve) => {
          timer = setTimeout(resolve, durationFrom(md, 'short2'))
        })
      }
    }
    void poll()
    cleanup(() => {
      alive = false
      clearTimeout(timer)
    })
  })

  // ── The caller-driven offset (pinned / enterAlways) ─────────────────
  // nsh's scroll channel is `Scroll`'s onScroll (and its scrollValue); the
  // bar takes the scalar offset so the offset-driven behaviors stay
  // library code, not demo logic. Precedence: `scrollOffset` wins over a
  // `scrollValue` poll when both are present (one bar, one authority).
  effect(() => {
    const offset = props.scrollOffset
    if (offset === undefined) {
      heightOffset.set(0)
      previousOffset = 0
      return
    }
    const delta = offset - previousOffset
    previousOffset = offset
    // Pinned/None: no height change (PinnedScrollBehavior adjusts colors
    // only, AppBar.kt ~3267). enterAlways: heightOffset += scroll delta,
    // clamped to the bar's limit (AppBar.kt ~3347-3352 / ~3417-3431).
    if ((props.scrollBehavior ?? 'none') !== 'enterAlways') {
      heightOffset.set(0)
      return
    }
    // eslint-disable-next-line ts/no-use-before-define -- body-scoped accessors read lazily
    const expanded = baseHeight() + secondRowExtra()
    // androidx limits: the whole single-row bar (TopAppBar's
    // adjustHeightOffsetLimit over its own height), but only the expanded
    // section of a two-row bar — the 64dp chrome row never leaves
    // (TwoRowsTopAppBar passes expandedHeight − collapsedHeight to its
    // second row; AppBar.kt ~2915/~2922).
    const floor
      = props.secondRow === undefined && (props.size ?? 'small') !== 'small'
        ? -(expanded - chromeHeight())
        : -expanded
    heightOffset.update(v => Math.min(0, Math.max(floor, v - delta)))
  })

  // The offset also drives the scrolled fill/elevation and — when the bar
  // opted in and the size can collapse — the small phase (the same two
  // threshold rules as the AnimatedValue poll above). enterAlways owns the
  // height, so it does not double-collapse the phase; and it needs no
  // phase flip: the shrinking bar renders the small row (singleRowPhase).
  effect(() => {
    const offset = props.scrollOffset
    if (offset === undefined)
      return
    elevated.set(offset >= ELEVATE_THRESHOLD)
    if ((props.scrollBehavior ?? 'none') === 'enterAlways')
      return
    const collapsingSize
      = props.collapseOnScroll && (props.size === 'medium' || props.size === 'large')
        ? props.size
        : undefined
    if (!collapsingSize)
      return
    const next = offset >= expandedHeightOf(collapsingSize) - chromeHeight()
    if (next !== collapsed()) {
      if (layoutAnimationAllowed())
        LayoutAnimation.spring()
      collapsed.set(next)
    }
  })

  // The chrome row's size: a custom second row forces the small chrome row
  // (androidx TwoRowsTopAppBar composes its chrome row at the collapsed
  // height with the small title styles).
  const chromeSize = (): TopAppBarSize =>
    props.secondRow !== undefined
      ? 'small'
      : (props.size ?? 'small')

  // The size's expanded height (with-subtitle honored) before any offset.
  // A flexible bar grows past the token when a wrapped headline (two lines)
  // no longer fits under the icon row — the title stays below the icons.
  const baseHeight = () => {
    if (collapsed())
      return chromeHeight()
    const token = expandedHeightOf(chromeSize())
    if (chromeSize() === 'small' || titleStackHeight() <= 0)
      return token
    return Math.max(token, chromeHeight() + titleStackHeight())
  }

  // The custom second row's contribution (measured unless given).
  const secondRowExtra = () =>
    props.secondRow === undefined
      ? 0
      : (props.secondRowHeight ?? secondRowHeight())

  // Height follows the collapse phase, the appended second row and — for
  // enterAlways — the offset: androidx lays out
  // `placeable.height + heightOffset` with a floor (0 for a single-row
  // bar; the chrome row for two-row bars).
  const barHeight = () => {
    const base = baseHeight() + secondRowExtra()
    if ((props.scrollBehavior ?? 'none') !== 'enterAlways' || props.scrollOffset === undefined) {
      return base
    }
    const floor = props.secondRow === undefined && (props.size ?? 'small') !== 'small'
      ? chromeHeight()
      : 0
    return Math.max(floor, base + heightOffset())
  }

  // The small (single-row) phase: small bars always, flexible bars when
  // collapsed, a custom-two-row bar (its chrome row is the small row), and
  // an enterAlways bar whose expanded section has yielded (androidx clips
  // the expanded section; the chrome row is what remains).
  const singleRowPhase = () =>
    chromeSize() === 'small' || collapsed() || heightOffset() < 0

  // ── The trailing actions region ─────────────────────────────────────
  // Legacy: every action renders (icon names at the icon-size token in the
  // trailing-icon color; elements pass through). adaptiveActions: the
  // androidx OverflowMeasurePolicy loop decides how many fit — the
  // overflow indicator's space is reserved first, each action is measured,
  // the last action may use the reserved space, and maxVisibleActions
  // stops at max − 1 (its last slot is the indicator). The rest go into
  // the Menu (AppBarRow + AppBarOverflowIndicator: IconButton more-vert,
  // label "More options", rows labeled).
  const actionList = () => props.actions ?? []

  /**
   * Width held for the headline before any trailing action is placed
   * (guidelines: don't truncate the headline; resizing moves actions into
   * the overflow). Capped so the overflow indicator can still show when
   * the title itself is wider than the bar.
   */
  const titleReserve = () => {
    if (!props.adaptiveActions)
      return 0
    const measured = titleWidth()
    if (measured <= 0)
      return 0
    const pads = (props.leading !== undefined
      ? TITLE_HORIZONTAL_PADDING
      : TITLE_INSET + TITLE_HORIZONTAL_PADDING) + TITLE_HORIZONTAL_PADDING
    const wanted = measured + pads
    const ceiling = barWidth()
      - leadingWidth()
      - tokens.leadingSpace()
      - tokens.trailingSpace()
      - OVERFLOW_INDICATOR_WIDTH
    return Math.max(0, Math.min(wanted, ceiling))
  }

  const visibleActionCount = () => {
    const list = actionList()
    if (!props.adaptiveActions || list.length === 0)
      return list.length
    const available = barWidth()
      - leadingWidth()
      - tokens.leadingSpace()
      - tokens.trailingSpace()
      - titleReserve()
    // Not measured yet (the first layout pass): render everything, then
    // converge once onLayout reports the real geometry.
    if (barWidth() <= 0)
      return list.length
    const cap = props.maxVisibleActions ?? Number.POSITIVE_INFINITY
    const widths = actionWidths()
    const reserved = OVERFLOW_INDICATOR_WIDTH
    let remaining = available - reserved
    let count = 0
    for (let i = 0; i < list.length; i++) {
      const isLast = i === list.length - 1
      if (!isLast && i === cap - 1)
        break
      const width = widths[i] ?? ACTION_WIDTH_ESTIMATE
      const fits = width <= remaining || (isLast && width <= remaining + reserved)
      if (!fits)
        break
      count += 1
      remaining -= width
    }
    return count
  }

  // Close the overflow menu when resizing makes the actions fit again.
  effect(() => {
    if (visibleActionCount() >= actionList().length)
      overflowOpen.set(false)
  })

  /**
   * An action's NAME (no badge text): the descriptor's own label, then the
   * caller's `actionLabels` row, then the icon name humanized, then the
   * index. Shared by the visible row and the overflow menu.
   */
  const actionLabel = (action: TopAppBarActionItem, index: number) => {
    const named = isActionDescriptor(action)
      ? (action.accessibilityLabel
        ?? props.actionLabels?.[index]
        ?? iconName(action.icon)?.replace(/-/g, ' '))
      : (props.actionLabels?.[index]
        ?? iconName(action)?.replace(/-/g, ' '))
    return named ?? `Action ${index + 1}`
  }

  /**
   * The action's ONE spoken name: its name, then the badge's text —
   * badges/accessibility.md §Labeling elements "The accessibility label for
   * a badge item will be read after its navigation destination." Both the
   * inline control and the overflow row use it, so a badge reads the same
   * before and after the action moves into the menu.
   */
  const actionSpokenName = (action: TopAppBarActionItem, index: number) => {
    const name = actionLabel(action, index)
    const badge = isActionDescriptor(action)
      ? (action.badgeLabel ?? '')
      : ''
    return badge === ''
      ? name
      : `${name}, ${badge}`
  }

  /**
   * An action's visible slot. A name or a descriptor is the bar's own
   * button (one element; a descriptor's name carries the badge text). The
   * badge pins to the icon's top-trailing corner and its subtree is hidden
   * from assistive tech. A caller element passes through.
   */
  const actionSlot = (action: TopAppBarActionItem, index: number): JSX.Element => {
    if (!isActionDescriptor(action)) {
      if (!isIconSource(action))
        return action
      const icon = renderSlot(action, tokens.trailingIcon.color(), chromeIconSize())
      if (icon === null)
        return <View />
      return (
        <AppBarIconButton
          icon={icon}
          accessibilityLabel={actionSpokenName(action, index)}
          onPress={() => props.onActionPress?.(index)}
          testID={props.testID
            ? `${props.testID}-action-${index}`
            : undefined}
        />
      )
    }
    // The icon source/element at the chrome row's icon size, in the app
    // bar's trailing-icon color (the same slot contract the row uses).
    const icon = () => renderSlot(action.icon, tokens.trailingIcon.color(), chromeIconSize())
    const badgedIcon = () => {
      if (action.badge === undefined)
        return icon()
      return (
        <View
          style={{
            position: 'relative',
            width: chromeIconSize(),
            height: chromeIconSize(),
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          {icon()}
          <View
            accessibilityElementsHidden
            importantForAccessibility="no-hide-descendants"
          >
            <BadgeSlot>{action.badge}</BadgeSlot>
          </View>
        </View>
      )
    }
    const control = badgedIcon()
    if (control === null)
      return <View />
    return (
      <AppBarIconButton
        icon={control}
        accessibilityLabel={actionSpokenName(action, index)}
        disabled={action.disabled}
        onPress={action.onPress}
        testID={action.testID
          ?? (props.testID
            ? `${props.testID}-action-${index}`
            : undefined)}
      />
    )
  }

  const actionsRow = () => {
    const list = actionList()
    const count = visibleActionCount()
    const overflowed = list.length - count
    return (
      <View
        style={{
          flexDirection: 'row',
          alignItems: 'center',
          // md.comp.app-bar.icon-button-space.
          columnGap: tokens.iconButtonSpace(),
        }}
      >
        {list.slice(0, count).map((action, index) => {
          const slot = actionSlot(action, index)
          // Each visible action reports its real width (the adaptive
          // measure channel). The wrapper is layout-neutral.
          return (
            <View
              style={{ flexDirection: 'row', alignItems: 'center' }}
              onLayout={
                props.adaptiveActions
                  ? ({ bounds }) => recordActionWidth(index, bounds.size.width)
                  : undefined
              }
            >
              {slot}
            </View>
          )
        })}
        {overflowed > 0
          ? (
              <OverflowActions
                testID={props.testID}
                overflowOpen={overflowOpen}
                list={list}
                count={count}
                actionLabel={actionLabel}
                onActionPress={props.onActionPress}
                icon={(
                  <Icon
                    name="more-vert"
                    size={chromeIconSize()}
                    color={tokens.trailingIcon.color()}
                  />
                )}
              />
            )
          : null}
      </View>
    )
  }

  // The title + subtitle texts of the CURRENT phase, inlined per phase
  // (nsh re-evaluates JSX expressions, so the reads below are live).
  // Collapsed uses the SMALL set's styles (androidx renders the small
  // title/subtitle in its top row); the expanded flexible phase uses the
  // size's own. Small/collapsed titles clamp to 1 line (hub: don't wrap
  // small); flexible titles wrap freely (hub: don't truncate).

  // The leading slot. A name is the bar's own navigation button (labeled,
  // 48dp, leading-icon color, focus ring). An element passes through.
  // Measured when the bar adapts so its real width is subtracted before
  // fitting actions.
  const leadingControl = () => {
    const spec = props.leading
    if (spec === undefined)
      return null
    if (!isIconSource(spec))
      return spec
    const icon = renderSlot(spec, tokens.leadingIcon.color(), chromeIconSize())
    if (icon === null)
      return null
    return (
      <AppBarIconButton
        icon={icon}
        accessibilityLabel={props.leadingAccessibilityLabel ?? navigationLabel(spec)}
        onPress={props.onLeadingPress}
        testID={props.leadingTestID
          ?? (props.testID
            ? `${props.testID}-leading`
            : undefined)}
      />
    )
  }

  const measureLeading = () => {
    const slot = leadingControl()
    if (!props.adaptiveActions || props.leading === undefined)
      return slot
    return (
      <View
        style={{ flexDirection: 'row', alignItems: 'center' }}
        onLayout={({ bounds }) => leadingWidth.set(bounds.size.width)}
      >
        {slot}
      </View>
    )
  }

  // The single-row phase: small bars always, flexible bars when collapsed.
  // Title start inset: the title's own 4dp horizontal padding, plus the
  // 12dp inset only when no leading icon fills it (androidx
  // TopAppBarTitleInset). The title centers within the leading↔actions
  // span (deviation — androidx centers across the full bar width).
  const singleRow = () => (
    <View
      style={{
        flex: 1,
        flexDirection: 'row',
        alignItems: 'center',
        // md.comp.app-bar.leading-space / trailing-space.
        paddingLeft: tokens.leadingSpace(),
        paddingRight: tokens.trailingSpace(),
      }}
    >
      {measureLeading()}
      <View
        style={{
          flexGrow: 1,
          flexShrink: props.adaptiveActions ? 0 : 1,
          minWidth: props.adaptiveActions
            ? titleReserve()
            : undefined,
          flexDirection: 'column',
          justifyContent: 'center',
          alignItems: props.centerAligned ? 'center' : 'stretch',
          paddingLeft: props.leading
            ? TITLE_HORIZONTAL_PADDING
            : TITLE_INSET + TITLE_HORIZONTAL_PADDING,
          paddingRight: TITLE_HORIZONTAL_PADDING,
        }}
      >
        <Text
          role="header"
          style={[
            // The small set's title row when collapsed, the size's own
            // title TYPOGRAPHY row otherwise.
            titleType(collapsed()
              ? 'small'
              : size()),
            {
              color: tokens.title.color(),
              textAlign: props.centerAligned ? 'center' : undefined,
              numberOfLines: collapsed() || (props.size ?? 'small') === 'small'
                ? 1
                : undefined,
            },
          ]}
        >
          {props.title}
        </Text>
        {props.subtitle !== undefined
          ? (
              <Text
                style={[
                  subtitleType(collapsed()
                    ? 'small'
                    : size()),
                  {
                    color: tokens.subtitle.color(),
                    textAlign: props.centerAligned ? 'center' : undefined,
                    numberOfLines: collapsed() || (props.size ?? 'small') === 'small'
                      ? 1
                      : undefined,
                  },
                ]}
              >
                {props.subtitle}
              </Text>
            )
          : null}
      </View>
      {actionsRow()}
    </View>
  )

  // The two-row phase (expanded medium/large): chrome row on top at the
  // small height (androidx row 1 = collapsedHeight with the small styles
  // — the phase flip replaces the nodes, so only the bottom row carries
  // text here), the expanded title stack bottom-arranged below with the
  // fit-clamped titleBottomPadding (data layout projection).
  const twoRows = () => (
    <View style={{ flex: 1, flexDirection: 'column' }}>
      <View
        style={{
          // The chrome row IS the small set's container height.
          height: chromeHeight(),
          flexDirection: 'row',
          alignItems: 'center',
          paddingLeft: tokens.leadingSpace(),
          paddingRight: tokens.trailingSpace(),
        }}
      >
        {measureLeading()}
        <View style={{ flex: 1 }} />
        {actionsRow()}
      </View>
      <View
        style={{
          flexGrow: 1,
          flexShrink: 0,
          flexDirection: 'column',
          justifyContent: 'flex-end',
          alignItems: props.centerAligned ? 'center' : 'stretch',
          paddingLeft: TITLE_HORIZONTAL_PADDING,
          paddingRight: TITLE_HORIZONTAL_PADDING,
          paddingBottom: titleBottomPaddingOf(size()),
        }}
      >
        <Text
          role="header"
          style={[
            titleType(size()),
            {
              color: tokens.title.color(),
              textAlign: props.centerAligned ? 'center' : undefined,
              numberOfLines: FLEXIBLE_TITLE_LINES,
            },
          ]}
        >
          {props.title}
        </Text>
        {props.subtitle !== undefined
          ? (
              <Text
                style={[
                  subtitleType(size()),
                  {
                    color: tokens.subtitle.color(),
                    textAlign: props.centerAligned ? 'center' : undefined,
                  },
                ]}
              >
                {props.subtitle}
              </Text>
            )
          : null}
      </View>
    </View>
  )

  return (
    <View
      testID={props.testID}
      class={props.class}
      onLayout={({ bounds }) => {
        // The bar's real width feeds the adaptive-actions measure loop;
        // the caller's onLayout sees the same frame (measurement hook).
        barWidth.set(bounds.size.width)
        props.onLayout?.({ bounds })
      }}
      style={[
        {
          height: barHeight(),
          position: 'relative',
          // Scrolled state (on-scroll rows): surface → surface-container.
          // `scrollValue` interpolates; a scalar `scrollOffset` (pinned /
          // enter-always) flips to the on-scroll fill with the elevation.
          backgroundColor: scrollBg ?? (elevated()
            ? tokens.onScroll.container.color()
            : tokens.container.color()),
          ...(scrollBg
            ? {
                transitionProperty: 'box-shadow',
                transitionDuration: durationFrom(md, 'short3'),
                transitionTimingFunction: bezierFrom(md, 'standard'),
              }
            : {}),
          // The elevation ROWS: level0 at rest, level2 on scroll (the
          // row's boxShadow channel; `null` = no shadow).
          boxShadow: elevated()
            ? (tokens.onScroll.container.elevation().boxShadow ?? 'none')
            : (tokens.container.elevation().boxShadow ?? 'none'),
          // md.comp.app-bar.container.shape = corner.none — the radius
          // channel (0 for none, container-relative for "full").
          borderRadius: cornerRadiusFrom(md, tokens.container.shape(), barHeight()),
        },
        props.style,
      ]}
    >
      {props.adaptiveActions
        ? (
            <View
              accessibilityElementsHidden
              importantForAccessibility="no-hide-descendants"
              onLayout={({ bounds }) => {
                const next = Math.ceil(bounds.size.width)
                if (next !== titleWidth())
                  titleWidth.set(next)
              }}
              style={{
                position: 'absolute',
                opacity: 0,
                left: 0,
                top: 0,
                alignItems: 'flex-start',
                pointerEvents: 'none',
              }}
            >
              <Text style={[
                titleType(collapsed()
                  ? 'small'
                  : size()),
                { numberOfLines: 1 },
              ]}
              >
                {props.title}
              </Text>
              {props.subtitle !== undefined
                ? (
                    <Text style={[
                      subtitleType(collapsed()
                        ? 'small'
                        : size()),
                      { numberOfLines: 1 },
                    ]}
                    >
                      {props.subtitle}
                    </Text>
                  )
                : null}
            </View>
          )
        : null}
      {chromeSize() !== 'small'
        ? (
            <View
              accessibilityElementsHidden
              importantForAccessibility="no-hide-descendants"
              style={{
                position: 'absolute',
                opacity: 0,
                left: 0,
                right: 0,
                top: 0,
                pointerEvents: 'none',
              }}
            >
              <View
                onLayout={({ bounds }) => {
                  const next = Math.ceil(bounds.size.height)
                  if (next !== titleStackHeight())
                    titleStackHeight.set(next)
                }}
                style={{
                  paddingLeft: TITLE_HORIZONTAL_PADDING,
                  paddingRight: TITLE_HORIZONTAL_PADDING,
                  paddingBottom: titleBottomPaddingOf(size()),
                }}
              >
                <Text style={[
                  titleType(size()),
                  { numberOfLines: FLEXIBLE_TITLE_LINES },
                ]}
                >
                  {props.title}
                </Text>
                {props.subtitle !== undefined
                  ? (
                      <Text style={subtitleType(size())}>
                        {props.subtitle}
                      </Text>
                    )
                  : null}
              </View>
            </View>
          )
        : null}
      {singleRowPhase()
        ? singleRow()
        : twoRows()}
      {props.secondRow !== undefined
        ? (
            <View onLayout={({ bounds }) => secondRowHeight.set(bounds.size.height)}>
              {props.secondRow}
            </View>
          )
        : null}
    </View>
  )
}
