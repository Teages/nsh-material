/**
 * MD3 Expressive docked toolbar for nsh — the docked member of the
 * toolbar family: geometry from ./tokens.json's `docked`
 * block and COLORS from COMPONENT TOKENS (md.comp.docked-toolbar.*) in
 * ./tokens.ts, both transcribed from the hub
 * components/toolbars/specs.md + guidelines.md (the source deltas live in
 * the token file's header).
 *
 * ── Platform note (recorded in the matrix) ─────────────────────────────
 * Compose ships NO docked/plain Toolbar: the MD3 spec's docked family
 * exists only in the site spec (the Expressive update replaced the
 * baseline bottom app bar with it). The floating pair in androidx is the
 * only toolbar implementation there, so every docked geometry/color value
 * is hub-sourced; the item touch target reuses the shared standard
 * color set's button row (and the same 48dp accessibility floor the
 * floating set cites). The two house projections are marked in the JSON:
 * the 8dp FAB gap and the 200ms exit motion.
 *
 * ── Geometry ───────────────────────────────────────────────────────────
 * - Container: 64dp high, full width, 16dp leading/trailing space, 32dp
 *   default between-item spacing (4dp minimum), corner-none, surface-
 *   container. "The docked toolbar’s container spans the full width of
 *   the window" and "Avoid applying rounded corners" (guidelines §
 *   Anatomy/Container).
 * - Items: 48dp icon pills (24dp icons), the standard color set's
 *   unselected/selected/disabled rows. Docked toolbars may use square
 *   buttons (guidelines), but the standard selected button container row
 *   is corner-full; the cell uses the same pill as the floating family so
 *   the two read as one system.
 * - Arrangements: start/center/end map to the flexbox main axis
 *   (guidelines § Resizing/Docked: evenly spaced compact, centered
 *   medium+, edge-aligned key actions).
 * - FAB: an optional `fab` slot inside the bar (guidelines § Toolbars &
 *   FABs; the docked token set has no FAB rows — the 8dp gap reuses the
 *   floating FAB set's between-space and is recorded as houseProjection).
 * - Overflow: trailing actions that do not fit move into the same Menu
 *   the floating toolbar uses (guidelines: "If more actions are needed,
 *   use an overflow menu"). The capacity reads the measured root width;
 *   the docked bar always spans its host, so 100%-width layout means the
 *   measurement is the available run (no hug feedback).
 * - Exit-always: `scrollBehavior: "exit-always"` takes the caller's
 *   `scrollOffset` (wire it to a Scroll's onScroll), hides the bar when
 *   the content scrolls down, and re-enters it when the user scrolls back
 *   up — the androidx exitAlwaysScrollBehavior semantics, applied to the
 *   hub's "Docked toolbars can either remain on the screen during scroll,
 *   or animate offscreen" (guidelines § Behavior/Scrolling).
 *
 * Reactivity: bodies run once; every prop/signal read sits in a JSX
 * expression or an accessor. The measured width and exit state are
 * signals; the overflow report is an effect keyed on the fit.
 */

import type { Bounds, JSX } from "nsh";
import { effect, platform, signal, Text, View } from "nsh";

import { Icon, type IconName } from "../../foundation/icon";
import { Menu, MenuItem } from "../menu";
import { createRipple } from "../../foundation/ripple";
import {
  STATE_LAYER_OPACITY,
  type TypeRole,
  cornerRadius,
  stateLayerBackground,
  typeStyle,
  withAlpha,
} from "../../foundation/theme";
import { type ComponentTokenTree, useCompTokens } from "../../foundation/component-tokens";
import {
  DOCKED_TOOLBAR_TOKENS,
  type DockedToolbarTokenContract,
} from "./tokens";
import type { FloatingToolbarItem, FloatingToolbarOverflowState } from "../floating-toolbar";
import data from "./tokens.json";

export * from "./tokens";

/** Single press feedback: Android draws the native ripple; other
 * platforms render the ported ./ripple ink (the floating-toolbar
 * precedent). */
const IS_ANDROID = platform.os === "android";

export type DockedToolbarArrangement = "start" | "center" | "end";
export type DockedToolbarVariant = "standard" | "vibrant";
export type DockedToolbarScrollBehavior = "fixed" | "exit-always";

