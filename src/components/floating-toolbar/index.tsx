/**
 * MD3 Expressive floating toolbar for nsh, rebuilt on the token-data
 * architecture (L1 ./floating-toolbar/tokens.ts + ./tokens.json
 * + sys.json → L2 ../../foundation/theme.ts → this renderer; ../button-group/index.tsx is the closest
 * anchor — the same one-LayoutAnimation machinery and per-item press hosts,
 * ../button/index.tsx the reference implementation).
 *
 * ── What this component IS (public contract unchanged) ────────────────
 * A contextual action pill that floats above content: `direction`
 * "horizontal" (default) or "vertical", `expanded` CONTROLLED by the
 * caller (flip it from a toggle or a scroll-direction signal), items
 * report presses through `onItemPress` (momentary actions) and
 * `onChange` + `value` (the selected item's pill), `disabledIds` gate
 * items. What CHANGED under the hub data (all recorded in
 * floating-toolbar.json's legacyDelta notes): the toolbar is 64dp in its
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
 * ── Where every value comes from (floating-toolbar.json cites) ────────
 * - Container: 64dp cross-size, 8dp content padding (androidx
 *   ContentPadding = 8 all around), 4dp between-space, corner-full,
 *   level3 elevation, surface-container fill (md.comp.toolbar.floating +
 *   standard.container.color).
 * - Items: 24dp icons in 48dp pills (androidx ContentPadding kdoc: 24dp
 *   icons in IconButtons meeting the 48dp minimum touch target; hub
 *   accessibility: "All elements need a minimum 48x48dp target area";
 *   guidelines: no square icon buttons in floating toolbars → corner-
 *   full pills). Expanded labeled metrics (8dp icon-label gap and side
 *   padding, vertical stack gap 4, label-md) are hub-silent house
 *   projections recorded in the JSON.
 * - Colors: COMPONENT TOKENS (md.comp.floating-toolbar.*) in
 *   ./floating-toolbar/tokens.ts — the standard set: unselected content
 *   on-surface-variant over the surface-container fill, selected content
 *   on-secondary-container over secondary-container, disabled content
 *   on-surface @0.38 (the container keeps its per-state fill; the
 *   pre-rebuild whole-cell 38% fade is replaced by the token rows). State
 *   layers: on-surface-variant / on-secondary-container at the md.sys.state
 *   opacities (the pre-rebuild on-surface layer color is corrected to the
 *   token rows). The source deltas live in the token file's header.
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
 * the CDP runtime wave's job (docs/tokens.md).
 */

import type { Bounds, JSX } from "nsh";
import { effect, LayoutAnimation, Scroll, signal } from "nsh";
import { Text, View, platform } from "nsh";

import { Icon, type IconName } from "../../foundation/icon";
import { Menu, MenuItem } from "../menu";
import { createRipple } from "../../foundation/ripple";
import {
  STATE_LAYER_OPACITY,
  type ElevationLevel,
  type SpringToken,
  type TypeRole,
  cornerRadius,
  elevationStyle,
  spring,
  springTransition,
  stateLayerBackground,
  typeStyle,
  withAlpha,
} from "../../foundation/theme";
import { type ComponentTokenTree, useCompTokens } from "../../foundation/component-tokens";
import {
  FLOATING_TOOLBAR_TOKENS,
  type FloatingToolbarTokenContract,
} from "./tokens";
import data from "./tokens.json";

export * from "./tokens";

/** An icon slot: a name from ./icon (sized + colored by the component)
 * or a caller-built element (caller owns size and color). */
export type FloatingToolbarIcon = IconName | JSX.Element;

export interface FloatingToolbarItem {
  id: string;
  /** Shown beside the icon while expanded (icons only while collapsed).
   * Falls back into the item's accessible name. */
  label?: string;
  /** The action's icon: a name (recommended — colored per the selection
   * and disabled states) or an element (caller owns its color). */
  icon: FloatingToolbarIcon;
  /** What screen readers read for the item (the collapsed pill is
   * icon-only, so an accessible name is required). Falls back to
   * `label`, then the icon name humanized ("arrow-back" → "arrow back").
   */
  accessibilityLabel?: string;
}

