/**
 * MD3 docked toolbar: a bottom bar of icon actions with an optional attached
 * FAB, a MoreVert overflow and a scroll exit behavior.
 *
 * References:
 * - .agents/skills/material-design/references/components/toolbars/
 *   {specs,guidelines,accessibility}.md
 * - .agents/skills/material-3/references/androidx-material3/AppBar.kt (FlexibleBottomAppBar, BottomAppBarDefaults)
 *
 * UNIMPLEMENTED(component): arbitrary toolbar slots (text buttons, text
 * fields, images, custom elements) — .agents/skills/material-design/references/
 * components/toolbars/guidelines.md "These slots can be populated by buttons,
 * icon buttons, images, text fields, or any kind of custom component." The
 * items API is icon actions plus the FAB slot.
 * UNIMPLEMENTED(variant): per-action icon-button emphasis (filled/tonal/wide/
 * narrow) — .../toolbars/guidelines.md "Use different icon button color
 * styles, such as filled, tonal, and standard" / "Use wide and narrow icon
 * buttons". Every action is the 48dp standard cell.
 * UNIMPLEMENTED(layout): compact even distribution and medium spacious
 * arrangement — .../toolbars/guidelines.md "In compact breakpoints, elements
 * in the toolbar should be evenly spaced. In medium breakpoints and larger,
 * adjust the padding between controls to create a comfortable layout."
 * `arrangement` maps start/center/end only, with a fixed 32dp gap.
 * UNIMPLEMENTED(component): group dividers — .../toolbars/guidelines.md
 * "Dividers can be used to organize large amounts of items." No divider slot.
 * UNIMPLEMENTED(behavior): arrow-key navigation between actions —
 * .../toolbars/accessibility.md keyboard table "Tab or Arrows | Navigate
 * between interactive elements". Tab reaches the actions; no arrow keymap.
 */

import type { Bounds, JSX, ViewRef } from 'nsh'

import type { ComponentTokenTree } from '../../foundation/token/component-tokens'
import type { FloatingToolbarItem, FloatingToolbarOverflowState } from './shared'
import type { ToolbarItemInteraction, ToolbarResolvedItemColors, ToolbarTokenContract } from './tokens'
import { effect, platform, signal, View } from 'nsh'
import { Icon, iconData, iconName, isIconSource } from '../../foundation/icon'
import { noTransitionWhenReduced } from '../../foundation/motion'
import { createRipple } from '../../foundation/ripple'
import { springTransition } from '../../foundation/style'
import { useCompTokens } from '../../foundation/token/component-tokens'
import { useMaterialTheme } from '../../foundation/token/material-theme'
import { bezierFrom, cornerRadiusFrom, springFrom } from '../../foundation/token/read'
import { Menu, MenuItem } from '../menu'
import {
  resolveToolbarItemColors,
  TOOLBAR_TOKEN_NAME,
  TOOLBAR_TOKENS,

} from './tokens'

export type {
  FloatingToolbarIcon,
  FloatingToolbarItem,
  FloatingToolbarOverflowState,
} from './shared'
export * from './tokens'

/**
 * Single press feedback: Android draws the native ripple; other
 * platforms render the ported ./ripple ink (the floating-toolbar
 * precedent).
 */
const IS_ANDROID = platform.os === 'android'

export type DockedToolbarArrangement = 'start' | 'center' | 'end'
export type DockedToolbarVariant = 'standard' | 'vibrant'
export type DockedToolbarScrollBehavior = 'fixed' | 'exit-always'

export interface DockedToolbarProps {
  /** The actions, in order (same item shape as FloatingToolbar). */
  items: FloatingToolbarItem[]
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

function DockedItem(props: {
  item: () => FloatingToolbarItem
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

  return (
    <View
      role="button"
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
      }}
      onBlur={() => focused.set(false)}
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
        // md.comp.toolbar.<variant>.button/selected.button.container.color.
        backgroundColor: colors().container,
        borderRadius: cornerRadiusFrom(md, 'full', ITEM_CELL),
        overflow: 'hidden',
      }}
      hoverStyle={{ backgroundColor: colors().hoverBackground }}
      focusStyle={{ backgroundColor: colors().focusBackground }}
    >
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
  hiddenItems: () => FloatingToolbarItem[]
  variant: () => DockedToolbarVariant
  selected: (id: string) => boolean | undefined
  disabled: (id: string) => boolean
  onPress: (id: string) => void
  testID: string
}) {
  const open = signal(false)
  const ripple = createRipple()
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
        role="button"
        accessibilityLabel="More actions"
        accessibilityState={{
          expanded: open(),
        }}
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
          backgroundColor: colors().container,
          borderRadius: ITEM_CELL / 2,
          overflow: 'hidden',
        }}
        hoverStyle={{ backgroundColor: colors().hoverBackground }}
        focusStyle={{ backgroundColor: colors().focusBackground }}
      >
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
      count: props.items.length,
      available: availableWidth(),
      itemMain: ITEM_CELL,
      overflowMain: ITEM_CELL,
      betweenSpace: tokens.docked.container.maxSpacing(),
      padding,
      fabReserve,
    })
  }
  const visibleCount = () => (props.overflow === 'none'
    ? props.items.length
    : capacity())
  const visibleItems = () => props.items.slice(0, visibleCount())
  const hiddenItems = () => props.items.slice(visibleCount())
  const overflowing = () => props.overflow !== 'none' && hiddenItems().length > 0
  const justify = () => dockedToolbarJustifyContent(arrangement())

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
    const hiddenCount = props.items.length - visible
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

  const rows = (items: () => FloatingToolbarItem[]) => (
    <Each of={items()} key={item => item.id}>
      {(item, index) => (
        <DockedItem
          item={item}
          variant={variant}
          selected={() => props.value === item().id}
          selectable={selectable}
          disabled={() => props.disabledIds?.includes(item().id) ?? false}
          testID={() => (props.testID
            ? `${props.testID}-${item().id}`
            : item().id)}
          onPress={press}
          trailingSpace={() =>
            overflowing() || index() < visibleCount() - 1
              ? tokens.docked.container.maxSpacing()
              : 0}
          onItemLayout={props.onItemLayout}
        />
      )}
    </Each>
  )

  return (
    <View
      role="toolbar"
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
          // md.comp.toolbar.<variant>.container.{color,shape}.
          backgroundColor: tokens[variant()].container.color(),
          borderRadius: cornerRadiusFrom(
            md,
            tokens[variant()].container.shape(),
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
      {rows(visibleItems)}
      {overflowing()
        ? (
            <DockedOverflowTrigger
              hiddenItems={hiddenItems}
              variant={variant}
              selected={id => selectable()
                ? props.value === id
                : undefined}
              disabled={id => props.disabledIds?.includes(id) ?? false}
              onPress={press}
              testID={`${props.testID ?? 'docked-toolbar'}-overflow`}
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
