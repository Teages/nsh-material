/**
 * MD3 lists for nsh — `List` (the grouping surface) and `ListItem`, rebuilt
 * on the token-data architecture (L1 component tokens ./tokens.ts +
 * ./tokens.json's non-color columns + sys.json → L2 ../../foundation/theme.ts → this
 * renderer; ../button/index.tsx is the reference implementation this follows).
 * Sources: hub docs/components/lists (md.comp.list — the common set mixes
 * baseline and EXPRESSIVE rows; the expressive variant is applied per the R8
 * precedent) + androidx ListItem.kt / ListItemDefaults.kt / ListTokens.kt.
 * Colors are cited in ./tokens.ts, geometry in the JSON; the notes
 * below only carry the renderer's own decisions.
 *
 * ── Anatomy (hub measurements) ─────────────────────────────────────────
 * A row is [leading slot?] [content column] [trailing text? icon/element?]
 * with 16dp side paddings, 12dp between-slot gaps and 10dp top/bottom
 * spaces, MIN-height 56/72/88 by line count (one-line / two-line /
 * three-line — androidx's ListItemType: overline+supporting → 3 lines,
 * either alone → 2). Slots are INTRINSIC width (androidx has no fixed slot
 * box; the pre-rebuild 40px leading wrapper is retired); the content column
 * flexes so it stays the largest slot. At the three-line height every slot
 * TOP-aligns (hub: "when height is 88dp or taller: Top"), otherwise rows
 * center their content.
 *
 * ── Expressive shape ladder ────────────────────────────────────────────
 * Rows morph their corner per state — rest extra-small (4), hover medium
 * (12), focus/pressed large (16), selected large (16) — on the fast-spatial
 * spring (androidx animates exactly these shapes on FastSpatial; the CSS
 * projection is the Button corner-morph approximation). Disabled rows keep
 * the rest shape.
 *
 * ── Selection / disabled colors ────────────────────────────────────────
 * `selected` fills the container secondary-container and recolors ALL
 * content on-secondary-container (the hub's selected rows — the pre-rebuild
 * headline-only md-primary tint is retired). `disabled` dims content to
 * on-surface @0.38 (no whole-row opacity); a SELECTED disabled row paints
 * the translucent on-surface @0.38 container (hub row; androidx's default
 * keeps the plain surface — delta recorded in the JSON).
 *
 * ── Press feedback (single ripple strategy, ./ripple header) ───────────
 * Only rows with `onPress` are press hosts (androidx's standard ListItem has
 * no interaction either). Hover/focus are flat state-layer blends on the
 * row itself; pressed is the Material ink — Android's native ripple
 * (on-surface @0.10, the hub pressed state-layer rows) or the ported ink
 * elsewhere, clipped by the row's own morphing frame. No overlay children.
 *
 * ── Expand group (md.comp.list.expand, ./tokens.json §expand) ────
 * `ListExpandGroup` is the hub's folder-like expand interaction ("list
 * items containing other list items can expand and collapse in a
 * folder-like manner"): the header is a plain pressable ListItem whose
 * trailing slot holds the corner-full expand chip — surface collapsed,
 * surface-container expanded, icon on-surface in both (the token set's
 * exact rows); children reveal/collapse under one LayoutAnimation spring
 * (the fab expandMorph projection — Animated cannot bind height). The
 * header reports accessibilityState.expanded via ListItem's additive
 * `expanded` prop.
 *
 * ── Long press (foundation gestures, no component token set) ──────────
 * ListItem passes `onLongPress` through (the View primitive — the
 * rich-tooltip reveal path). The selection-mode semantics it serves are
 * the caller's: "to select an item and enter selection mode, long press
 * the item... to select additional items, tap each of them" (hub
 * docs/foundations/interaction/selection.md).
 *
 * ── Swipe to dismiss (androidx SwipeToDismissBox — no md.comp.list set)
 * `SwipeToDismiss` wraps a row: the caller's `background` slot sits
 * behind it (androidx's backgroundContent contract) and a horizontal
 * drag slides the row. The gesture is the slider's PanResponder recipe —
 * claim on a horizontally dominant move only, so the row's press stays a
 * press and vertical scrolls win. Settle follows androidx: the projected
 * position (offset + velocity·0.2, the gestures doc's snap idiom) past
 * the 56dp positional threshold — direction-gated per the
 * enableDismissFromStartToEnd/EndToStart params — springs the row off on
 * defaultSpatial (the drawer's navigation-grade settle) and reports
 * onDismiss when it lands; anything less springs back.
 * Values + sources in ./tokens.json §dismiss.
 *
 * ── Compatibility ──────────────────────────────────────────────────────
 * The public API is a backward-compatible superset of the pre-rebuild one
 * (headline/supporting/leading/trailing/onPress/disabled/selected/class/
 * style/testID): playground/fixtures/search-view.tsx and
 * playground/fixtures/library.tsx keep compiling and passing with the R7
 * search-view tests. Additions:
 * `overline`, `trailingText`, icon-name slots (leading/trailing accept an
 * IconName or an element, the Button contract), List `variant:
 * "segmented"`, the `onLongPress`/`expanded` row props, the
 * `ListExpandGroup` expandable group, `SwipeToDismiss` +
 * `SwipeDismissDirection`, and the `listExpandColors` resolver.
 *
 * Reactivity: component bodies run once per mount — the component token
 * tree is bound once in the body and every token/state read lives in a JSX
 * expression or the per-row `computed` colors, so theme, appearance and
 * selection changes re-resolve.
 */

