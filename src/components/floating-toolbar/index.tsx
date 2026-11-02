/**
 * MD3 Expressive floating toolbar for nsh, rebuilt on the token-data
 * architecture (L1 the SHARED toolbar token tree
 * ../docked-toolbar/tokens.ts, re-exported by ./floating-toolbar/tokens.ts,
 * plus the non-token ./tokens.json + sys.json → L2
 * ../../foundation/theme.ts → this renderer; ../button-group/index.tsx is the
 * closest anchor — the same one-LayoutAnimation machinery and per-item press
 * hosts, ../button/index.tsx the reference implementation).
 *
 * The hub ships docked and floating toolbars as ONE component
 * (`md.comp.toolbar`), so the definition lives once (namespace
 * `comp.toolbar.*`, registration key "toolbar"); this renderer consumes the
 * `floating.*`, `floating.fab.*` and `standard.*` rows.
 *
 * ── Rows this renderer consumes ──────────────────────────────────────────
 * - `floating.horizontal.container.height` / `floating.vertical.container.width`:
 *   the 64dp cross size; `floating.container.{leadingSpace,trailingSpace,
 *   betweenSpace,shape,elevation}`: the content paddings, gap, corner-full
 *   radius and level3 elevation.
 * - `standard.container.color`: the bar fill (the floating family always
 *   renders the standard color configuration).
 * - `standard.button.container.color` (unselected pill) and
 *   `standard.selected.button.container.color` (selected pill).
 * - `standard.{icon,labelText}.color` + `standard.selected.*`: icon and
 *   expanded-label colors.
 * - `standard.<hovered|focused|pressed>.stateLayer.{color,opacity}` (+ the
 *   `selected.*` color rows): the flat hover/focus blends and the pressed
 *   ripple/ink.
 * - `standard.disabled.{icon,labelText}.{color,opacity}`: the composed @0.38
 *   content.
 * - `item.labelText.*` (HOUSE EXTENSION): the expanded labels' five typography
 *   columns + the derived `type` aggregate.
 *
 * Rows NOT read here are documented in the owner's JSON (external positioning
 * spaces, the caller-Fab rows); the hub's retired `floating.{standard,vibrant}.*`
 * duplicates and `floating.container.height` are not published.
 *
 * ── What this component IS (public contract unchanged) ────────────────
 * A contextual action pill that floats above content: `direction`
 * "horizontal" (default) or "vertical", `expanded` CONTROLLED by the
 * caller (flip it from a toggle or a scroll-direction signal), items
 * report presses through `onItemPress` (momentary actions) and
 * `onChange` + `value` (the selected item's pill), `disabledIds` gate
 * items. What CHANGED under the hub data (all recorded in
 * floating-toolbar.json's prior-build delta notes): the toolbar is 64dp in its
 * cross-axis (height horizontal / width vertical) and corner-full in
 * BOTH states — the old 48-high pill ↔ ~80-high rounded-lg morph of
 * height/shape/color is gone; expanding now reveals the items' labels
 * and grows the MAIN axis only. Expanded items place the label INLINE
 * beside the icon (horizontal) or under it (vertical) inside the same
 * 48dp pill — the old 64×64 stacked cells with a separate inner pill
 * were pre-spec (the selected pill is now the item's own
 * secondary-container fill, md.comp.toolbar.standard.selected.button.
 * container.color). The container fill is surface-container and the
 * elevation level3 (hub floating set; the androidx defaults read Level0
 * with "TODO read from token" comments — the hub wins).
 *
 * ── Where every value comes from ──────────────────────────────────────
 * - Container: `floating.horizontal.container.height` /
 *   `floating.vertical.container.width` (64dp), `floating.container.
 *   leadingSpace`/`trailingSpace` (8/8), `betweenSpace` (4), `shape`
 *   (corner.full) and `elevation` (level3). androidx's symmetric
 *   ContentPadding 8dp (top/bottom) and the 48dp item cell are the JSON
 *   measurements.
 * - Items: 24dp icons in 48dp pills (androidx ContentPadding kdoc: 24dp
 *   icons in IconButtons meeting the 48dp minimum touch target; hub
 *   accessibility: "All elements need a minimum 48x48dp target area";
 *   guidelines: no square icon buttons in floating toolbars → corner-
 *   full pills). Expanded labeled metrics (8dp icon-label gap and side
 *   padding, vertical stack gap 4) are hub-silent house projections
 *   recorded in the JSON.
 * - Colors: the standard set's rows in the shared token tree — unselected
 *   content on-surface-variant over the surface-container fill, selected
 *   content on-secondary-container over secondary-container, disabled
 *   content on-surface @0.38 (the container keeps its per-state fill; the
 *   pre-rebuild whole-cell 38% fade is replaced by the token rows). State
 *   layers: on-surface-variant / on-secondary-container at each state's own
 *   md.sys.state opacity row. Labels use the house-extension
 *   `item.labelText` (label-medium) row. The source deltas live in the
 *   token file's header.
 * - Motion: the collapsed↔expanded morph is ONE LayoutAnimation spring —
 *   the fastSpatial projection (0.9 damping / 250ms, the button-group
 *   mapping; androidx's animationSpec() = FastSpatial) whose create/
 *   delete phases fade the labels (androidx's enter/exit transitions
 *   slide the slots; the LayoutAnimation knob expresses appear/disappear
 *   as an opacity phase). scrollBehavior/exit directions and the FAB
 *   slot stay notExposed (JSON) — `expanded` is the single control.
 *
 * ── Single press-feedback strategy (Button/SegmentedButton precedent) ─
 * EACH ITEM is its own press host: Android draws the native
 * `android.ripple` (the item's state-layer color at the pressed alpha),
 * every other platform renders the ported ./ripple ink clipped by the
 * item's own rounded frame (overflow hidden). Hover/focus are flat
 * state-layer blends on the item itself (theme stateLayerBackground
 * over the opaque per-state fill). State-layer OVERLAY CHILDREN for
 * interaction states stay banned (CONVENTIONS.md).
 *
 * ── Icon contract (Button precedent) ──────────────────────────────────
 * An item's `icon` accepts an icon NAME (rendered at 24dp, colored per
 * the selection/disabled state) or a JSX element (escape hatch: caller
 * owns size and color; a disabled element icon fades at the disabled
 * content opacity on its slot).
 *
 * Reactivity note: nsh re-evaluates JSX EXPRESSIONS, not component
 * bodies (bodies run once per mount) — every props read sits inside a
 * JSX expression or an accessor closure inside the Each row (rows
 * persist across selection changes, so each row's ripple instance lives
 * for the row's lifetime); the controlled `expanded` flip is watched in
 * an `effect`, which re-runs on prop changes.
 *
 * EVIDENCE BOUNDARY: the JSON + resolver pins here verify the DATA and
 * the resolver; rendered container pixels and the animated frames are
 * the CDP runtime wave's job.
 */

