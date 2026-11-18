/**
 * MD3 Expressive floating toolbar: a contextual action pill whose item labels
 * appear while the caller-controlled `expanded` is on.
 *
 * References:
 * - .agents/skills/material-design/references/components/toolbars/
 *   {overview,specs,guidelines,accessibility}.md
 * - .agents/skills/material-3/references/androidx-material3/FloatingToolbar.kt
 * - .agents/skills/material-3/references/androidx-material3/tokens/FloatingToolbarTokens.kt
 *
 * NOTE: an action is named in both expansion states (`accessibilityLabel` >
 * label > humanized icon); the overflow trigger reports
 * `accessibilityState.expanded` because nsh has no hasPopup channel.
 */
import type { Bounds, JSX, ViewRef } from 'nsh'
import type { ComponentTokenTree } from '../../foundation/token/component-tokens'
import type { BaseTheme } from '../../foundation/token/material-theme'

import type {
  FloatingToolbarIcon,
  FloatingToolbarItem,
  FloatingToolbarOverflowState,
} from '../docked-toolbar/shared'
import type { ToolbarItemInteraction, ToolbarResolvedItemColors, ToolbarTokenContract } from './tokens'
import { effect, LayoutAnimation, platform, screenReaderEnabled, Scroll, signal, Text, View } from 'nsh'
import { Icon, iconData, iconName, isIconSource } from '../../foundation/icon'
import { layoutAnimationAllowed } from '../../foundation/motion'
import { createRipple } from '../../foundation/ripple'
import { rovingFocus } from '../../foundation/roving-focus'
import { springLayout, springTransition } from '../../foundation/style'
import { useCompTokens } from '../../foundation/token/component-tokens'
import { useMaterialTheme } from '../../foundation/token/material-theme'
import { bezierFrom, cornerRadiusFrom, springFrom } from '../../foundation/token/read'
import { Menu, MenuItem } from '../menu'
import {
  resolveToolbarItemColors,
  TOOLBAR_TOKEN_NAME,
  TOOLBAR_TOKENS,
  toolbarHoverInk,
} from './tokens'

export type {
  FloatingToolbarIcon,
  FloatingToolbarItem,
  FloatingToolbarOverflowState,
} from '../docked-toolbar/shared'
export * from './tokens'

export interface FloatingToolbarProps {
  /** The actions, in order. */
  items: FloatingToolbarItem[]
  /** CONTROLLED: whether the item labels are revealed (false = icons-only pill); never rewritten. */
  expanded: boolean
  /** A caller FAB beside the pill (guidelines §Floating toolbar with FAB), in both expansion states. */
  fab?: JSX.Element
  /** Which side of the pill the FAB sits on (androidx default: end). */
  fabPosition?: 'start' | 'end'
  /** A caller slot BEFORE the item run (androidx `leadingContent`); reveals with the expansion. */
  leading?: JSX.Element
  /** A caller slot AFTER the item run (androidx `trailingContent`); same reveal/budget rules. */
  trailing?: JSX.Element
  /** Caller CONTENT beside the item run (androidx's `content` row); always visible. */
  content?: JSX.Element
  /** The colour configuration: `"standard"` (default, low emphasis) or `"vibrant"`. */
  variant?: 'standard' | 'vibrant'
  /** guidelines §Behavior: `"fixed"` (default), `"exit-always"` or `"collapse"`; suspended under a screen reader. */
  scrollBehavior?: 'fixed' | 'exit-always' | 'collapse'
  /** The item that survives `scrollBehavior="collapse"`; missing or unmatched ids stay fixed. */
  collapseAction?: string
  /** The content scroll offset (points), wired from a Scroll's onScroll. */
  scrollOffset?: number
  /** Reports every exit-always visibility flip (`true` = on screen). */
  onVisibilityChange?: (visible: boolean) => void
  /** The selected item's id; when given, that item draws the selected pill in both states. */
  value?: string
  /** Called with a pressed item's id (single-select reporting). */
  onChange?: (id: string) => void
  /** Also called with every enabled item press (momentary actions). */
  onItemPress?: (id: string) => void
  /** "horizontal" (default) or "vertical" (VerticalFloatingToolbar). */
  direction?: 'horizontal' | 'vertical'
  /** Ids that ignore presses and draw the disabled content tokens. */
  disabledIds?: string[]
  /** Extra classes, merged after the component's own (layout only). */
  class?: string
  /** Extra style, merged over the component's own. */
  style?: any
  /** Test id of the toolbar; each item gets `<testID>-<id>`. */
  testID?: string
  /** How actions that do not fit behave (default `"none"`, the hugging pill): `"menu"` or `"scroll"`. */
  overflow?: 'none' | 'menu' | 'scroll'
  /**
   * The available main-axis run in points (width horizontal / height vertical);
   * omitted, the toolbar measures its own frame with `onLayout`.
   */
  maxSize?: number
  /** Reports the real toolbar frame. */
  onLayout?: (e: { bounds: Bounds }) => void
  /** Reports the resolved overflow state whenever the capacity, count or mode changes. */
  onOverflowChange?: (state: FloatingToolbarOverflowState) => void
}

