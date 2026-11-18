/**
 * MD3 Expressive app bars: `TopAppBar`, over the hub's `md.comp.app-bar` sets.
 *
 * References:
 * - .agents/skills/material-design/references/components/app-bars/
 *   {specs,guidelines,overview,accessibility}.md
 * - .agents/skills/material-3/references/androidx-material3/AppBar.kt
 * - .agents/skills/material-3/references/androidx-material3/tokens/
 *   AppBar{,Small,Medium,Large,MediumFlexible,LargeFlexible}Tokens.kt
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

/** `none` (default), `pinned`, or `enterAlways` (height follows the offset; needs `scrollOffset`). */
export type TopAppBarScrollBehavior = 'none' | 'pinned' | 'enterAlways'

/** An icon slot: a name from ./icon (sized and colored by the slot) or a caller element. */
export type TopAppBarIcon = IconSource | JSX.Element

/**
 * An action descriptor: the bar renders the control (an IconButton), so the
 * action stays ONE accessibility element and its name can carry `badgeLabel`.
 */
export interface TopAppBarAction {
  icon: TopAppBarIcon
  /** `actionLabels[index]`, then the humanized icon name, then `Action <n>`. */
  accessibilityLabel?: string
  onPress?: () => void
  /**
   * NOTE: the hub's app-bar badge is the SMALL badge, and the icon button's
   * clipped 40dp box only fits that; a wider pill needs an unclipped host.
   */
  badge?: JSX.Element
  /** The action's ONE spoken name, then the badge text (badges/accessibility.md). */
  badgeLabel?: string
  /** Reports `accessibilityState.disabled` and refuses the press. */
  disabled?: boolean
  testID?: string
}

/** An `actions` entry: the legacy icon form or a descriptor. */
export type TopAppBarActionItem = TopAppBarIcon | TopAppBarAction

function isActionDescriptor(spec: TopAppBarActionItem): spec is TopAppBarAction {
  return typeof spec === 'object' && spec !== null && 'icon' in spec && !isIconSource(spec)
}

export interface TopAppBarProps {
  title: string
  subtitle?: string
  /** A navigation icon NAME (the bar renders a 48dp button) or a caller element. */
  leading?: TopAppBarIcon
  onLeadingPress?: () => void
  /** "menu" → Menu, "arrow-back" → Back, else the humanized icon name. */
  leadingAccessibilityLabel?: string
  leadingTestID?: string
  actions?: TopAppBarActionItem[]
  /** Measure the row and move actions that no longer fit into an overflow Menu (off by default). */
  adaptiveActions?: boolean
  /** Overflow row labels by action index (a missing entry falls back to the humanized icon name). */
  actionLabels?: string[]
  /**
   * Pressed NAME action index, inline or from the overflow menu. A descriptor
   * uses its own `onPress`; a caller element's cannot be invoked from the menu.
   */
  onActionPress?: (index: number) => void
  /** androidx `maxItemCount`: when it caps the row, at most `maxVisibleActions - 1` stay visible. */
  maxVisibleActions?: number
  scrollBehavior?: TopAppBarScrollBehavior
  scrollOffset?: number
  /** A custom second row under the 64dp chrome row; the bar adds its measured height. */
  secondRow?: JSX.Element
  secondRowHeight?: number
  onLayout?: (e: { bounds: Bounds }) => void
  /** "small" 64 (default), "medium" 112/136 or "large" 120/152 high. */
  size?: TopAppBarSize
  centerAligned?: boolean
  scrollValue?: import('nsh').AnimatedValue
  /** Collapse past expandedHeight − 64 once scrolled (medium/large with a scroll input only). */
  collapseOnScroll?: boolean
  class?: string
  style?: any
  testID?: string
}

/** androidx TopAppBarLayout measurements that are not token rows. */
const TITLE_HORIZONTAL_PADDING = 4
const TITLE_INSET = 12
const TITLE_BOTTOM_PADDING: Readonly<Record<'medium' | 'large', number>> = {
  medium: 24,
  large: 28,
}
const FLEXIBLE_TITLE_LINES = 2
/**
 * NOTE: `md.sys.state.focusIndicator` is null in the pinned theme, so the
 * hub's 3dp secondary ring / 2dp offset live here.
 */
