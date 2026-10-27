/**
 * MD3 Card — a containment surface that groups related content and actions.
 *
 * Variants (material-3 component-catalog.md §Card):
 * - "elevated": `md-surface-container-low` fill + a level-1 shadow.
 * - "filled":   `md-surface-container-highest` fill, no border.
 * - "outlined": `md-surface` fill with a 1px `md-outline-variant` border
 *   (the catalog's outlined-card recipe; `outline-variant`, not `outline`).
 *
 * A Card with `onPress` behaves as a button: `role="button"`, and press
 * feedback through a real MD3 state layer — a `group-active:` on-surface tint
 * (pressed = 12 %) on an overlay clipped to the card's shape, so the effect
 * also works over the filled/outlined containers where an `active:bg-*` swap
 * would erase them. `disabled` dims the card (`disabled:opacity-40`) and
 * removes its press handling natively.
 */

import { View } from "nsh";
import type { JSX, PressEvent } from "nsh";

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
          ? "bg-md-surface-container-low shadow-lg"
          : props.variant === "outlined"
            ? "border border-md-outline-variant bg-md-surface"
            : "bg-md-surface-container-highest"
      } ${props.class ?? ""}`}
      style={props.style}
    >
      {props.onPress ? (
        <View
          pointerEvents="none"
          class="absolute inset-0 rounded-md-md bg-md-on-surface/0 transition-colors duration-150 group-active:bg-md-on-surface/12"
        />
      ) : null}
      {props.children}
    </View>
  );
}