export interface FloatingToolbarProps {
  /** The actions, in order. */
  items: FloatingToolbarItem[];
  /** CONTROLLED: whether the items' labels are revealed (false = the
   * icons-only pill). The caller drives it — a toggle or a
   * scroll-direction signal (the hub's scrollBehavior approximation). */
  expanded: boolean;
  /** The selected item's id — optional; when given, the item draws the
   * pill (md.comp.toolbar.standard.selected.button.container.color) in
   * both states. */
  value?: string;
  /** Called with a pressed item's id (single-select reporting). */
  onChange?: (id: string) => void;
  /** Also called with every enabled item press (momentary actions). */
  onItemPress?: (id: string) => void;
  /** "horizontal" (default) or "vertical" (VerticalFloatingToolbar). */
  direction?: "horizontal" | "vertical";
  /** Ids that ignore presses and draw the disabled content tokens. */
  disabledIds?: string[];
  /** Extra classes, merged after the component's own (layout only). */
  class?: string;
  /** Extra style, merged over the component's own. */
  style?: any;
  /** Test id of the toolbar; each item gets `<testID>-<id>`. */
  testID?: string;
  /** How actions that do not fit behave (default `"none"`, the legacy
   * hugging pill). `"menu"` is the hub's overflow treatment (the trailing
   * actions move into a MoreVert menu); `"scroll"` is the opt-in androidx
   * toolbar-content scroll technique. The capacity is computed from the
   * measured main-axis frame (or `maxSize` when the host already knows
   * its available run). */
  overflow?: "none" | "menu" | "scroll";
  /** The available main-axis run in points (width horizontal / height
   * vertical). When omitted, the toolbar measures its own rendered frame
   * with `onLayout`. Demos inside an explicitly narrow/short box pass the
   * box's run so the measurement cannot feed back into the overflow
   * decision. */
  maxSize?: number;
  /** Reports the real toolbar frame (`onLayout`) — headless geometry
   * evidence for the overflow/scroll tests. */
  onLayout?: (bounds: Bounds) => void;
  /** Reports the resolved overflow state whenever the measured capacity,
   * item count or mode changes: how many actions are hidden behind the
   * trailing overflow menu (0 with `"scroll"`/`"none"`). */
  onOverflowChange?: (state: FloatingToolbarOverflowState) => void;
}

/** What `onOverflowChange` reports: the trailing actions that do not fit
 * in the measured toolbar run. */
export interface FloatingToolbarOverflowState {
  visible: number;
  hidden: number;
  overflow: boolean;
}

/** The pure capacity resolver behind `overflow: "menu"`: how many leading
 * actions fit before the trailing overflow trigger. All lengths are in
 * points; `available` is the measured (or explicitly capped) main-axis
 * run, `itemMain` the 48dp touch target, `overflowMain` the trigger's own
 * 48dp. Exported so the data/geometry tests can pin the arithmetic
 * without a layout engine: with 48dp cells, 4dp between-space, 8dp
 * padding and a 48dp trigger, a 200dp run fits two visible actions plus
 * the trigger (16 + 2*48 + 2*4 + 48 = 168) — a third action would need
 * 220dp. */
export function floatingToolbarOverflowCapacity(input: {
  count: number;
  available: number;
  itemMain: number;
  overflowMain: number;
  betweenSpace: number;
  padding: number;
}): number {
  const count = Math.max(0, input.count);
  if (input.available <= 0) return count;
  const natural =
    count * input.itemMain +
    Math.max(0, count - 1) * input.betweenSpace +
    2 * input.padding;
  if (natural <= input.available) return count;
  const fitted = Math.floor(
    (input.available - 2 * input.padding - input.overflowMain) /
      (input.itemMain + input.betweenSpace),
  );
  return Math.max(0, Math.min(count - 1, fitted));
}

/** Typed views over the JSON data (JSON values arrive widened to string;
 * the cast documents the schema, which is ours and reviewed by tests). */
interface ContainerData {
  crossSize: number;
  contentPadding: number;
  betweenSpace: number;
  shape: "full";
  elevation: ElevationLevel;
}
interface ItemsData {
  iconSize: number;
  cell: number;
  shape: "full";
  typeRole: TypeRole;
  expandedIconLabelSpace: number;
  expandedPadding: number;
  expandedStackSpace: number;
}
const CONTAINER = data.container as unknown as ContainerData;
const ITEMS = data.items as unknown as ItemsData;

/** The expand-morph spring projection (the JSON's motion.expandMorph):
 * ONE LayoutAnimation config — AnimatedValue cannot bind width/height,
 * and LayoutAnimation expresses springs as a damping fraction + duration
 * (see the JSON's appliedNote). Read from the data so the renderer and
 * the tests share one source. */
