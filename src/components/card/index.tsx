/**
 * MD3 Card for nsh, rebuilt on the token-data architecture (L1
 * ./tokens.json + sys.json → L2 ./theme.ts → this renderer;
 * ./button.tsx is the reference implementation this follows).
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

import { CARD_TOKENS, type CardTokenContract, type CardTokenTree } from "./tokens";
import { useCompTokens } from "../../foundation/component-tokens";
import type { AnimatedColor } from "../../foundation/component-tokens";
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

export interface CardColorsState {
  /** The only state flag that changes the resolution (the disabled rows).
   * The engine skips interaction states while disabled anyway. */
  disabled?: boolean;
  /** Documentation-only probed-state flags: the card sets' state-layer
   * color is state-CONSTANT (on-surface in hover, focus and pressed), so
   * passing these changes nothing — they make probe call sites read as
   * the state they describe. */
  hovered?: boolean;
  focused?: boolean;
  pressed?: boolean;
}

export interface CardColors {
  /** The container background: the enabled container role, or the
   * disabled row (elevated surface @0.38, filled surfaceVariant @0.38).
   * Outlined disabled keeps the enabled surface (no hub row). The enabled
   * leaf is static (it also feeds `blend`), but the disabled leaf lands
   * only in the View's `backgroundColor`, so the RESULT is animatable. */
  container: AnimatedColor;
  /** Retired whole-card disabled opacity (the filled themeGap fallback):
   * always undefined now that the exact surfaceVariant @0.38 row resolves.
   * Kept for API stability. */
  containerFallbackOpacity?: number;
  /** The rest/hover outline color (outline-variant; null on
   * filled/elevated). Hover equals rest per the hub rows. Consumed only by
   * the View `borderColor` slots, so a theme may override it with an
   * `AnimatedNode` (`AnimatedColor`). */
  outline: AnimatedColor | null;
  /** The focus outline color — on-surface for outlined (the one
   * per-state change); null elsewhere. Same `borderColor` slots
   * (`AnimatedColor`). */
  focusOutline: AnimatedColor | null;
  /** The disabled outline (outline @0.12 for outlined); null elsewhere.
   * Consumed only by the View's `borderColor`, so a theme may override the
   * disabled leaf with an `AnimatedNode` (`AnimatedColor`). */
  disabledOutline: AnimatedColor | null;
  /** The flat hover/focus state-layer composites: on-surface at the sys
   * alphas over the ENABLED container (the engine skips interaction
   * states while disabled; reported for completeness). */
  hoverLayer: string;
  focusLayer: string;
  /** The pressed state layer: the ink input color (non-Android). */
  pressedBase: string;
  /** The Android native ripple color (pressedBase @ the 0.1 alpha). */
  pressedRipple: string;
  /** The elevation levels per state (only `hover` differs from `rest`). */
  elevation: CardVariantData["elevation"];
}

/** The card's colors for a variant + state, read from the component token
 * tree (md.comp.card.*) — null = no border / no disabled row.
 *
 * This is the SAME resolver the component runs and the same paths a theme's
 * `useTheme().comp.card.*` reads, so a caller cannot observe a different
 * value than the one painted. Exported because the headless tests can only
 * read TEXT spans (spanStyle): the fixture binds probe Texts to this same
 * resolver — that verifies the RESOLVER's values and reactivity, not the
 * rendered visuals (containers are Views; docs/tokens.md). Pure data
 * resolution: call it inside JSX/computed when it must be reactive (each
 * token read is tracked). */
export function cardColors(
  variant: CardVariant,
  state: CardColorsState,
  tokens: CardTokenTree,
): CardColors {
  const v = tokens[variant];
  const enabledContainer = v.container();
  const disabled = state.disabled ?? false;
  const disabledContainer = v.disabled.container();
  return {
    container: disabled && disabledContainer !== null ? disabledContainer : enabledContainer,
    // The whole-card-opacity fallback is RETIRED (surfaceVariant joined the
    // theme 2026-10-30); the output field stays for API stability.
    containerFallbackOpacity: undefined,
    outline: v.outline(),
    focusOutline: v.focusOutline(),
    disabledOutline: v.disabled.outline(),
    hoverLayer: blend(enabledContainer, v.stateLayer(), STATE_LAYER_OPACITY.hover),
    focusLayer: blend(enabledContainer, v.stateLayer(), STATE_LAYER_OPACITY.focus),
    pressedBase: v.stateLayer(),
    pressedRipple: withAlpha(v.stateLayer(), STATE_LAYER_OPACITY.pressed),
    elevation: CARDS[variant].elevation,
  };
}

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

  const colors = computed(() => cardColors(variant, { disabled: props.disabled }, tokens));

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
              ripple: { color: colors().pressedRipple, foreground: true },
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
          backgroundColor: colors().container,
          borderWidth: v.outline ? v.outlineWidth : 0,
          borderColor: colors().outline ?? undefined,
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
              backgroundColor: colors().hoverLayer,
              ...elevationStyle(v.elevation.hover),
            }
          : undefined
      }
      focusStyle={
        props.onPress
          ? {
              backgroundColor: colors().focusLayer,
              // Outlined only: the focus row swaps the border to
              // on-surface (the set's one per-state outline change).
              borderColor: colors().focusOutline ?? undefined,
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
              borderColor: colors().outline ?? undefined,
            }
          : undefined
      }
      disabledStyle={{
        // Elevated/filled: the hub's disabled container row; outlined: no
        // container row (keeps its surface) — both undefined-safe here.
        backgroundColor:
          tokens[variant].disabled.container() !== null ? colors().container : undefined,
        borderColor:
          colors().disabledOutline !== null ? colors().disabledOutline ?? undefined : undefined,
        // Filled: the exact surfaceVariant@0.38 row (themeGap resolved
        // 2026-10-30) — no whole-card opacity fallback anymore.
        opacity: colors().containerFallbackOpacity,
      }}
    >
      {/* The pressed ink (non-Android): clipped by this view's own
          rounded frame (overflow:hidden above); color = on-surface. */}
      {!IS_ANDROID && props.onPress ? ripple.ink(colors().pressedBase) : null}
      {props.children}
    </View>
  );
}
