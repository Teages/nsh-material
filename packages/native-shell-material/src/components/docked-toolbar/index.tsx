/**
 * MD3 docked toolbar: a bottom bar of icon actions with an optional attached
 * FAB, a MoreVert overflow and a scroll exit behavior.
 *
 * References:
 * - .agents/skills/material-design/references/components/toolbars/
 *   {specs,guidelines,accessibility}.md
 * - .agents/skills/material-3/references/androidx-material3/AppBar.kt
 *   (FlexibleBottomAppBar, BottomAppBarDefaults)
 *
 * NOTE: the run also takes custom SLOTS and decorative DIVIDERS (./shared.ts);
 * only ACTIONS overflow, so a slot is never silently dropped. Compact spreads
 * the run evenly (guidelines.md:269) instead of using the `max-spacing` gap,
 * and the actions share ONE Tab stop while a slot's own control keeps its own
 * (the page names Tab/Arrows and says nothing about wrapping).
 */

import type { Bounds, JSX, ViewRef } from 'nsh'

import type { ComponentTokenTree } from '../../foundation/token/component-tokens'
import type {
  DockedToolbarActionItem,
  DockedToolbarDividerItem,
  DockedToolbarItem,
  DockedToolbarSlotItem,
  FloatingToolbarOverflowState,
} from './shared'
import type { ToolbarItemInteraction, ToolbarResolvedItemColors, ToolbarTokenContract } from './tokens'
import { effect, platform, signal, View, windowSize } from 'nsh'
import { Icon, iconData, iconName, isIconSource } from '../../foundation/icon'
import { noTransitionWhenReduced } from '../../foundation/motion'
import { createRipple } from '../../foundation/ripple'
import { rovingFocus } from '../../foundation/roving-focus'
import { springTransition } from '../../foundation/style'
import { useCompTokens } from '../../foundation/token/component-tokens'
import { useMaterialTheme } from '../../foundation/token/material-theme'
import { bezierFrom, cornerRadiusFrom, springFrom } from '../../foundation/token/read'
import { IconButton } from '../button'
import { Divider } from '../divider'
import { Menu, MenuItem } from '../menu'
import {
  isDockedToolbarActionItem,
  isDockedToolbarDividerItem,
  isDockedToolbarSlotItem,
} from './shared'
import {
  resolveToolbarItemColors,
  TOOLBAR_TOKEN_NAME,
  TOOLBAR_TOKENS,
  toolbarHoverInk,
} from './tokens'

export {
  isDockedToolbarActionItem,
  isDockedToolbarDividerItem,
  isDockedToolbarSlotItem,
} from './shared'
export type {
  DockedToolbarActionItem,
  DockedToolbarDividerItem,
  DockedToolbarItem,
  DockedToolbarSlotItem,
  FloatingToolbarIcon,
  FloatingToolbarItem,
  FloatingToolbarOverflowState,
  ToolbarActionEmphasis,
  ToolbarActionWidth,
} from './shared'
export * from './tokens'

/** Android draws the native ripple; other platforms render the ported ./ripple ink. */
const IS_ANDROID = platform.os === 'android'

export type DockedToolbarArrangement = 'start' | 'center' | 'end'
/** The docked run's density: `"auto"` (default) reads the Material window-size class. */
export type DockedToolbarDensity = 'auto' | 'compact' | 'comfortable'

/** Where the compact class ends: compact < 600dp, medium 600–839dp (foundations/layout/breakpoints). */
export const DOCKED_TOOLBAR_COMPACT_MAX_WIDTH = 600

/**
 * An explicit density wins; `"auto"` falls back to comfortable on an unmeasured
 * zero width rather than guessing a class the window has not reported yet.
 */
export function dockedToolbarResolvedDensity(
  density: DockedToolbarDensity | undefined,
  windowWidth: number,
): 'compact' | 'comfortable' {
  if (density === 'compact' || density === 'comfortable')
    return density
  return windowWidth > 0 && windowWidth < DOCKED_TOOLBAR_COMPACT_MAX_WIDTH
    ? 'compact'
    : 'comfortable'
}

/**
 * Comfortable uses the hub's `docked.container.max-spacing` row (32dp); compact
 * publishes no gap because compact is DISTRIBUTED (space-between is the spacing).
 */