const MORPH_SPRING_DAMPING = data.motion.expandMorph.springDamping as number;
const MORPH_SPRING_DURATION = data.motion.expandMorph.springDurationMs as number;
const MORPH_SPRING_TOKEN = data.motion.expandMorph.spring as SpringToken;

/** The one config for both directions of the collapsed↔expanded morph:
 * frames spring (update), entering/leaving labels fade (create/delete —
 * the JSON's labelFade property "opacity"). */
const EXPAND_LAYOUT_SPRING: import("nsh").LayoutAnimationConfig = {
  duration: MORPH_SPRING_DURATION,
  update: { type: "spring", springDamping: MORPH_SPRING_DAMPING },
  create: { type: "spring", springDamping: MORPH_SPRING_DAMPING, property: "opacity" },
  delete: { type: "spring", springDamping: MORPH_SPRING_DAMPING, property: "opacity" },
};

/** Single press feedback: Android's native ripple draws the pressed
 * state (the state-layer color at the pressed alpha); other platforms
 * render the ported ./ripple ink (see the header). */
const IS_ANDROID = platform.os === "android";

/** The colors of one item for a selection/disabled state, read from the
 * component token tree (md.comp.floating-toolbar.*) — null = no container
 * override (the disabled row has none, so the item keeps its per-state fill).
 *
 * `tokens` is the tree the caller bound in its body (./component-tokens'
 * `useCompTokens("floating-toolbar", FLOATING_TOOLBAR_TOKENS)`); it is REQUIRED, so the
 * resolver never binds a tree itself and a caller cannot observe a different
 * value than the one painted.
 *
 * Exported because the headless tests can only read TEXT spans (spanStyle):
 * the fixture binds probe Texts to this same resolver — the CDP probe is the
 * visual cross-check (docs/tokens.md). Pure token reads: call it inside
 * JSX/computed when it must be reactive. */
export function floatingToolbarColors(
  state: {
    selected?: boolean;
    disabled?: boolean;
  },
  tokens: ComponentTokenTree<FloatingToolbarTokenContract>,
): { container: string | null; content: string; stateLayer: string } {
  const selected = state.selected ?? false;
  // The per-state rows (the disabled branch keeps the same container and
  // reports the layer for completeness — the engine skips hover/focus/active
  // while disabled).
  const row = selected ? tokens.selected : tokens.unselected;
  if (state.disabled) {
    return {
      // No disabled container row: the item keeps its per-state fill.
      container: row.container(),
      content: tokens.disabled.content(),
      // Unused while disabled; reported for completeness.
      stateLayer: row.stateLayer(),
    };
  }
  return {
    container: row.container(),
    content: row.content(),
    stateLayer: row.stateLayer(),
  };
}

/** Renders an icon slot per the icon contract (name → sized + colored
 * Icon; element → untouched). A disabled element icon fades at the
 * disabled content opacity on its slot (it owns its color); named icons
 * arrive pre-colored. */
function renderIconSlot(
  spec: FloatingToolbarIcon,
  size: number,
  color: string,
  disabled: boolean,
  disabledOpacity: number,
): JSX.Element {
  const icon =
    typeof spec === "string" ? <Icon name={spec as IconName} size={size} color={color} /> : spec;
  return disabled ? <View style={{ opacity: disabledOpacity }}>{icon}</View> : icon;
}

/** The floating toolbar: a contextual action pill that collapses/
 * expands (see the header for the hub geometry). */
/** One action row of the floating toolbar: its own ripple instance and
 * accessor closures live for the row's lifetime (Each keeps rows by id).
 * Module-level so the normal row, the overflow-visible rows and the
 * scroll-mode rows share one renderer (a body-level boolean captured
 * once would freeze the direction/expansion — every read stays inside
 * the closures). */