import type { Bounds, JSX } from 'nsh'
import type { ComponentTokenTree } from '../../foundation/component-tokens'
import type { IconName } from '../../foundation/icon'

import type { SpringToken } from '../../foundation/theme'
import type {
  FloatingToolbarIcon,
  FloatingToolbarItem,
  FloatingToolbarOverflowState,
} from '../docked-toolbar/shared'
import type { ToolbarItemInteraction, ToolbarResolvedItemColors, ToolbarTokenContract } from './tokens'
import { effect, LayoutAnimation, platform, Scroll, signal, Text, View } from 'nsh'
import { useCompTokens } from '../../foundation/component-tokens'
import { Icon } from '../../foundation/icon'
import { useMaterialTheme } from '../../foundation/material-theme'
import { createRipple } from '../../foundation/ripple'
import {
  cornerRadius,
  springFrom,

  springTransition,
} from '../../foundation/theme'
import { Menu, MenuItem } from '../menu'
import {
  resolveToolbarItemColors,
  TOOLBAR_TOKEN_NAME,
  TOOLBAR_TOKENS,

} from './tokens'
import data from './tokens.json'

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
   * icons-only pill). The caller drives it — a toggle or a
   * scroll-direction signal (the hub's scrollBehavior approximation).
   */
  expanded: boolean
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
  onLayout?: (bounds: Bounds) => void
  /**
   * Reports the resolved overflow state whenever the measured capacity,
   * item count or mode changes: how many actions are hidden behind the
   * trailing overflow menu (0 with `"scroll"`/`"none"`).
   */
  onOverflowChange?: (state: FloatingToolbarOverflowState) => void
}

