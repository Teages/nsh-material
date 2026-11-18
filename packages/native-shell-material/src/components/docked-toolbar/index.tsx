/**
 * MD3 docked toolbar: a bottom bar of icon actions with an optional attached
 * FAB, a MoreVert overflow and a scroll exit behavior.
 *
 * References:
 * - .agents/skills/material-design/references/components/toolbars/
 *   {specs,guidelines,accessibility}.md
 * - .agents/skills/material-3/references/androidx-material3/AppBar.kt (FlexibleBottomAppBar, BottomAppBarDefaults)
 *
 * The run is a sequence of ITEM KINDS (./shared.ts): icon ACTIONS
 * (`DockedToolbarActionItem`, which overflow into the menu), custom SLOTS
 * (`DockedToolbarSlotItem`, any caller component —
 * guidelines.md:168 "These slots can be populated by buttons, icon buttons,
 * images, text fields, or any kind of custom component") and decorative
 * DIVIDERS (`DockedToolbarDividerItem` — §Docked "Dividers can be used to
 * organize large amounts of items"). Slots and dividers stay in the run; only
 * actions overflow, so nothing is silently dropped.
 *
 * DECISION (docked-only kinds): slot/divider/emphasis are docked additions;
 * `FloatingToolbar` keeps taking `FloatingToolbarItem`, so passing one of them
 * to the floating surface is a TYPE error rather than a silent drop. The
 * floating pill's measured overflow budget assumes uniform icon cells — its
 * slot contract would be a floating-toolbar row, not this one.
 *
 * Per-action emphasis and width pass the button family's values through
 * (`IconButton.variant` / `.width` — guidelines.md:178 "Use different icon
 * button color styles, such as filled, tonal, and standard" / "Use wide and
 * narrow icon buttons"); an item without them keeps the toolbar's own 48dp
 * standard cell, byte for byte.
 *
 * DENSITY follows the page's breakpoint rule (guidelines.md:269-271): compact
 * (`< 600dp`, the Material compact class) spaces the run EVENLY
 * (`justifyContent: space-between`, no between-gap), while medium and larger
 * keep the comfortable `md.comp.toolbar.docked.container.max-spacing` gap with
 * the caller's `arrangement`. `density: 'auto'` derives from `windowSize()`.
 *
 * Keyboard: the ACTIONS are ONE Tab stop (foundation/roving-focus, horizontal,
 * no wrap — the page's table says "Tab or Arrows | Navigate between
 * interactive elements" and says nothing about wrapping) — standard cells and
 * emphasized IconButtons alike, through IconButton's additive
 * `focusable`/`onFocus`/`onBlur` channels. The overflow trigger is the run's
 * last roving item; a custom slot's own control keeps its own stop (a slot is
 * not an action) and dividers never take focus.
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

/**
 * Single press feedback: Android draws the native ripple; other
 * platforms render the ported ./ripple ink (the floating-toolbar
 * precedent).
 */
const IS_ANDROID = platform.os === 'android'

export type DockedToolbarArrangement = 'start' | 'center' | 'end'
/**
 * The docked run's density. `"auto"` reads the Material window-size class from
 * `windowSize().width`; the page's rule (toolbars/guidelines.md:269-271):
 * compact breaks space elements EVENLY, medium and larger use a comfortable
 * padding between controls.
 */
export type DockedToolbarDensity = 'auto' | 'compact' | 'comfortable'

/**
 * Where the compact window-size class ends: the Material breakpoint table
 * (compact < 600dp, medium 600–839dp; foundations/layout/breakpoints).
 */
export const DOCKED_TOOLBAR_COMPACT_MAX_WIDTH = 600

