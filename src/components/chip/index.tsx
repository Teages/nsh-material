/**
 * MD3 Chip — the four official token sets (md.comp.assist-chip /
 * filter-chip / input-chip / suggestion-chip), rebuilt on the token-data
 * architecture (L1 ./tokens.json + sys.json → L2 ../../foundation/theme.ts → this
 * renderer; ../button/index.tsx is the reference implementation this follows).
 * The color rows are component tokens (./tokens.ts, md.comp.chip.*);
 * geometry, outline widths and the elevation ladders stay in the JSON.
 *
 * ── Where every value comes from (sources cited in the JSON) ───────────
 * - Geometry: one container per set — 32dp at corner-small (8dp), 18dp
 *   icons, label-large labels. Padding is per-side per the hub
 *   measurements: 16dp at the plain edges, 8dp on a side that carries an
 *   element (icon / check / ✕), 8dp between elements (the legacy build
 *   used a uniform 16px — delta recorded in the JSON). The 32dp chip
 *   lifts to the 48dp target with hitSlop 8; the ✕ lifts its 18dp glyph
 *   to the hub's 48dp close-icon target with hitSlop 15.
 * - Colors: per-set rows — assist tints on-surface over an
 *   outline-variant outline with a primary icon and on-surface label;
 *   suggestion is the same shape with on-surface-variant content; filter
 *   fills secondary-container when selected (outline width 0) with the
 *   selected label/icon row on-secondary-container and the UNSELECTED
 *   leading icon on PRIMARY (the 2024 leading/trailing token split);
 *   input gained its own selected rows in the hub update (the icon stays
 *   mounted and recolors to primary — no check swap).
 * - PRESSED rows are transcribed data: the FILTER set genuinely swaps
 *   them vs hover/focus (unselected pressed ripples on-secondary-
 *   container, selected pressed ripples on-surface-variant — the checkbox
 *   pattern); assist/suggestion/input pressed rows equal their hover/focus
 *   rows.
 * - Elevated form (assist/filter/suggestion — the hub defines no elevated
 *   input set): container surface-container-low, elevation L1 rest / L2
 *   hover / L1 focus / L1 pressed, no outline. Flat chips stay level 0
 *   EXCEPT the selected flat filter chip, whose hover row lifts to L1.
 * - Disabled: on-surface @0.12 containers/outlines (selected containers
 *   fill on-surface @0.12 too), content on-surface @0.38, elevated
 *   shadow dropped (level 0 row + the Button/FAB precedent).
 * - `selected` on assist/suggestion has no rows of its own — the legacy
 *   "styles as a selected filter chip" borrow resolves through the filter
 *   rows (recorded in the JSON's apiMapping). `selected` on input uses
 *   the input set's own rows.
 *
 * ── Single press-feedback strategy (Button precedent) ──────────────────
 * The chip root is the press host: Android draws the native
 * `android.ripple` (the PRESSED row color at the pressed alpha), every
 * other platform renders the ported ./ripple ink clipped by the host's
 * own 8dp-corner frame (overflow hidden). Hover/focus are flat state
 * layers on the element itself (no overlay children). The trailing ✕ is
 * its own innermost press host with the same strategy — presses reach
 * only the innermost pressable, so onDelete never triggers onPress (the
 * components.test fx-chip contract). The hub is SILENT on corner morphing
 * (its shape rows are one static 8dp corner); androidx 37.2.1 adds an
 * opt-in Expressive ladder, applied here through `shapes` for filter and
 * input chips only. The hub still wins the DEFAULT: without `shapes` a
 * chip stays 8dp at every state (see the JSON's shapeMorph block).
 *
 * ── Check motion (recorded in the JSON's motion block) ─────────────────
 * The selected check is resident: it springs in (scale + opacity,
 * SPRING_FAST_EFFECTS, ./motion's "selection pops") and fades out over
 * EXIT_OVERLAY (the §338 exit pairing). With a leading icon the two share
 * one 18dp slot (the icon hard-swaps off while a check-contract variant
 * is selected — filter plus the assist/suggestion borrow; input keeps
 * its icon). Values start from the mount state, so a chip mounted
 * selected doesn't play the entrance.
 *
 * Reactivity note: nsh re-evaluates JSX EXPRESSIONS, not component bodies
 * (the body runs once per mount) — every md.sys.color/props read sits inside a
 * JSX expression or behind a `computed`, so theme, appearance, selection
 * and interaction switches all re-resolve the colors.
 */