export function dockedToolbarBetweenSpace(
  density: 'compact' | 'comfortable',
  maxSpacing: number,
): number {
  return density === 'compact'
    ? 0
    : maxSpacing
}
export type DockedToolbarVariant = 'standard' | 'vibrant'
export type DockedToolbarScrollBehavior = 'fixed' | 'exit-always'

export interface DockedToolbarProps {
  /**
   * The run in order: icon ACTIONS (optionally with `emphasis`/`width`), custom
   * SLOTS (`{ id, slot }`) and decorative DIVIDERS (`{ id, divider: true }`).
   */
  items: DockedToolbarItem[]
  /** The run's density: `"auto"` (default) derives it from the window-size class. */
  density?: DockedToolbarDensity
  /** The selected action's id (standard/vibrant selected button rows). */
  value?: string
  onChange?: (id: string) => void
  /** Momentary action reporting (enabled visible and overflow actions). */
  onItemPress?: (id: string) => void
  disabledIds?: string[]
  /** Leading / centered / trailing group (default "start"). */
  arrangement?: DockedToolbarArrangement
  /** Standard (default) or vibrant color configuration. */
  variant?: DockedToolbarVariant
  /** An optional FAB placed inside the bar (guidelines § Toolbars & FABs). */
  fab?: JSX.Element
  /** Which end the attached FAB sits at (default "end"). */
  fabPosition?: 'start' | 'end'
  /** "menu" (default) moves actions that do not fit into a MoreVert menu; "none" always renders them. */
  overflow?: 'none' | 'menu'
  /** `"exit-always"` hides the bar on a growing `scrollOffset`, re-enters on a shrinking one. */
  scrollBehavior?: DockedToolbarScrollBehavior
  /** The content scroll offset (points), wired from a Scroll's onScroll. */
  scrollOffset?: number
  /** Reports every visibility flip of exit-always (`true` = on screen). */
  onVisibilityChange?: (visible: boolean) => void
  /** Reports the resolved overflow state (same shape as FloatingToolbar). */
  onOverflowChange?: (state: FloatingToolbarOverflowState) => void
  /** Reports the real root frame. */
  onLayout?: (e: { bounds: Bounds }) => void
  /** Reports each item's real frame. */
  onItemLayout?: (id: string, bounds: Bounds) => void
  /** Reports the attached FAB slot's real frame, relative to the bar. */
  onFabLayout?: (bounds: Bounds) => void
  class?: string
  style?: any
  testID?: string
}

const ITEM_ICON_SIZE = 24
const ITEM_CELL = 48
/**
 * The divider rule's height: the toolbars pages publish none, so this HOUSE value
 * is half the 48dp action cell.
 */
const DIVIDER_HEIGHT = 24
/**
 * androidx moves the bar with the scroll and snaps it on
 * BottomAppBarDefaults.snapAnimationSpec (FastSpatial); nsh hides it on a
 * scroll-direction change instead, by this distance on that spring.
 */
const EXIT_HIDE_DISTANCE = 64

/** The flexbox main-axis resolver behind `arrangement`. */
export function dockedToolbarJustifyContent(
  arrangement: DockedToolbarArrangement,
): 'flex-start' | 'center' | 'flex-end' {
  if (arrangement === 'center')
    return 'center'
  if (arrangement === 'end')
    return 'flex-end'
  return 'flex-start'
}

/**
 * The pure capacity resolver behind the docked overflow menu. `fabReserve` is the
 * MEASURED FAB slot width + its 8dp gap, reserved like a visible child, so a wide
 * caller FAB engages overflow earlier than a 56dp one. All lengths are points.
 */
export function dockedToolbarOverflowCapacity(input: {
  count: number
  available: number
  itemMain: number
  overflowMain: number
  betweenSpace: number
  padding: number
  fabReserve: number
}): number {
  const count = Math.max(0, input.count)
  if (input.available <= 0)
    return count
  const natural
    = input.padding
      + input.fabReserve
      + count * input.itemMain
      + Math.max(0, count - 1) * input.betweenSpace
  if (natural <= input.available)
    return count
  const fitted = Math.floor(
    (input.available
      - input.padding
      - input.overflowMain
      - input.fabReserve)
    / (input.itemMain + input.betweenSpace),
  )
  return Math.max(0, Math.min(count - 1, fitted))
}

/**
 * One docked action's colors for a variant + state, read from the shared token
 * tree (pure reads: call it inside JSX/computed when it must be reactive).
 */