/**
 * The pure capacity resolver behind `overflow: "menu"`: how many leading
 * actions fit before the trailing overflow trigger. All lengths are in
 * points; `available` is the measured (or explicitly capped) main-axis
 * run, `itemMain` the 48dp touch target, `overflowMain` the trigger's own
 * 48dp. Exported so the data/geometry tests can pin the arithmetic
 * without a layout engine: with 48dp cells, 4dp between-space, 8dp
 * padding and a 48dp trigger, a 200dp run fits two visible actions plus
 * the trigger (16 + 2*48 + 2*4 + 48 = 168) — a third action would need
 * 220dp.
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

/**
 * Typed views over the JSON data (JSON values arrive widened to string;
 * the cast documents the schema, which is ours and reviewed by tests).
 */
/**
 * Non-token measurements (androidx/house projections; see ./tokens.json).
 * The hub's own geometry rows are component tokens in ./tokens.ts.
 */
interface ContainerData {
  contentPadding: number
}
interface ItemsData {
  iconSize: number
  cell: number
  shape: 'full'
  expandedIconLabelSpace: number
  expandedPadding: number
  expandedStackSpace: number
}
const CONTAINER = data.measurements as unknown as ContainerData
const ITEMS = (data.measurements as unknown as { items: ItemsData }).items

/**
 * The expand-morph spring projection (the JSON's motion.expandMorph):
 * ONE LayoutAnimation config — AnimatedValue cannot bind width/height,
 * and LayoutAnimation expresses springs as a damping fraction + duration
 * (see the JSON's appliedNote). Read from the data so the renderer and
 * the tests share one source.
 */
const MORPH_SPRING_DAMPING = data.motion.expandMorph.springDamping as number
const MORPH_SPRING_DURATION = data.motion.expandMorph.springDurationMs as number
const MORPH_SPRING_TOKEN = data.motion.expandMorph.spring as SpringToken

/**
 * The one config for both directions of the collapsed↔expanded morph:
 * frames spring (update), entering/leaving labels fade (create/delete —
 * the JSON's labelFade property "opacity").
 */
const EXPAND_LAYOUT_SPRING: import('nsh').LayoutAnimationConfig = {
  duration: MORPH_SPRING_DURATION,
  update: { type: 'spring', springDamping: MORPH_SPRING_DAMPING },
  create: { type: 'spring', springDamping: MORPH_SPRING_DAMPING, property: 'opacity' },
  delete: { type: 'spring', springDamping: MORPH_SPRING_DAMPING, property: 'opacity' },
}

/**
 * Single press feedback: Android's native ripple draws the pressed
 * state (the state-layer color at the pressed alpha); other platforms
 * render the ported ./ripple ink (see the header).
 */
const IS_ANDROID = platform.os === 'android'

/**
 * The colors of one item for a selection/disabled state, read from the shared
 * `md.comp.toolbar.standard` color set (the floating family has no colorway
 * prop, so it always renders the standard configuration).
 *
 * `tokens` is the tree the caller bound in its body (./component-tokens'
 * `useCompTokens("toolbar", TOOLBAR_TOKENS)`); it is REQUIRED, so the resolver
 * never binds a tree itself and a caller cannot observe a different value than
 * the one painted.
 *
 * Exported because the headless tests can only read TEXT spans (spanStyle):
 * the fixture binds probe Texts to this same resolver — the CDP probe is the
 * visual cross-check. Pure token reads: call it inside JSX/computed when it
 * must be reactive.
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
 * Renders an icon slot per the icon contract (name → sized + colored
 * Icon; element → untouched). A disabled element icon fades at the
 * disabled content opacity on its slot (it owns its color); named icons
 * arrive pre-colored.
 */
