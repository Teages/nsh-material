/**
 * MD3 Card for nsh, rebuilt on the token-data architecture (L1
 * ./tokens.json + sys.json → L2 ../../foundation/theme.ts → this renderer;
 * ../button/index.tsx is the reference implementation this follows).
 *
 * ── Where every value comes from ───────────────────────────────────────
 * The COLOR tables are component tokens in ./card-tokens (md.comp.card.*:
 * containers, state layers, the outlined per-state border and the disabled
 * rows — sources and androidx deltas cited there). This file keeps the
 * non-color data from ./tokens.json: corner medium (12dp), 16dp side
 * paddings, the per-state elevation rows (rest at L0/L1/L0, lifting ONE
 * level on HOVER; focus/pressed/disabled stay at rest) and the outlined
 * 1dp border width.
 * - The hub ships THREE card sets (md.comp.filled/elevated/outlined-card,
 *   25/25/31 tokens); the hub defines NO Expressive card forms beyond the
 *   classic trio (guidelines name only the container-transform motion
 *   pattern).
 * - State-layer opacities are the md.sys.state alphas (the layer color is
 *   constant across states — no swapped pressed pairs here).
 *
 * ── Pressable vs static ───────────────────────────────────────────────
 * A card with `onPress` is a press host (accessibility.md: "a touch
 * ripple appears across the card"; "non-actionable cards don't ripple"):
 * role="button" + the single ripple strategy (Android native
 * android.ripple at on-surface @ the 10% pressed alpha, the ported
 * ./ripple ink elsewhere clipped by the card's own rounded frame), and
 * hover/focus as flat on-surface blends + the one-level hover elevation
 * lift on the element itself. A card without onPress is a static
 * surface — no role, no state styles, no ripple.
 *
 * ── Deviations (framework limits, recorded in card.json) ──────────────
 * - Elevation/hover/color transitions run as CSS transitions
 *   approximating the fast.effects spring (fab.tsx hover-elevation
 *   precedent); androidx springs elevation and SNAPS to the disabled
 *   level with no transition (its disabled level equals rest here).
 * - Children keep their own colors (no androidx contentColor
 *   propagation; recorded under notExposed.contentColor).
 *
 * Reactivity note: nsh re-evaluates JSX EXPRESSIONS, not component
 * bodies (the body runs once per mount) — every token read lives in the
 * `colors` computed or inside a JSX expression, so theme and appearance
 * switches re-resolve.
 */

import type { GestureResponderEvent, JSX, PressEvent } from "nsh";
import { computed } from "nsh";
import { View, platform } from "nsh";

import { CARD_TOKENS, type CardTokenContract } from "./tokens";
import { useCompTokens } from "../../foundation/component-tokens";
import { createRipple } from "../../foundation/ripple";
import {
  STATE_LAYER_OPACITY,
  blend,
  type CornerToken,
  type ElevationLevel,
  cornerRadius,
  elevationStyle,
  spring,
  springTransition,
  withAlpha,
} from "../../foundation/theme";
import data from "./tokens.json";

export * from "./tokens";

export type CardVariant = "elevated" | "filled" | "outlined";

export type CardProps = {
  /** Visual treatment per the hub's three token sets (default "filled"). */
  variant?: CardVariant;
  /** Makes the card pressable (an implied button — accessibility.md:
   * actionable cards ripple; static ones don't). */
  onPress?: (e?: PressEvent) => void;
  /** Blocks presses and applies the variant's disabled rows. */
  disabled?: boolean;
  children?: JSX.Element;
  /** Layout-only classes for the caller (visual overrides go through
   * `style`, which merges after the component's own styles). */
  class?: string;
  /** Extra style, merged over the component's own (wins). */
  style?: any;
  testID?: string;
};

/** Typed views over the JSON data (JSON values arrive widened to string;
 * the cast documents the schema, which is ours and reviewed by tests). */
interface CardVariantData {
  elevation: {
    rest: ElevationLevel;
    hover: ElevationLevel;
    focus: ElevationLevel;
    pressed: ElevationLevel;
    disabled: ElevationLevel;
  };
  /** The non-color border column; the border COLORS live in ./card-tokens
   * (md.comp.card.<variant>.outline/focusOutline/disabled.outline). */
  outlineWidth: number;
  outline?: { width: number };
}
interface GeometryData {
  corner: CornerToken;
  paddingH: number;
  paddingV: number;
}

const CARDS = data.variant as unknown as Record<CardVariant, CardVariantData>;
const GEOMETRY = data.geometry as unknown as GeometryData;

/** Android gets its pressed feedback from the native ripple (see the
 * header); other platforms render the ink. */
const IS_ANDROID = platform.os === "android";

/** The card's enabled container / disabled selection. */
/** The containers of MD3: elevated, filled and outlined cards. Content
 * (children) is caller-owned; the card draws the hub's container, shape,
 * paddings and — when `onPress` is given — the ripple and interaction
 * states. */