export function dockedToolbarColors(
  state: {
    variant?: DockedToolbarVariant
    selected?: boolean
    disabled?: boolean
    interaction?: ToolbarItemInteraction
  },
  tokens: ComponentTokenTree<ToolbarTokenContract>,
): ToolbarResolvedItemColors {
  const set = tokens[state.variant ?? 'standard']
  return resolveToolbarItemColors(set, state)
}

/** One row of the docked run, after capacity/kind resolution. */
type RunRow
  = | { kind: 'action', item: DockedToolbarActionItem, rovingIndex: number }
    | { kind: 'slot', item: DockedToolbarSlotItem }
    | { kind: 'divider', item: DockedToolbarDividerItem }

function DockedItem(props: {
  item: () => DockedToolbarActionItem
  variant: () => DockedToolbarVariant
  selected: () => boolean
  /** Selection mode: the item is one of the toolbar's toggle buttons. */
  selectable: () => boolean
  disabled: () => boolean
  testID: () => string
  onPress: (id: string) => void
  /** Docked between-item spacing after this cell (0 after the last action). */
  trailingSpace: () => number
  onItemLayout?: (id: string, bounds: Bounds) => void
  /** Roving: whether this STANDARD cell is the run's single Tab stop. */
  tabStop?: () => boolean
  itemRef?: (node: ViewRef) => void
  itemOnFocus?: () => void
  itemOnBlur?: () => void
}) {
  const ripple = createRipple()
  const tokens = useCompTokens<ToolbarTokenContract>(TOOLBAR_TOKEN_NAME, TOOLBAR_TOKENS)
  const md = useMaterialTheme()
  const hovered = signal(false)
  const focused = signal(false)
  const pressed = signal(false)
  const interaction = (): ToolbarItemInteraction =>
    pressed()
      ? 'pressed'
      : focused()
        ? 'focused'
        : hovered()
          ? 'hovered'
          : 'rest'
  const colors = () =>
    dockedToolbarColors(
      {
        variant: props.variant(),
        selected: props.selected(),
        disabled: props.disabled(),
        interaction: interaction(),
      },
      tokens,
    )
  const a11yLabel = () =>
    props.item().accessibilityLabel
    ?? props.item().label
    ?? iconName(props.item().icon)?.replace(/-/g, ' ')
    ?? 'action'
  /**
   * An emphasized action is the button family's own `IconButton` with the caller's
   * variant/width; it stays a roving item through IconButton's additive focus channels.
   */
  const emphasized = () =>
    props.item().emphasis !== undefined || props.item().width !== undefined

  if (emphasized()) {
    return (
      <View
        style={{
          marginRight: props.trailingSpace(),
          flexShrink: 0,
        }}
        onLayout={({ bounds }) => props.onItemLayout?.(props.item().id, bounds)}
      >
        <IconButton
          variant={props.item().emphasis ?? 'standard'}
          width={props.item().width ?? 'default'}
          icon={props.item().icon}
          accessibilityLabel={a11yLabel()}
          {...(props.selectable()
            ? {
                selected: props.selected(),
              }
            : {})}
          disabled={props.disabled()}
          focusable={props.tabStop?.()}
          {...(props.itemRef === undefined
            ? {}
            : { ref: props.itemRef })}
          {...(props.itemOnFocus === undefined
            ? {}
            : { onFocus: props.itemOnFocus })}
          {...(props.itemOnBlur === undefined
            ? {}
            : { onBlur: props.itemOnBlur })}
          onPress={() => {
            if (props.disabled())
              return
            props.onPress(props.item().id)
          }}
          testID={props.testID()}
        />
      </View>
    )
  }

  return (
    <View
      // Spread, never `ref={props.itemRef}`: the compiler writes a ref value that is
      // neither a signal nor a function back into `props`, which is read-only — the write throws.
      {...(props.itemRef === undefined
        ? {}
        : { ref: props.itemRef })}
      role="button"
      focusable={props.tabStop?.()}
      disabled={props.disabled()}
      accessibilityLabel={a11yLabel()}
      // A selectable item is a toggle button: `pressed` is the button role's state
      // (aria-pressed; `selected` would be aria-selected, which a button does not take).
      accessibilityState={props.selectable()
        ? {
            pressed: props.selected(),
          }
        : undefined}
      testID={props.testID()}
      onPress={() => {
        if (props.disabled())
          return
        props.onPress(props.item().id)
      }}
      onTouchStart={(e) => {
        if (!props.disabled())
          ripple.touchProps.onTouchStart(e)
      }}
      onMouseEnter={() => {
        if (!props.disabled())
          hovered.set(true)
      }}
      onMouseLeave={() => {
        hovered.set(false)
      }}
      onFocus={() => {
        if (!props.disabled())
          focused.set(true)
        props.itemOnFocus?.()
      }}
      onBlur={() => {
        focused.set(false)
        props.itemOnBlur?.()
      }}
      onPressDown={(e) => {
        if (props.disabled())
          return
        pressed.set(true)
        ripple.touchProps.onPressDown(e)
      }}
      onPressUp={() => {
        pressed.set(false)
        ripple.touchProps.onPressUp()
      }}
      onLayout={({ bounds }) => {
        ripple.touchProps.onLayout({ bounds })
        props.onItemLayout?.(props.item().id, bounds)
      }}
      android={{
        ripple: {
          color: colors().ripple,
          foreground: true,
        },
      }}
      style={{
        width: ITEM_CELL,
        height: ITEM_CELL,
        minWidth: ITEM_CELL,
        marginRight: props.trailingSpace(),
        minHeight: ITEM_CELL,
        alignItems: 'center',
        justifyContent: 'center',
        position: 'relative',
        backgroundColor: colors().container,
        borderRadius: cornerRadiusFrom(md, 'full', ITEM_CELL),
        overflow: 'hidden',
      }}
      focusStyle={{ backgroundColor: colors().focusBackground }}
    >
      {hovered() && !pressed()
        ? (
            <View
              style={{
                pointerEvents: 'none',
                position: 'absolute',
                top: 0,
                right: 0,
                bottom: 0,
                left: 0,
                backgroundColor: toolbarHoverInk(tokens[props.variant()], props.selected()),
              }}
            />
          )
        : null}
      {IS_ANDROID
        ? null
        : ripple.ink(colors().stateLayer)}
      {isIconSource(props.item().icon)
        ? (
            <Icon
              name={iconName(props.item().icon)}
              icon={iconData(props.item().icon)}
              size={ITEM_ICON_SIZE}
              color={colors().content}
            />
          )
        : props.disabled()
          ? (
              <View style={{
                opacity: tokens.standard.disabled.icon.opacity(),
              }}
              >
                {props.item().icon as JSX.Element}
              </View>
            )
          : (
              (props.item().icon as JSX.Element)
            )}
    </View>
  )
}