import type { JSX, LayoutAnimationConfig, PressEvent } from "nsh";
import { computed, createAnimatedValue, effect, LayoutAnimation, PanResponder, signal } from "nsh";
import { Text, View, platform } from "nsh";

import { useCompTokens } from "../../foundation/component-tokens";
import type { AnimatedColor, ComponentTokenTree } from "../../foundation/component-tokens";
import { Icon, type IconName } from "../../foundation/icon";
import { LIST_TOKENS, type ListTokenContract } from "./tokens";
import { createRipple } from "../../foundation/ripple";
import {
  STATE_LAYER_OPACITY,
  blend,
  type CornerToken,
  type SpringToken,
  type TypeRole,
  cornerRadius,
  spring,
  springConfig,
  springTransition,
  typeStyle,
  withAlpha,
} from "../../foundation/theme";
import data from "./tokens.json";

export * from "./tokens";

/** An icon slot: a name from ./icon (drawn by the row at the expressive
 * 20dp in the state's icon color — the spec-true path) or a caller-built
 * element (caller owns size and color: avatars, checkboxes, radios,
 * switches compose here per the hub's slot guidance). */
export type ListItemSlot = IconName | JSX.Element;

export interface ListProps {
  /** The rows (usually `ListItem`s, dividers between them). */
  children?: JSX.Element;
  /** Visual style: "standard" (default, contiguous rows) or "segmented"
   * (Expressive — rows separated by the 2dp md.comp.list.segmented.gap). */
  variant?: "standard" | "segmented";
  /** Layout-only classes for the caller (visual overrides go through
   * `style`, which merges after the component's own styles). */
  class?: string;
  /** Extra style, merged over the component's own (wins). */
  style?: any;
  testID?: string;
}

export interface ListItemProps {
  /** The primary text (label-text: body-large). */
  headline: string;
  /** The secondary text (supporting-text: body-medium, one line
   * ellipsized); makes the row two-line (72dp). */
  supporting?: string;
  /** Small text above the headline (overline: label-small). With
   * `supporting` it makes the row three-line (88dp); alone, two-line. */
  overline?: string;
  /** Leading element or icon name (an icon name draws at the expressive
   * 20dp in the state's leading-icon color). */
  leading?: ListItemSlot;
  /** Trailing element or icon name (drawn at 20dp in the state's
   * trailing-icon color). */
  trailing?: ListItemSlot;
  /** Trailing meta text (the hub's "Trailing text": label-small, e.g. a
   * timestamp), rendered left of the `trailing` slot. */
  trailingText?: string;
  /** Makes the row pressable (an implied button — the only rows that
   * ripple). */
  onPress?: (e?: PressEvent) => void;
  /** A press held for the long-press delay (the View primitive, the
   * rich-tooltip path). The foundation selection-mode semantics it
   * serves — "to select an item and enter selection mode, long press
   * the item" (hub interaction/selection.md) — are the caller's: the
   * press handler does not follow a long press. */
  onLongPress?: (e?: PressEvent) => void;
  /** Reports accessibilityState.expanded (expandable rows — the
   * ListExpandGroup header; visual state stays the caller's). */
  expanded?: boolean;
  /** Blocks presses and dims the content (0.38). */
  disabled?: boolean;
  /** Fills the container secondary-container and recolors all content
   * on-secondary-container. */
  selected?: boolean;
  /** Layout-only classes for the caller (visual overrides go through
   * `style`, which merges after the component's own styles). */
  class?: string;
  /** Extra style, merged over the component's own (wins). */
  style?: any;
  testID?: string;
}