export function Card(props: CardProps) {
  const variant = props.variant ?? "filled";
  const v = CARDS[variant];
  const ripple = createRipple();
  /** The Card's own component tokens (md.comp.card.*), bound to the nearest
   * theme. Bound here, in the body, because a context lookup happens once;
   * this is also why an UNREGISTERED card still renders: the defaults live in
   * the component's definition, not in the app's theme type. */
  const tokens = useCompTokens<CardTokenContract>("card", CARD_TOKENS);
  /** The variant's token group — `variant` is fixed for the mount. */
  const t = tokens[variant];

  // Only the values that are genuinely COMPUTED stay as accessors: the
  // disabled selection and the M3 state-layer composites (`blend`/`withAlpha`).
  // Every plain leaf below is read at its consuming JSX expression instead.
  const disabled = () => props.disabled === true;
  const container = computed(() => {
    const row = t.disabled.container();
    return disabled() && row !== null ? row : t.container();
  });
  const hoverLayer = computed(() =>
    blend(t.container(), t.stateLayer(), STATE_LAYER_OPACITY.hover),
  );
  const focusLayer = computed(() =>
    blend(t.container(), t.stateLayer(), STATE_LAYER_OPACITY.focus),
  );
  const pressedRipple = computed(() =>
    withAlpha(t.stateLayer(), STATE_LAYER_OPACITY.pressed),
  );

  /** Press handlers only run for actionable, enabled cards (the ripple
   * instance is inert otherwise). */
  const onTouchStart = (e: GestureResponderEvent) => {
    if (props.onPress && !props.disabled) ripple.touchProps.onTouchStart(e);
  };
  const onPressDown = () => {
    if (props.onPress && !props.disabled) ripple.touchProps.onPressDown();
  };

  return (
    <View
      testID={props.testID}
      role={props.onPress ? "button" : undefined}
      disabled={props.disabled}
      onPress={props.disabled ? undefined : props.onPress}
      onTouchStart={props.onPress ? onTouchStart : undefined}
      onHoverMove={props.onPress ? ripple.touchProps.onHoverMove : undefined}
      onHoverOut={props.onPress ? ripple.touchProps.onHoverOut : undefined}
      onPressDown={props.onPress ? onPressDown : undefined}
      onPressUp={props.onPress ? ripple.touchProps.onPressUp : undefined}
      onLayout={props.onPress ? ripple.touchProps.onLayout : undefined}
      android={
        props.onPress
          ? {
              // Native ripple at the pressed state-layer alpha; the
              // card's own rounded frame clips it (foreground).
              ripple: { color: pressedRipple(), foreground: true },
            }
          : undefined
      }
      class={props.class}
      style={[
        {
          borderRadius: cornerRadius(GEOMETRY.corner, 0),
          paddingLeft: GEOMETRY.paddingH,
          paddingRight: GEOMETRY.paddingH,
          paddingTop: GEOMETRY.paddingV,
          paddingBottom: GEOMETRY.paddingV,
          backgroundColor: container(),
          borderWidth: v.outline ? v.outlineWidth : 0,
          borderColor: t.outline() ?? undefined,
          ...elevationStyle(v.elevation.rest),
          // Clips the (non-Android) ink at the morphing rounded frame.
          overflow: "hidden",
          transitionProperty: "backgroundColor, borderColor, boxShadow",
          ...springTransition(spring("fastEffects")),
        },
        props.style,
      ]}
      hoverStyle={
        props.onPress
          ? {
              backgroundColor: hoverLayer(),
              ...elevationStyle(v.elevation.hover),
            }
          : undefined
      }
      focusStyle={
        props.onPress
          ? {
              backgroundColor: focusLayer(),
              // Outlined only: the focus row swaps the border to
              // on-surface (the set's one per-state outline change).
              borderColor: t.focusOutline() ?? undefined,
            }
          : undefined
      }
      activeStyle={
        props.onPress
          ? {
              // Pressed elevation = rest: cancel the hover lift while
              // pressed (active wins over hover/focus); outlined's
              // pressed outline equals rest, so restore it against the
              // focus border.
              boxShadow: elevationStyle(v.elevation.pressed).boxShadow ?? "none",
              // Outlined: the pressed outline equals rest — restore it
              // against the focus border (active wins over focus).
              borderColor: t.outline() ?? undefined,
            }
          : undefined
      }
      disabledStyle={{
        // Elevated/filled: the hub's disabled container row; outlined: no
        // container row (keeps its surface) — both undefined-safe here.
        backgroundColor: t.disabled.container() !== null ? container() : undefined,
        borderColor: t.disabled.outline() !== null ? t.disabled.outline() ?? undefined : undefined,
      }}
    >
      {/* The pressed ink (non-Android): clipped by this view's own
          rounded frame (overflow:hidden above); color = on-surface. */}
      {!IS_ANDROID && props.onPress ? ripple.ink(t.stateLayer()) : null}
      {props.children}
    </View>
  );
}