export interface DockedToolbarProps {
  /** The actions, in order (same item shape as FloatingToolbar). */
  items: FloatingToolbarItem[];
  /** The selected action's id (standard/vibrant selected button rows). */
  value?: string;
  onChange?: (id: string) => void;
  /** Momentary action reporting (fires for enabled visible and overflow
   * actions). */
  onItemPress?: (id: string) => void;
  disabledIds?: string[];
  /** Leading / centered / trailing group (default "start"). */
  arrangement?: DockedToolbarArrangement;
  /** Standard (default) or vibrant color configuration. */
  variant?: DockedToolbarVariant;
  /** An optional FAB placed inside the bar (guidelines § Toolbars & FABs). */
  fab?: JSX.Element;
  /** Which end the attached FAB sits at (default "end"). */
  fabPosition?: "start" | "end";
  /** "menu" (default, the hub overflow treatment) moves trailing actions
   * that do not fit into a MoreVert menu; "none" always renders them. */
  overflow?: "none" | "menu";
  /** `"exit-always"` hides the bar when `scrollOffset` grows (content
   * scrolling down) and re-enters it when the offset shrinks. */
  scrollBehavior?: DockedToolbarScrollBehavior;
  /** The content scroll offset (points), wired from a Scroll's onScroll. */
  scrollOffset?: number;
  /** Reports every visibility flip of exit-always (`true` = on screen). */
  onVisibilityChange?: (visible: boolean) => void;
  /** Reports the resolved overflow state (same shape as FloatingToolbar). */
  onOverflowChange?: (state: FloatingToolbarOverflowState) => void;
  /** Reports the real root frame (headless geometry evidence). */
  onLayout?: (bounds: Bounds) => void;
  /** Reports each item's real frame (arrangement evidence). */
  onItemLayout?: (id: string, bounds: Bounds) => void;
  /** Reports the attached FAB slot's real frame (overflow/clipping
   * evidence; relative to the docked bar). */
  onFabLayout?: (bounds: Bounds) => void;
  class?: string;
  style?: any;
  testID?: string;
}

interface DockedData {
  container: {
    height: number;
    leadingSpace: number;
    trailingSpace: number;
    maxSpacing: number;
    minSpacing: number;
    shape: "none";
  };
  item: { iconSize: number; cell: number; shape: "full"; labelRole: TypeRole };
  arrangement: Record<DockedToolbarArrangement, "flex-start" | "center" | "flex-end">;
  fab: { gap: number; size: number };
  exit: { hideDistance: number; durationMs: number };
}

const DOCKED = (data as unknown as { docked: DockedData }).docked;
export const DOCKED_TOOLBAR = DOCKED;

/** The flexbox main-axis resolver behind `arrangement` (exported for the
 * arrangement tests; the hub's three docked layouts map to the box ends). */
export function dockedToolbarJustifyContent(
  arrangement: DockedToolbarArrangement,
): "flex-start" | "center" | "flex-end" {
  if (arrangement === "center") return "center";
  if (arrangement === "end") return "flex-end";
  return "flex-start";
}

/** The pure capacity resolver behind the docked overflow menu. The FAB
 * slot is reserved like a visible child: `fabReserve` = the MEASURED FAB
 * slot width + its 8dp gap (56dp is only the pre-measurement fallback in
 * the renderer; the JSON's docked.fab houseProjection records both
 * numbers), so a bar with a wider caller-supplied FAB engages overflow
 * earlier than one with a 56dp FAB. All lengths are points; `available`
 * is the measured bar width. */
export function dockedToolbarOverflowCapacity(input: {
  count: number;
  available: number;
  itemMain: number;
  overflowMain: number;
  betweenSpace: number;
  padding: number;
  fabReserve: number;
}): number {
  const count = Math.max(0, input.count);
  if (input.available <= 0) return count;
  const natural =
    input.padding +
    input.fabReserve +
    count * input.itemMain +
    Math.max(0, count - 1) * input.betweenSpace;
  if (natural <= input.available) return count;
  const fitted = Math.floor(
    (input.available -
      input.padding -
      input.overflowMain -
      input.fabReserve) /
      (input.itemMain + input.betweenSpace),
  );
  return Math.max(0, Math.min(count - 1, fitted));
}