/** Typed view over the JSON data (JSON values arrive widened to string;
 * the cast documents the schema, which is ours and reviewed by tests). The
 * COLOR tables are component tokens now (./tokens.ts) — the JSON
 * carries only geometry, type roles and the expand chip's size. */
interface ListData {
  container: { shape: CornerToken; segmentedGap: number };
  item: {
    heights: { oneLine: number; twoLine: number; threeLine: number };
    spacing: { leading: number; trailing: number; top: number; bottom: number; between: number };
    type: { headline: TypeRole; supporting: TypeRole; overline: TypeRole; trailingText: TypeRole };
    iconSize: { value: number };
  };
  shapes: {
    rest: CornerToken;
    hover: CornerToken;
    focus: CornerToken;
    pressed: CornerToken;
    selected: CornerToken;
    pressSpring: SpringToken;
  };
  expand: {
    containerShape: CornerToken;
    trailingIconShape: CornerToken;
    chipSize: number;
  };
  dismiss: { positionalThreshold: number; velocityThreshold: number };
}

const D = data as unknown as ListData;

/** Android gets its pressed feedback from the native ripple (see the
 * header); other platforms render the ported ink. */
const IS_ANDROID = platform.os === "android";

// Module-level constants — the static (theme-independent) fragments are
// computed once, keeping the per-row render lean (rows mount inside Each
// loops; the R8-verify engine findings note per-frame mount cost).
const HEADLINE_TYPE = typeStyle(D.item.type.headline);
const SUPPORTING_TYPE = typeStyle(D.item.type.supporting);
const OVERLINE_TYPE = typeStyle(D.item.type.overline);
const TRAILING_TEXT_TYPE = typeStyle(D.item.type.trailingText);
const R_REST = cornerRadius(D.shapes.rest, 0);
const R_HOVER = cornerRadius(D.shapes.hover, 0);
const R_FOCUS = cornerRadius(D.shapes.focus, 0);
const R_PRESSED = cornerRadius(D.shapes.pressed, 0);
const R_SELECTED = cornerRadius(D.shapes.selected, 0);
const SHAPE_TRANSITION = {
  transitionProperty: "backgroundColor, borderRadius",
  ...springTransition(spring(D.shapes.pressSpring)),
};
/** The expand/reveal layout spring — the fab/floating-toolbar
 * EXPAND_LAYOUT_SPRING (fastSpatial projected over medium2: damping 0.9 /
 * 250ms; Animated cannot bind height, the navigation-rail finding). */
const EXPAND_LAYOUT_SPRING: LayoutAnimationConfig = {
  duration: 250,
  update: { type: "spring", springDamping: 0.9 },
  create: { type: "spring", springDamping: 0.9, property: "opacity" },
  delete: { type: "spring", springDamping: 0.9, property: "opacity" },
};
const EXPAND_RADIUS = cornerRadius(D.expand.containerShape, 0);
const EXPAND_CHIP_RADIUS = cornerRadius(D.expand.trailingIconShape, 0);

/** The resolved colors of a row for a state, read from the component token
 * tree (md.comp.list.*).
 *
 * This is the SAME resolver the component runs and the same paths a theme's
 * `useTheme().comp.list.*` reads, so a caller cannot observe a different
 * value than the one painted. Exported because headless tests can only read
 * TEXT spans (spanStyle) — the container, state layers and icons are
 * Views/Canvas — so the fixture binds probe Texts to this same resolver and
 * passes the tree it bound in its body; the CDP probe is the visual
 * cross-check (docs/tokens.md verification status). The hover/focus
 * backgrounds pre-blend over the state's container (theme
 * stateLayerBackground semantics); the disabled rows' blends are reported
 * for completeness but never render (the engine skips interaction states
 * while disabled). Pure data resolution: call it inside JSX/computed when
 * it must be reactive. */