import { computed, createAnimatedValue, effect, platform, reduceMotion, signal, Text, View } from "nsh";
import type { JSX, PressEvent, ViewStyle } from "nsh";

import { Icon, type IconName } from "../../foundation/icon";
import { createRipple } from "../../foundation/ripple";
import { EXIT_OVERLAY, SPRING_FAST_EFFECTS } from "../../foundation/motion";
import {
  STATE_LAYER_OPACITY,
  blend,
  type CornerToken,
  type ElevationLevel,
  cornerRadius,
  elevationStyle,
  hitSlopForTarget,
  spring,
  springTransition,
  typeStyle,
  withAlpha,
} from "../../foundation/theme";
import { useCompTokens } from "../../foundation/component-tokens";
import type { AnimatedColor, ComponentTokenTree } from "../../foundation/component-tokens";
import { CHIP_TOKENS, type ChipTokenContract } from "./tokens";
import data from "./tokens.json";

export * from "./tokens";

export type ChipVariant = "assist" | "filter" | "input" | "suggestion";
/** An icon slot: a name from ./icon (sized + colored per the variant's
 * rows) or a caller-built element (caller owns size and color). */
export type ChipIcon = IconName | JSX.Element;

export interface ChipProps {
  /** Which token set renders (default `"assist"`). */
  variant?: ChipVariant;
  /** The chip's text. */
  label: string;
  /** Leading icon: a name (recommended — colored per the variant's rows)
   * or an element. A selected filter chip (and the assist/suggestion
   * borrow) swaps this slot for a check; a selected input chip keeps it,
   * recolored per its selected row. */
  icon?: ChipIcon;
  /** Selection state — filter: the set's selected rows + the check;
   * input: the set's own selected rows; assist/suggestion: the recorded
   * legacy borrow of the filter selected rows. */
  selected?: boolean;
  /** Elevated-chip look (assist/filter/suggestion only — the hub defines
   * no elevated input set): container surface-container-low, no outline,
   * L1 rest / L2 hover / L1 focus+pressed. */
  elevated?: boolean;
  /** General trailing icon: a name (rendered at the 18dp token in the
   * variant's trailing-icon color row) or an element (caller owns size and
   * color). The hub's anatomy carries ONE trailing element: input chips
   * REQUIRE it (the remove affordance) and filter chips use it to remove
   * the chip or open a menu (chips/guidelines.md "Trailing icon"); assist
   * and suggestion sets define no trailing rows, so a name there rides the
   * transcribed on-surface-variant legacy row. A slot renders either this
   * (static — the compact-window guidance lets the whole-chip press carry
   * the secondary action) or the interactive ✕ below — `onDelete` wins
   * when both are given. */
  trailingIcon?: ChipIcon;
  /** Shows a trailing ✕ (48dp target) and calls back when pressed; the
   * innermost-pressable rule keeps it from firing `onPress`. */
  onDelete?: () => void;
  /** What screen readers read for the delete button (default `"Remove"`). */
  deleteLabel?: string;
  /** Blocks presses and applies the disabled rows (on-surface @12%/38%). */
  disabled?: boolean;
  /** Press handler (the chip body — assist/filter/suggestion presses). */
  onPress?: (e?: PressEvent) => void;
  testID?: string;
  /** Layout-only classes for the caller (visual overrides go through
   * `style`, which merges after the component's own styles). */
  class?: string;
  /** Opt-in corner morphing (filter incl. elevated filter, and input
   * only — assist/suggestion ignore it). Omit it to keep the hub's
   * static 8dp corner at every state. */
  shapes?: ChipShapes;
  /** Extra style, merged over the component's own (wins). */
  style?: any;
}

/** A chip corner: a sys shape token or an explicit point radius. */
export type ChipCorner = CornerToken | "full" | number;

