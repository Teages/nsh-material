/**
 * MD3 lists for nsh — `List` (the grouping surface) and `ListItem`, rebuilt
 * on the token-data architecture (L1 ./tokens/list.json + sys.json → L2
 * ./theme.ts → this renderer; ./button.tsx is the reference implementation
 * this follows). Sources: hub docs/components/lists (md.comp.list — the
 * common set mixes baseline and EXPRESSIVE rows; the expressive variant is
 * applied per the R8 precedent) + androidx ListItem.kt / ListItemDefaults.kt
 * / ListTokens.kt. Every value's source is cited in the JSON; the notes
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
 * ── Compatibility ──────────────────────────────────────────────────────
 * The public API is a backward-compatible superset of the pre-rebuild one
 * (headline/supporting/leading/trailing/onPress/disabled/selected/class/
 * style/testID): playground/fixtures/search-view.tsx and
 * playground/fixtures/library.tsx keep compiling and passing with the R7
 * search-view tests. Additions:
 * `overline`, `trailingText`, icon-name slots (leading/trailing accept an
 * IconName or an element, the Button contract), and List `variant:
 * "segmented"`.
 *
 * Reactivity: component bodies run once per mount — every role()/state
 * read lives in a JSX expression or the per-row `computed` colors, so
 * theme, appearance and selection changes re-resolve.
 */

import type { JSX, PressEvent } from "nsh";
import { computed } from "nsh";
import { Text, View, platform } from "nsh";

import { Icon, type IconName } from "./icon";
import { createRipple } from "./ripple";
import {
  STATE_LAYER_OPACITY,
  blend,
  type CornerToken,
  type RoleName,
  type SpringToken,
  type TypeRole,
  cornerRadius,
  role,
  spring,
  springTransition,
  typeStyle,
  withAlpha,
} from "./theme";
import data from "./tokens/list.json";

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
 * the cast documents the schema, which is ours and reviewed by tests). */
interface ListData {
  container: { color: RoleName; shape: CornerToken; segmentedGap: number };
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
  colors: {
    container: RoleName;
    headline: RoleName;
    supporting: RoleName;
    overline: RoleName;
    leadingIcon: RoleName;
    trailingIcon: RoleName;
    trailingText: RoleName;
    selectedContainer: RoleName;
    selectedContent: RoleName;
    selectedLeadingIcon: RoleName;
    selectedTrailingIcon: RoleName;
    stateLayer: RoleName;
  };
  disabled: {
    contentColor: RoleName;
    contentOpacity: number;
    selectedContainer: RoleName;
    selectedContainerOpacity: number;
  };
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

/** The resolved colors of a row for a state, through the theme roles.
 * Exported because headless tests can only read TEXT spans (spanStyle) —
 * the container, state layers and icons are Views/Canvas — so the fixture
 * binds probe Texts to this same resolver; the CDP probe is the visual
 * cross-check (docs/tokens.md verification status). The hover/focus
 * backgrounds pre-blend over the state's container (theme
 * stateLayerBackground semantics); the disabled rows' blends are reported
 * for completeness but never render (the engine skips interaction states
 * while disabled). Pure data resolution: call it inside JSX/computed when
 * it must be reactive. */
export function listItemColors(state: {
  selected?: boolean;
  disabled?: boolean;
}): {
  container: string;
  headline: string;
  supporting: string;
  overline: string;
  leadingIcon: string;
  trailingIcon: string;
  trailingText: string;
  /** The hub state-layer color (the ripple/ink base, full alpha). */
  stateLayer: string;
  /** The native ripple / ported ink color: stateLayer at the pressed
   * state-layer alpha. */
  ripple: string;
  hoverBackground: string;
  focusBackground: string;
} {
  const layer = role(D.colors.stateLayer);
  const ripple = withAlpha(layer, STATE_LAYER_OPACITY.pressed);
  if (state.disabled) {
    const content = withAlpha(role(D.disabled.contentColor), D.disabled.contentOpacity);
    const container = state.selected
      ? withAlpha(role(D.disabled.selectedContainer), D.disabled.selectedContainerOpacity)
      : role(D.colors.container);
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
  const container = role(selected ? D.colors.selectedContainer : D.colors.container);
  const content = role(selected ? D.colors.selectedContent : D.colors.headline);
  const muted = role(selected ? D.colors.selectedContent : D.colors.supporting);
  return {
    container,
    headline: content,
    supporting: muted,
    overline: muted,
    leadingIcon: role(selected ? D.colors.selectedLeadingIcon : D.colors.leadingIcon),
    trailingIcon: role(selected ? D.colors.selectedTrailingIcon : D.colors.trailingIcon),
    trailingText: muted,
    stateLayer: layer,
    ripple,
    hoverBackground: blend(container, layer, STATE_LAYER_OPACITY.hover),
    focusBackground: blend(container, layer, STATE_LAYER_OPACITY.focus),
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
  return (
    <View
      role="list"
      testID={props.testID}
      class={props.class}
      style={[
        {
          width: "100%",
          flexDirection: "column",
          backgroundColor: role(D.container.color),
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
  const colors = computed(() =>
    listItemColors({ selected: props.selected, disabled: props.disabled }),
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
      accessibilityLabel={props.headline}
      accessibilityState={{ selected: props.selected ?? false, disabled: props.disabled }}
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