function FloatingToolbarRow(props: {
  item: () => FloatingToolbarItem;
  horiz: () => boolean;
  expanded: () => boolean;
  selected: () => boolean;
  disabled: () => boolean;
  testID: () => string;
  onPress: (id: string) => void;
}) {
  const ripple = createRipple();
  /** The row's own component tokens (md.comp.floating-toolbar.*), bound to
   * the nearest theme — a row renders unregistered through its defaults. */
  const tokens = useCompTokens<FloatingToolbarTokenContract>("floating-toolbar", FLOATING_TOOLBAR_TOKENS);
  const label = () => props.item().label;
  // Accessible name in BOTH states (collapsed pill is icon-only):
  // explicit `accessibilityLabel` > `label` > icon NAME humanized
  // ("arrow-back" → "arrow back"); an element icon carries no name —
  // the item falls back to a generic action name there.
  const a11yLabel = () =>
    props.item().accessibilityLabel ??
    props.item().label ??
    (typeof props.item().icon === "string"
      ? (props.item().icon as string).replace(/-/g, " ")
      : "action");
  const colors = () =>
    floatingToolbarColors(
      { selected: props.selected(), disabled: props.disabled() },
      tokens,
    );
  /** The flat state-layer for hover/focus: pre-blended into the opaque
   * per-state fill (theme stateLayerBackground). */
  const layered = (alpha: number): string =>
    stateLayerBackground(colors().container, colors().stateLayer, alpha);
  /** The label reveals only while expanded (the legacy labeled form; the
   * hub's expanded state reveals content). */
  const showLabel = () => props.expanded() && label() != null;

  return (
    <View
      role="button"
      disabled={props.disabled()}
      accessibilityLabel={a11yLabel()}
      accessibilityState={props.selected() ? { selected: true } : undefined}
      testID={props.testID()}
      onPress={() => {
        if (props.disabled()) return;
        props.onPress(props.item().id);
      }}
      onTouchStart={(e) => {
        if (!props.disabled()) ripple.touchProps.onTouchStart(e);
      }}
      onHoverMove={ripple.touchProps.onHoverMove}
      onHoverOut={ripple.touchProps.onHoverOut}
      onPressDown={() => {
        if (!props.disabled()) ripple.touchProps.onPressDown();
      }}
      onPressUp={ripple.touchProps.onPressUp}
      onLayout={ripple.touchProps.onLayout}
      android={{
        ripple: {
          color: withAlpha(colors().stateLayer, STATE_LAYER_OPACITY.pressed),
          foreground: true,
        },
      }}
      style={[
        {
          // The 48dp minimum touch target in BOTH states (androidx: 24dp
          // icons in 48dp-min IconButtons): the cross axis pins at the
          // cell size, the label grows the main axis (the container hugs).
          height: props.horiz() ? ITEMS.cell : undefined,
          width: props.horiz() ? undefined : ITEMS.cell,
          minHeight: ITEMS.cell,
          minWidth: ITEMS.cell,
          // Expanded labeled metrics (hub-silent projections, recorded in
          // the JSON): 8dp side padding + 8dp icon-label gap inline / 4dp
          // under the icon.
          paddingLeft: props.horiz() && showLabel() ? ITEMS.expandedPadding : 0,
          paddingRight: props.horiz() && showLabel() ? ITEMS.expandedPadding : 0,
          columnGap: props.horiz() && showLabel() ? ITEMS.expandedIconLabelSpace : 0,
          rowGap: !props.horiz() && showLabel() ? ITEMS.expandedStackSpace : 0,
          flexDirection: props.horiz() ? "row" : "column",
          alignItems: "center",
          justifyContent: "center",
          backgroundColor: colors().container ?? undefined,
          borderRadius: ITEMS.shape === "full" ? ITEMS.cell / 2 : 0,
          transitionProperty: "backgroundColor",
          ...springTransition(spring(MORPH_SPRING_TOKEN)),
          // Clips this item's ink to its own rounded frame.
          overflow: "hidden",
        },
      ]}
      hoverStyle={{ backgroundColor: layered(STATE_LAYER_OPACITY.hover) }}
      focusStyle={{ backgroundColor: layered(STATE_LAYER_OPACITY.focus) }}
    >
      {/* The pressed ink (non-Android): clipped by this item's own rounded
          frame; color = the item's state-layer color, selection-aware. */}
      {IS_ANDROID ? null : ripple.ink(colors().stateLayer)}
      {renderIconSlot(
        props.item().icon,
        ITEMS.iconSize,
        colors().content,
        props.disabled(),
        tokens.disabled.opacity(),
      )}
      {showLabel() ? (
        <Text
          style={[
            typeStyle(ITEMS.typeRole),
            { color: colors().content, textAlign: props.horiz() ? undefined : "center" },
          ]}
        >
          {label() as string}
        </Text>
      ) : null}
    </View>
  );
}

/** The trailing overflow trigger: a 48dp MoreVert pill opening the
 * existing Menu with the actions that do not fit (hub guidelines §
 * Resizing/Floating: "put them in an overflow menu in the trailing slot"
 * — specs.md:76 is the floating-toolbar token note). Each hidden action
 * stays reachable and reports exactly like a visible row. */