/** The toolbar container color of a color configuration, read from the
 * component token tree (md.comp.docked-toolbar.<variant>.container).
 *
 * `tokens` is the tree the caller bound in its body (./component-tokens'
 * `useCompTokens("docked-toolbar", DOCKED_TOOLBAR_TOKENS)`); it is REQUIRED, so the
 * resolver never binds a tree itself and a caller cannot observe a different
 * value than the one the bar painted. */
export function dockedToolbarContainerColor(
  variant: DockedToolbarVariant = "standard",
  tokens: ComponentTokenTree<DockedToolbarTokenContract>,
): string {
  return tokens[variant].container();
}

/** The resolved colors of one docked action for a variant + state, read from
 * the component token tree (md.comp.docked-toolbar.*). Same evidence boundary
 * as floatingToolbarColors: headless tests can only read TEXT spans, so the
 * fixture binds probe Texts to this resolver. Pure token reads: call it inside
 * JSX/computed when it must be reactive. */
export function dockedToolbarColors(
  state: {
    variant?: DockedToolbarVariant;
    selected?: boolean;
    disabled?: boolean;
  },
  tokens: ComponentTokenTree<DockedToolbarTokenContract>,
): { container: string; content: string; stateLayer: string } {
  const set = tokens[state.variant ?? "standard"];
  // The per-state rows (selected re-fills the pill; the plain rows are the
  // bar's own container/content roles).
  const row = state.selected ? set.selected : set;
  if (state.disabled) {
    return {
      container: row.container(),
      // disabled.icon/label-text.color = on-surface @0.38.
      content: set.disabled.content(),
      // Unused while disabled (the engine skips hover/focus/active);
      // reported for completeness.
      stateLayer: row.stateLayer(),
    };
  }
  return {
    container: row.container(),
    content: row.content(),
    stateLayer: row.stateLayer(),
  };
}

function DockedItem(props: {
  item: () => FloatingToolbarItem;
  variant: () => DockedToolbarVariant;
  selected: () => boolean;
  disabled: () => boolean;
  testID: () => string;
  onPress: (id: string) => void;
  /** The docked between-item spacing after this cell (0 for the last
   * action when no overflow trigger follows). */
  trailingSpace: () => number;
  onItemLayout?: (id: string, bounds: Bounds) => void;
}) {
  const ripple = createRipple();
  /** The cell's own component tokens (md.comp.docked-toolbar.*), bound to the
   * nearest theme — a cell renders unregistered through its defaults. */
  const tokens = useCompTokens<DockedToolbarTokenContract>("docked-toolbar", DOCKED_TOOLBAR_TOKENS);
  const colors = () =>
    dockedToolbarColors(
      {
        variant: props.variant(),
        selected: props.selected(),
        disabled: props.disabled(),
      },
      tokens,
    );
  const layered = (alpha: number): string =>
    stateLayerBackground(colors().container, colors().stateLayer, alpha);
  const a11yLabel = () =>
    props.item().accessibilityLabel ??
    props.item().label ??
    (typeof props.item().icon === "string"
      ? (props.item().icon as string).replace(/-/g, " ")
      : "action");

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
      onLayout={(bounds) => {
        ripple.touchProps.onLayout(bounds);
        props.onItemLayout?.(props.item().id, bounds);
      }}
      android={{
        ripple: {
          color: withAlpha(colors().stateLayer, STATE_LAYER_OPACITY.pressed),
          foreground: true,
        },
      }}
      style={{
        width: DOCKED.item.cell,
        height: DOCKED.item.cell,
        minWidth: DOCKED.item.cell,
        marginRight: props.trailingSpace(),
        minHeight: DOCKED.item.cell,
        alignItems: "center",
        justifyContent: "center",
        backgroundColor: colors().container,
        borderRadius: cornerRadius(DOCKED.item.shape, DOCKED.item.cell),
        overflow: "hidden",
      }}
      hoverStyle={{ backgroundColor: layered(STATE_LAYER_OPACITY.hover) }}
      focusStyle={{ backgroundColor: layered(STATE_LAYER_OPACITY.focus) }}
    >
      {IS_ANDROID ? null : ripple.ink(colors().stateLayer)}
      {typeof props.item().icon === "string" ? (
        <Icon
          name={props.item().icon as IconName}
          size={DOCKED.item.iconSize}
          color={colors().content}
        />
      ) : props.disabled() ? (
        <View style={{ opacity: tokens.standard.disabled.opacity() }}>
          {props.item().icon as JSX.Element}
        </View>
      ) : (
        (props.item().icon as JSX.Element)
      )}
    </View>
  );
}