/** The pure capacity resolver behind `overflow: "menu"`: how many actions fit. */
export function floatingToolbarOverflowCapacity(input: {
  count: number
  available: number
  itemMain: number
  overflowMain: number
  betweenSpace: number
  padding: number
  /** Measured main-axis run of the caller slots and the FAB; it shrinks the item capacity. */
  reserved?: number
}): number {
  const count = Math.max(0, input.count)
  const reserved = Math.max(0, input.reserved ?? 0)
  if (input.available <= 0)
    return count
  // Each segment after the first costs one between-space.
  const slots = reserved > 0
    ? 1
    : 0
  const natural
    = count * input.itemMain
      + Math.max(0, count - 1) * input.betweenSpace
      + (count > 0
        ? input.betweenSpace * slots
        : 0)
      + reserved
      + 2 * input.padding
  if (natural <= input.available)
    return count
  const fitted = Math.floor(
    (input.available - 2 * input.padding - input.overflowMain - reserved)
    / (input.itemMain + input.betweenSpace),
  )
  return Math.max(0, Math.min(count - 1, fitted))
}

/** androidx FloatingToolbarDefaults.ContentPadding: 8 on all four sides. */
const CONTENT_PADDING = 8
/** 24dp icons in 48dp cells (androidx ContentPadding kdoc). */
const ITEM_ICON_SIZE = 24
const ITEM_CELL = 48
/** Expanded labeled metrics: hub-silent, 8dp side padding + 8dp icon-label gap. */
const EXPANDED_PADDING = 8
const EXPANDED_ICON_LABEL_SPACE = 8
/** Vertical expanded: the label sits under the icon at the container's gap. */
const EXPANDED_STACK_SPACE = 4

/** The expand morph's spring: androidx FloatingToolbarDefaults.animationSpec() = FastSpatial. */
const MORPH_SPRING_TOKEN = 'fastSpatial'

/**
 * The morph's frame spring: AnimatedValue cannot bind width/height, and no
 * create/delete opacity — a fading label would stay readable over the incoming one.
 */
function expandLayoutSpring(md: BaseTheme): import('nsh').LayoutAnimationConfig {
  const { duration, springDamping } = springLayout(springFrom(md, MORPH_SPRING_TOKEN))
  return {
    duration,
    update: { type: 'spring', springDamping },
  }
}

/** How far a centered `cell` icon must sit from a full-round bar's end before the cap cuts it. */
export function floatingToolbarScrollEndInset(cross: number, cell: number): number {
  const radius = cross / 2
  const half = cell / 2
  if (half <= 0 || radius <= 0)
    return 0
  if (half >= radius)
    return Math.ceil(radius)
  return Math.ceil(radius - Math.sqrt(radius * radius - half * half))
}

/**
 * The exit-always hide travel: androidx moves the toolbar with the scroll, nsh
 * slides it by this HOUSE distance (the docked sibling's 64dp).
 */
const EXIT_HIDE_DISTANCE = 64

/** Android draws the native ripple; other platforms render the ink. */
const IS_ANDROID = platform.os === 'android'

export type FloatingToolbarVariant = 'standard' | 'vibrant'

/**
 * One item's colors for a selection/disabled state. `tokens` is REQUIRED so the
 * resolver never binds a tree itself; pure, so call it inside JSX/computed.
 */