const TOUCH_TARGET = 48
const FOCUS_RING_THICKNESS = 3
const FOCUS_RING_OFFSET = 2
/** The overflow indicator's width and an unmeasured action's estimate. */
const OVERFLOW_INDICATOR_WIDTH = TOUCH_TARGET
const ACTION_WIDTH_ESTIMATE = TOUCH_TARGET
/** No source publishes a scroll distance; the legacy 8dp threshold. */
const ELEVATE_THRESHOLD = 8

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
        // passes only `style`, and on the web that root is a transparent hit
        // host whose face is a child. A press never focuses it, so the ring
        // stays the keyboard's.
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

/** The more-options button and its menu in one anchored view. */
function OverflowActions(props: {
  testID?: string
  overflowOpen: Signal<boolean>
  list: TopAppBarActionItem[]
  count: number
  actionLabel: (action: TopAppBarActionItem, index: number) => string
  onActionPress?: (index: number) => void
  icon: JSX.Element
}) {
  let host: ViewRef | undefined
  return (
    <View
      ref={node => (host = node)}
      style={{ position: 'relative', flexDirection: 'row', alignItems: 'center' }}
    >
      <AppBarIconButton
        icon={props.icon}
        accessibilityLabel="More options"
        // The trigger reports whether its surface is open (menus/
        // accessibility.md §Screen reader support); the menu keeps its own.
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
              // A descriptor keeps its badge in the overflow row too.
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
 * The top app bar of a screen: title (and optional subtitle), leading
 * navigation icon and trailing actions, in the three Expressive sizes.
 */
export function TopAppBar(props: TopAppBarProps) {
  const tokens = useCompTokens<TopAppBarTokenContract>(
    TOP_APP_BAR_TOKEN_NAME,
    TOP_APP_BAR_TOKENS,
  )
  const md = useMaterialTheme()

  // ── The size token rows ─────────────────────────────────────────────
  const size = (): TopAppBarSize => props.size ?? 'small'

  const chromeIconSize = () => tokens.small.icon.size()

  const chromeHeight = () => tokens.small.container.height()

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

  const titleType = (s: TopAppBarSize) =>
    s === 'small'
      ? tokens.small.title.type()
      : s === 'medium'
        ? tokens.mediumFlexible.title.type()
        : tokens.largeFlexible.title.type()

  const subtitleType = (s: TopAppBarSize) =>
    s === 'small'
      ? tokens.small.subtitle.type()
      : s === 'medium'
        ? tokens.mediumFlexible.subtitle.type()
        : tokens.largeFlexible.subtitle.type()

  /** androidx measures from the baseline; nsh projects onto the line boxes, so clamp. */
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

  const elevated = signal(false)

  // ── Adaptive actions (androidx AppBarRow measure policy) ────────────
  // The bar's own width, the leading slot's and each action's real width,
  // captured through onLayout (the only geometry channel nsh exposes to a
  // component); the visible count then follows androidx's measure loop.
  const barWidth = signal(0)
  const leadingWidth = signal(0)
  const actionWidths = signal<number[]>([])
  const overflowOpen = signal(false)
  const titleWidth = signal(0)
  const titleStackHeight = signal(0)
  const secondRowHeight = signal(0)
  const heightOffset = signal(0)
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
  // Only set when a medium/large bar gets both `collapseOnScroll` and a scroll input.
  const collapsed = signal(false)

  // Scroll-linked background: the color pair is sampled at MOUNT — an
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

  /**
   * NOTE: `boxShadow` is outside the bindable set and `AnimatedValue` has no
   * change event, so this polls `getValue()` every `short2`.
   */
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
        // Reads of `props.*` here run after the first await, outside the
        // effect's tracking scope, so a prop change is picked up per tick.
        const collapsingSize
          = props.collapseOnScroll && (props.size === 'medium' || props.size === 'large')
            ? props.size
            : undefined
        if (collapsingSize) {
          const next
            = y >= expandedHeightOf(collapsingSize) - chromeHeight()
          if (next !== collapsed()) {
            // CSS cannot morph between the phases (height and title styles swap
            // in one commit), so configure the spring for the NEXT commit.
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
  // `scrollOffset` wins over a `scrollValue` poll when both are present.
  effect(() => {
    const offset = props.scrollOffset
    if (offset === undefined) {
      heightOffset.set(0)
      previousOffset = 0
      return
    }
    const delta = offset - previousOffset
    previousOffset = offset
    // Pinned/none leaves the height alone; enterAlways adds the delta, clamped
    // to the bar's limit (AppBar.kt ~3347-3352 / ~3417-3431).
    if ((props.scrollBehavior ?? 'none') !== 'enterAlways') {
      heightOffset.set(0)
      return
    }
    // eslint-disable-next-line ts/no-use-before-define -- body-scoped accessors read lazily
    const expanded = baseHeight() + secondRowExtra()
    // androidx limits the whole single-row bar but only the expanded section
    // of a two-row bar — the 64dp chrome row never leaves (AppBar.kt ~2915).
    const floor
      = props.secondRow === undefined && (props.size ?? 'small') !== 'small'
        ? -(expanded - chromeHeight())
        : -expanded
    heightOffset.update(v => Math.min(0, Math.max(floor, v - delta)))
  })

  // The same threshold rules as the poll above; enterAlways owns the height.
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

  const chromeSize = (): TopAppBarSize =>
    props.secondRow !== undefined
      ? 'small'
      : (props.size ?? 'small')

  const baseHeight = () => {
    if (collapsed())
      return chromeHeight()
    const token = expandedHeightOf(chromeSize())
    if (chromeSize() === 'small' || titleStackHeight() <= 0)
      return token
    return Math.max(token, chromeHeight() + titleStackHeight())
  }

  const secondRowExtra = () =>
    props.secondRow === undefined
      ? 0
      : (props.secondRowHeight ?? secondRowHeight())

  // androidx lays out `placeable.height + heightOffset` with a floor.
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

  const singleRowPhase = () =>
    chromeSize() === 'small' || collapsed() || heightOffset() < 0

  // ── The trailing actions region ─────────────────────────────────────
  // Unmeasured values fall back to the data's projected estimate.
  const actionList = () => props.actions ?? []

  /** Capped so the overflow indicator can still show when the title is wider than the bar. */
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

  /** An action's NAME (no badge text), shared by the visible row and the overflow menu. */
  const actionLabel = (action: TopAppBarActionItem, index: number) => {
    const named = isActionDescriptor(action)
      ? (action.accessibilityLabel
        ?? props.actionLabels?.[index]
        ?? iconName(action.icon)?.replace(/-/g, ' '))
      : (props.actionLabels?.[index]
        ?? iconName(action)?.replace(/-/g, ' '))
    return named ?? `Action ${index + 1}`
  }

  /** The action's ONE spoken name: its name, then the badge's text. */
  const actionSpokenName = (action: TopAppBarActionItem, index: number) => {
    const name = actionLabel(action, index)
    const badge = isActionDescriptor(action)
      ? (action.badgeLabel ?? '')
      : ''
    return badge === ''
      ? name
      : `${name}, ${badge}`
  }

  /** A name or descriptor renders the bar's own button; a badge's subtree is hidden from AT. */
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
          columnGap: tokens.iconButtonSpace(),
        }}
      >
        {list.slice(0, count).map((action, index) => {
          const slot = actionSlot(action, index)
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

  // Collapsed uses the SMALL set's styles; the expanded flexible phase uses
  // the size's own. Small/collapsed titles clamp to 1 line, flexible titles
  // wrap freely (hub: don't wrap small, don't truncate).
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

  // The title's own 4dp horizontal padding, plus the 12dp inset only when no
  // leading icon fills it (androidx TopAppBarTitleInset). The title centers
  // within the leading↔actions span — androidx centers across the full bar.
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

  // The two-row phase: the chrome row on top at the small height, the expanded
  // title stack bottom-arranged below with the fit-clamped padding.
  const twoRows = () => (
    <View style={{ flex: 1, flexDirection: 'column' }}>
      <View
        style={{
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
        barWidth.set(bounds.size.width)
        props.onLayout?.({ bounds })
      }}
      style={[
        {
          height: barHeight(),
          position: 'relative',
          // Scrolled state: `scrollValue` interpolates; a scalar
          // `scrollOffset` flips to the on-scroll fill with the elevation.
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
          // The elevation ROWS: level0 at rest, level2 on scroll (`null` = no shadow).
          boxShadow: elevated()
            ? (tokens.onScroll.container.elevation().boxShadow ?? 'none')
            : (tokens.container.elevation().boxShadow ?? 'none'),
          // corner.none resolves to 0 (the radius channel).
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