function DockedOverflowTrigger(props: {
  hiddenItems: () => FloatingToolbarItem[];
  variant: () => DockedToolbarVariant;
  selected: (id: string) => boolean;
  disabled: (id: string) => boolean;
  onPress: (id: string) => void;
  testID: string;
}) {
  const open = signal(false);
  const ripple = createRipple();
  /** The trigger's own component tokens (md.comp.docked-toolbar.*). */
  const tokens = useCompTokens<DockedToolbarTokenContract>("docked-toolbar", DOCKED_TOOLBAR_TOKENS);
  const colors = () => dockedToolbarColors({ variant: props.variant() }, tokens);
  const layered = (alpha: number): string =>
    stateLayerBackground(colors().container, colors().stateLayer, alpha);
  return (
    <View
      testID={props.testID}
      style={{ position: "relative", width: DOCKED.item.cell, height: DOCKED.item.cell }}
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
          width: DOCKED.item.cell,
          height: DOCKED.item.cell,
          alignItems: "center",
          justifyContent: "center",
          backgroundColor: colors().container,
          borderRadius: DOCKED.item.cell / 2,
          overflow: "hidden",
        }}
        hoverStyle={{ backgroundColor: layered(STATE_LAYER_OPACITY.hover) }}
        focusStyle={{ backgroundColor: layered(STATE_LAYER_OPACITY.focus) }}
      >
        {IS_ANDROID ? null : ripple.ink(colors().stateLayer)}
        <Icon name="more-vert" size={DOCKED.item.iconSize} color={colors().content} />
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