/** The AndroidX `ChipShapes` ladder in nsh's corner terms. `pressedShape`
 * defaults to `selectedShape` (androidx Chip.kt:4220). */
export interface ChipShapes {
  shape: ChipCorner;
  selectedShape: ChipCorner;
  pressedShape?: ChipCorner;
}

/** androidx 37.2.1 ChipsTokens defaults: unselected CornerMedium (12dp),
 * selected CornerFull (height/2 = 16dp on the 32dp chip), pressed
 * CornerSmall (8dp). The chip's default with `shapes` omitted remains the
 * hub's static 8dp. */
export const CHIP_SHAPES: Required<ChipShapes> = {
  shape: "medium",
  selectedShape: "full",
  pressedShape: "small",
};

/** The interaction a color row resolves for (the flat focus-outline rows
 * differ from rest in every set; hover/pressed keep the rest outline). */
export type ChipInteraction = "rest" | "hover" | "focus" | "pressed";

export interface ChipColorState {
  variant?: ChipVariant;
  selected?: boolean;
  elevated?: boolean;
  disabled?: boolean;
  /** The interaction rows to resolve (ignored while disabled — the engine
   * skips hover/focus/active there). Defaults to "rest". */
  interaction?: ChipInteraction;
}

export interface ChipColors {
  /** The container fill (null = transparent — the flat unselected sets). */
  container: string | null;
  /** The outline color (null = no outline — selected/elevated width 0).
   * An animated slot: its sole painted consumer is the View `borderColor`. */
  outline: AnimatedColor | null;
  outlineWidth: number;
  /** The label-text color (an animated slot — the label Text's `color`). */
  label: AnimatedColor;
  /** The leading-icon color (also the selected check's color). */
  leadingIcon: string;
  /** The trailing-icon color (the ✕). */
  trailingIcon: string;
  /** The hover/focus state-layer color. */
  stateLayer: string;
  /** The pressed (ripple) color — the FILTER set's swapped row. */
  pressedLayer: string;
  /** The rest elevation of the resolved form (flat or elevated). */
  elevation: ElevationLevel;
  /** The hover elevation of the resolved form (L2 elevated, L1 on a
   * selected flat filter chip, else L0). */
  hoverElevation: ElevationLevel;
}

/** Typed views over the JSON data (JSON values arrive widened to string;
 * the casts document the schema, which is ours and reviewed by tests).
 * The color rows live in ./tokens.ts; the JSON keeps the non-color
 * columns of those rows — the outline stroke width and the elevation
 * ladder. */
interface ElevationLadder {
  flat: Record<"rest" | "hover" | "focus" | "pressed", ElevationLevel>;
  elevated: Record<"rest" | "hover" | "focus" | "pressed", ElevationLevel>;
}
interface FormEnabledRow {
  outlineWidth: number;
  elevation: ElevationLadder;
}
interface FormDisabledRow {
  outlineWidth: number;
}
interface ChipData {
  geometry: {
    container: { height: number; corner: CornerToken };
    icon: { size: number };
    spacing: { edge: number; edgeWithElement: number; between: number };
    chipTarget: { min: number };
    deleteTarget: { min: number };
  };
  form: {
    assist: { enabled: FormEnabledRow; disabled: FormDisabledRow };
    suggestion: { enabled: FormEnabledRow; disabled: FormDisabledRow };
    filter: {
      enabled: { unselected: FormEnabledRow; selected: FormEnabledRow };
      disabled: { unselected: FormDisabledRow; selected: FormDisabledRow };
    };
    input: {
      enabled: { unselected: FormEnabledRow; selected: FormEnabledRow };
      disabled: { unselected: FormDisabledRow; selected: FormDisabledRow };
    };
  };
}

const CHIP = data as unknown as ChipData;
const GEOMETRY = CHIP.geometry;

/** Shape morphing is a selectable-chip feature: androidx only gives
 * FilterChip/ElevatedFilterChip (variant "filter") and InputChip
 * (variant "input") a `shapes` parameter (Chip.kt:734/1009/1302). */