export function listItemColors(
  state: {
    selected?: boolean;
    disabled?: boolean;
  },
  tokens: ComponentTokenTree<ListTokenContract>,
): {
  container: string;
  headline: AnimatedColor;
  supporting: AnimatedColor;
  overline: AnimatedColor;
  leadingIcon: string;
  trailingIcon: string;
  trailingText: AnimatedColor;
  /** The hub state-layer color (the ripple/ink base, full alpha). */
  stateLayer: string;
  /** The native ripple / ported ink color: stateLayer at the pressed
   * state-layer alpha. */
  ripple: string;
  hoverBackground: string;
  focusBackground: string;
} {
  const layer = tokens.stateLayer();
  const ripple = withAlpha(layer, STATE_LAYER_OPACITY.pressed);
  if (state.disabled) {
    // The disabled rows are already the on-surface @0.38 derivations.
    const content = tokens.disabled.content();
    const container = state.selected
      ? tokens.disabled.selectedContainer()
      : tokens.container();
    return {
      container,
      headline: content,
      supporting: content,
      overline: content,
      leadingIcon: content,
      trailingIcon: content,
      trailingText: content,
      stateLayer: layer,
      ripple,
      hoverBackground: blend(container, layer, STATE_LAYER_OPACITY.hover),
      focusBackground: blend(container, layer, STATE_LAYER_OPACITY.focus),
    };
  }
  const selected = state.selected ?? false;
  const row = selected ? tokens.selected : tokens;
  const container = row.container();
  const content = row.text.headline();
  const muted = row.text.supporting();
  return {
    container,
    headline: content,
    supporting: muted,
    overline: row.text.overline(),
    leadingIcon: row.leadingIcon(),
    trailingIcon: row.trailingIcon(),
    trailingText: row.text.trailing(),
    stateLayer: layer,
    ripple,
    hoverBackground: blend(container, layer, STATE_LAYER_OPACITY.hover),
    focusBackground: blend(container, layer, STATE_LAYER_OPACITY.focus),
  };
}

/** The resolved colors of the expand group (md.comp.list.expand.* —
 * ./tokens.ts): the trailing chip's container + icon and the
 * group/item container. Exported for the headless probe-fixture pattern
 * (same evidence boundary as listItemColors; the tree is a required
 * parameter). Pure data: call it inside JSX/computed when it must be
 * reactive. */
export function listExpandColors(
  state: { expanded?: boolean },
  tokens: ComponentTokenTree<ListTokenContract>,
): {
  chipContainer: AnimatedColor;
  chipIcon: string;
  itemContainer: AnimatedColor;
} {
  const expanded = state.expanded ?? false;
  return {
    chipContainer: expanded ? tokens.expand.chip.expanded() : tokens.expand.chip.collapsed(),
    chipIcon: tokens.expand.chipIcon(),
    itemContainer: tokens.expand.itemContainer(),
  };
}

/** The line count of a row configuration — androidx's ListItemType
 * derivation (overline + supporting → 3; either alone → 2; else 1).
 * Pure data: safe to call from tests. */
export function listItemLines(props: { supporting?: string; overline?: string }): 1 | 2 | 3 {
  if (props.overline != null && props.supporting != null) return 3;
  if (props.overline != null || props.supporting != null) return 2;
  return 1;
}

/** The min container height for a line count (56/72/88). */
export function listItemHeight(lines: 1 | 2 | 3): number {
  return lines === 3
    ? D.item.heights.threeLine
    : lines === 2
      ? D.item.heights.twoLine
      : D.item.heights.oneLine;
}

/** Renders a slot per the icon contract (name → sized + colored Icon;
 * element → untouched). */
function renderSlot(
  spec: ListItemSlot | undefined,
  color: string,
): JSX.Element | null {
  if (spec === undefined) return null;
  return typeof spec === "string" ? (
    <Icon name={spec as IconName} size={D.item.iconSize.value} color={color} />
  ) : (
    spec
  );
}

