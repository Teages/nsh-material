/**
 * MD3 Expressive floating toolbar: a contextual action pill that reveals its
 * items' labels when the caller-controlled `expanded` flips, with an optional
 * trailing overflow menu or an opt-in scroll mode.
 *
 * References:
 * - .agents/skills/material-design/references/components/toolbars/
 *   {overview,specs,guidelines,accessibility}.md
 * - .agents/skills/material-3/references/androidx-material3/FloatingToolbar.kt
 * - .agents/skills/material-3/references/androidx-material3/tokens/FloatingToolbarTokens.kt
 *
 * The family's five additions (all additive):
 * - a paired FAB SLOT (`fab` + `fabPosition`, guidelines §Floating toolbar
 *   with FAB: "A FAB can be placed next to a floating toolbar to present one
 *   high-priority action alongside a unified set of toolbar actions",
 *   androidx `HorizontalFloatingToolbar(floatingActionButton, kind =
 *   FloatingToolbarHorizontalFabPosition)`) at the published
 *   `floating.fab.betweenSpace` gap, present in BOTH states;
 * - caller SLOTS (`leading`/`trailing`/`content`, overview "Can display a
 *   wide variety of control types" / §Anatomy "These slots can be populated by
 *   buttons, icon buttons, images, text fields, or any kind of custom
 *   component", androidx `leadingContent`/`trailingContent`/`content`);
 *   leading/trailing reveal with the expansion (androidx wraps them in
 *   `AnimatedVisibility(visible = expandedState)`) and the measured slots are
 *   subtracted from the overflow budget, so nothing is silently clipped;
 * - SCREEN-READER forced expansion (androidx FloatingToolbar.kt "will stay
 *   expanded to maintain the toolbar visibility for users with touch
 *   exploration services enabled (e.g., TalkBack)"): the effective expansion is
 *   `expanded || screenReaderEnabled()`, and the scroll behaviour is suspended
 *   while a reader runs (androidx passes `scrollBehavior = null` then);
 * - the SCROLL behaviours `fixed` / `exit-always` / `collapse` (guidelines
 *   §Behavior: floating toolbars "can remain on the screen, animate offscreen,
 *   or collapse into a single, high-emphasis action on scroll"). androidx ships
 *   only `FloatingToolbarDefaults.exitAlwaysScrollBehavior`; the collapse
 *   survivor is therefore caller data (`collapseAction`), never an invented
 *   center/first rule. Without a matching id it is a fixed no-op;
 * - the VIBRANT colour configuration (`variant: 'standard' | 'vibrant'`, the
 *   hub's two 33-row sets; guidelines §Color "There are two color
 *   configurations").
 *
 * a11y: the root is a named role="toolbar" container — one of nsh's
 * container roles, so the actions stay reachable — and every action keeps its
 * name in both expansion states (`accessibilityLabel` > label > humanized
 * icon) plus its selected/disabled state. The trailing "More actions" trigger
 * opens the audited Menu and declares `accessibilityState.expanded` (nsh has
 * no hasPopup channel). Placement is the CALLER's: this component hugs its
 * content; keep the pill fully visible (guidelines §Position & orientation:
 * "Horizontal toolbars should have a minimum 16dp margin from the edge of the
 * window." / "Vertical toolbars should have a minimum 24dp margin.") and
 * don't let it cover the content it acts on (the compact-vertical caution).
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
  /**
   * CONTROLLED: whether the items' labels are revealed (false = the
   * icons-only pill). The caller still owns this state — a screen reader only
   * FORCES the effective expansion on top of it (`floatingToolbarEffectiveExpanded`),
   * the prop's value is never rewritten.
   */
  expanded: boolean
  /**
   * A caller FAB beside the pill (guidelines §Floating toolbar with FAB; androidx
   * `HorizontalFloatingToolbar(floatingActionButton)`): rendered in BOTH
   * expansion states at the published `floating.fab.betweenSpace` gap. The
   * element is the caller's — typically the library's `Fab` — and owns its
   * own size/look (androidx constrains the slot's size and shrinks it while
   * expanded; here the element sizes itself, a documented house choice).
   */
  fab?: JSX.Element
  /** Which side of the pill the FAB sits on (androidx default: end). */
  fabPosition?: 'start' | 'end'
  /**
   * A caller slot BEFORE the item run inside the pill (androidx
   * `leadingContent`). Like androidx's `AnimatedVisibility(visible =
   * expandedState)`, it reveals with the expansion (and is always visible
   * while a screen reader forces the expansion). Its measured main-axis size
   * is subtracted from the overflow budget, so a wide slot is never clipped
   * silently — the actions overflow instead.
   */
  leading?: JSX.Element
  /** A caller slot AFTER the item run, before the overflow trigger (androidx `trailingContent`); same reveal/budget rules as `leading`. */
  trailing?: JSX.Element
  /**
   * Caller CONTENT beside the item run (androidx's `content` row: the family
   * renders `items` as its own segment of that row). Unlike leading/trailing it
   * is always visible — it is part of the toolbar content, not an expansion
   * reveal — and it is measured into the overflow budget.
   */
  content?: JSX.Element
  /**
   * The colour configuration: `"standard"` (default, low emphasis) or
   * `"vibrant"` (guidelines §Color "There are two color configurations";
   * the hub's `md.comp.toolbar.standard` / `.vibrant` 33-row sets). Every
   * container/item/state-layer read follows it (the docked family's
   * `variant` precedent).
   */
  variant?: 'standard' | 'vibrant'
  /**
   * The docs' container scroll behaviours (guidelines §Behavior): `"fixed"`
   * (default — the toolbar stays on screen), `"exit-always"` (hide on content
   * scrolling down, re-enter when it scrolls back, mirroring androidx's only
   * public behaviour `exitAlwaysScrollBehavior`), or `"collapse"` (downward
   * scroll reduces the pill to `collapseAction`; upward restores it).
   * Suspended while a screen reader runs (androidx passes `scrollBehavior =
   * null` then, keeping the effective expansion forced on).
   *
   * `"collapse"` needs a matching `collapseAction`; without one it is the
   * documented fixed no-op. androidx does not scope which action survives, so
   * the survivor is caller data (never a center/first/position rule).
   */
  scrollBehavior?: 'fixed' | 'exit-always' | 'collapse'
  /**
   * The id of the one item that survives `scrollBehavior="collapse"`. Missing
   * or unmatched ids leave the toolbar fixed (no fallback/exit).
   */
  collapseAction?: string
  /** The content scroll offset (points), wired from a Scroll's onScroll. */
  scrollOffset?: number
  /** Reports every exit-always visibility flip (`true` = on screen). */
  onVisibilityChange?: (visible: boolean) => void
  /**
   * The selected item's id — optional; when given, the item draws the
   * pill (md.comp.toolbar.standard.selected.button.container.color) in
   * both states.
   */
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
  /**
   * How actions that do not fit behave (default `"none"`, the legacy
   * hugging pill). `"menu"` is the hub's overflow treatment (the trailing
   * actions move into a MoreVert menu); `"scroll"` is the opt-in androidx
   * toolbar-content scroll technique. The capacity is computed from the
   * measured main-axis frame (or `maxSize` when the host already knows
   * its available run).
   */
  overflow?: 'none' | 'menu' | 'scroll'
  /**
   * The available main-axis run in points (width horizontal / height
   * vertical). When omitted, the toolbar measures its own rendered frame
   * with `onLayout`. Demos inside an explicitly narrow/short box pass the
   * box's run so the measurement cannot feed back into the overflow
   * decision.
   */
  maxSize?: number
  /**
   * Reports the real toolbar frame (`onLayout`) — headless geometry
   * evidence for the overflow/scroll tests.
   */
  onLayout?: (e: { bounds: Bounds }) => void
  /**
   * Reports the resolved overflow state whenever the measured capacity,
   * item count or mode changes: how many actions are hidden behind the
   * trailing overflow menu (0 with `"scroll"`/`"none"`).
   */
  onOverflowChange?: (state: FloatingToolbarOverflowState) => void
}

