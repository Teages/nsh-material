/**
 * MD3 Expressive app bars for nsh: the `TopAppBar` family, rebuilt on the
 * token-data architecture (L1 ./tokens.json → L2 ../../foundation/theme.ts →
 * this renderer). The hub renamed the component to APP BAR —
 * the active sets are md.comp.app-bar (common) + .small +
 * .medium-flexible + .large-flexible; this file keeps the legacy
 * top-app-bar name/API and maps it onto them (apiMapping in the JSON).
 *
 * ── Where every value comes from ───────────────────────────────────────────────────
 * - Rows: COMPONENT TOKENS (md.comp.appBar.*) in ./tokens.ts under the hub's
 *   own row names — one namespace for the common set plus the three size
 *   sets (`small` / `mediumFlexible` / `largeFlexible`).
 * - Sizes: small → md.comp.app-bar.small (small.container.height 64dp,
 *   title-large); medium → medium flexible (112dp, headline-medium; 136dp
 *   with a subtitle); large → large flexible (120dp, display-small; 152dp
 *   with a subtitle). The hub deprecates the baseline medium/large bars
 *   ("Not recommended — use the flexible bars"), so the API large bar's
 *   no-subtitle height is 120 (was 152) with a display-small title —
 *   spec-forced prior-build change (the 152 survives as the with-subtitle
 *   height; the baseline sets live in git history).
 * - Colors: container surface, ON SCROLL surface-container, title
 *   on-surface, subtitle on-surface-variant, leading icon on-surface,
 *   trailing icon on-surface-variant (common set; androidx v14 agrees).
 * - Elevation: the container.elevation row level0 at rest and the
 *   onScroll.container.elevation row level2 on scroll — the M3 separation
 *   from body content is the tonal FILL; the level-2 shadow rides with it
 *   per the active set (the deprecated sets' on-scroll shadow-color row is
 *   a hub-recorded bug and is NOT applied).
 * - Layout: leadingSpace/trailingSpace 4dp, iconButtonSpace 0dp, icon.size
 *   24dp (the chrome row reads the small set's repeated small.icon.size row,
 *   derived from the common row); two-row bars split at the SMALL set's
 *   container height with the small title styles in the top row (androidx
 *   TwoRowsTopAppBar); the expanded title sits titleBottomPadding (24/28dp)
 *   above the bottom edge, fit-clamped to the row height (androidx measures
 *   from the BASELINE — no nsh metric; projection recorded in the JSON).
 * - Title start inset 12dp when no leading icon (androidx
 *   TopAppBarTitleInset = 16 − 4).
 * - NOT applied (documented in ./tokens.json): the search app bar rows of
 *   the same sets (SearchBar/SearchView own that surface), the avatar row
 *   (no avatar slot), the baseline medium/large sets and the deprecated
 *   md.comp.top-app-bar.* sets.
 *
 * ── Single press-feedback strategy ─────────────────────────────────────
 * The bar is a header LANDMARK, not a control: no app-bar set defines a
 * press state, and hub accessibility pins the touch ripple to the icon
 * BUTTONS inside the slots. Those are caller elements (typically
 * IconButtons) carrying their own ripple per the strategy (Android native
 * `android.ripple`, the ported ./ripple ink elsewhere) — the bar adds no
 * ripple host and no interaction-state overlay children.
 *
 * ── Icon contract (Button precedent) ───────────────────────────────────
 * `leading` and each action accept an icon NAME or a JSX element. A name
 * is rendered at the chrome row's icon-size token in the set's slot color
 * (leading on-surface,
 * actions on-surface-variant — decorative, non-interactive); an element
 * renders as-is (typically an IconButton, which owns its colors/press).
 *
 * ── Scroll behavior (library props on the caller's offset) ─────────────
 * nsh's scroll channel is a `Scroll`'s onScroll / scrollValue — there is no
 * nested-scroll connection and no scroll velocity. The bar therefore takes
 * the CALLER's scalar `scrollOffset` and implements the androidx behaviors
 * itself (`scrollBehavior`):
 * - "none" (default) — kept from the legacy build: past 8dp of scroll the
 *   bar tints surface-container and gains the level-2 shadow
 *   (scroll-LINKED color interpolation + polled threshold flip — boxShadow
 *   cannot be bound and AnimatedValue has no change event, so the poll runs
 *   every 100ms; the color pair is sampled at MOUNT, an appearance switch
 *   mid-scroll keeps the mounted pair until remount), and
 *   `collapseOnScroll` flips medium/large bars to their small phase past
 *   expandedHeight − 64 (LayoutAnimation.spring phase flip; the collapsed
 *   phase renders the SMALL set's title/subtitle styles).
 * - "pinned" — the bar keeps its frame and place while the content scrolls
 *   under it; the offset drives the same fill/elevation threshold
 *   (androidx PinnedScrollBehavior adjusts colors only).
 * - "enterAlways" — offset-LINKED height (androidx heightOffset += scroll
 *   delta): scrolling down collapses the bar by exactly the scrolled
 *   amount, and the first upward scroll re-enters it immediately. The floor
 *   is 0 for a small (single-row) bar and the 64dp chrome row for a
 *   flexible/two-row bar (androidx TwoRowsTopAppBar's heightOffsetLimit =
 *   expandedHeight − collapsedHeight); no snap/fling settle (no velocity
 *   channel — JSON scrollBehaviors.snapNotExposed).
 * A scalar offset has no direction, so enterAlways derives it from
 * consecutive offsets. All thresholds and projections are recorded in the
 * JSON.
 *
 * ── Adaptive actions (androidx AppBarRow) ─────────────────────────────
 * With `adaptiveActions` the trailing actions row measures the bar's width
 * and each rendered action's width through onLayout (nsh's only geometry
 * channel) and runs the androidx OverflowMeasurePolicy loop: reserve the
 * overflow indicator (48dp projection), fit actions until one does not
 * fit (the last may use the reserved space), stop at maxVisibleActions − 1.
 * The overflowed actions move into the hub's Menu; the indicator is the
 * androidx More options IconButton. The hub rule is the Resizing guidance:
 * "Resizing may cause actions at the trailing edge of the app bar to
 * collapse into an overflow menu at smaller window sizes. These actions
 * become visible again at larger sizes." Because a caller's JSX action
 * cannot be introspected for its menu label/handler, the overflow path
 * needs `actionLabels` and `onActionPress(index)` (JSON
 * adaptive.menuActionContract); inline presses still use the caller's own
 * element handlers.
 *
 * ── Custom two rows ────────────────────────────────────────────────────
 * `secondRow` appends a caller-composed row below the 64dp chrome row (the
 * hub's "another bar of controls, like a row of chips" — androidx
 * TwoRowsTopAppBar composition). The bar measures that row (onLayout) and
 * adds its height; the chrome row renders the small set's title styles.
 * AppBarColumn's vertical item overflow stays with the caller (the row is
 * caller-composed — JSON customRows.columnNotExposed).
 *
 * ── Deviations (framework limits, not choices) ─────────────────────────
 * - The centered title centers within the leading↔actions span (no side
 *   measuring); androidx centers across the full bar width.
 * - Small/collapsed titles clamp to 1 line (hub: don't wrap small);
 *   flexible titles wrap freely (hub: don't truncate; a 2-line cap needs
 *   measurement).
 * - No snap/fling settle for the scroll behaviors, and no vertical item
 *   overflow for a caller-composed second row.
 *
 * The bar is a `header` landmark. Legacy API surface preserved:
 * `title`, `leading`, `actions`, `size`, `centerAligned`, `scrollValue`,
 * `collapseOnScroll`, `class`, `style`, `testID`; additive capabilities:
 * `subtitle`, icon-name slots, `adaptiveActions` (+ labels/handler/cap),
 * `scrollBehavior` + `scrollOffset`, `secondRow`/`secondRowHeight`,
 * `onLayout`.
 */