function renderIconSlot(
  spec: FloatingToolbarIcon,
  size: number,
  color: string,
  disabled: boolean,
  disabledOpacity: number,
): JSX.Element {
  const icon
    = typeof spec === 'string'
      ? <Icon name={spec as IconName} size={size} color={color} />
      : spec
  return disabled
    ? <View style={{ opacity: disabledOpacity }}>{icon}</View>
    : icon
}

/**
 * The floating toolbar: a contextual action pill that collapses/
 * expands (see the header for the hub geometry).
 */
/**
 * One action row of the floating toolbar: its own ripple instance and
 * accessor closures live for the row's lifetime (Each keeps rows by id).
 * Module-level so the normal row, the overflow-visible rows and the
 * scroll-mode rows share one renderer (a body-level boolean captured
 * once would freeze the direction/expansion — every read stays inside
 * the closures).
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
  /**
   * The row's own component tokens (md.comp.toolbar.*), bound to the nearest
   * theme — a row renders unregistered through its defaults.
   */
  const tokens = useCompTokens<ToolbarTokenContract>(TOOLBAR_TOKEN_NAME, TOOLBAR_TOKENS)
  // The reading scope for the row's morph transition (sys.motion overrides).
  const md = useMaterialTheme()
  // The live interaction drives the icon AND the real label Text's per-state
  // content rows (hovered/focused/pressed icon|label-text.color). Their
  // defaults equal the resting row today, so a theme override is what proves
  // the rows are read.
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
  // Accessible name in BOTH states (collapsed pill is icon-only):
  // explicit `accessibilityLabel` > `label` > icon NAME humanized
  // ("arrow-back" → "arrow back"); an element icon carries no name —
  // the item falls back to a generic action name there.
  const a11yLabel = () =>
    props.item().accessibilityLabel
    ?? props.item().label
    ?? (typeof props.item().icon === 'string'
      ? (props.item().icon as string).replace(/-/g, ' ')
      : 'action')
  const colors = () =>
    floatingToolbarColors(
      {
        selected: props.selected(),
        disabled: props.disabled(),
        interaction: interaction(),
      },
      tokens,
    )
  /**
   * The label reveals only while expanded (the legacy labeled form; the
   * hub's expanded state reveals content).
   */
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
      onHoverMove={ripple.touchProps.onHoverMove}
      onHoverIn={() => {
        if (!props.disabled())
          hovered.set(true)
      }}
      onHoverOut={() => {
        hovered.set(false)
        ripple.touchProps.onHoverOut()
      }}
      onFocus={() => {
        if (!props.disabled())
          focused.set(true)
      }}
      onBlur={() => focused.set(false)}
      onPressDown={() => {
        if (props.disabled())
          return
        pressed.set(true)
        ripple.touchProps.onPressDown()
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
          // The 48dp minimum touch target in BOTH states (androidx: 24dp
          // icons in 48dp-min IconButtons): the cross axis pins at the
          // cell size, the label grows the main axis (the container hugs).
          height: props.horiz()
            ? ITEMS.cell
            : undefined,
          width: props.horiz()
            ? undefined
            : ITEMS.cell,
          minHeight: ITEMS.cell,
          minWidth: ITEMS.cell,
          // Expanded labeled metrics (hub-silent projections, recorded in
          // the JSON): 8dp side padding + 8dp icon-label gap inline / 4dp
          // under the icon.
          paddingLeft: props.horiz() && showLabel()
            ? ITEMS.expandedPadding
            : 0,
          paddingRight: props.horiz() && showLabel()
            ? ITEMS.expandedPadding
            : 0,
          columnGap: props.horiz() && showLabel()
            ? ITEMS.expandedIconLabelSpace
            : 0,
          rowGap: !props.horiz() && showLabel()
            ? ITEMS.expandedStackSpace
            : 0,
          flexDirection: props.horiz()
            ? 'row'
            : 'column',
          alignItems: 'center',
          justifyContent: 'center',
          backgroundColor: colors().container,
          borderRadius: ITEMS.shape === 'full'
            ? ITEMS.cell / 2
            : 0,
          transitionProperty: 'backgroundColor',
          ...springTransition(springFrom(md, MORPH_SPRING_TOKEN)),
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
        ITEMS.iconSize,
        colors().content,
        props.disabled(),
        tokens.standard.disabled.icon.opacity(),
      )}
      {showLabel()
        ? (
            <Text
              style={[
                // (HOUSE EXTENSION) comp.toolbar.item.labelText.type — derived from
                // the five label-medium column rows.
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
 * The trailing overflow trigger: a 48dp MoreVert pill opening the
 * existing Menu with the actions that do not fit (hub guidelines §
 * Resizing/Floating: "put them in an overflow menu in the trailing slot"
 * — specs.md:76 is the floating-toolbar token note). Each hidden action
 * stays reachable and reports exactly like a visible row.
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
  /** The trigger's own component tokens (md.comp.toolbar.*). */
  const tokens = useCompTokens<ToolbarTokenContract>(TOOLBAR_TOKEN_NAME, TOOLBAR_TOKENS)
  const colors = () => floatingToolbarColors({}, tokens)

  return (
    <View
      testID={props.testID}
      style={{ position: 'relative', width: ITEMS.cell, height: ITEMS.cell }}
    >
      <View
        role="button"
        accessibilityLabel="More actions"
        testID={`${props.testID}-button`}
        onPress={() => open.set(!open())}
        onTouchStart={ripple.touchProps.onTouchStart}
        onHoverMove={ripple.touchProps.onHoverMove}
        onHoverOut={ripple.touchProps.onHoverOut}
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
          width: ITEMS.cell,
          height: ITEMS.cell,
          alignItems: 'center',
          justifyContent: 'center',
          backgroundColor: colors().container,
          borderRadius: ITEMS.cell / 2,
          overflow: 'hidden',
        }}
        hoverStyle={{ backgroundColor: colors().hoverBackground }}
        focusStyle={{ backgroundColor: colors().focusBackground }}
      >
        {IS_ANDROID
          ? null
          : ripple.ink(colors().stateLayer)}
        <Icon name="more-vert" size={ITEMS.iconSize} color={colors().content} />
      </View>
      <Menu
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

/**
 * The floating toolbar: a contextual action pill that collapses/
 * expands (see the header for the hub geometry).
 */
export function FloatingToolbar(props: FloatingToolbarProps) {
  // Reactive: a closure, not a captured boolean, so a later `direction`
  // prop change re-lays the toolbar (jsx-and-components.md §Props — a
  // const read once would keep the first direction forever).
  const horiz = () => props.direction !== 'vertical'
  const mode = () => props.overflow ?? 'none'
  /**
   * The toolbar's own component tokens (md.comp.toolbar.*), bound to the
   * nearest theme — an unregistered toolbar still renders its defaults.
   */
  const tokens = useCompTokens<ToolbarTokenContract>(TOOLBAR_TOKEN_NAME, TOOLBAR_TOKENS)
  // The reading scope for the container's color morph (sys.motion overrides).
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
    LayoutAnimation.configureNext(EXPAND_LAYOUT_SPRING)
  })

  const capacity = () =>
    floatingToolbarOverflowCapacity({
      count: props.items.length,
      available: availableMain(),
      itemMain: ITEMS.cell,
      overflowMain: ITEMS.cell,
      // md.comp.toolbar.floating.container.between-space.
      betweenSpace: tokens.floating.container.betweenSpace(),
      // androidx's symmetric ContentPadding measurement (the hub publishes
      // only the leading/trailing rows; see ./tokens.json measurements).
      padding: CONTAINER.contentPadding,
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
  const containerRadius = () => cornerRadius(tokens.floating.container.shape(), crossSize())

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
      testID={props.testID}
      class={props.class}
      onLayout={(bounds) => {
        measuredMain.set(horiz()
          ? bounds.size.width
          : bounds.size.height)
        props.onLayout?.(bounds)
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
          // androidx top/bottom ContentPadding measurement.
          paddingTop: CONTAINER.contentPadding,
          paddingBottom: CONTAINER.contentPadding,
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
          ...springTransition(springFrom(md, MORPH_SPRING_TOKEN)),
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