/**
 * The resolved density: an explicit channel wins; `"auto"` (and an unmeasured
 * zero width) falls back to the comfortable layout rather than guessing a
 * class the window has not reported yet.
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
 * The between-control space of a resolved density. Comfortable uses the hub's
 * `md.comp.toolbar.docked.container.max-spacing` row (32dp); the page publishes
 * no compact gap because compact is DISTRIBUTED (space-between), so compact's
 * between-control space is 0 and the distribution is the spacing.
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
   * The run, in order: icon ACTIONS (the shared `FloatingToolbarItem` shape,
   * optionally with `emphasis`/`width`), custom SLOTS (`{ id, slot }`) and
   * decorative DIVIDERS (`{ id, divider: true }`). Only actions overflow into
   * the menu; slots and dividers stay in the run.
   */
  items: DockedToolbarItem[]
  /**
   * The run's density: `"auto"` (default) derives it from the window-size
   * class, compact spaces the run evenly, comfortable keeps the hub's
   * max-spacing gap with `arrangement`.
   */
  density?: DockedToolbarDensity
  /** The selected action's id (standard/vibrant selected button rows). */
  value?: string
  onChange?: (id: string) => void
  /**
   * Momentary action reporting (fires for enabled visible and overflow
   * actions).
   */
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
  /**
   * "menu" (default, the hub overflow treatment) moves trailing actions
   * that do not fit into a MoreVert menu; "none" always renders them.
   */
  overflow?: 'none' | 'menu'
  /**
   * `"exit-always"` hides the bar when `scrollOffset` grows (content
   * scrolling down) and re-enters it when the offset shrinks.
   */
  scrollBehavior?: DockedToolbarScrollBehavior
  /** The content scroll offset (points), wired from a Scroll's onScroll. */
  scrollOffset?: number
  /** Reports every visibility flip of exit-always (`true` = on screen). */
  onVisibilityChange?: (visible: boolean) => void
  /** Reports the resolved overflow state (same shape as FloatingToolbar). */
  onOverflowChange?: (state: FloatingToolbarOverflowState) => void
  /** Reports the real root frame (headless geometry evidence). */
  onLayout?: (e: { bounds: Bounds }) => void
  /** Reports each item's real frame (arrangement evidence). */
  onItemLayout?: (id: string, bounds: Bounds) => void
  /**
   * Reports the attached FAB slot's real frame (overflow/clipping
   * evidence; relative to the docked bar).
   */
  onFabLayout?: (bounds: Bounds) => void
  class?: string
  style?: any
  testID?: string
}

const ITEM_ICON_SIZE = 24
const ITEM_CELL = 48
/**
 * The height of a group divider's rule. The toolbars pages publish no divider
 * height (§Docked only says dividers organize large runs), so this is a HOUSE
 * value: half the 48dp action cell, which reads as a separator between 48dp
 * neighbours without matching either their height or the 64dp bar's edges.
 */
const DIVIDER_HEIGHT = 24
/**
 * The exit-always hide travel. androidx moves the bar with the scroll and
 * snaps it on BottomAppBarDefaults.snapAnimationSpec (FastSpatial); nsh hides
 * it on a scroll-direction change instead, by this distance on that spring.
 */
const EXIT_HIDE_DISTANCE = 64