/** The surface that groups list items: the hub's container rows (surface
 * fill, corner-large rounding — the caller's `style` wins over both) plus
 * the segmented variant's 2dp row gaps. Dividers between rows are the
 * caller's (`<Divider inset="both" />` matches the list divider's 16/16
 * inset rows). */
export function List(props: ListProps) {
  /** The List's own component tokens (md.comp.list.*), bound to the nearest
   * theme (bound in the body — a context lookup happens once). */
  const tokens = useCompTokens<ListTokenContract>("list", LIST_TOKENS);
  return (
    <View
      role="list"
      testID={props.testID}
      class={props.class}
      style={[
        {
          width: "100%",
          flexDirection: "column",
          backgroundColor: tokens.container(),
          borderRadius: cornerRadius(D.container.shape, 0),
          rowGap: props.variant === "segmented" ? D.container.segmentedGap : undefined,
        },
        props.style,
      ]}
    >
      {props.children}
    </View>
  );
}

/** One row of a list: leading slot, overline/headline/supporting column
 * and trailing slots. A row with `onPress` is a button (role button,
 * accessibilityState.selected/.disabled, the MD3 state layers + ink
 * ripple); without one it is plain content (the androidx standard
 * ListItem's no-interaction contract).
 *
 * Lean-render note: rows mount inside Each loops — the static fragments
 * live at module level and each row allocates exactly one `computed`
 * (colors) and one ripple state machine. */
export function ListItem(props: ListItemProps) {
  const ripple = createRipple();
  /** The row's own component tokens (md.comp.list.*), bound to the nearest
   * theme. Bound here, in the body, because a context lookup happens once;
   * this is also why an UNREGISTERED row still renders: the defaults live in
   * the component's definition, not in the app's theme. */
  const tokens = useCompTokens<ListTokenContract>("list", LIST_TOKENS);
  const colors = computed(() =>
    listItemColors({ selected: props.selected, disabled: props.disabled }, tokens),
  );
  // Reactive accessor (the body runs once per mount; the reads must stay
  // inside JSX expressions so toggling supporting/overline re-derives).
  const lines = () => listItemLines(props);

  return (
    <View
      testID={props.testID}
      role={props.onPress ? "button" : undefined}
      disabled={props.disabled}
      onPress={props.onPress}
      onLongPress={props.onLongPress}
      accessibilityLabel={props.headline}
      accessibilityState={{
        selected: props.selected ?? false,
        disabled: props.disabled,
        expanded: props.expanded,
      }}
      onTouchStart={(e) => {
        if (!props.disabled) ripple.touchProps.onTouchStart(e);
      }}
      onHoverMove={ripple.touchProps.onHoverMove}
      onHoverOut={ripple.touchProps.onHoverOut}
      onPressDown={() => {
        if (!props.disabled) ripple.touchProps.onPressDown();
      }}
      onPressUp={ripple.touchProps.onPressUp}
      onLayout={ripple.touchProps.onLayout}
      android={
        props.onPress
          ? { ripple: { color: colors().ripple, foreground: true } }
          : undefined
      }
      class={props.class}
      style={[
        {
          flexDirection: "row",
          // The hub measurements: everything centers vertically except at
          // the three-line height, where slots top-align.
          alignItems: lines() === 3 ? "flex-start" : "center",
          minHeight: listItemHeight(lines()),
          paddingLeft: D.item.spacing.leading,
          paddingRight: D.item.spacing.trailing,
          paddingTop: D.item.spacing.top,
          paddingBottom: D.item.spacing.bottom,
          columnGap: D.item.spacing.between,
          borderRadius: props.selected ? R_SELECTED : R_REST,
          backgroundColor: colors().container,
          ...SHAPE_TRANSITION,
          // The row's own frame clips its pressed ink (the morphing
          // borderRadius above moves the clip with the state).
          overflow: "hidden",
        },
        props.style,
      ]}
      // The shape ladder rides the interaction styles with the state
      // layers (selected rows rest at large and stay there); pressed has
      // NO background here — the ink IS the pressed feedback (the Button
      // precedent; a blend would double it on non-Android platforms).
      hoverStyle={
        props.onPress
          ? {
              backgroundColor: colors().hoverBackground,
              borderRadius: props.selected ? R_SELECTED : R_HOVER,
            }
          : undefined
      }
      focusStyle={
        props.onPress
          ? {
              backgroundColor: colors().focusBackground,
              borderRadius: props.selected ? R_SELECTED : R_FOCUS,
            }
          : undefined
      }
      activeStyle={
        props.onPress ? { borderRadius: props.selected ? R_SELECTED : R_PRESSED } : undefined
      }
    >
      {/* The pressed ink (non-Android): clipped by this row's own rounded,
          morphing frame; color = the hub state-layer color (on-surface for
          selected and unselected rows alike). */}
      {!IS_ANDROID && props.onPress ? ripple.ink(colors().stateLayer) : null}
      {renderSlot(props.leading, colors().leadingIcon)}
      <View style={{ flex: 1 }}>
        <If when={props.overline != null}>
          <Text style={[OVERLINE_TYPE, { color: colors().overline }]}>{props.overline}</Text>
        </If>
        <Text style={[HEADLINE_TYPE, { color: colors().headline }]}>{props.headline}</Text>
        <If when={props.supporting != null}>
          <Text
            style={[SUPPORTING_TYPE, { color: colors().supporting }]}
            numberOfLines={1}
          >
            {props.supporting}
          </Text>
        </If>
      </View>
      <If when={props.trailingText != null}>
        <Text style={[TRAILING_TEXT_TYPE, { color: colors().trailingText }]}>
          {props.trailingText}
        </Text>
      </If>
      <If when={props.trailing != null}>
        <View style={{ alignItems: "center", justifyContent: "center" }}>
          {renderSlot(props.trailing, colors().trailingIcon)}
        </View>
      </If>
    </View>
  );
}

