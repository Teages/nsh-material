/**
 * TopAppBar's reactive read model: the signals the layout probes and the scroll input write, and
 * every read over props and tokens they are combined with. Every member is a closure over the SAME
 * props object — the component body runs once, so a style expression is where a read becomes a
 * dependency. Placement math stays out: each render layer composes `./layout` and `./geometry` with
 * these reads.
 *
 * References:
 * - .agents/skills/material-design/references/components/app-bars/
 *   {specs,guidelines,overview,accessibility}.md
 * - .agents/skills/material-implementation/source/androidx-material3/AppBar.kt
 * - .agents/skills/material-implementation/source/androidx-material3/tokens/
 *   AppBar{,Small,Medium,Large,MediumFlexible,LargeFlexible}Tokens.kt
 */

import type { ViewStyle } from 'nsh'
import type { ComponentTokenTree } from '../../foundation/token/component-tokens'
import type { BaseTheme } from '../../foundation/token/material-theme'
import type { TopAppBarTokenContract } from './tokens'
import type { TopAppBarActionItem, TopAppBarProps, TopAppBarSize } from './types'

import { computed, linkedSignal, signal } from 'nsh'
import { bezierFrom, cornerRadiusFrom, durationFrom } from '../../foundation/token/read'
import {
  appBarActionLabel,
  appBarActionSpokenName,
  appBarChromeHeight,
  appBarChromeIconSize,
  appBarSizeSet,
} from './data'
import {
  appBarBarHeight,
  appBarBottomTitleAlpha,
  appBarCenterTitleOffset,
  appBarCollapsedFraction,
  appBarCollapsedHeight,
  appBarOffsetFloor,
  appBarTitleBottomPadding,
  appBarTitleReserve,
  appBarTopTitleAlpha,
  appBarVisibleActionCount,
} from './geometry'
import {
  ACTION_WIDTH_ESTIMATE,
  OVERFLOW_INDICATOR_WIDTH,
  TITLE_BOTTOM_PADDING,
  TITLE_INSET,
} from './layout'
import { appBarTakesOnScroll, collapsingSize, topAppBarScrollBackground } from './scroll'