function DockedOverflowTrigger(props: {
  hiddenItems: () => DockedToolbarActionItem[]
  variant: () => DockedToolbarVariant
  selected: (id: string) => boolean | undefined
  disabled: (id: string) => boolean
  onPress: (id: string) => void
  testID: string
  /** Roving: the trigger is the run's LAST item, right after the actions. */
  tabStop: () => boolean
  triggerRef: (node: ViewRef) => void
  triggerOnFocus: () => void
  triggerOnBlur: () => void
}) {
  const open = signal(false)
  const ripple = createRipple()
  const hovered = signal(false)
  let cell: ViewRef | undefined
  const tokens = useCompTokens<ToolbarTokenContract>(TOOLBAR_TOKEN_NAME, TOOLBAR_TOKENS)
  const colors = () => dockedToolbarColors({
    variant: props.variant(),
  }, tokens)
  return (
    <View
      testID={props.testID}
      ref={node => (cell = node)}
      style={{ position: 'relative', width: ITEM_CELL, height: ITEM_CELL }}
    >
      <View
        ref={node => props.triggerRef(node)}
        role="button"
        focusable={props.tabStop()}
        accessibilityLabel="More actions"
        accessibilityState={{
          expanded: open(),
        }}
        onMouseEnter={() => hovered.set(true)}
        onMouseLeave={() => hovered.set(false)}
        onFocus={props.triggerOnFocus}
        onBlur={props.triggerOnBlur}
        testID={`${props.testID}-button`}
        onPress={() => open.set(!open())}
        onTouchStart={ripple.touchProps.onTouchStart}
        onPressDown={ripple.touchProps.onPressDown}
        onPressUp={ripple.touchProps.onPressUp}
        onLayout={ripple.touchProps.onLayout}
        android={{
          ripple: {
            color: colors().ripple,
            foreground: true,
          },
        }}
        style={{
          width: ITEM_CELL,
          height: ITEM_CELL,
          alignItems: 'center',
          justifyContent: 'center',
          position: 'relative',
          backgroundColor: colors().container,
          borderRadius: ITEM_CELL / 2,
          overflow: 'hidden',
        }}
        focusStyle={{ backgroundColor: colors().focusBackground }}
      >
        {hovered()
          ? (
              <View
                style={{
                  pointerEvents: 'none',
                  position: 'absolute',
                  top: 0,
                  right: 0,
                  bottom: 0,
                  left: 0,
                  backgroundColor: toolbarHoverInk(tokens[props.variant()], false),
                }}
              />
            )
          : null}
        {IS_ANDROID
          ? null
          : ripple.ink(colors().stateLayer)}
        <Icon name="more-vert" size={ITEM_ICON_SIZE} color={colors().content} />
      </View>
      <Menu
        anchor={cell}
        open={open()}
        onDismiss={() => open.set(false)}
        align="top"
        testID={`${props.testID}-menu`}
      >
        <Each of={props.hiddenItems()} key={item => item.id}>
          {item => (
            <MenuItem
              // The hidden action keeps its accessible name (`accessibilityLabel` over `label`).
              label={item().accessibilityLabel ?? item().label ?? item().id}
              icon={item().icon}
              selected={props.selected(item().id)}
              disabled={props.disabled(item().id)}
              testID={`${props.testID}-menu-${item().id}`}
              // Toolbar actions are at least 48dp; the menu row's own minimum is shorter.
              style={{ minHeight: ITEM_CELL }}
              onPress={() => {
                props.onPress(item().id)
                open.set(false)
              }}
            />
          )}
        </Each>
      </Menu>
    </View>
  )
}