/** A folder-like expandable group (md.comp.list.expand — ./tokens.json
 * §expand; hub lists guidelines §Behavior: "list items containing other
 * list items can expand and collapse in a folder-like manner"): the
 * `children` rows reveal/collapse under the header — a plain pressable
 * ListItem whose trailing slot carries the corner-full expand chip
 * (surface collapsed / surface-container expanded, icon on-surface — the
 * token set's rows; glyph swap expand-more/expand-less and the 40dp chip
 * size are the recorded renderer decisions where the set is silent).
 * `expanded`/`onExpandedChange` follow the fab's controlled-or-internal
 * contract; the toggle animates as one LayoutAnimation spring. */
export interface ListExpandGroupProps {
  /** The header row's primary text. */
  headline: string;
  /** The header row's secondary text. */
  supporting?: string;
  /** The header row's leading slot. */
  leading?: ListItemSlot;
  /** The rows revealed when expanded. */
  children?: JSX.Element;
  /** Controlled expanded state; leave off for internal state. */
  expanded?: boolean;
  /** Reported on every toggle (after the internal state flips). */
  onExpandedChange?: (expanded: boolean) => void;
  /** Layout-only classes for the caller. */
  class?: string;
  /** Extra style, merged over the component's own (wins). */
  style?: any;
  testID?: string;
}

export function ListExpandGroup(props: ListExpandGroupProps) {
  /** The expand set's component tokens (md.comp.list.expand.*), bound to the
   * nearest theme (bound in the body — a context lookup happens once). */
  const tokens = useCompTokens<ListTokenContract>("list", LIST_TOKENS);
  const internal = signal(props.expanded ?? false);
  const expanded = () => {
    // internal() is read in BOTH modes on purpose: an unread signal node
    // is collected by the graph ("not a live signal" on the next set).
    const mine = internal();
    return props.expanded === undefined ? mine : props.expanded;
  };
  const colors = computed(() => listExpandColors({ expanded: expanded() }, tokens));
  // The layout spring is announced from an effect (the fab's
  // expanded-watcher precedent), not the press handler: the commit it
  // animates is the state flip itself, wherever it comes from.
  let announced = props.expanded ?? false;
  effect(() => {
    const value = expanded();
    if (value === announced) return;
    announced = value;
    LayoutAnimation.configureNext(EXPAND_LAYOUT_SPRING);
  });
  const toggle = () => {
    const next = !expanded();
    // Controlled: the prop is the truth (the owner flips it through
    // onExpandedChange); the internal value only drives the uncontrolled
    // mode.
    if (props.expanded === undefined) internal.set(next);
    props.onExpandedChange?.(next);
  };
  return (
    <View
      testID={props.testID}
      class={props.class}
      style={[
        {
          width: "100%",
          flexDirection: "column",
          backgroundColor: colors().itemContainer,
          borderRadius: EXPAND_RADIUS,
          overflow: "hidden",
        },
        props.style,
      ]}
    >
      <ListItem
        headline={props.headline}
        supporting={props.supporting}
        leading={props.leading}
        onPress={toggle}
        expanded={expanded()}
        testID={props.testID != null ? `${props.testID}-head` : undefined}
        trailing={
          <View
            testID={props.testID != null ? `${props.testID}-chip` : undefined}
            style={{
              width: D.expand.chipSize,
              height: D.expand.chipSize,
              borderRadius: EXPAND_CHIP_RADIUS,
              alignItems: "center",
              justifyContent: "center",
              backgroundColor: colors().chipContainer,
            }}
          >
            <Icon
              name={expanded() ? "expand-less" : "expand-more"}
              size={D.item.iconSize.value}
              color={colors().chipIcon}
            />
          </View>
        }
      />
      <If when={expanded()}>{props.children}</If>
    </View>
  );
}