import type { Bounds, JSX } from 'nsh'
import type { IconName } from '../../foundation/icon'

import type { TopAppBarTokenContract } from './tokens'
import { cleanup, effect, LayoutAnimation, signal, Text, View } from 'nsh'
import { useCompTokens } from '../../foundation/component-tokens'
import { Icon } from '../../foundation/icon'
import { useMaterialTheme } from '../../foundation/material-theme'
import { bezierFrom, cornerRadius, durationFrom } from '../../foundation/theme'
import { IconButton } from '../button'
import { Menu, MenuItem } from '../menu'
import { TOP_APP_BAR_TOKEN_NAME, TOP_APP_BAR_TOKENS } from './tokens'

import barData from './tokens.json'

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
export type TopAppBarIcon = IconName | JSX.Element

export interface TopAppBarProps {
  /** The page title. */
  title: string
  /**
   * Optional subtitle under the title (hub anatomy; drives the
   * with-subtitle heights 136/152 on medium/large).
   */
  subtitle?: string
  /**
   * Leading element — a navigation icon NAME or usually a menu/back
   * `<IconButton>` / `<Icon name="…" size={24} />` element.
   */
  leading?: TopAppBarIcon
  /**
   * Trailing action elements (usually IconButtons), spaced with the
   * 0dp icon-button-space token. With `adaptiveActions` the actions that
   * do not fit move into the overflow menu (the hub Resizing rule).
   */
  actions?: TopAppBarIcon[]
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
   * Called with the action's index when it is chosen from the OVERFLOW
   * menu. Caller elements own their inline `onPress`; the menu path
   * cannot invoke it (androidx items carry both a slot and a menu
   * content — a JSX element cannot be introspected), so overflowed
   * actions report through this callback (the adaptation recorded in
   * Nonetokens.json adaptive.menuActionContract).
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
   * stays with the caller (JSON customRows.columnNotExposed).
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
  onLayout?: (bounds: Bounds) => void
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
 * Typed views over the JSON data (JSON values arrive widened to string; the
 * cast documents the schema, which is ours and reviewed by tests). The JSON
 * keeps the androidx-derived NON-token measurements and the projections only —
 * every hub row is a token in ./tokens.ts.
 */
interface LayoutData {
  titleHorizontalPadding: number
  titleInset: number
  titleBottomPadding: { medium: number, large: number }
}

interface AdaptiveData {
  /**
   * The space reserved for the overflow indicator (androidx
   * OverflowMeasurePolicy reserves it before measuring content).
   */
  overflowIndicatorWidth: number
  /**
   * The width assumed for an action whose real width is not measured
   * yet (first layout pass).
   */
  actionWidthEstimate: number
}

const LAYOUT = barData.layout as unknown as LayoutData
const ADAPTIVE = barData.adaptive as unknown as AdaptiveData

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
  return typeof spec === 'string'
    ? (
        <Icon name={spec as IconName} size={iconSize} color={color} />
      )
    : (
        spec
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
   * The fit-clamped bottom padding of an expanded title block (see
   * layout.titleBottomPaddingProjection in the JSON): the androidx constant,
   * never exceeding what the row can hold. The line heights are the token
   * TYPOGRAPHY rows' own columns.
   */
  const titleBottomPaddingOf = (s: TopAppBarSize) => {
    const token = s === 'small'
      ? 0
      : LAYOUT.titleBottomPadding[s]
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
  // to the JSON's projected estimate.
  const barWidth = signal(0)
  const leadingWidth = signal(0)
  const actionWidths = signal<number[]>([])
  const overflowOpen = signal(false)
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
  // and evaluated on the UI thread. DEVIATION (JSON motion.tintInterpolation):
  // the color pair is sampled at MOUNT — an appearance switch mid-scroll
  // keeps the mounted pair until remount.
  const scrollBg = props.scrollValue
    ? props.scrollValue
        .diffClamp(0, barData.scroll.elevateThreshold)
        .interpolate({
          inputRange: [0, barData.scroll.elevateThreshold],
          outputRange: [
            tokens.container.color(),
            tokens.onScroll.container.color(),
          ],
        })
    : undefined

  // The shadow can't be bound (boxShadow is outside the bindable set) and
  // AnimatedValue has no change event, so poll `getValue()` every
  // duration short2 (100ms); the flip itself eases over short3 with the
  // standard easing (JSON motion.shadowFlip). The same read drives the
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
        elevated.set(y >= barData.scroll.elevateThreshold)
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
            // commit (animation.md §LayoutAnimation), then flip.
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
    elevated.set(offset >= barData.scroll.elevateThreshold)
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
  const baseHeight = () =>
    collapsed()
      ? chromeHeight()
      : expandedHeightOf(chromeSize())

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

  const visibleActionCount = () => {
    const list = actionList()
    if (!props.adaptiveActions || list.length === 0)
      return list.length
    const available
      = barWidth() - leadingWidth() - tokens.leadingSpace() - tokens.trailingSpace()
    // Not measured yet (the first layout pass): render everything, then
    // converge once onLayout reports the real geometry.
    if (available <= 0)
      return list.length
    const cap = props.maxVisibleActions ?? Number.POSITIVE_INFINITY
    const widths = actionWidths()
    const reserved = ADAPTIVE.overflowIndicatorWidth
    let remaining = available - reserved
    let count = 0
    for (let i = 0; i < list.length; i++) {
      const isLast = i === list.length - 1
      if (!isLast && i === cap - 1)
        break
      const width = widths[i] ?? ADAPTIVE.actionWidthEstimate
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

  const actionLabel = (action: TopAppBarIcon, index: number) =>
    props.actionLabels?.[index]
    ?? (typeof action === 'string'
      ? action.replace(/-/g, ' ')
      : `Action ${index + 1}`)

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
          const slot
            = typeof action === 'string'
              ? (
                  <Icon
                    name={action as IconName}
                    size={chromeIconSize()}
                    color={tokens.trailingIcon.color()}
                  />
                )
              : (
                  action
                )
          // Each visible action reports its real width (the adaptive
          // measure channel). The wrapper is layout-neutral.
          return (
            <View
              style={{ flexDirection: 'row', alignItems: 'center' }}
              onLayout={
                props.adaptiveActions
                  ? bounds => recordActionWidth(index, bounds.size.width)
                  : undefined
              }
            >
              {slot}
            </View>
          )
        })}
        {overflowed > 0
          ? (
              <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                <IconButton
                  variant="standard"
                  icon="more-vert"
                  accessibilityLabel="More options"
                  onPress={() => overflowOpen.update(open => !open)}
                  testID={props.testID
                    ? `${props.testID}-overflow`
                    : undefined}
                />
                <Menu
                  open={overflowOpen()}
                  onDismiss={() => overflowOpen.set(false)}
                  testID={props.testID
                    ? `${props.testID}-overflow-panel`
                    : undefined}
                >
                  {list.slice(count).map((action, offset) => {
                    const index = count + offset
                    return (
                      <MenuItem
                        label={actionLabel(action, index)}
                        icon={action as IconName | JSX.Element}
                        onPress={() => {
                          overflowOpen.set(false)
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

  // The leading slot: measured when the bar adapts (its real width is
  // subtracted from the bar's width before fitting actions); otherwise
  // rendered exactly as before (no extra node in the legacy tree).
  const measureLeading = () => {
    const slot = renderSlot(props.leading, tokens.leadingIcon.color(), chromeIconSize())
    if (!props.adaptiveActions || props.leading === undefined)
      return slot
    return (
      <View
        style={{ flexDirection: 'row', alignItems: 'center' }}
        onLayout={bounds => leadingWidth.set(bounds.size.width)}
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
          flex: 1,
          flexDirection: 'column',
          justifyContent: 'center',
          alignItems: props.centerAligned ? 'center' : 'stretch',
          paddingLeft: props.leading
            ? LAYOUT.titleHorizontalPadding
            : LAYOUT.titleInset + LAYOUT.titleHorizontalPadding,
          paddingRight: LAYOUT.titleHorizontalPadding,
        }}
      >
        <Text
          numberOfLines={collapsed() || (props.size ?? 'small') === 'small'
            ? 1
            : undefined}
          style={[
            // The small set's title row when collapsed, the size's own
            // title TYPOGRAPHY row otherwise.
            titleType(collapsed()
              ? 'small'
              : size()),
            {
              color: tokens.title.color(),
              textAlign: props.centerAligned ? 'center' : undefined,
            },
          ]}
        >
          {props.title}
        </Text>
        {props.subtitle !== undefined
          ? (
              <Text
                numberOfLines={collapsed() || (props.size ?? 'small') === 'small'
                  ? 1
                  : undefined}
                style={[
                  subtitleType(collapsed()
                    ? 'small'
                    : size()),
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
      {actionsRow()}
    </View>
  )

  // The two-row phase (expanded medium/large): chrome row on top at the
  // small height (androidx row 1 = collapsedHeight with the small styles
  // — the phase flip replaces the nodes, so only the bottom row carries
  // text here), the expanded title stack bottom-arranged below with the
  // fit-clamped titleBottomPadding (JSON layout projection).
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
          flex: 1,
          flexDirection: 'column',
          justifyContent: 'flex-end',
          alignItems: props.centerAligned ? 'center' : 'stretch',
          paddingLeft: LAYOUT.titleHorizontalPadding,
          paddingRight: LAYOUT.titleHorizontalPadding,
          paddingBottom: titleBottomPaddingOf(size()),
        }}
      >
        <Text
          style={[
            titleType(size()),
            {
              color: tokens.title.color(),
              textAlign: props.centerAligned ? 'center' : undefined,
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
      role="header"
      class={props.class}
      onLayout={(bounds) => {
        // The bar's real width feeds the adaptive-actions measure loop;
        // the caller's onLayout sees the same frame (measurement hook).
        barWidth.set(bounds.size.width)
        props.onLayout?.(bounds)
      }}
      style={[
        {
          height: barHeight(),
          // Scrolled state (on-scroll rows): surface → surface-container.
          backgroundColor: scrollBg ?? tokens.container.color(),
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
          borderRadius: cornerRadius(tokens.container.shape(), barHeight()),
        },
        props.style,
      ]}
    >
      {singleRowPhase()
        ? singleRow()
        : twoRows()}
      {props.secondRow !== undefined
        ? (
            <View onLayout={bounds => secondRowHeight.set(bounds.size.height)}>
              {props.secondRow}
            </View>
          )
        : null}
    </View>
  )
}