/**
 * The pure capacity resolver behind `overflow: "menu"`: how many leading
 * actions fit before the trailing overflow trigger, given the main-axis run,
 * the item cell, the between-space, the padding and the trigger width.
 * Exported so the tests can pin the arithmetic without a layout engine.
 */
export function floatingToolbarOverflowCapacity(input: {
  count: number
  available: number
  itemMain: number
  overflowMain: number
  betweenSpace: number
  padding: number
  /**
   * The measured main-axis size of the caller's slots (`leading`/`trailing`/
   * `content`, and a paired FAB's slot + gap): the run keeps them in view and
   * shrinks the ITEM capacity instead, so a slot is never silently clipped.
   * Default 0 (the pre-R22 arithmetic).
   */
  reserved?: number
}): number {
  const count = Math.max(0, input.count)
  const reserved = Math.max(0, input.reserved ?? 0)
  if (input.available <= 0)
    return count
  // Each segment after the first costs one between-space; the caller slots
  // are separate segments of the same row.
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
 * The frame spring for both directions of the collapsed↔expanded morph
 * (AnimatedValue cannot bind width/height). Create/delete opacity is
 * omitted: a fading label stays readable on top of the incoming one for
 * the whole spring (two copies of the same action during collapse).
 */
function expandLayoutSpring(md: BaseTheme): import('nsh').LayoutAnimationConfig {
  const { duration, springDamping } = springLayout(springFrom(md, MORPH_SPRING_TOKEN))
  return {
    duration,
    update: { type: 'spring', springDamping },
  }
}

/**
 * How far a centered `cell` icon must sit from the end of a full-round bar
 * of `cross` dp before the cap cuts its corners. Derived from the circle:
 * at ±cell/2 from the center the remaining half-chord is
 * sqrt(r² − (cell/2)²), and the end inset is r minus that.
 */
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
 * The exit-always hide travel. androidx moves the toolbar with the scroll and
 * snaps it on the behaviour's snap spec (MotionSchemeKeyTokens.DefaultEffects,
 * FloatingToolbar.kt:725); nsh hides it on a scroll-direction change instead,
 * by this distance on that spring — the same HOUSE distance the docked sibling
 * uses (64dp), so both toolbars leave by one step.
 */