/** The directions of a swipe dismissal (androidx SwipeToDismissBoxValue:
 * StartToEnd swipes in the reading direction, EndToStart against it). */
export type SwipeDismissDirection = "startToEnd" | "endToStart";

/** Swipe-to-dismiss around a row (androidx SwipeToDismissBox — no
 * md.comp.list set; ./tokens.json §dismiss): the caller's
 * `background` slot sits behind the row (androidx backgroundContent) and
 * a horizontal drag slides the row over it. The gesture is the slider's
 * PanResponder recipe (the repo's proven drag+press coexistence): never
 * claim on touch-down — the row's press stays a press — and claim on
 * move only once the drag is HORIZONTALLY dominant (≥6pt, |dx|>|dy|), so
 * a row inside a vertical scroll view still scrolls. Settle follows
 * androidx: the projected position (offset + velocity·0.2 — the
 * responder's vx is points/ms, the spring's is points/s) past the 56dp
 * positional threshold, direction-gated per the enableDismissFrom*
 * params, springs the row off (defaultSpatial — the drawer's
 * navigation-grade settle) and reports `onDismiss` when it lands — the
 * caller should then remove the row; anything less springs back.
 *
 * Disabled contract: a disabled row never CLAIMS the drag
 * (onMoveShouldSetPanResponder reads the prop at claim time), so the
 * finger slides over an inert row with no displacement; a disable
 * MID-DRAG makes every later move restore (and the release hard-resets
 * instead of settling), and the effect lands whatever else is in flight
 * at rest (the value jumps to 0, stopping any animation) while retiring
 * the pending settle — no `onDismiss` ever follows a forbidden or
 * cancelled gesture. */
export interface SwipeToDismissProps {
  /** The row (a `ListItem`). */
  children: JSX.Element;
  /** The element revealed behind the row while it slides (androidx's
   * backgroundContent caller slot — the styling is the caller's). */
  background?: JSX.Element;
  /** Reported when the fly-off spring lands; remove the row. */
  onDismiss?: (direction: SwipeDismissDirection) => void;
  /** Which swipes dismiss (androidx enableDismissFromStartToEnd /
   * EndToStart; default both). Read per gesture and per render, so a
   * changed prop applies to the next drag. */
  direction?: SwipeDismissDirection | "either";
  /** Blocks the gesture entirely (androidx gesturesEnabled): the row
   * never claims the drag (no displacement) and anything in flight lands
   * at rest. */
  disabled?: boolean;
  /** Diagnostic: called once at mount with a reader of the row's live
   * pan offset in points — the animated value the transform binds (the
   * engine's `getValue`), so it reports the REAL displacement at any
   * moment, mid-gesture and mid-spring included. */
  offsetRef?: (read: () => Promise<number>) => void;
  testID?: string;
}