export function createTopAppBarModel(
  props: TopAppBarProps,
  tokens: ComponentTokenTree<TopAppBarTokenContract>,
  md: BaseTheme,
) {
  // nsh looks a context up once: the caller binds `tokens` and the theme in the component body, so
  // the model takes both as arguments rather than looking anything up itself.
  // The polled `scrollValue` channel's last sample (written by the async poll in ./scroll).
  const polledElevated = signal(false)
  const polledCollapsedFraction = signal(0)

  // ── Adaptive actions (androidx AppBarRow measure policy) ────────────
  // The bar's own width, the leading slot's and each action's real width,
  // captured through onLayout (the only geometry channel nsh exposes to a
  // component); the visible count then follows androidx's measure loop.
  const barWidth = signal(0)
  const leadingWidth = signal(0)
  const actionsWidth = signal(0)
  const titleCellWidth = signal(0)
  const actionWidths = signal<number[]>([])
  const titleWidth = signal(0)
  /**
   * The title prop read ONCE: an element title is a getter that builds it again on every read, so
   * the memoized computed is its one reader — the visible title cell places it, and the invisible
   * probes (`title-stack`, `title-width`) read only the string form.
   */
  const title = computed(() => props.title)
  /**
   * The header text the VISIBLE title cell placed (`undefined` for an element title, and until the
   * cell has placed one); the invisible text probes measure what it reports here.
   */
  const titleText = computed<string | undefined>(() => {
    const value = title()
    return typeof value === 'string'
      ? value
      : undefined
  })
  const titleStackHeight = signal(0)
  const secondRowHeight = signal(0)

  /** The leading slot's current width: 0 when the slot is absent, never a stale measurement. */
  const measuredLeadingWidth = () =>
    props.leading === undefined
      ? 0
      : leadingWidth()

  const recordActionWidth = (index: number, width: number) => {
    actionWidths.update((list) => {
      if (list[index] === width)
        return list
      const next = list.slice()
      next[index] = width
      return next
    })
  }

  const scrollBg = topAppBarScrollBackground(props, tokens)

  // ── The size token rows ─────────────────────────────────────────────
  const size = (): TopAppBarSize => props.size ?? 'small'

  const chromeIconSize = () => appBarChromeIconSize(tokens)

  const chromeHeight = () => appBarChromeHeight(tokens)

  /** One size set's height (the with-subtitle row when the bar has a subtitle) and its two scales. */
  const sizeSet = (s: TopAppBarSize) => appBarSizeSet(s, props.subtitle !== undefined, tokens)

  const expandedHeightOf = (s: TopAppBarSize) => sizeSet(s).height

  const titleType = (s: TopAppBarSize) => sizeSet(s).title

  const subtitleType = (s: TopAppBarSize) => sizeSet(s).subtitle

  const titleBottomPaddingOf = (s: TopAppBarSize) => appBarTitleBottomPadding({
    token: s === 'small'
      ? 0
      : TITLE_BOTTOM_PADDING[s],
    row: expandedHeightOf(s) - chromeHeight(),
    titleLineHeight: titleType(s).lineHeight ?? 0,
    subtitleLineHeight: props.subtitle !== undefined
      ? (subtitleType(s).lineHeight ?? 0)
      : 0,
  })

  const chromeSize = (): TopAppBarSize =>
    props.secondRow !== undefined
      ? 'small'
      : (props.size ?? 'small')

  /** The fully expanded height: the size row, grown when a wrapped title stack needs more. */
  const expandedBaseHeight = () => {
    const token = expandedHeightOf(chromeSize())
    if (chromeSize() === 'small' || titleStackHeight() <= 0)
      return token
    return Math.max(token, chromeHeight() + titleStackHeight())
  }

  const elevated = computed(() => {
    const offset = props.scrollOffset
    if (offset === undefined)
      return props.scrollValue !== undefined && polledElevated()
    return appBarTakesOnScroll({ offset, behavior: props.scrollBehavior })
  })

  // 0 expanded … 1 fully collapsed; driven by collapseOnScroll / exitUntilCollapsed.
  const collapsedFraction = computed(() => {
    const offset = props.scrollOffset
    if (offset === undefined) {
      return props.scrollValue !== undefined
        ? polledCollapsedFraction()
        : 0
    }
    if ((props.scrollBehavior ?? 'none') === 'enterAlways')
      return 0
    if (collapsingSize(props) === undefined)
      return 0
    return appBarCollapsedFraction(
      offset,
      expandedBaseHeight(),
      chromeHeight(),
    )
  })
  const collapsed = () => collapsedFraction() >= 1

  const baseHeight = () => {
    if (chromeSize() === 'small')
      return expandedBaseHeight()
    return appBarCollapsedHeight(
      expandedBaseHeight(),
      chromeHeight(),
      collapsedFraction(),
    )
  }

  const secondRowExtra = () =>
    props.secondRow === undefined
      ? 0
      : (props.secondRowHeight ?? secondRowHeight())

  /** A single-row medium/large bar keeps its 64dp chrome row under `enterAlways`. */
  const keepsChromeRow = () =>
    props.secondRow === undefined && (props.size ?? 'small') !== 'small'

  // The caller-driven `scrollOffset` height (enterAlways): accumulates the offset delta from where
  // the previous pass left it, clamped to the bar's limit. An accumulating computed derives it
  // without writing a signal from an effect.
  const heightState = computed<{ offset: number, value: number }>((prev) => {
    const offset = props.scrollOffset
    if (offset === undefined)
      return { offset: 0, value: 0 }
    const previousOffset = prev?.offset ?? 0
    const previousValue = prev?.value ?? 0
    const delta = offset - previousOffset
    // Pinned/none/exitUntilCollapsed leaves the height alone; enterAlways adds
    // the delta, clamped to the bar's limit (AppBar.kt ~3347-3352 / ~3417-3431).
    if ((props.scrollBehavior ?? 'none') !== 'enterAlways')
      return { offset, value: 0 }
    const expanded = baseHeight() + secondRowExtra()
    // androidx limits the whole single-row bar but only the expanded section
    // of a two-row bar — the 64dp chrome row never leaves (AppBar.kt ~2915).
    const floor = appBarOffsetFloor({
      expanded,
      chrome: chromeHeight(),
      keepsChromeRow: keepsChromeRow(),
    })
    return {
      offset,
      value: Math.min(0, Math.max(floor, previousValue - delta)),
    }
  })
  const heightOffset = computed(() => heightState().value)

  const barHeight = () => appBarBarHeight({
    base: baseHeight(),
    secondRow: secondRowExtra(),
    chrome: chromeHeight(),
    heightOffset: heightOffset(),
    enterAlways: (props.scrollBehavior ?? 'none') === 'enterAlways'
      && props.scrollOffset !== undefined,
    keepsChromeRow: keepsChromeRow(),
  })

  const singleRowPhase = () =>
    chromeSize() === 'small' || collapsed() || heightOffset() < 0

  // ── The container and the text rows ─────────────────────────────────
  // Scrolled state: `scrollValue` interpolates; a scalar `scrollOffset`
  // flips to the on-scroll fill with the elevation.
  const containerFill = (): ViewStyle['backgroundColor'] =>
    scrollBg ?? (elevated()
      ? tokens.onScroll.container.color()
      : tokens.container.color())

  /** The elevation ROWS: level0 at rest, level2 on scroll (`null` = no shadow). */
  const containerShadow = () =>
    elevated()
      ? (tokens.onScroll.container.elevation().boxShadow ?? 'none')
      : (tokens.container.elevation().boxShadow ?? 'none')

  const scrollTransition = (): ViewStyle =>
    scrollBg
      ? {
          transitionProperty: 'box-shadow',
          transitionDuration: durationFrom(md, 'short3'),
          transitionTimingFunction: bezierFrom(md, 'standard'),
        }
      : {}

  /** corner.none resolves to 0 (the radius channel). */
  const cornerRadius = () => cornerRadiusFrom(md, tokens.container.shape(), barHeight())

  const titleColor = () => tokens.title.color()
  const subtitleColor = () => tokens.subtitle.color()
  const leadingIconColor = () => tokens.leadingIcon.color()
  const trailingIconColor = () => tokens.trailingIcon.color()
  // md.comp.app-bar.leading-space / trailing-space.
  const leadingSpace = () => tokens.leadingSpace()
  const trailingSpace = () => tokens.trailingSpace()
  const iconButtonSpace = () => tokens.iconButtonSpace()

  // ── The trailing actions region ─────────────────────────────────────
  const actionList = () => props.actions ?? []
  const measuredActionsWidth = () =>
    actionList().length === 0
      ? 0
      : actionsWidth()

  // ── The center-aligned single-row title ─────────────────────────────
  /** The leading↔actions span; undefined until the bar has measured. */
  const singleRowTitleAvailable = (): number | undefined => {
    if (barWidth() <= 0)
      return undefined
    const start = leadingSpace() + Math.max(TITLE_INSET, measuredLeadingWidth())
    const end = barWidth() - trailingSpace() - measuredActionsWidth()
    return Math.max(0, end - start)
  }

  /** The title cell's offset from the span's start: centered on the bar, clamped between the slots. */
  const singleRowTitleOffset = () => {
    if (barWidth() <= 0 || titleCellWidth() <= 0)
      return 0
    return appBarCenterTitleOffset({
      barWidth: barWidth(),
      titleWidth: titleCellWidth(),
      leadingWidth: measuredLeadingWidth(),
      actionWidth: measuredActionsWidth(),
      leadingSpace: leadingSpace(),
      trailingSpace: trailingSpace(),
    })
  }

  const titleReserve = () => props.adaptiveActions
    ? appBarTitleReserve({
        measured: titleWidth(),
        hasLeading: props.leading !== undefined,
        barWidth: barWidth(),
        leadingWidth: measuredLeadingWidth(),
        leadingSpace: tokens.leadingSpace(),
        trailingSpace: tokens.trailingSpace(),
        reserved: OVERFLOW_INDICATOR_WIDTH,
      })
    : 0

  const visibleActionCount = () => {
    const list = actionList()
    if (!props.adaptiveActions || list.length === 0)
      return list.length
    const available = barWidth()
      - measuredLeadingWidth()
      - tokens.leadingSpace()
      - tokens.trailingSpace()
      - titleReserve()
    // Not measured yet (the first layout pass): render everything, then
    // converge once onLayout reports the real geometry.
    if (barWidth() <= 0)
      return list.length
    return appBarVisibleActionCount({
      count: list.length,
      widths: actionWidths(),
      available,
      maxVisible: props.maxVisibleActions ?? Number.POSITIVE_INFINITY,
      reserved: OVERFLOW_INDICATOR_WIDTH,
      estimate: ACTION_WIDTH_ESTIMATE,
    })
  }

  // Close the overflow menu when resizing makes the actions fit again: the linked signal resets
  // to closed whenever the overflow condition changes.
  const hasOverflow = computed(() => visibleActionCount() < actionList().length)
  const overflowOpen = linkedSignal<boolean>(() => {
    hasOverflow()
    return false
  })

  /** An action's NAME (no badge text), shared by the visible row and the overflow menu. */
  const actionLabel = (action: TopAppBarActionItem, index: number) =>
    appBarActionLabel(action, index, props.actionLabels)

  /** The action's ONE spoken name: its name, then the badge's text. */
  const actionSpokenName = (action: TopAppBarActionItem, index: number) =>
    appBarActionSpokenName(action, index, props.actionLabels)

  const topTitleAlpha = () => appBarTopTitleAlpha(collapsedFraction())
  const bottomTitleAlpha = () => appBarBottomTitleAlpha(collapsedFraction())
  // androidx hides the top row's semantics below 0.5 and the bottom row's from 0.5 up.
  const topTitleHidden = () => collapsedFraction() < 0.5
  const bottomTitleHidden = () => collapsedFraction() >= 0.5

  return {
    props,
    elevated,
    collapsedFraction,
    collapsed,
    polledElevated,
    polledCollapsedFraction,
    barWidth,
    leadingWidth,
    actionsWidth,
    titleCellWidth,
    actionWidths,
    overflowOpen,
    titleWidth,
    title,
    titleText,
    titleStackHeight,
    secondRowHeight,
    heightOffset,
    recordActionWidth,
    size,
    chromeSize,
    chromeIconSize,
    chromeHeight,
    expandedHeightOf,
    titleType,
    subtitleType,
    titleBottomPaddingOf,
    expandedBaseHeight,
    baseHeight,
    secondRowExtra,
    keepsChromeRow,
    barHeight,
    singleRowPhase,
    topTitleAlpha,
    bottomTitleAlpha,
    topTitleHidden,
    bottomTitleHidden,
    containerFill,
    containerShadow,
    scrollTransition,
    cornerRadius,
    titleColor,
    subtitleColor,
    leadingIconColor,
    trailingIconColor,
    leadingSpace,
    trailingSpace,
    iconButtonSpace,
    actionList,
    measuredLeadingWidth,
    singleRowTitleAvailable,
    singleRowTitleOffset,
    titleReserve,
    visibleActionCount,
    actionLabel,
    actionSpokenName,
  }
}

export type TopAppBarModel = ReturnType<typeof createTopAppBarModel>
