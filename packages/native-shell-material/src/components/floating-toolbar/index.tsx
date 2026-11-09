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
import { effect, LayoutAnimation, platform, Scroll, signal, Text, View } from 'nsh'
import { Icon, iconData, iconName, isIconSource } from '../../foundation/icon'
import { layoutAnimationAllowed } from '../../foundation/motion'
import { createRipple } from '../../foundation/ripple'
import { springLayout, springTransition } from '../../foundation/style'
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
} from '../docked-toolbar/shared'
export * from './tokens'

export interface FloatingToolbarProps {
  /** The actions, in order. */
  items: FloatingToolbarItem[]
  // UNIMPLEMENTED(component): a paired FAB slot — guidelines.md §Floating
  // toolbar with FAB: "A FAB can be placed next to a floating toolbar to
  // present one high-priority action alongside a unified set of toolbar
  // actions."; specs.md "Other elements | With FAB | ... | Available";
  // androidx HorizontalFloatingToolbar(floatingActionButton). The caller can
  // place a separate FAB beside this pill; no slot animates it with the
  // toolbar. Deferred to the post-scan backfill.
  // UNIMPLEMENTED(component): arbitrary leading/trailing/content slots —
  // overview.md: "Can display a wide variety of control types, like buttons,
  // icon buttons, and text fields." / guidelines.md §Anatomy: "These slots
  // can be populated by buttons, icon buttons, images, text fields, or any
  // kind of custom component."; androidx leadingContent/trailingContent/
  // content. `items` is icon-action-only. Deferred to the post-scan backfill.
  /**
   * CONTROLLED: whether the items' labels are revealed (false = the
   * icons-only pill). The caller drives it — a toggle or a
   * scroll-direction signal (the hub's scrollBehavior approximation).
   */
  expanded: boolean
  // UNIMPLEMENTED(behavior): forced expansion while a screen reader runs —
  // androidx FloatingToolbar.kt: "This component will stay expanded to
  // maintain the toolbar visibility for users with touch exploration services
  // enabled (e.g., TalkBack)." nsh exposes screenReaderEnabled(), but the
  // effective expansion is caller-controlled here; the collapsed actions keep
  // their names. Deferred to the post-scan backfill.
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
  // UNIMPLEMENTED(behavior): the docs' scroll behaviours — guidelines.md
  // §Behavior: "Floating toolbars can remain on the screen, animate
  // offscreen, or collapse into a single, high-emphasis action on scroll."
  // The `"scroll"` mode here scrolls the toolbar's CONTENT (the androidx
  // Scrollable sample); the toolbar itself never animates offscreen or
  // collapses to one action. Deferred to the post-scan backfill.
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
}): number {
  const count = Math.max(0, input.count)
  if (input.available <= 0)
    return count
  const natural
    = count * input.itemMain
      + Math.max(0, count - 1) * input.betweenSpace
      + 2 * input.padding
  if (natural <= input.available)
    return count
  const fitted = Math.floor(
    (input.available - 2 * input.padding - input.overflowMain)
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
 * The one LayoutAnimation config for both directions of the collapsed↔expanded
 * morph (AnimatedValue cannot bind width/height): frames spring (update),
 * entering/leaving labels fade (create/delete), all on the theme's morph spring.
 */
function expandLayoutSpring(md: BaseTheme): import('nsh').LayoutAnimationConfig {
  const { duration, springDamping } = springLayout(springFrom(md, MORPH_SPRING_TOKEN))
  return {
    duration,
    update: { type: 'spring', springDamping },
    create: { type: 'spring', springDamping, property: 'opacity' },
    delete: { type: 'spring', springDamping, property: 'opacity' },
  }
}

/** Android draws the native ripple; other platforms render the ink. */
const IS_ANDROID = platform.os === 'android'

// UNIMPLEMENTED(variant): the vibrant colour configuration — guidelines.md
// §Color: "There are two color configurations:" (Standard and Vibrant);
// specs.md: "Color | Vibrant | ... | Available". This renderer resolves
// `md.comp.toolbar.standard` only (the floating family has no colorway prop).
// Deferred to the post-scan backfill.
/**
 * The colors of one item for a selection/disabled state, from the shared
 * `md.comp.toolbar.standard` set (the floating family has no colorway prop).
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
  },
  tokens: ComponentTokenTree<ToolbarTokenContract>,
): ToolbarResolvedItemColors {
  return resolveToolbarItemColors(tokens.standard, state)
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
  selected: () => boolean
  disabled: () => boolean
  testID: () => string
  onPress: (id: string) => void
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
      },
      tokens,
    )
  /** The label reveals only while expanded. */
  const showLabel = () => props.expanded() && label() != null

  return (
    <View
      role="button"
      disabled={props.disabled()}
      accessibilityLabel={a11yLabel()}
      accessibilityState={props.selected()
        ? { selected: true }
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
          backgroundColor: colors().container,
          // corner-full cell: floating toolbars avoid square icon buttons.
          borderRadius: ITEM_CELL / 2,
          transitionProperty: 'backgroundColor',
          ...springTransition(springFrom(md, MORPH_SPRING_TOKEN), bezierFrom(md, 'standard')),
          // Clips this item's ink to its own rounded frame.
          overflow: 'hidden',
        },
      ]}
      hoverStyle={{ backgroundColor: colors().hoverBackground }}
      focusStyle={{ backgroundColor: colors().focusBackground }}
    >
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
  hiddenItems: () => FloatingToolbarItem[]
  selected: (id: string) => boolean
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
  const colors = () => floatingToolbarColors({}, tokens)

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
              label={item().label ?? item().id}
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

/** A contextual action pill that collapses and expands. */
export function FloatingToolbar(props: FloatingToolbarProps) {
  // A closure, not a captured boolean, so a later `direction` prop change
  // re-lays the toolbar.
  const horiz = () => props.direction !== 'vertical'
  const mode = () => props.overflow ?? 'none'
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

  // Announce the frame change BEFORE the caller's commit lands: the
  // effect re-runs when the controlled `expanded` prop changes; nsh
  // flushes ops after a turn's JS has run and a layout-animation command
  // LEADS the batch it lands in, so the very commit the caller's signal
  // write produces animates.
  let prevExpanded = props.expanded
  effect(() => {
    const expanded = props.expanded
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

  const itemRow = (item: () => FloatingToolbarItem) => (
    <FloatingToolbarRow
      item={item}
      horiz={horiz}
      expanded={() => props.expanded}
      selected={() => props.value === item().id}
      disabled={() => props.disabledIds?.includes(item().id) ?? false}
      testID={() => (props.testID
        ? `${props.testID}-${item().id}`
        : item().id)}
      onPress={(id) => {
        props.onItemPress?.(id)
        props.onChange?.(id)
      }}
    />
  )

  const rows = (items: () => FloatingToolbarItem[]) => (
    <Each of={items()} key={item => item.id}>
      {item => itemRow(item)}
    </Each>
  )

  return (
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
          // androidx top/bottom ContentPadding.
          paddingTop: CONTENT_PADDING,
          paddingBottom: CONTENT_PADDING,
          paddingLeft: tokens.floating.container.leadingSpace(),
          paddingRight: tokens.floating.container.trailingSpace(),
          // md.comp.toolbar.floating container.between-space.
          gap: tokens.floating.container.betweenSpace(),
          flexDirection: horiz()
            ? 'row'
            : 'column',
          // Hug the items: the container is only as big as needed
          // (guidelines Resizing/Floating) — never stretch to the parent.
          alignSelf: 'flex-start',
          alignItems: 'flex-start',
          // md.comp.toolbar.standard.container.color (the floating family's
          // only color configuration) and floating.container.elevation.
          backgroundColor: tokens.standard.container.color(),
          borderRadius: containerRadius(),
          // md.comp.toolbar.floating.container.elevation — the row's dp +
          // nsh boxShadow channel (the hub's level3; androidx rests at 0).
          boxShadow: tokens.floating.container.elevation().boxShadow ?? undefined,
          // The selection re-fill springs like every sibling's color morph.
          // Read HERE, in the JSX expression: a body-level const would freeze
          // the mount theme's spring for the whole instance.
          ...springTransition(springFrom(md, MORPH_SPRING_TOKEN), bezierFrom(md, 'standard')),
        },
        props.style,
      ]}
    >
      {mode() === 'scroll'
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
                {rows(() => props.items)}
              </View>
            </Scroll>
          )
        : (
            rows(visibleItems)
          )}
      {overflowing()
        ? (
            <FloatingToolbarOverflowTrigger
              horiz={horiz}
              hiddenItems={hiddenItems}
              selected={id => props.value === id}
              disabled={id => props.disabledIds?.includes(id) ?? false}
              onPress={(id) => {
                props.onItemPress?.(id)
                props.onChange?.(id)
              }}
              testID={`${props.testID ?? 'toolbar'}-overflow`}
            />
          )
        : null}
    </View>
  )
}