function supportsChipShapes(variant: ChipVariant): boolean {
  return variant === "filter" || variant === "input";
}

/** A corner value as a point radius (`"full"` = half the container's
 * smaller side, the existing theme helper). */
export function chipCornerRadius(corner: ChipCorner, containerMinSide: number): number {
  return typeof corner === "number" ? corner : cornerRadius(corner, containerMinSide);
}

export interface ChipShapeState {
  variant?: ChipVariant;
  selected?: boolean;
  pressed?: boolean;
  shapes?: ChipShapes;
  /** Container height for `"full"`; defaults to the chip token's 32dp. */
  height?: number;
}

export interface ChipShapeResolution {
  /** The resolved corner token/radius. */
  corner: ChipCorner;
  /** The resolved point radius. */
  radius: number;
  /** True when `shapes` applies (a selectable variant with the prop set). */
  morph: boolean;
  selected: boolean;
  pressed: boolean;
}

/** Resolve a chip's corner from selection/press, with androidx precedence:
 * pressed > selected > rest (Chip.kt:4275-4282). Variants without a
 * `shapes` overload (assist/suggestion) ignore the prop and keep the
 * hub's 8dp static corner. Pure so tests can pin the ladder. */
export function chipShape(state: ChipShapeState): ChipShapeResolution {
  const height = state.height ?? GEOMETRY.container.height;
  const variant = state.variant ?? "assist";
  const selected = state.selected ?? false;
  const pressed = state.pressed ?? false;
  const shapes = supportsChipShapes(variant) ? state.shapes : undefined;
  if (!shapes) {
    const corner = GEOMETRY.container.corner as ChipCorner;
    return {
      corner,
      radius: chipCornerRadius(corner, height),
      morph: false,
      selected,
      pressed,
    };
  }
  const corner = pressed
    ? shapes.pressedShape ?? shapes.selectedShape
    : selected
      ? shapes.selectedShape
      : shapes.shape;
  return {
    corner,
    radius: chipCornerRadius(corner, height),
    morph: true,
    selected,
    pressed,
  };
}

/** The container transition for a chip. The default (no `shapes`) keeps
 * the existing fast-effects color/shadow timing. The morph path adds
 * `borderRadius` (nsh's SHAPE transition group) and uses the androidx
 * FastSpatial spring (Chip.kt:3312). Reduced motion zeroes the morph
 * transition duration (the CSS transition does not follow the setting on
 * its own; createMotion does). */
export function chipShapeMotion(state: {
  variant?: ChipVariant;
  shapes?: ChipShapes;
  reducedMotion?: boolean;
}): Pick<
  ViewStyle,
  "transitionProperty" | "transitionDuration" | "transitionTimingFunction"
> {
  const morph =
    supportsChipShapes(state.variant ?? "assist") && state.shapes !== undefined;
  if (!morph) {
    return {
      transitionProperty: "backgroundColor, borderColor, boxShadow",
      ...springTransition(spring("fastEffects")),
    };
  }
  return {
    transitionProperty: "backgroundColor, borderColor, boxShadow, borderRadius",
    ...springTransition(spring("fastSpatial")),
    ...(state.reducedMotion ? { transitionDuration: 0 } : {}),
  };
}

/** Android gets its pressed feedback from the native ripple (see the
 * header); other platforms render the ink. */
const IS_ANDROID = platform.os === "android";

/** The colors of a Chip for a variant/selection/elevation/disabled/
 * interaction state, resolved through the theme roles (null = transparent
 * / no outline). Exported because the headless tests can only read TEXT
 * spans (spanStyle) and the chip's containers/layers are View-drawn — the
 * fixture binds probe Texts to this same resolver (the label IS a real
 * span, so label colors assert on the component too). The color rows come
 * from the component token tree (md.comp.chip.*), bound once by the
 * component; the token reads are tracked, so call it inside JSX/computed
 * when it must be reactive. */