export function SwipeToDismiss(props: SwipeToDismissProps) {
  const x = createAnimatedValue(0);
  props.offsetRef?.(() => x.getValue());
  const width = signal(0);
  // One settle at a time: a newer settle supersedes the previous spring's
  // callback (a stopped spring resolves, not rejects — onDismiss must
  // only follow the fly-off that actually finished).
  let settling: SwipeDismissDirection | "back" | null = null;
  const settle = (to: number, velocity: number) => {
    const target: SwipeDismissDirection | "back" =
      to === 0 ? "back" : to > 0 ? "startToEnd" : "endToStart";
    settling = target;
    // defaultSpatial, not fastSpatial: the settle is a NAVIGATION-grade
    // motion (the drawer's enter/exit spring precedent), not a press
    // shape-morph — a renderer approximation of androidx's
    // anchoredDraggable fling spring, whose parameters are not in the
    // pinned snapshot (Nonetokens.json §dismiss.settleSpringSource).
    void x.spring(to, { velocity, ...springConfig("defaultSpatial") }).then((finished) => {
      if (settling !== target) return;
      settling = null;
      if (finished && target !== "back") props.onDismiss?.(target);
    });
  };
  /** Lands the row at rest at once, retiring any pending settle. */
  const reset = () => {
    settling = null;
    x.set(0);
  };
  // Disabling mid-gesture: a granted drag keeps receiving moves, so every
  // later move restores (see the move handler); this covers everything
  // else in flight (a settling spring) and retires it.
  effect(() => {
    if (!props.disabled) return;
    reset();
  });
  // The responder claims only on a horizontally dominant MOVE (the
  // slider's recipe) — reads props at call time, so a disable or a
  // direction change applies to the very next gesture.
  const responder = PanResponder.create({
    onStartShouldSetPanResponder: () => false,
    onMoveShouldSetPanResponder: (_, g) => {
      if (props.disabled || settling) return false;
      return Math.abs(g.dx) >= 6 && Math.abs(g.dx) > Math.abs(g.dy);
    },
    onPanResponderGrant: () => {
      if (settling) reset();
    },
    onPanResponderMove: (_, g) => {
      // A disable mid-drag lands the row home on every later move — the
      // finger keeps sliding over an inert row.
      if (props.disabled) {
        x.set(0);
        return;
      }
      x.set(g.dx);
    },
    onPanResponderRelease: (_, g) => {
      if (props.disabled) {
        reset();
        return;
      }
      // vx is points/ms (the responder gesture); the projection and the
      // spring velocity are points/s.
      const velocity = g.vx * 1000;
      const projected = g.dx + velocity * 0.2;
      const projectedDirection: SwipeDismissDirection | null =
        projected > 0 ? "startToEnd" : projected < 0 ? "endToStart" : null;
      const direction = props.direction ?? "either";
      const allowed =
        projectedDirection != null &&
        (direction === "either" || direction === projectedDirection);
      if (allowed && Math.abs(projected) >= D.dismiss.positionalThreshold) {
        const span = width() > 0 ? width() + D.dismiss.positionalThreshold : 1200;
        settle(projectedDirection === "startToEnd" ? span : -span, velocity);
      } else if (g.dx !== 0) {
        settle(0, velocity);
      }
    },
    // The system took the touch (a scroll claimed it): spring home.
    onPanResponderTerminate: () => {
      if (!props.disabled) settle(0, 0);
    },
  });
  return (
    <View
      testID={props.testID}
      // The panHandlers ride the component ROOT — the view a drag NAMES
      // (the slider/drawer precedent: the touch path anchors at the
      // selected view, so a gesture host one level down is never asked).
      {...responder.panHandlers}
      // The background shares the row's rest frame (the row's own shape
      // still morphs on press inside it).
      style={{ width: "100%", borderRadius: R_REST, overflow: "hidden" }}
      onLayout={(b) => width.set(b.size.width)}
    >
      <If when={props.background != null}>
        <View
          pointerEvents="none"
          style={{
            position: "absolute",
            top: 0,
            left: 0,
            right: 0,
            bottom: 0,
            alignItems: "center",
            // The reveal side follows the dismissal: swiping toward the
            // end (positive x) exposes the leading side, and vice versa.
            // Read reactively — the body runs once per mount.
            justifyContent:
              (props.direction ?? "either") === "startToEnd" ? "flex-start" : "flex-end",
            paddingLeft: D.item.spacing.leading,
            paddingRight: D.item.spacing.trailing,
          }}
        >
          {props.background}
        </View>
      </If>
      <View style={{ transform: [{ translateX: x }] }}>
        {props.children}
      </View>
    </View>
  );
}