/**
 * The flexbox main-axis resolver behind `arrangement` (exported for the
 * arrangement tests; the hub's three docked layouts map to the box ends).
 */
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
 * The pure capacity resolver behind the docked overflow menu. The FAB
 * slot is reserved like a visible child: `fabReserve` = the MEASURED FAB
 * slot width + its 8dp gap (56dp is only the pre-measurement fallback in
 * the renderer; the data's docked.fab houseProjection records both
 * numbers), so a bar with a wider caller-supplied FAB engages overflow
 * earlier than one with a 56dp FAB. All lengths are points; `available`
 * is the measured bar width.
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
 * The resolved colors of one docked action for a variant + state, read from
 * the shared component token tree (md.comp.toolbar.*). Same evidence boundary
 * as floatingToolbarColors: headless tests can only read TEXT spans, so the
 * fixture binds probe Texts to this resolver. Pure token reads: call it inside
 * JSX/computed when it must be reactive.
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
  // The `variant` prop selects one of the hub's two 33-row color
  // configurations; the shared resolver reads its per-state rows.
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
  /**
   * The docked between-item spacing after this cell (0 for the last
   * action when no overflow trigger follows).
   */
  trailingSpace: () => number
  onItemLayout?: (id: string, bounds: Bounds) => void
  /** Roving: whether this STANDARD cell is the run's single Tab stop. */
  tabStop?: () => boolean
  itemRef?: (node: ViewRef) => void
  itemOnFocus?: () => void
  itemOnBlur?: () => void
}) {
  const ripple = createRipple()
  /**
   * The cell's own component tokens (md.comp.toolbar.*), bound to the nearest
   * theme — a cell renders unregistered through its defaults.
   */
  const tokens = useCompTokens<ToolbarTokenContract>(TOOLBAR_TOKEN_NAME, TOOLBAR_TOKENS)
  const md = useMaterialTheme()
  // The live interaction drives the icon's per-state content row (the hub
  // prints hovered/focused/pressed icon colors; their defaults equal the
  // resting row, so only an override proves the row is read).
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
   * An emphasized action is the button family's own `IconButton` with the
   * caller's variant/width (the only source of the page's filled/tonal/wide
   * styles). It is a ROVING item like a standard cell: IconButton's additive
   * `focusable`/`onFocus`/`onBlur` channels carry the group's one Tab stop and
   * its focus wiring, so a mixed run stays one stop.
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
          // The roving group's single stop + its focus wiring (additive
          // IconButton channels; the button's own focus layers still run).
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
      // Spread, never `ref={props.itemRef}`: the compiler writes a ref value
      // that is neither a signal nor a function back into `props`, and a
      // props object (a spread/merge proxy) is read-only — the write throws.
      {...(props.itemRef === undefined
        ? {}
        : { ref: props.itemRef })}
      role="button"
      focusable={props.tabStop?.()}
      disabled={props.disabled()}
      accessibilityLabel={a11yLabel()}
      // A selectable toolbar item is a toggle button: `pressed` is the
      // button role's state (ARIA's aria-pressed; nsh accessibility.md
      // names "bold in a toolbar"). `selected` would be aria-selected,
      // which a button does not take; unselected items still need
      // pressed=false so the group reads as toggle buttons.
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
          // md.comp.toolbar.*.pressed.state-layer.color at ITS OWN opacity row.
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
        // md.comp.toolbar.<variant>.button/selected.button.container.color.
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
  /** The item cell: the overflow menu's overlay anchor. */
  let cell: ViewRef | undefined
  /** The trigger's own component tokens (md.comp.toolbar.*). */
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
        // Always a function: the compiler writes anything a ref is not (a
        // signal or a function) back into `props`, which is read-only.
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
              // The hidden action keeps the toolbar item's accessible name
              // (`accessibilityLabel` overrides `label`, shared item type).
              label={item().accessibilityLabel ?? item().label ?? item().id}
              icon={item().icon}
              selected={props.selected(item().id)}
              disabled={props.disabled(item().id)}
              testID={`${props.testID}-menu-${item().id}`}
              // Toolbar actions are at least 48dp. The menu row's own
              // minimum is shorter; the later style wins.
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
  /**
   * The bar's own component tokens (md.comp.toolbar.*), bound to the nearest
   * theme — an unregistered bar still renders its defaults.
   */
  const tokens = useCompTokens<ToolbarTokenContract>(TOOLBAR_TOKEN_NAME, TOOLBAR_TOKENS)
  const md = useMaterialTheme()
  const measuredWidth = signal(0)
  // The caller's `fab` is arbitrary JSX: measure its real slot width and
  // use it for the capacity. 56dp is only the first-layout fallback
  // (md.comp.toolbar.floating.fab.container.width); the wrapper is
  // flexShrink:0 so an oversized FAB
  // overflows the bar instead of silently compressing the measured slot.
  const fabSlotWidth = signal(0)
  const hidden = signal(false)
  const variant = () => props.variant ?? 'standard'
  const arrangement = () => props.arrangement ?? 'start'
  /**
   * A toolbar that reports a selected id (`value` and/or `onChange`) is a
   * toggle group: every action is a toggle button, and the overflow rows
   * are one choice of a group. Without either, the actions are momentary
   * buttons and the overflow rows are plain menu items.
   */
  const selectable = () => props.value !== undefined || props.onChange !== undefined
  /**
   * The run's ACTIONS (the only items that can overflow). Slots and dividers
   * stay in place — the menu carries actions, so nothing is silently dropped.
   */
  const actionItems = (): DockedToolbarActionItem[] => props.items.filter(isDockedToolbarActionItem)
  /** The resolved density and its between-control space (the page's rule). */
  const density = () => dockedToolbarResolvedDensity(props.density, windowSize().width)
  const betweenSpace = () => dockedToolbarBetweenSpace(density(), tokens.docked.container.maxSpacing())
  const availableWidth = () => measuredWidth()
  const capacity = () => {
    // md.comp.toolbar.docked.container.{leading,trailing,max}-spacing.
    const padding
      = tokens.docked.container.leadingSpace() + tokens.docked.container.trailingSpace()
    // The attached FAB occupies a real child slot at either end of the row:
    // reserve its MEASURED width + the hub's floating.fab.between-space gap.
    // Until the wrapper has laid out once, use the published 56dp FAB width
    // row as the fallback.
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
   * The run's rows in caller order. Only ACTIONS obey the capacity (their
   * action index is what overflows); a slot or divider always renders. The
   * roving index counts the visible ACTIONS — standard cells and emphasized
   * IconButtons alike; slots and dividers are never roving items.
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
      // Every ACTION is a roving item (standard cell or emphasized
      // IconButton): the run is ONE Tab stop and the arrows cross every
      // boundary — the page's "Tab or Arrows".
      out.push({
        kind: 'action',
        item,
        rovingIndex: rovingIndex++,
      })
    }
    return { rows: out, rovingCount: rovingIndex }
  }
  /**
   * The ACTIONS are ONE Tab stop (foundation/roving-focus): horizontal arrows,
   * no wrap (the page's table names Tab/Arrows and says nothing about
   * wrapping), disabled actions skipped, the overflow trigger last.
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
   * The main-axis alignment: compact spreads the run EVENLY (the page's
   * compact rule supersedes the arrangement ends — guidelines.md:269);
   * comfortable keeps the caller's `arrangement`.
   */
  const justify = () => (density() === 'compact'
    ? 'space-between'
    : dockedToolbarJustifyContent(arrangement()))

  // Exit-always: compare successive offsets; a growing offset (content
  // scrolling down) hides the bar, a shrinking one re-enters it.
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

  // Only the FAB wrapper reports here, and it exists only while `props.fab`
  // does: re-reading the JSX prop in a callback would build the element
  // outside the render pass, where no theme is in reach.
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
          // Decorative (divider/accessibility.md "Dividers are decorative
          // elements"): the wrapper keeps it out of the accessibility tree and
          // the roving group, and the family's divider rows draw the rule.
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
          // The caller's element as-is (guidelines §Flexibility & slots); its
          // own controls keep their own Tab stops, so the roving group never
          // claims it.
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
          // md.comp.toolbar.docked.container.height.
          height: tokens.docked.container.height(),
          paddingLeft: tokens.docked.container.leadingSpace(),
          paddingRight: tokens.docked.container.trailingSpace(),
          paddingTop: (tokens.docked.container.height() - ITEM_CELL) / 2,
          paddingBottom: (tokens.docked.container.height() - ITEM_CELL) / 2,
          flexDirection: 'row',
          alignItems: 'center',
          justifyContent: justify(),
          // Between-item spacing is a trailing margin on each action cell
          // (0 after the last action), so the FAB's own gap is exact and
          // each item's onLayout origin stays relative to the bar.
          // Color from the variant set; shape from the docked row
          // (corner.none). The standard/vibrant color rows also publish a
          // container shape of full, which is the floating pill.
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
          // Hiding/showing the dock slides it: spatial, so it lands at once
          // when the user asked for less motion.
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