function FloatingToolbarOverflowTrigger(props: {
  horiz: () => boolean;
  hiddenItems: () => FloatingToolbarItem[];
  selected: (id: string) => boolean;
  disabled: (id: string) => boolean;
  onPress: (id: string) => void;
  testID: string;
}) {
  const open = signal(false);
  const ripple = createRipple();
  /** The trigger's own component tokens (md.comp.floating-toolbar.*). */
  const tokens = useCompTokens<FloatingToolbarTokenContract>("floating-toolbar", FLOATING_TOOLBAR_TOKENS);
  const colors = () => floatingToolbarColors({}, tokens);
  const layered = (alpha: number): string =>
    stateLayerBackground(colors().container, colors().stateLayer, alpha);

  return (
    <View
      testID={props.testID}
      style={{ position: "relative", width: ITEMS.cell, height: ITEMS.cell }}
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
            color: withAlpha(colors().stateLayer, STATE_LAYER_OPACITY.pressed),
            foreground: true,
          },
        }}
        style={{
          width: ITEMS.cell,
          height: ITEMS.cell,
          alignItems: "center",
          justifyContent: "center",
          backgroundColor: colors().container ?? undefined,
          borderRadius: ITEMS.cell / 2,
          overflow: "hidden",
        }}
        hoverStyle={{ backgroundColor: layered(STATE_LAYER_OPACITY.hover) }}
        focusStyle={{ backgroundColor: layered(STATE_LAYER_OPACITY.focus) }}
      >
        {IS_ANDROID ? null : ripple.ink(colors().stateLayer)}
        <Icon name="more-vert" size={ITEMS.iconSize} color={colors().content} />
      </View>
      <Menu
        open={open()}
        onDismiss={() => open.set(false)}
        align="top"
        testID={`${props.testID}-menu`}
      >
        <Each of={props.hiddenItems()} key={(item) => item.id}>
          {(item) => (
            <MenuItem
              label={item().label ?? item().id}
              icon={item().icon}
              selected={props.selected(item().id)}
              disabled={props.disabled(item().id)}
              testID={`${props.testID}-menu-${item().id}`}
              onPress={() => {
                props.onPress(item().id);
                open.set(false);
              }}
            />
          )}
        </Each>
      </Menu>
    </View>
  );
}

/** The floating toolbar: a contextual action pill that collapses/
 * expands (see the header for the hub geometry). */