export function chipColors(
  state: ChipColorState,
  tokens: ComponentTokenTree<ChipTokenContract>,
): ChipColors {
  const variant = state.variant ?? "assist";
  const selected = state.selected ?? false;
  const elevated = state.elevated === true && variant !== "input";
  if (state.disabled) {
    const set = DISABLED_TOKENS(tokens, variant, selected);
    const form = FORM_DISABLED(variant, selected);
    return {
      // The ELEVATED form's disabled container is its own row (on-surface
      // @0.12); the flat sets have no disabled container row (transparent).
      container: elevated ? set.elevatedContainer() : set.container(),
      outline: set.outline(),
      outlineWidth: form.outlineWidth,
      label: set.label(),
      leadingIcon: set.leadingIcon(),
      trailingIcon: set.trailingIcon(),
      // Unused while disabled (the engine skips hover/focus/active); the
      // enabled same-selection rows, reported for completeness.
      stateLayer: ENABLED_TOKENS(tokens, variant, selected).stateLayer(),
      pressedLayer: ENABLED_TOKENS(tokens, variant, selected).pressedLayer(),
      elevation: "level0",
      hoverElevation: "level0",
    };
  }
  const row = ENABLED_TOKENS(tokens, variant, selected);
  const form = FORM_ROW(variant, selected);
  const interaction: ChipInteraction = state.interaction ?? "rest";
  const outline =
    interaction === "focus" ? row.outline.focus() : row.outline.rest();
  const ladder = elevated ? form.elevation.elevated : form.elevation.flat;
  return {
    // The elevated form swaps the container to its surface-container-low /
    // secondary-container row; the flat form stays transparent-or-filled.
    container: elevated ? row.elevatedContainer() : row.container(),
    outline,
    outlineWidth: form.outlineWidth,
    label: row.label(),
    leadingIcon: row.leadingIcon(),
    trailingIcon: row.trailingIcon(),
    stateLayer: row.stateLayer(),
    pressedLayer: row.pressedLayer(),
    elevation: ladder.rest,
    hoverElevation: ladder.hover,
  };
}

/** The enabled token row a state resolves to (filter/input carry their
 * own selected rows; assist/suggestion borrow the filter selected row —
 * the recorded legacy semantic, see the JSON's apiMapping.selected). */
function ENABLED_TOKENS(
  tokens: ComponentTokenTree<ChipTokenContract>,
  variant: ChipVariant,
  selected: boolean,
) {
  if (variant === "filter") return tokens.filter.enabled[selected ? "selected" : "unselected"];
  if (variant === "input") return tokens.input.enabled[selected ? "selected" : "unselected"];
  return selected ? tokens.filter.enabled.selected : tokens[variant].enabled;
}

/** The disabled token row a state resolves to (assist/suggestion have one
 * row; filter/input split unselected/selected — the selected containers
 * fill on-surface @0.12 while the unselected side only dims its outline). */
function DISABLED_TOKENS(
  tokens: ComponentTokenTree<ChipTokenContract>,
  variant: ChipVariant,
  selected: boolean,
) {
  if (variant === "filter") return tokens.filter.disabled[selected ? "selected" : "unselected"];
  if (variant === "input") return tokens.input.disabled[selected ? "selected" : "unselected"];
  return tokens[variant].disabled;
}

/** The JSON's non-color row a state resolves to (outline width + elevation). */
function FORM_ROW(variant: ChipVariant, selected: boolean): FormEnabledRow {
  const f = CHIP.form;
  if (variant === "filter") return f.filter.enabled[selected ? "selected" : "unselected"];
  if (variant === "input") return f.input.enabled[selected ? "selected" : "unselected"];
  return f[variant].enabled;
}

/** The JSON's non-color disabled row (the outline stroke width). */
function FORM_DISABLED(variant: ChipVariant, selected: boolean): FormDisabledRow {
  const f = CHIP.form;
  if (variant === "filter") return f.filter.disabled[selected ? "selected" : "unselected"];
  if (variant === "input") return f.input.disabled[selected ? "selected" : "unselected"];
  return f[variant].disabled;
}

/** Whether a selection check replaces the leading slot: the filter set's
 * contract plus the assist/suggestion borrow — the input set keeps its
 * icon when selected (its selected.leading-icon row recolors it). */
function hasCheckContract(variant: ChipVariant): boolean {
  return variant !== "input";
}