const EXIT_HIDE_DISTANCE = 64

/** Android draws the native ripple; other platforms render the ink. */
const IS_ANDROID = platform.os === 'android'

/** The hub's two colour configurations (`md.comp.toolbar.standard` / `.vibrant`). */
export type FloatingToolbarVariant = 'standard' | 'vibrant'

/**
 * The colors of one item for a selection/disabled state, from the requested
 * colour configuration (`md.comp.toolbar.<standard|vibrant>`, the hub's two
 * 33-row sets — guidelines §Color "There are two color configurations").
 * Omitting `variant` keeps the pre-R22 standard set.
 *
 * `tokens` is the tree the caller bound in its body, REQUIRED so the resolver
 * never binds one itself. Exported for the headless probes (spanStyle reads
 * TEXT spans only). Pure token reads: call it inside JSX/computed when it must
 * be reactive.
 */
export function floatingToolbarColors(
  state: {
    selected?: boolean
    disabled?: boolean
    /** The live interaction whose content rows paint (default `rest`). */
    interaction?: ToolbarItemInteraction
    /** The colour configuration (default `standard`). */
    variant?: FloatingToolbarVariant
  },
  tokens: ComponentTokenTree<ToolbarTokenContract>,
): ToolbarResolvedItemColors {
  return resolveToolbarItemColors(tokens[state.variant ?? 'standard'], state)
}