export function FloatingToolbar(props: FloatingToolbarProps) {
  // Reactive: a closure, not a captured boolean, so a later `direction`
  // prop change re-lays the toolbar (jsx-and-components.md §Props — a
  // const read once would keep the first direction forever).
  const horiz = () => props.direction !== "vertical";
  const mode = () => props.overflow ?? "none";
  /** The toolbar's own component tokens (md.comp.floating-toolbar.*), bound
   * to the nearest theme — an unregistered toolbar still renders its
   * defaults. */
  const tokens = useCompTokens<FloatingToolbarTokenContract>("floating-toolbar", FLOATING_TOOLBAR_TOKENS);
  // The measured main-axis run is the overflow input when the host does
  // not already pin `maxSize` (onLayout reports the real frame; the
  // demos' narrow/short boxes pass maxSize so hiding rows cannot feed
  // back into the available run).
  const measuredMain = signal(0);
  const availableMain = () => props.maxSize ?? measuredMain();

  // Announce the frame change BEFORE the caller's commit lands: the
  // effect re-runs when the controlled `expanded` prop changes; nsh
  // flushes ops after a turn's JS has run and a layout-animation command
  // LEADS the batch it lands in, so the very commit the caller's signal
  // write produces animates.
  let prevExpanded = props.expanded;
  effect(() => {
    const expanded = props.expanded;
    if (expanded === prevExpanded) return;
    prevExpanded = expanded;
    LayoutAnimation.configureNext(EXPAND_LAYOUT_SPRING);
  });

  const capacity = () =>
    floatingToolbarOverflowCapacity({
      count: props.items.length,
      available: availableMain(),
      itemMain: ITEMS.cell,
      overflowMain: ITEMS.cell,
      betweenSpace: CONTAINER.betweenSpace,
      padding: CONTAINER.contentPadding,
    });
  const visibleCount = () => (mode() === "menu" ? capacity() : props.items.length);
  const visibleItems = () => props.items.slice(0, visibleCount());
  const hiddenItems = () => props.items.slice(visibleCount());
  const overflowing = () => mode() === "menu" && hiddenItems().length > 0;

  // Report the resolved overflow state (headless caption evidence); keyed
  // on the counts so a re-layout with the same fit does not re-fire.
  let prevReport = "";
  effect(() => {
    const visible = visibleCount();
    const hidden = props.items.length - visible;
    const key = `${mode()}:${visible}:${hidden}`;
    if (key === prevReport) return;
    prevReport = key;
    props.onOverflowChange?.({ visible, hidden, overflow: mode() === "menu" && hidden > 0 });
  });

  // Body runs once: static data resolves at the module level; the radii
  // derive from the pinned cross sizes (corner "full" = half the min
  // side — exact numbers keep any radius transition step-free).
  const containerRadius = cornerRadius(CONTAINER.shape, CONTAINER.crossSize);
  // The selection re-fill springs like every sibling's color morph.
  const colorMorph = springTransition(spring(MORPH_SPRING_TOKEN));

  const itemRow = (item: () => FloatingToolbarItem) => (
    <FloatingToolbarRow
      item={item}
      horiz={horiz}
      expanded={() => props.expanded}
      selected={() => props.value === item().id}
      disabled={() => props.disabledIds?.includes(item().id) ?? false}
      testID={() => (props.testID ? `${props.testID}-${item().id}` : item().id)}
      onPress={(id) => {
        props.onItemPress?.(id);
        props.onChange?.(id);
      }}
    />
  );

  const rows = (items: () => FloatingToolbarItem[]) => (
    <Each of={items()} key={(item) => item.id}>
      {(item) => itemRow(item)}
    </Each>
  );

  return (
    <View
      role="toolbar"
      testID={props.testID}
      class={props.class}
      onLayout={(bounds) => {
        measuredMain.set(horiz() ? bounds.size.width : bounds.size.height);
        props.onLayout?.(bounds);
      }}
      style={[
        {
          // The 64dp cross-axis token: height for rows, width for
          // columns; the main axis hugs the items.
          height: horiz() ? CONTAINER.crossSize : undefined,
          width: horiz() ? undefined : CONTAINER.crossSize,
          // Overflow/scroll modes cap the main axis at the host's run.
          // An explicit maxSize is the stable input; without one the
          // measured frame is capped at 100% of the parent.
          maxWidth: horiz()
            ? mode() === "none"
              ? undefined
              : props.maxSize ?? "100%"
            : undefined,
          maxHeight: !horiz()
            ? mode() === "none"
              ? undefined
              : props.maxSize ?? "100%"
            : undefined,
          // md.comp.toolbar.floating container.leading/trailing-space +
          // the androidx top/bottom ContentPadding rows.
          padding: CONTAINER.contentPadding,
          // md.comp.toolbar.floating container.between-space.
          gap: CONTAINER.betweenSpace,
          flexDirection: horiz() ? "row" : "column",
          // Hug the items: the container is only as big as needed
          // (guidelines Resizing/Floating) — never stretch to the parent.
          alignSelf: "flex-start",
          alignItems: "flex-start",
          backgroundColor: tokens.container(),
          borderRadius: containerRadius,
          ...elevationStyle(CONTAINER.elevation),
          ...colorMorph,
        },
        props.style,
      ]}
    >
      {mode() === "scroll" ? (
        <Scroll
          horizontal={horiz()}
          scrollbar={false}
          testID={props.testID ? `${props.testID}-scroller` : undefined}
          style={{
            flexShrink: 1,
            maxWidth: horiz() ? "100%" : undefined,
            maxHeight: horiz() ? undefined : "100%",
            minWidth: 0,
            minHeight: 0,
          }}
        >
          <View
            style={{
              flexDirection: horiz() ? "row" : "column",
              gap: CONTAINER.betweenSpace,
              alignItems: "flex-start",
            }}
          >
            {rows(() => props.items)}
          </View>
        </Scroll>
      ) : (
        rows(visibleItems)
      )}
      {overflowing() ? (
        <FloatingToolbarOverflowTrigger
          horiz={horiz}
          hiddenItems={hiddenItems}
          selected={(id) => props.value === id}
          disabled={(id) => props.disabledIds?.includes(id) ?? false}
          onPress={(id) => {
            props.onItemPress?.(id);
            props.onChange?.(id);
          }}
          testID={`${props.testID ?? "toolbar"}-overflow`}
        />
      ) : null}
    </View>
  );
}
