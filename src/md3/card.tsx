/**
 * MD3 Card — a containment surface that groups related content and actions.
 *
 * Variants (material-3 component-catalog.md §Card):
 * - "elevated": `md-surface-container-low` fill + the M3 Level 1 dual
 *   key+ambient shadow (`ELEVATION.L1` in ./tokens; mapping table §276,
 *   L1 row "elevated card").
 * - "filled":   `md-surface-container-highest` fill, no border (L0).
 * - "outlined": `md-surface` fill with a 1px `md-outline-variant` border
 *   (the catalog's outlined-card recipe; `outline-variant`, not `outline`)
 *   — Level 0, no shadow.
 *
 * A Card with `onPress` behaves as a button: `role="button"`, and press
 * feedback through a real MD3 state layer — an on-surface tint on an overlay
 * clipped to the card's shape, so the effect also works over the
 * filled/outlined containers where an `active:bg-*` swap would erase them.
 * State layer (audit FIX-1b): full tri-state — hover 8%, focus/pressed 12%
 * (`duration-150` = DURATION.short3; hover/focus were previously absent).
 * Android: native ripple via `android.ripple` (./tokens `rippleColor` — the
 * `md-on-surface` content color at the 12% pressed state-layer alpha);
 * non-Android platforms ignore the `android` bag and keep the state
 * layers. `disabled` dims the card (`disabled:opacity-40`) and removes its press
 * handling natively.
 */

import { View } from "nsh";
import type { JSX, PressEvent } from "nsh";
import { ELEVATION, rippleColor } from "./tokens";

export type CardVariant = "elevated" | "filled" | "outlined";

export type CardProps = {
  /** Visual treatment (default `"filled"`). */
  variant?: CardVariant;
  /** Makes the card pressable (an implied button). */
  onPress?: (e?: PressEvent) => void;
  /** Blocks presses and dims the card. */
  disabled?: boolean;
  children?: JSX.Element;
  /** Extra classes, merged after the card's own (later classes win). */
  class?: string;
  style?: any;
  testID?: string;
};

export function Card(props: CardProps) {
  return (
    <View
      testID={props.testID}
      role={props.onPress ? "button" : undefined}
      disabled={props.disabled}
      onPress={props.onPress}
      class={`group relative overflow-hidden rounded-md-md p-4 disabled:opacity-40 ${
        props.variant === "elevated"
          ? "bg-md-surface-container-low"
          : props.variant === "outlined"
            ? "border border-md-outline-variant bg-md-surface"
            : "bg-md-surface-container-highest"
      } ${props.class ?? ""}`}
      // Elevation (mapping table §276, L1 row): the elevated card rests at
      // M3 Level 1 — the dual key+ambient ELEVATION.L1 shadow (./tokens),
      // applied as a style, replacing the old `shadow-lg` approximation
      // (the audit's largest visual correction). filled/outlined: L0, flat.
      style={[
        ...(props.variant === "elevated" ? [{ boxShadow: ELEVATION.L1 }] : []),
        props.style,
      ]}
      android={
        props.onPress
          ? { ripple: { color: rippleColor("md-on-surface"), foreground: true } }
          : undefined
      }
    >
      {props.onPress ? (
        <View
          pointerEvents="none"
          class="absolute inset-0 rounded-md-md bg-md-on-surface/0 transition-colors duration-150 group-hover:bg-md-on-surface/8 group-focus:bg-md-on-surface/12 group-active:bg-md-on-surface/12"
        />
      ) : null}
      {props.children}
    </View>
  );
}