/** The docked toolbar: a full-width 64dp bar for global page actions. */
export function DockedToolbar(props: DockedToolbarProps) {
  /** The bar's own component tokens (md.comp.docked-toolbar.*), bound to the
   * nearest theme — an unregistered bar still renders its defaults. */
  const tokens = useCompTokens<DockedToolbarTokenContract>("docked-toolbar", DOCKED_TOOLBAR_TOKENS);
  const measuredWidth = signal(0);
  // The caller's `fab` is arbitrary JSX: measure its real slot width and
  // use it for the capacity. 56dp is only the first-layout fallback
  // (DOCKED.fab.size); the wrapper is flexShrink:0 so an oversized FAB
  // overflows the bar instead of silently compressing the measured slot.
  const fabSlotWidth = signal(0);
  const hidden = signal(false);
  const variant = () => props.variant ?? "standard";
  const arrangement = () => props.arrangement ?? "start";
  const availableWidth = () => measuredWidth();
  const capacity = () => {
    const padding = DOCKED.container.leadingSpace + DOCKED.container.trailingSpace;
    // The attached FAB occupies a real child slot at either end of the
    // row: reserve its MEASURED width + 8dp gap. Until the wrapper has
    // laid out once, use the 56dp expanded FAB row as the documented
    // fallback (JSON docked.fab).
    const measuredFab = fabSlotWidth();
    const fabReserve =
      props.fab != null
        ? (measuredFab > 0 ? measuredFab : DOCKED.fab.size) + DOCKED.fab.gap
        : 0;
    return dockedToolbarOverflowCapacity({
      count: props.items.length,
      available: availableWidth(),
      itemMain: DOCKED.item.cell,
      overflowMain: DOCKED.item.cell,
      betweenSpace: DOCKED.container.maxSpacing,
      padding,
      fabReserve,
    });
  };
  const visibleCount = () => (props.overflow === "none" ? props.items.length : capacity());
  const visibleItems = () => props.items.slice(0, visibleCount());
  const hiddenItems = () => props.items.slice(visibleCount());
  const overflowing = () => props.overflow !== "none" && hiddenItems().length > 0;
  const justify = () => dockedToolbarJustifyContent(arrangement());

  // Exit-always: compare successive offsets; a growing offset (content
  // scrolling down) hides the bar, a shrinking one re-enters it.
  let prevOffset = props.scrollOffset ?? 0;
  effect(() => {
    const behavior = props.scrollBehavior ?? "fixed";
    const offset = props.scrollOffset ?? 0;
    if (behavior !== "exit-always") {
      prevOffset = offset;
      if (hidden()) {
        hidden.set(false);
        props.onVisibilityChange?.(true);
      }
      return;
    }
    const delta = offset - prevOffset;
    prevOffset = offset;
    if (Math.abs(delta) < 0.5) return;
    if (delta > 0 && offset > 0) {
      if (!hidden()) {
        hidden.set(true);
        props.onVisibilityChange?.(false);
      }
    } else if (delta < 0) {
      if (hidden()) {
        hidden.set(false);
        props.onVisibilityChange?.(true);
      }
    }
  });

  let prevReport = "";
  effect(() => {
    const visible = visibleCount();
    const hiddenCount = props.items.length - visible;
    const key = `${props.fab != null ? "fab" : "nofab"}:${visible}:${hiddenCount}`;
    if (key === prevReport) return;
    prevReport = key;
    props.onOverflowChange?.({
      visible,
      hidden: hiddenCount,
      overflow: hiddenCount > 0,
    });
  });

  const press = (id: string) => {
    props.onItemPress?.(id);
    props.onChange?.(id);
  };

  const handleFabLayout = (bounds: Bounds) => {
    if (props.fab != null) fabSlotWidth.set(bounds.size.width);
    props.onFabLayout?.(bounds);
  };

  const rows = (items: () => FloatingToolbarItem[]) => (
    <Each of={items()} key={(item) => item.id}>
      {(item, index) => (
        <DockedItem
          item={item}
          variant={variant}
          selected={() => props.value === item().id}
          disabled={() => props.disabledIds?.includes(item().id) ?? false}
          testID={() => (props.testID ? `${props.testID}-${item().id}` : item().id)}
          onPress={press}
          trailingSpace={() =>
            overflowing() || index() < visibleCount() - 1
              ? DOCKED.container.maxSpacing
              : 0
          }
          onItemLayout={props.onItemLayout}
        />
      )}
    </Each>
  );

  return (
    <View
      role="toolbar"
      testID={props.testID}
      class={props.class}
      onLayout={(bounds) => {
        measuredWidth.set(bounds.size.width);
        props.onLayout?.(bounds);
      }}
      style={[
        {
          width: "100%",
          height: DOCKED.container.height,
          paddingLeft: DOCKED.container.leadingSpace,
          paddingRight: DOCKED.container.trailingSpace,
          paddingTop: (DOCKED.container.height - DOCKED.item.cell) / 2,
          paddingBottom: (DOCKED.container.height - DOCKED.item.cell) / 2,
          flexDirection: "row",
          alignItems: "center",
          justifyContent: justify(),
          // Between-item spacing is a trailing margin on each action cell
          // (0 after the last action), so the FAB's own 8dp gap is exact
          // and each item's onLayout origin stays relative to the bar.
          // md.comp.toolbar.docked.container.color + shape (corner-none).
          backgroundColor: dockedToolbarContainerColor(variant(), tokens),
          borderRadius: cornerRadius(
            DOCKED.container.shape,
            DOCKED.container.height,
          ),
          transform: [{ translateY: hidden() ? DOCKED.exit.hideDistance : 0 }],
          transitionProperty: "transform",
          transitionDuration: DOCKED.exit.durationMs,
          transitionTimingFunction: "ease-out",
        },
        props.style,
      ]}
    >
      <If when={props.fabPosition === "start" && props.fab != null}>
        <View
          style={{ marginRight: DOCKED.fab.gap, flexShrink: 0 }}
          onLayout={handleFabLayout}
        >
          {props.fab}
        </View>
      </If>
      {rows(visibleItems)}
      {overflowing() ? (
        <DockedOverflowTrigger
          hiddenItems={hiddenItems}
          variant={variant}
          selected={(id) => props.value === id}
          disabled={(id) => props.disabledIds?.includes(id) ?? false}
          onPress={press}
          testID={`${props.testID ?? "docked-toolbar"}-overflow`}
        />
      ) : null}
      <If when={props.fabPosition !== "start" && props.fab != null}>
        <View
          style={{ marginLeft: DOCKED.fab.gap, flexShrink: 0 }}
          onLayout={handleFabLayout}
        >
          {props.fab}
        </View>
      </If>
    </View>
  );
}