/** The MD3 chip: a 32dp corner-small container with a label-large label,
 * an optional leading icon (check when selected per the set's contract),
 * an optional trailing element (the interactive ✕ or a general static
 * icon), the single ripple press strategy and the hub's
 * per-state rows.
 *
 * Reactivity + press feedback: identical to Button (see its notes) —
 * colors resolve in a `computed`/JSX, hover/focus are flat state layers
 * on the element, the PRESSED indication is the ink (Android native
 * ripple, ported ink elsewhere), and the host's own rounded frame clips
 * it. Corner morphing is opt-in through `shapes`; without it the hub's
 * static 8dp corner applies at every state. */
export function Chip(props: ChipProps) {
  const ripple = createRipple();
  const deleteRipple = createRipple();

  // Props can change after mount — read them through functions inside
  // JSX/computed, never freeze them in body-level consts.
  const variant = () => props.variant ?? "assist";
  const elevated = () => props.elevated === true && variant() !== "input";
  const selected = () => props.selected ?? false;

  // Selection-check motion (radio.tsx dot precedent): resident, springs in
  // on select (SPRING_FAST_EFFECTS), fades out over EXIT_OVERLAY; created
  // once per chip from the mount state (a chip mounted selected doesn't
  // play the entrance — animation.md §Animated values).
  const checkScale = createAnimatedValue(props.selected ? 1 : 0);
  const checkOpacity = createAnimatedValue(props.selected ? 1 : 0);
  effect(() => {
    if (props.selected) {
      checkScale.spring(1, SPRING_FAST_EFFECTS);
      checkOpacity.spring(1, SPRING_FAST_EFFECTS);
    } else {
      checkScale.timing(0, EXIT_OVERLAY);
      checkOpacity.timing(0, EXIT_OVERLAY);
    }
  });

  // Interaction signals feeding the flat focus-outline rows (a child view
  // cannot carry the host's state styles — the checkbox precedent). The
  // state LAYERS stay on StateStyleProps (native, no JS).
  const hovered = signal(false);
  const focused = signal(false);
  const pressed = signal(false);

  /** The chip's own component tokens (md.comp.chip.*), bound to the nearest
   * theme — an UNREGISTERED chip still renders because the defaults live in
   * the definition. */
  const tokens = useCompTokens<ChipTokenContract>("chip", CHIP_TOKENS);

  // Every color the renderer touches, folded into one reactive read.
  const colors = computed(() =>
    chipColors(
      {
        variant: variant(),
        selected: props.selected,
        elevated: elevated(),
        disabled: props.disabled,
        interaction: pressed() ? "pressed" : focused() ? "focus" : hovered() ? "hover" : "rest",
      },
      tokens,
    ),
  );

  /** Resolve the corner + transition from the live selection/press state. */
  const shape = () =>
    chipShape({
      variant: variant(),
      selected: selected(),
      pressed: pressed(),
      shapes: props.shapes,
    });
  const shapeMotion = () =>
    chipShapeMotion({
      variant: variant(),
      shapes: props.shapes,
      reducedMotion: reduceMotion(),
    });

  /** The flat state-layer composite for hover/focus (theme helper: a null
   * container gets the layer color at alpha, an opaque one a pre-blended
   * background). Reactive through `colors()`. */
  const layerBackground = (alpha: number): string => {
    const c = colors();
    return c.container === null
      ? withAlpha(c.stateLayer, alpha)
      : blend(c.container, c.stateLayer, alpha);
  };

  // Leading-element presence decides the 8dp edge padding (the hub's
  // "left/right padding with icon"); a selected check counts.
  const hasLeading = () => props.icon !== undefined || (hasCheckContract(variant()) && selected());
  // Trailing-element presence decides the 8dp edge padding (the hub's
  // "left/right padding with icon"); the delete ✕ and the general
  // trailing icon share the one slot (onDelete wins — see the prop docs).
  const hasTrailing = () => props.onDelete !== undefined || props.trailingIcon !== undefined;

  /** Renders the trailing icon slot per the icon contract (name → sized +
   * colored Icon per the variant rows; element → untouched). Only mounted
   * when `onDelete` is absent — the ✕ button owns the slot then. */
  const trailElement = () =>
    typeof props.trailingIcon === "string" ? (
      <Icon
        name={props.trailingIcon as IconName}
        size={GEOMETRY.icon.size}
        color={colors().trailingIcon}
      />
    ) : (
      props.trailingIcon
    );

  /** Renders the leading icon slot per the icon contract (name → sized +
   * colored Icon per the variant rows; element → untouched). */
  const leadElement = () =>
    typeof props.icon === "string" ? (
      <Icon name={props.icon as IconName} size={GEOMETRY.icon.size} color={colors().leadingIcon} />
    ) : (
      props.icon
    );

  const deleteTargetHitSlop = hitSlopForTarget(
    GEOMETRY.icon.size,
    GEOMETRY.icon.size,
    GEOMETRY.deleteTarget.min,
  );

  return (
    <View
      testID={props.testID}
      role={props.onPress ? "button" : undefined}
      disabled={props.disabled}
      accessibilityState={
        props.variant === "filter" && props.onPress
          ? { selected: props.selected }
          : undefined
      }
      onPress={props.disabled ? undefined : props.onPress}
      hitSlop={hitSlopForTarget(GEOMETRY.container.height, GEOMETRY.container.height)}
      onTouchStart={(e) => {
        if (!props.disabled && props.onPress) ripple.touchProps.onTouchStart(e);
      }}
      onHoverMove={props.onPress ? ripple.touchProps.onHoverMove : undefined}
      onHoverOut={() => {
        hovered.set(false);
        if (props.onPress) ripple.touchProps.onHoverOut();
      }}
      onHoverIn={() => {
        if (!props.disabled && props.onPress) hovered.set(true);
      }}
      onFocus={() => {
        if (!props.disabled) focused.set(true);
      }}
      onBlur={() => {
        focused.set(false);
      }}
      onPressDown={() => {
        if (!props.disabled && props.onPress) {
          pressed.set(true);
          ripple.touchProps.onPressDown();
        }
      }}
      onPressUp={() => {
        pressed.set(false);
        if (props.onPress) ripple.touchProps.onPressUp();
      }}
      onLayout={ripple.touchProps.onLayout}
      android={
        props.onPress
          ? {
              ripple: {
                // The set's PRESSED row at the pressed state-layer alpha
                // (the filter set's row is the swapped one).
                color: withAlpha(colors().pressedLayer, STATE_LAYER_OPACITY.pressed),
                foreground: true,
              },
            }
          : undefined
      }
      class={props.class}
      style={[
        {
          height: GEOMETRY.container.height,
          paddingLeft: hasLeading() ? GEOMETRY.spacing.edgeWithElement : GEOMETRY.spacing.edge,
          paddingRight: hasTrailing() ? GEOMETRY.spacing.edgeWithElement : GEOMETRY.spacing.edge,
          borderRadius: shape().radius,
          borderWidth: colors().outline ? colors().outlineWidth : 0,
          borderColor: colors().outline ?? undefined,
          backgroundColor: colors().container ?? undefined,
          ...elevationStyle(colors().elevation),
          flexDirection: "row",
          alignItems: "center",
          columnGap: GEOMETRY.spacing.between,
          alignSelf: "flex-start",
          ...shapeMotion(),
          // Clips the non-Android ink to the chip's rounded frame.
          overflow: "hidden",
        },
        props.style,
      ]}
      hoverStyle={{
        backgroundColor: layerBackground(STATE_LAYER_OPACITY.hover),
        ...elevationStyle(colors().hoverElevation),
      }}
      focusStyle={{
        backgroundColor: layerBackground(STATE_LAYER_OPACITY.focus),
      }}
      disabledStyle={elevated() ? { boxShadow: "none" } : {}}
    >
      {/* The pressed ink (non-Android): clipped by this view's own rounded
          frame (overflow:hidden above); color = the set's pressed row. */}
      {IS_ANDROID || !props.onPress ? null : ripple.ink(colors().pressedLayer)}
      {/* Leading slot: with an `icon` the icon and the check share one
          18dp slot (the icon hard-swaps off while a check-contract variant
          is selected; the resident check layer springs in over it). The
          input chip keeps its icon when selected (its selected row
          recolors it — no check). Without an `icon` the check occupies
          the slot only while selected (its entrance still plays — the
          layer mounts reading the 0 value, then the effect springs it). */}
      {props.icon ? (
        <View
          style={{
            position: "relative",
            minWidth: GEOMETRY.icon.size,
            minHeight: GEOMETRY.icon.size,
            flexShrink: 0,
            alignItems: "center",
            justifyContent: "center",
          }}
        >
          <If when={!(hasCheckContract(variant()) && selected())}>{leadElement()}</If>
          <If when={hasCheckContract(variant())}>
            <View
              style={{
                position: "absolute",
                top: 0,
                left: 0,
                right: 0,
                bottom: 0,
                alignItems: "center",
                justifyContent: "center",
                opacity: checkOpacity,
                transform: [{ scale: checkScale }],
              }}
            >
              <Icon name="check" size={GEOMETRY.icon.size} color={colors().leadingIcon} />
            </View>
          </If>
        </View>
      ) : (
        <If when={hasCheckContract(variant()) && selected()}>
          <View style={{ opacity: checkOpacity, transform: [{ scale: checkScale }] }}>
            <Icon name="check" size={GEOMETRY.icon.size} color={colors().leadingIcon} />
          </View>
        </If>
      )}
      <Text style={[typeStyle("labelLarge"), { color: colors().label }]}>{props.label}</Text>
      {props.onDelete ? (
        <View
          role="button"
          disabled={props.disabled}
          onPress={props.disabled ? undefined : () => props.onDelete?.()}
          accessibilityLabel={props.deleteLabel ?? "Remove"}
          testID={props.testID ? `${props.testID}-delete` : undefined}
          hitSlop={deleteTargetHitSlop}
          onTouchStart={(e) => {
            if (!props.disabled) deleteRipple.touchProps.onTouchStart(e);
          }}
          onHoverMove={deleteRipple.touchProps.onHoverMove}
          onHoverOut={deleteRipple.touchProps.onHoverOut}
          onPressDown={() => {
            if (!props.disabled) deleteRipple.touchProps.onPressDown();
          }}
          onPressUp={deleteRipple.touchProps.onPressUp}
          onLayout={deleteRipple.touchProps.onLayout}
          android={{
            ripple: {
              color: withAlpha(colors().trailingIcon, STATE_LAYER_OPACITY.pressed),
              foreground: true,
            },
          }}
          style={[
            {
              width: GEOMETRY.icon.size,
              height: GEOMETRY.icon.size,
              borderRadius: GEOMETRY.icon.size / 2,
              alignItems: "center",
              justifyContent: "center",
              overflow: "hidden",
            },
          ]}
          hoverStyle={{
            backgroundColor: withAlpha(colors().trailingIcon, STATE_LAYER_OPACITY.hover),
          }}
          focusStyle={{
            backgroundColor: withAlpha(colors().trailingIcon, STATE_LAYER_OPACITY.focus),
          }}
        >
          {/* The pressed ink (non-Android): clipped by this view's own
              circular frame; color = the trailing-icon row. */}
          {IS_ANDROID ? null : deleteRipple.ink(colors().trailingIcon)}
          <Icon name="close" size={GEOMETRY.icon.size} color={colors().trailingIcon} />
        </View>
      ) : props.trailingIcon !== undefined ? (
        // The general trailing slot: static at the 18dp token — the
        // guidelines' compact-window ruling keeps the secondary action on
        // the whole-chip press (no inner press host), the slot just marks
        // the affordance and rides the variant's trailing-icon color row.
        <View
          testID={props.testID ? `${props.testID}-trailing` : undefined}
          style={{
            width: GEOMETRY.icon.size,
            height: GEOMETRY.icon.size,
            alignItems: "center",
            justifyContent: "center",
            flexShrink: 0,
          }}
        >
          {trailElement()}
        </View>
      ) : null}
    </View>
  );
}