/**
 * The screen-reader forced-expansion RULE (androidx FloatingToolbar.kt: "This
 * component will stay expanded to maintain the toolbar visibility for users
 * with touch exploration services enabled (e.g., TalkBack)"): the effective
 * expansion is the caller's `expanded` OR a running screen reader. The caller
 * still owns the `expanded` value — this only derives the painted/revealed
 * state (and, with it, the labels' visibility).
 *
 * Pure and exported so the rule is testable without a fake screen-reader
 * option in the harness (nsh exposes `screenReaderEnabled()`; the headless
 * engine has no screen-reader channel, so the component passes the real
 * accessor's value in).
 */
export function floatingToolbarEffectiveExpanded(input: {
  expanded: boolean
  screenReader: boolean
}): boolean {
  return input.expanded || input.screenReader
}

/**
 * An icon slot: name → sized + colored Icon, element → untouched (a disabled
 * element fades at the disabled content opacity; it owns its color).
 */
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

/**
 * One action row: its own ripple instance and accessor closures live for the
 * row's lifetime (Each keeps rows by id). Module-level so the visible and the
 * scroll-mode rows share one renderer — every direction/expansion read stays
 * inside the closures.
 */
function FloatingToolbarRow(props: {
  item: () => FloatingToolbarItem
  horiz: () => boolean
  expanded: () => boolean
  variant: () => FloatingToolbarVariant
  selected: () => boolean
  /**
   * The toolbar owns a selection (`value` was passed). The item is a toggle
   * button: `pressed` is aria-pressed. Unselected items still report false.
   */
  selectable: () => boolean
  disabled: () => boolean
  testID: () => string
  onPress: (id: string) => void
  /** Arrow-key target. Every enabled item stays its own Tab stop. */
  itemRef?: (node: ViewRef) => void
  itemOnFocus?: () => void
  itemOnBlur?: () => void
}) {
  const ripple = createRipple()
  /** The row's own component tokens (md.comp.toolbar.*). */
  const tokens = useCompTokens<ToolbarTokenContract>(TOOLBAR_TOKEN_NAME, TOOLBAR_TOKENS)
  // The reading scope for the row's morph transition (sys.motion overrides).
  const md = useMaterialTheme()
  // The live interaction drives the icon AND the label's per-state content rows.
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
  // Accessible name in BOTH states (the collapsed pill is icon-only):
  // `accessibilityLabel` > `label` > humanized icon name.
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
  /** The label reveals only while expanded. */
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
          // The 48dp minimum touch target in BOTH states: the cross axis pins
          // at the cell size, the label grows the main axis (the container hugs).
          height: props.horiz()
            ? ITEM_CELL
            : undefined,
          width: props.horiz()
            ? undefined
            : ITEM_CELL,
          minHeight: ITEM_CELL,
          minWidth: ITEM_CELL,
          // Expanded labeled metrics: 8dp side padding + 8dp icon-label gap
          // inline / 4dp under the icon.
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
          // Clips this item's ink to its own rounded frame, including a
          // label that is wider than the cell while the bar is still growing.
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
      {/* The pressed ink (non-Android): clipped by this item's own rounded
          frame; color = the item's state-layer color, selection-aware. */}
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
                // (house extension) comp.toolbar.item.labelText.type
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

/**
 * The trailing overflow trigger: a 48dp MoreVert pill opening the existing
 * Menu with the actions that do not fit (guidelines § Resizing/Floating: "put
 * them in an overflow menu in the trailing slot").
 */
function FloatingToolbarOverflowTrigger(props: {
  horiz: () => boolean
  variant: () => FloatingToolbarVariant
  hiddenItems: () => FloatingToolbarItem[]
  selected: (id: string) => boolean
  disabled: (id: string) => boolean
  onPress: (id: string) => void
  testID: string
  /** Arrow-key target. The trigger stays its own Tab stop. */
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

/** A contextual action pill that collapses and expands. */
export function FloatingToolbar(props: FloatingToolbarProps) {
  // A closure, not a captured boolean, so a later `direction` prop change
  // re-lays the toolbar.
  const horiz = () => props.direction !== 'vertical'
  const mode = () => props.overflow ?? 'none'
  /** The colour configuration (the hub's two 33-row sets). */
  const variant = (): FloatingToolbarVariant => props.variant ?? 'standard'
  /**
   * The EFFECTIVE expansion: the caller's `expanded`, forced on while a screen
   * reader runs (androidx FloatingToolbar.kt's touch-exploration rule). The
   * prop itself is never rewritten — the caller keeps owning it.
   */
  const effectiveExpanded = () =>
    floatingToolbarEffectiveExpanded({
      expanded: props.expanded,
      screenReader: screenReaderEnabled(),
    })
  /** The toolbar's own component tokens (md.comp.toolbar.*). */
  const tokens = useCompTokens<ToolbarTokenContract>(TOOLBAR_TOKEN_NAME, TOOLBAR_TOKENS)
  // The theme for the color morph and the expand layout spring.
  const md = useMaterialTheme()
  // The measured main-axis run is the overflow input when the host does
  // not already pin `maxSize` (onLayout reports the real frame; the
  // demos' narrow/short boxes pass maxSize so hiding rows cannot feed
  // back into the available run).
  const measuredMain = signal(0)
  const availableMain = () => props.maxSize ?? measuredMain()
  /**
   * The caller slots' MEASURED main-axis sizes (leading + trailing + content
   * and the paired FAB + its gap). They are reserved in the overflow budget,
   * so a wide slot makes ACTIONS overflow instead of being clipped.
   */
  const leadingMain = signal(0)
  const trailingMain = signal(0)
  const contentMain = signal(0)
  const fabMain = signal(0)
  const reservedMain = () =>
    leadingMain() + trailingMain() + contentMain() + fabMain()

  // Announce the frame change BEFORE the caller's commit lands: the
  // effect re-runs when the controlled `expanded` prop changes; nsh
  // flushes ops after a turn's JS has run and a layout-animation command
  // LEADS the batch it lands in, so the very commit the caller's signal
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
      // md.comp.toolbar.floating.container.between-space.
      betweenSpace: tokens.floating.container.betweenSpace(),
      // androidx's symmetric ContentPadding (the hub publishes only the
      // leading/trailing rows).
      padding: CONTENT_PADDING,
      // The caller slots and the paired FAB keep their room; actions
      // overflow instead of clipping a slot.
      reserved: reservedMain(),
    })
  const visibleCount = () => (mode() === 'menu'
    ? capacity()
    : props.items.length)
  const visibleItems = () => props.items.slice(0, visibleCount())
  const hiddenItems = () => props.items.slice(visibleCount())
  const overflowing = () => mode() === 'menu' && hiddenItems().length > 0

  // Report the resolved overflow state (headless caption evidence); keyed
  // on the counts so a re-layout with the same fit does not re-fire.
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

  // md.comp.toolbar.floating: 64dp horizontal height / vertical width and
  // the container shape row (corner.full of the cross size).
  const crossSize = () =>
    horiz()
      ? tokens.floating.horizontal.container.height()
      : tokens.floating.vertical.container.width()
  const containerRadius = () => cornerRadiusFrom(md, tokens.floating.container.shape(), crossSize())

  /**
   * The exit-always visibility (guidelines §Behavior "animate offscreen";
   * androidx's only behaviour, `exitAlwaysScrollBehavior`): a growing offset
   * hides the toolbar, a shrinking one re-enters it. Suspended while a screen
   * reader runs — androidx passes `scrollBehavior = null` then, because a
   * disappearing control breaks touch exploration.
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

  /**
   * The collapse-to-one-action state. The survivor is caller data
   * (`collapseAction`); a missing/unmatched id deliberately leaves the
   * toolbar fixed. Screen readers force the full toolbar (the effective
   * expansion rule), and no onVisibilityChange is reported because nothing
   * leaves the screen.
   */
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

  // Reduce the pill with the same frame spring as the expansion morph;
  // the mount is seeded so it never animates.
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
   * The actions actually in the run. Collapse keeps the survivor in THIS
   * list (same Each, same key) so the leaving actions unmount instead of
   * a second copy fading in beside them.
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
   * Arrows move between the actions (accessibility.md "Tab or Arrows").
   * Every enabled item stays a Tab stop — the floating bar's keyboard
   * test walks them with Tab — so this does not use the roving single-stop.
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

  /** One caller slot with its measured main-axis size (the budget evidence). */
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
   * The pill's segments in androidx's order: `leadingContent`, the item run
   * (with the caller's `content` beside it), `trailingContent`. The leading and
   * trailing slots reveal with the EFFECTIVE expansion — androidx wraps them in
   * `AnimatedVisibility(visible = expandedState)` — while `content` is part of
   * the run and always visible. Every measured slot is reserved in the overflow
   * budget (`reservedMain`), so the actions overflow rather than a slot being
   * clipped.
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
   * The paired FAB (androidx `HorizontalFloatingToolbar(floatingActionButton)`):
   * a sibling of the pill at the published `floating.fab.betweenSpace` gap,
   * present in BOTH expansion states. The element is the caller's and sizes
   * itself (a documented house choice — androidx constrains the slot and
   * shrinks it while expanded).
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
          // The gap is part of the FAB's reserved room (androidx's
          // ToolbarToFabGap sits between the pill and the slot).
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
    // The pill and its paired FAB share one row/column: the FAB is a SIBLING of
    // the `role="toolbar"` element (it is a separate high-priority action, not
    // a toolbar item), placed at `floating.fab.betweenSpace`. The exit-always
    // hide travels the whole group (androidx's behaviour modifier wraps the
    // with-FAB layout too).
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
          // The 64dp cross-axis token: height for rows, width for columns;
          // the main axis hugs the items.
            height: horiz()
              ? crossSize()
              : undefined,
            width: horiz()
              ? undefined
              : crossSize(),
            // Overflow/scroll modes cap the main axis at the host's run.
            // An explicit maxSize is the stable input; without one the
            // measured frame is capped at 100% of the parent.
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
            // md.comp.toolbar.floating container.leading/trailing-space + the
            // androidx top/bottom ContentPadding. Scroll mode lengthens the
            // main-axis ends so a peeking icon clears the full-round cap.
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
            // md.comp.toolbar.floating container.between-space.
            gap: tokens.floating.container.betweenSpace(),
            flexDirection: horiz()
              ? 'row'
              : 'column',
            // Hug the items: the container is only as big as needed
            // (guidelines Resizing/Floating) — never stretch to the parent.
            alignSelf: 'flex-start',
            alignItems: 'flex-start',
            // md.comp.toolbar.<standard|vibrant>.container.color — the two
            // published colour configurations — and floating.container.elevation.
            backgroundColor: tokens[variant()].container.color(),
            borderRadius: containerRadius(),
            // Clips the morph to the pill so a growing label cannot paint
            // across its neighbour. The overflow menu is an Overlay.
            overflow: 'hidden',
            // md.comp.toolbar.floating.container.elevation — the row's dp +
            // nsh boxShadow channel (the hub's level3; androidx rests at 0).
            boxShadow: tokens.floating.container.elevation().boxShadow ?? undefined,
            // The selection re-fill springs like every sibling's color morph.
            // Read HERE, in the JSX expression: a body-level const would freeze
            // the mount theme's spring for the whole instance.
            ...springTransition(springFrom(md, MORPH_SPRING_TOKEN), bezierFrom(md, 'standard')),
            // Exit-always: the hide travel mirrors the docked sibling (a
            // cross-axis slide on the same fast-spatial spring; the page and
            // androidx publish the direction, not a distance — HOUSE value).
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