export function floatingToolbarColors(
  state: {
    selected?: boolean
    disabled?: boolean
    /** The live interaction whose content rows paint (default `rest`). */
    interaction?: ToolbarItemInteraction
    variant?: FloatingToolbarVariant
  },
  tokens: ComponentTokenTree<ToolbarTokenContract>,
): ToolbarResolvedItemColors {
  return resolveToolbarItemColors(tokens[state.variant ?? 'standard'], state)
}

/**
 * The screen-reader forced-expansion rule (androidx FloatingToolbar.kt's touch
 * exploration): the caller's `expanded` OR a running screen reader, never rewritten.
 */
export function floatingToolbarEffectiveExpanded(input: {
  expanded: boolean
  screenReader: boolean
}): boolean {
  return input.expanded || input.screenReader
}

/** An icon slot: a name becomes a sized, colored Icon; an element fades when disabled. */
function renderIconSlot(
  spec: FloatingToolbarIcon,
  size: number,
  color: string,
  disabled: boolean,
  disabledOpacity: number,
): JSX.Element {
  const icon
    = isIconSource(spec)
      ? <Icon name={iconName(spec)} icon={iconData(spec)} size={size} color={color} />
      : spec
  return disabled
    ? <View style={{ opacity: disabledOpacity }}>{icon}</View>
    : icon
}