/** The docked toolbar: a full-width 64dp bar for global page actions. */
export function DockedToolbar(props: DockedToolbarProps) {
  const tokens = useCompTokens<ToolbarTokenContract>(TOOLBAR_TOKEN_NAME, TOOLBAR_TOKENS)
  const md = useMaterialTheme()
  const measuredWidth = signal(0)
  // The FAB is arbitrary JSX, so its real slot width feeds the capacity (56dp is
  // only the first-layout fallback); the wrapper is flexShrink:0 so a wide FAB
  // overflows the bar instead of compressing the slot.
  const fabSlotWidth = signal(0)
  const hidden = signal(false)
  const variant = () => props.variant ?? 'standard'
  const arrangement = () => props.arrangement ?? 'start'
  /**
   * A toolbar reporting a selected id (`value` and/or `onChange`) is a toggle group;
   * without either, actions are momentary buttons and overflow rows are plain menu items.
   */
  const selectable = () => props.value !== undefined || props.onChange !== undefined
  const actionItems = (): DockedToolbarActionItem[] => props.items.filter(isDockedToolbarActionItem)
  const density = () => dockedToolbarResolvedDensity(props.density, windowSize().width)
  const betweenSpace = () => dockedToolbarBetweenSpace(density(), tokens.docked.container.maxSpacing())
  const availableWidth = () => measuredWidth()
  const capacity = () => {
    const padding
      = tokens.docked.container.leadingSpace() + tokens.docked.container.trailingSpace()
    // The FAB occupies a real child slot: reserve its MEASURED width + the
    // between-space gap, falling back to the published 56dp row before first layout.
    const measuredFab = fabSlotWidth()
    const fabReserve
      = props.fab != null
        ? (measuredFab > 0
            ? measuredFab
            : tokens.floating.fab.container.width())
          + tokens.floating.fab.betweenSpace()
        : 0
    return dockedToolbarOverflowCapacity({
      count: actionItems().length,
      available: availableWidth(),
      itemMain: ITEM_CELL,
      overflowMain: ITEM_CELL,
      betweenSpace: betweenSpace(),
      padding,
      fabReserve,
    })
  }
  const visibleCount = () => (props.overflow === 'none'
    ? actionItems().length
    : capacity())
  const hiddenActions = () => actionItems().slice(visibleCount())
  const overflowing = () => props.overflow !== 'none' && hiddenActions().length > 0
  /**
   * The run's rows in caller order. Only ACTIONS obey the capacity; a slot or
   * divider always renders. The roving index counts the visible ACTIONS only.
   */
  const rows = () => {
    const visible = visibleCount()
    const out: RunRow[] = []
    let actionIndex = 0
    let rovingIndex = 0
    for (const item of props.items) {
      if (isDockedToolbarDividerItem(item)) {
        out.push({ kind: 'divider', item })
        continue
      }
      if (isDockedToolbarSlotItem(item)) {
        out.push({ kind: 'slot', item })
        continue
      }
      const index = actionIndex++
      if (index >= visible)
        continue
      out.push({
        kind: 'action',
        item,
        rovingIndex: rovingIndex++,
      })
    }
    return { rows: out, rovingCount: rovingIndex }
  }
  /**
   * The ACTIONS are ONE Tab stop (foundation/roving-focus): horizontal arrows, no
   * wrap, disabled actions skipped, the overflow trigger last.
   */
  const roving = rovingFocus({
    count: () => rows().rovingCount + (overflowing()
      ? 1
      : 0),
    orientation: 'horizontal',
    wrap: false,
    disabled: (index) => {
      const member = rows().rows.find(row => row.kind === 'action' && row.rovingIndex === index)
      if (member === undefined || member.kind !== 'action')
        return false
      return props.disabledIds?.includes(member.item.id) ?? false
    },
  })
  /**
   * Compact spreads the run EVENLY (guidelines.md:269 supersedes the arrangement
   * ends); comfortable keeps the caller's `arrangement`.
   */
  const justify = () => (density() === 'compact'
    ? 'space-between'
    : dockedToolbarJustifyContent(arrangement()))

  // A growing offset (content scrolling down) hides the bar, a shrinking one re-enters.
  let prevOffset = props.scrollOffset ?? 0
  effect(() => {
    const behavior = props.scrollBehavior ?? 'fixed'
    const offset = props.scrollOffset ?? 0
    if (behavior !== 'exit-always') {
      prevOffset = offset
      if (hidden()) {
        hidden.set(false)
        props.onVisibilityChange?.(true)
      }
      return
    }
    const delta = offset - prevOffset
    prevOffset = offset
    if (Math.abs(delta) < 0.5)
      return
    if (delta > 0 && offset > 0) {
      if (!hidden()) {
        hidden.set(true)
        props.onVisibilityChange?.(false)
      }
    }
    else if (delta < 0) {
      if (hidden()) {
        hidden.set(false)
        props.onVisibilityChange?.(true)
      }
    }
  })

  let prevReport = ''
  effect(() => {
    const visible = visibleCount()
    const hiddenCount = actionItems().length - visible
    const key = `${props.fab != null
      ? 'fab'
      : 'nofab'}:${visible}:${hiddenCount}`
    if (key === prevReport)
      return
    prevReport = key
    props.onOverflowChange?.({
      visible,
      hidden: hiddenCount,
      overflow: hiddenCount > 0,
    })
  })

  const press = (id: string) => {
    props.onItemPress?.(id)
    props.onChange?.(id)
  }

  // Only the FAB wrapper reports here: re-reading the JSX prop in a callback would
  // build the element outside the render pass, where no theme is in reach.
  const handleFabLayout = ({ bounds }: { bounds: Bounds }) => {
    fabSlotWidth.set(bounds.size.width)
    props.onFabLayout?.(bounds)
  }

  /** The trailing space after one visible row (0 after the run's last row). */
  const rowTrailingSpace = (index: number, count: number) => {
    const last = index === count - 1 && !overflowing()
    return last
      ? 0
      : betweenSpace()
  }
  const runRows = (rowsData: RunRow[]) => (
    <Each of={rowsData} key={row => row.item.id}>
      {(row, index) => {
        const data = row()
        if (data.kind === 'divider') {
          // Decorative (divider/accessibility.md): the wrapper keeps it out of the
          // accessibility tree and the roving group.
          return (
            <View
              testID={props.testID
                ? `${props.testID}-${data.item.id}`
                : undefined}
              focusable={false}
              accessibilityElementsHidden
              importantForAccessibility="no-hide-descendants"
              style={{
                height: ITEM_CELL,
                alignItems: 'center',
                justifyContent: 'center',
                marginRight: rowTrailingSpace(index(), rowsData.length),
              }}
            >
              <Divider
                orientation="vertical"
                style={{ height: DIVIDER_HEIGHT }}
              />
            </View>
          )
        }
        if (data.kind === 'slot') {
          // The caller's element as-is (guidelines §Flexibility & slots); its own
          // controls keep their own Tab stops, so the roving group never claims it.
          return (
            <View
              testID={props.testID
                ? `${props.testID}-${data.item.id}`
                : undefined}
              style={{
                flexShrink: 0,
                justifyContent: 'center',
                marginRight: rowTrailingSpace(index(), rowsData.length),
              }}
            >
              {data.item.slot}
            </View>
          )
        }
        const rovingIndex = data.rovingIndex
        return (
          <DockedItem
            item={() => data.item}
            variant={variant}
            selected={() => props.value === data.item.id}
            selectable={selectable}
            disabled={() => props.disabledIds?.includes(data.item.id) ?? false}
            testID={() => (props.testID
              ? `${props.testID}-${data.item.id}`
              : data.item.id)}
            onPress={press}
            trailingSpace={() => rowTrailingSpace(index(), rowsData.length)}
            onItemLayout={props.onItemLayout}
            tabStop={() => rovingIndex >= 0 && roving.isStop(rovingIndex)}
            itemRef={rovingIndex >= 0
              ? roving.itemProps(rovingIndex).ref
              : undefined}
            itemOnFocus={rovingIndex >= 0
              ? roving.itemProps(rovingIndex).onFocus
              : undefined}
            itemOnBlur={rovingIndex >= 0
              ? roving.itemProps(rovingIndex).onBlur
              : undefined}
          />
        )
      }}
    </Each>
  )

  return (
    <View
      role="toolbar"
      accessibilityLabel="Docked toolbar"
      testID={props.testID}
      class={props.class}
      onLayout={({ bounds }) => {
        measuredWidth.set(bounds.size.width)
        props.onLayout?.({ bounds })
      }}
      style={[
        {
          width: '100%',
          height: tokens.docked.container.height(),
          paddingLeft: tokens.docked.container.leadingSpace(),
          paddingRight: tokens.docked.container.trailingSpace(),
          paddingTop: (tokens.docked.container.height() - ITEM_CELL) / 2,
          paddingBottom: (tokens.docked.container.height() - ITEM_CELL) / 2,
          flexDirection: 'row',
          alignItems: 'center',
          justifyContent: justify(),
          // Spacing is a trailing margin on each cell (0 after the last), so the
          // FAB's gap is exact and each onLayout origin stays bar-relative.
          backgroundColor: tokens[variant()].container.color(),
          borderRadius: cornerRadiusFrom(
            md,
            tokens.docked.container.shape(),
            tokens.docked.container.height(),
          ),
          transform: [
            {
              translateY: hidden()
                ? EXIT_HIDE_DISTANCE
                : 0,
            },
          ],
          transitionProperty: 'transform',
          ...springTransition(springFrom(md, 'fastSpatial'), bezierFrom(md, 'standard')),
          ...noTransitionWhenReduced(),
        },
        props.style,
      ]}
    >
      <If when={props.fabPosition === 'start' && props.fab != null}>
        <View
          style={{
            marginRight: tokens.floating.fab.betweenSpace(),
            flexShrink: 0,
          }}
          onLayout={handleFabLayout}
        >
          {props.fab}
        </View>
      </If>
      {runRows(rows().rows)}
      {overflowing()
        ? (
            <DockedOverflowTrigger
              hiddenItems={hiddenActions}
              variant={variant}
              selected={id => selectable()
                ? props.value === id
                : undefined}
              disabled={id => props.disabledIds?.includes(id) ?? false}
              onPress={press}
              testID={`${props.testID ?? 'docked-toolbar'}-overflow`}
              tabStop={() => roving.isStop(rows().rovingCount)}
              triggerRef={roving.itemProps(rows().rovingCount).ref}
              triggerOnFocus={roving.itemProps(rows().rovingCount).onFocus}
              triggerOnBlur={roving.itemProps(rows().rovingCount).onBlur}
            />
          )
        : null}
      <If when={props.fabPosition !== 'start' && props.fab != null}>
        <View
          style={{
            marginLeft: tokens.floating.fab.betweenSpace(),
            flexShrink: 0,
          }}
          onLayout={handleFabLayout}
        >
          {props.fab}
        </View>
      </If>
    </View>
  )
}