/** One action row; module-level so the visible and scroll-mode rows share it. */
function FloatingToolbarRow(props: {
  item: () => FloatingToolbarItem
  horiz: () => boolean
  expanded: () => boolean
  variant: () => FloatingToolbarVariant
  selected: () => boolean
  /** The toolbar owns a selection: the item reports aria-pressed. */
  selectable: () => boolean
  disabled: () => boolean
  testID: () => string
  onPress: (id: string) => void
  /** Arrow-key target; every enabled item stays its own Tab stop. */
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
  const label = () => props.item().label
  const a11yLabel = () =>
    props.item().accessibilityLabel
    ?? props.item().label
    ?? iconName(props.item().icon)?.replace(/-/g, ' ')
    ?? 'action'
  const colors = () =>
    floatingToolbarColors(
      {
        selected: props.selected(),
        disabled: props.disabled(),
        interaction: interaction(),
        variant: props.variant(),
      },
      tokens,
    )
  const showLabel = () => props.expanded() && label() != null

  return (
    <View
      {...(props.itemRef === undefined
        ? {}
        : { ref: props.itemRef })}
      role="button"
      disabled={props.disabled()}
      accessibilityLabel={a11yLabel()}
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
      onLayout={ripple.touchProps.onLayout}
      android={{
        ripple: {
          color: colors().ripple,
          foreground: true,
        },
      }}
      style={[
        {
          // The 48dp cell is pinned on the cross axis; the label grows the main one.
          height: props.horiz()
            ? ITEM_CELL
            : undefined,
          width: props.horiz()
            ? undefined
            : ITEM_CELL,
          minHeight: ITEM_CELL,
          minWidth: ITEM_CELL,
          paddingLeft: props.horiz() && showLabel()
            ? EXPANDED_PADDING
            : 0,
          paddingRight: props.horiz() && showLabel()
            ? EXPANDED_PADDING
            : 0,
          columnGap: props.horiz() && showLabel()
            ? EXPANDED_ICON_LABEL_SPACE
            : 0,
          rowGap: !props.horiz() && showLabel()
            ? EXPANDED_STACK_SPACE
            : 0,
          flexDirection: props.horiz()
            ? 'row'
            : 'column',
          alignItems: 'center',
          justifyContent: 'center',
          position: 'relative',
          backgroundColor: colors().container,
          // corner-full cell: floating toolbars avoid square icon buttons.
          borderRadius: ITEM_CELL / 2,
          transitionProperty: 'backgroundColor',
          ...springTransition(springFrom(md, MORPH_SPRING_TOKEN), bezierFrom(md, 'standard')),
          overflow: 'hidden',
        },
      ]}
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
      {renderIconSlot(
        props.item().icon,
        ITEM_ICON_SIZE,
        colors().content,
        props.disabled(),
        tokens.standard.disabled.icon.opacity(),
      )}
      {showLabel()
        ? (
            <Text
              style={[
                tokens.item.labelText.type(),
                {
                  color: colors().label,
                  textAlign: props.horiz()
                    ? undefined
                    : 'center',
                },
              ]}
            >
              {label() as string}
            </Text>
          )
        : null}
    </View>
  )
}

/** The trailing overflow trigger: a 48dp MoreVert pill opening the actions that do not fit. */
function FloatingToolbarOverflowTrigger(props: {
  horiz: () => boolean
  variant: () => FloatingToolbarVariant
  hiddenItems: () => FloatingToolbarItem[]
  selected: (id: string) => boolean
  disabled: (id: string) => boolean
  onPress: (id: string) => void
  testID: string
  /** Arrow-key target; the trigger stays its own Tab stop. */
  triggerRef: (node: ViewRef) => void
  triggerOnFocus: () => void
  triggerOnBlur: () => void
}) {
  const open = signal(false)
  const ripple = createRipple()
  const hovered = signal(false)
  let cell: ViewRef | undefined
  const tokens = useCompTokens<ToolbarTokenContract>(TOOLBAR_TOKEN_NAME, TOOLBAR_TOKENS)
  const colors = () => floatingToolbarColors({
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
        accessibilityLabel="More actions"
        accessibilityState={{
          expanded: open(),
        }}
        testID={`${props.testID}-button`}
        onPress={() => open.set(!open())}
        onMouseEnter={() => hovered.set(true)}
        onMouseLeave={() => hovered.set(false)}
        onFocus={props.triggerOnFocus}
        onBlur={props.triggerOnBlur}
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
              label={item().label ?? item().id}
              icon={item().icon}
              selected={props.selected(item().id)}
              disabled={props.disabled(item().id)}
              testID={`${props.testID}-menu-${item().id}`}
              // Toolbar actions are at least 48dp; the later style wins.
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

/** A contextual action pill that collapses and expands. */
export function FloatingToolbar(props: FloatingToolbarProps) {
  const horiz = () => props.direction !== 'vertical'
  const mode = () => props.overflow ?? 'none'
  const variant = (): FloatingToolbarVariant => props.variant ?? 'standard'
  const effectiveExpanded = () =>
    floatingToolbarEffectiveExpanded({
      expanded: props.expanded,
      screenReader: screenReaderEnabled(),
    })
  const tokens = useCompTokens<ToolbarTokenContract>(TOOLBAR_TOKEN_NAME, TOOLBAR_TOKENS)
  const md = useMaterialTheme()
  // Without `maxSize` the overflow input is the measured frame; a host that pins
  // it keeps the budget stable while rows hide.
  const measuredMain = signal(0)
  const availableMain = () => props.maxSize ?? measuredMain()
  /** Caller slots' and the FAB's measured main-axis sizes, reserved in the overflow budget. */
  const leadingMain = signal(0)
  const trailingMain = signal(0)
  const contentMain = signal(0)
  const fabMain = signal(0)
  const reservedMain = () =>
    leadingMain() + trailingMain() + contentMain() + fabMain()

  // Announce the frame change in an effect: nsh flushes ops after a turn's JS and
  // a layout-animation command leads its batch, so the commit the caller's signal
  // write produces animates.
  let prevExpanded = false
  let seededExpanded = false
  effect(() => {
    const expanded = effectiveExpanded()
    if (!seededExpanded) {
      // Seed from the mount state: mounting never animates.
      seededExpanded = true
      prevExpanded = expanded
      return
    }
    if (expanded === prevExpanded)
      return
    prevExpanded = expanded
    if (layoutAnimationAllowed())
      LayoutAnimation.configureNext(expandLayoutSpring(md))
  })

  const capacity = () =>
    floatingToolbarOverflowCapacity({
      count: props.items.length,
      available: availableMain(),
      itemMain: ITEM_CELL,
      overflowMain: ITEM_CELL,
      betweenSpace: tokens.floating.container.betweenSpace(),
      // androidx's symmetric ContentPadding (the hub publishes only the
      // leading/trailing rows).
      padding: CONTENT_PADDING,
      reserved: reservedMain(),
    })
  const visibleCount = () => (mode() === 'menu'
    ? capacity()
    : props.items.length)
  const visibleItems = () => props.items.slice(0, visibleCount())
  const hiddenItems = () => props.items.slice(visibleCount())
  const overflowing = () => mode() === 'menu' && hiddenItems().length > 0

  // Keyed on the counts so a re-layout with the same fit does not re-fire.
  let prevReport = ''
  effect(() => {
    const visible = visibleCount()
    const hidden = props.items.length - visible
    const key = `${mode()}:${visible}:${hidden}`
    if (key === prevReport)
      return
    prevReport = key
    props.onOverflowChange?.({ visible, hidden, overflow: mode() === 'menu' && hidden > 0 })
  })

  const crossSize = () =>
    horiz()
      ? tokens.floating.horizontal.container.height()
      : tokens.floating.vertical.container.width()
  const containerRadius = () => cornerRadiusFrom(md, tokens.floating.container.shape(), crossSize())

  /**
   * Exit-always visibility (guidelines §Behavior "animate offscreen"): a growing
   * offset hides the toolbar, a shrinking one re-enters. Suspended under a screen
   * reader — a disappearing control breaks touch exploration.
   */
  const hidden = signal(false)
  let prevOffset = props.scrollOffset ?? 0
  effect(() => {
    const behavior = props.scrollBehavior ?? 'fixed'
    const screenReader = screenReaderEnabled()
    const offset = props.scrollOffset ?? 0
    if (behavior !== 'exit-always' || screenReader) {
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

  /** Collapse keeps only `collapseAction`; a missing or unmatched id leaves the toolbar fixed. */
  const collapsed = signal(false)
  const collapseItem = () =>
    props.collapseAction === undefined
      ? undefined
      : props.items.find(item => item.id === props.collapseAction)
  const collapseActive = () => collapsed() && collapseItem() !== undefined
  let prevCollapseOffset = props.scrollOffset ?? 0
  effect(() => {
    const behavior = props.scrollBehavior ?? 'fixed'
    const offset = props.scrollOffset ?? 0
    const valid = collapseItem() !== undefined
    if (behavior !== 'collapse' || screenReaderEnabled() || !valid) {
      prevCollapseOffset = offset
      if (collapsed())
        collapsed.set(false)
      return
    }
    const delta = offset - prevCollapseOffset
    prevCollapseOffset = offset
    if (Math.abs(delta) < 0.5)
      return
    if (delta > 0 && offset > 0) {
      if (!collapsed())
        collapsed.set(true)
    }
    else if (delta < 0) {
      if (collapsed())
        collapsed.set(false)
    }
  })

  let prevCollapsed = false
  let seededCollapsed = false
  effect(() => {
    const active = collapseActive()
    if (!seededCollapsed) {
      seededCollapsed = true
      prevCollapsed = active
      return
    }
    if (active === prevCollapsed)
      return
    prevCollapsed = active
    if (layoutAnimationAllowed())
      LayoutAnimation.configureNext(expandLayoutSpring(md))
  })

  /**
   * The actions in the run. Collapse keeps the survivor in THIS list (same Each,
   * same key) so the leaving actions unmount instead of a copy fading in beside them.
   */
  const shownItems = () => {
    if (collapseActive()) {
      const survivor = collapseItem()
      return survivor === undefined
        ? []
        : [survivor]
    }
    return mode() === 'menu'
      ? visibleItems()
      : props.items
  }
  /**
   * Arrows move between the actions (accessibility.md "Tab or Arrows"), but every
   * enabled item stays its own Tab stop, so this is not the roving single-stop.
   */
  const roving = rovingFocus({
    count: () => shownItems().length + ((!collapseActive() && overflowing())
      ? 1
      : 0),
    orientation: horiz()
      ? 'horizontal'
      : 'vertical',
    wrap: false,
    disabled: (index) => {
      const item = shownItems()[index]
      if (item === undefined)
        return false
      return props.disabledIds?.includes(item.id) ?? false
    },
  })
  /** Scroll mode only: keep a peeking icon out of the capsule's end cap. */
  const mainEndPad = (base: number) =>
    mode() === 'scroll' && !collapseActive()
      ? Math.max(base, floatingToolbarScrollEndInset(crossSize(), ITEM_CELL))
      : base

  const itemRow = (item: () => FloatingToolbarItem, index: number) => (
    <FloatingToolbarRow
      item={item}
      horiz={horiz}
      expanded={() => effectiveExpanded() || collapseActive()}
      variant={variant}
      selected={() => collapseActive()
        ? item().id === props.collapseAction
        : props.value === item().id}
      selectable={() => props.value !== undefined}
      disabled={() => props.disabledIds?.includes(item().id) ?? false}
      testID={() => (props.testID
        ? `${props.testID}-${item().id}`
        : item().id)}
      onPress={(id) => {
        props.onItemPress?.(id)
        props.onChange?.(id)
      }}
      itemRef={roving.itemProps(index).ref}
      itemOnFocus={roving.itemProps(index).onFocus}
      itemOnBlur={roving.itemProps(index).onBlur}
    />
  )

  const rows = (items: () => FloatingToolbarItem[]) => (
    <Each of={items()} key={item => item.id}>
      {(item, index) => itemRow(item, index())}
    </Each>
  )

  const slotSegment = (
    element: JSX.Element | undefined,
    testID: string,
    measure: (main: number) => void,
  ) => {
    if (element === undefined)
      return null
    return (
      <View
        testID={props.testID
          ? `${props.testID}-${testID}`
          : undefined}
        onLayout={({ bounds }) => measure(horiz()
          ? bounds.size.width
          : bounds.size.height)}
        style={{
          flexShrink: 0,
          justifyContent: 'center',
          alignItems: 'center',
        }}
      >
        {element}
      </View>
    )
  }

  /**
   * The pill's segments in androidx's order: `leadingContent`, the run (with the
   * caller's `content`), `trailingContent`; only `content` is always visible.
   */
  const segments = (items: () => FloatingToolbarItem[]) => (
    <>
      {effectiveExpanded() && !collapseActive()
        ? slotSegment(props.leading, 'leading', main => leadingMain.set(main))
        : null}
      {rows(items)}
      {!collapseActive()
        ? slotSegment(props.content, 'content', main => contentMain.set(main))
        : null}
      {effectiveExpanded() && !collapseActive()
        ? slotSegment(props.trailing, 'trailing', main => trailingMain.set(main))
        : null}
    </>
  )

  /**
   * The paired FAB, a sibling of the pill at `floating.fab.betweenSpace` in both
   * expansion states; the element sizes itself (androidx constrains the slot).
   */
  const fabSegment = () => {
    if (props.fab === undefined)
      return null
    return (
      <View
        testID={props.testID
          ? `${props.testID}-fab`
          : undefined}
        onLayout={({ bounds }) => fabMain.set(
          (horiz()
            ? bounds.size.width
            : bounds.size.height)
          // The gap is part of the FAB's reserved room (androidx's ToolbarToFabGap).
          + tokens.floating.fab.betweenSpace(),
        )}
        style={{
          flexShrink: 0,
          alignItems: 'center',
          justifyContent: 'center',
        }}
      >
        {props.fab}
      </View>
    )
  }

  return (
    // The FAB is a SIBLING of the `role="toolbar"` element (a separate
    // high-priority action, not a toolbar item); the hide travels the whole group.
    <View
      testID={props.testID
        ? `${props.testID}-group`
        : undefined}
      style={{
        flexDirection: horiz()
          ? 'row'
          : 'column',
        alignItems: 'center',
        alignSelf: 'flex-start',
        gap: props.fab === undefined
          ? 0
          : tokens.floating.fab.betweenSpace(),
        transform: [
          {
            translateX: hidden() && !horiz()
              ? EXIT_HIDE_DISTANCE
              : 0,
            translateY: hidden() && horiz()
              ? EXIT_HIDE_DISTANCE
              : 0,
          },
        ],
        transitionProperty: 'transform',
      }}
    >
      {props.fab !== undefined && props.fabPosition !== 'end'
        ? fabSegment()
        : null}
      <View
        role="toolbar"
        accessibilityLabel="Toolbar"
        testID={props.testID}
        class={props.class}
        onLayout={({ bounds }) => {
          measuredMain.set(horiz()
            ? bounds.size.width
            : bounds.size.height)
          props.onLayout?.({ bounds })
        }}
        style={[
          {
            height: horiz()
              ? crossSize()
              : undefined,
            width: horiz()
              ? undefined
              : crossSize(),
            // Overflow/scroll modes cap the main axis at the host's run (or 100%
            // of the parent when no `maxSize` is given).
            maxWidth: horiz()
              ? mode() === 'none'
                ? undefined
                : props.maxSize ?? '100%'
              : undefined,
            maxHeight: !horiz()
              ? mode() === 'none'
                ? undefined
                : props.maxSize ?? '100%'
              : undefined,
            // container.leading/trailing-space + androidx's ContentPadding; scroll
            // mode lengthens the main-axis ends so a peeking icon clears the cap.
            paddingTop: horiz()
              ? CONTENT_PADDING
              : mainEndPad(CONTENT_PADDING),
            paddingBottom: horiz()
              ? CONTENT_PADDING
              : mainEndPad(CONTENT_PADDING),
            paddingLeft: horiz()
              ? mainEndPad(tokens.floating.container.leadingSpace())
              : tokens.floating.container.leadingSpace(),
            paddingRight: horiz()
              ? mainEndPad(tokens.floating.container.trailingSpace())
              : tokens.floating.container.trailingSpace(),
            gap: tokens.floating.container.betweenSpace(),
            flexDirection: horiz()
              ? 'row'
              : 'column',
            // Hug the items (guidelines Resizing/Floating) — never stretch to the parent.
            alignSelf: 'flex-start',
            alignItems: 'flex-start',
            backgroundColor: tokens[variant()].container.color(),
            borderRadius: containerRadius(),
            // Clips the morph to the pill so a growing label cannot paint across its neighbour.
            overflow: 'hidden',
            // floating.container.elevation through nsh's boxShadow channel (the hub's level3).
            boxShadow: tokens.floating.container.elevation().boxShadow ?? undefined,
            // Read HERE, in the JSX expression: a body-level const would freeze the
            // mount theme's spring for the whole instance.
            ...springTransition(springFrom(md, MORPH_SPRING_TOKEN), bezierFrom(md, 'standard')),
            transform: [
              {
                translateX: hidden() && !horiz()
                  ? EXIT_HIDE_DISTANCE
                  : 0,
                translateY: hidden() && horiz()
                  ? EXIT_HIDE_DISTANCE
                  : 0,
              },
            ],
            transitionProperty: 'transform',
          },
          props.style,
        ]}
      >
        {mode() === 'scroll' && !collapseActive()
          ? (
              <Scroll
                horizontal={horiz()}
                scrollbar={false}
                testID={props.testID
                  ? `${props.testID}-scroller`
                  : undefined}
                style={{
                  flexShrink: 1,
                  maxWidth: horiz()
                    ? '100%'
                    : undefined,
                  maxHeight: horiz()
                    ? undefined
                    : '100%',
                  minWidth: 0,
                  minHeight: 0,
                }}
              >
                <View
                  style={{
                    flexDirection: horiz()
                      ? 'row'
                      : 'column',
                    gap: tokens.floating.container.betweenSpace(),
                    alignItems: 'flex-start',
                  }}
                >
                  {segments(() => props.items)}
                </View>
              </Scroll>
            )
          : segments(shownItems)}
        {!collapseActive() && overflowing()
          ? (
              <FloatingToolbarOverflowTrigger
                horiz={horiz}
                variant={variant}
                hiddenItems={hiddenItems}
                selected={id => props.value === id}
                disabled={id => props.disabledIds?.includes(id) ?? false}
                onPress={(id) => {
                  props.onItemPress?.(id)
                  props.onChange?.(id)
                }}
                testID={`${props.testID ?? 'toolbar'}-overflow`}
                triggerRef={roving.itemProps(shownItems().length).ref}
                triggerOnFocus={roving.itemProps(shownItems().length).onFocus}
                triggerOnBlur={roving.itemProps(shownItems().length).onBlur}
              />
            )
          : null}
      </View>
      {props.fab !== undefined && props.fabPosition !== 'end'
        ? null
        : fabSegment()}
    </View>
  )
}
