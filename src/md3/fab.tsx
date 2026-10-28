/**
 * MD3 Expressive FAB (floating action button) for nsh.
 *
 * Variants (container / content, per component-catalog.md §FAB):
 * primary → primary-container/on-primary-container, secondary →
 * secondary-container/on-secondary-container, tertiary →
 * tertiary-container/on-tertiary-container, surface →
 * surface-container-high/primary.
 *
 * Sizes: small 40 (corner 12), medium 56 (corner 16, default), large 96
 * (extra-large-increased corner 32), extended 56 with a label (padding 20,
 * corner 16). A `label` turns any size into its extended form.
 *
 * Press feedback: the whole button scales to 0.97 with the fast spatial
 * spring (./motion) while pressed, plus the MD3 state layer (./tokens) —
 * the variant's `on-*` content color at hover 8% / focus 12% / pressed
 * 12%, drawn as an overlay View inside the `group` root (PATTERN A; the
 * former `active:opacity-90` approximation was replaced by it).
 *
 * Elevation (audit elevation fix, mapping table §276, L3 row "FAB,
 * extended FAB"): the FAB rests at M3 Level 3 — the dual key+ambient
 * `ELEVATION.L3` shadow (./tokens), applied as a `boxShadow` style — for
 * the primary/secondary/tertiary colorways; the surface colorway rests at
 * Level 1 (`ELEVATION.L1`; official FAB elevation: surface FAB = level 1).
 * The hover bump L3 → L4 (§283) is future work: a `hover:` class cannot
 * carry an inline style, so it needs a hovered-state switch.
 * Icons are caller-provided (`<Icon name="…" color={token("md-on-primary-container")} />`)
 * — the FAB cannot recolor a foreign element, so pick the variant's `on-*`
 * token for the icon color.
 * Android: native ripple via `android.ripple` (./tokens `rippleColor` — the
 * variant's `on-*`/content color at the 12% pressed state-layer alpha);
 * non-Android platforms ignore the `android` bag and keep the state layers.
 */

import { Animated, createMotion, Text, token, View } from "nsh";
import type { JSX } from "nsh";
import { SPRING_FAST_SPATIAL } from "./motion";
import { ELEVATION, rippleColor, type RippleContentToken } from "./tokens";
import { TYPESCALE, typeStyle } from "./typography";

export type FabVariant = "primary" | "secondary" | "tertiary" | "surface";
export type FabSize = "small" | "medium" | "large" | "extended";

export interface FabProps {
  /** Container emphasis: "primary" (default), "secondary", "tertiary", "surface". */
  variant?: FabVariant;
  /** "small" (40), "medium" (56, default), "large" (96), "extended" (56 + label). */
  size?: FabSize;
  /** The icon element (typically `<Icon name="…" />`). */
  icon: JSX.Element;
  /** Label text; shown next to the icon (extended FAB form). */
  label?: string;
  /** What screen readers read for the FAB. Icon-only FABs draw no text, so
   * pass this for them — catalog §125 FAB a11y: "Always provide `aria-label`
   * since FABs are icon-only." Omitted → no label is set (unchanged
   * behavior; extended FABs have their visible `label`). */
  accessibilityLabel?: string;
  disabled?: boolean;
  onPress?: () => void;
  class?: string;
  style?: any;
  testID?: string;
}

const FAB_VARIANTS: Record<
  FabVariant,
  { container: string; content: string; overlay: string; ripple: RippleContentToken }
> = {
  primary: {
    container: "bg-md-primary-container",
    content: "text-md-on-primary-container",
    ripple: "md-on-primary-container",
    overlay:
      "bg-md-on-primary-container/0 transition-colors duration-150 group-hover:bg-md-on-primary-container/8 group-focus:bg-md-on-primary-container/12 group-active:bg-md-on-primary-container/12",
  },
  secondary: {
    container: "bg-md-secondary-container",
    content: "text-md-on-secondary-container",
    ripple: "md-on-secondary-container",
    overlay:
      "bg-md-on-secondary-container/0 transition-colors duration-150 group-hover:bg-md-on-secondary-container/8 group-focus:bg-md-on-secondary-container/12 group-active:bg-md-on-secondary-container/12",
  },
  tertiary: {
    container: "bg-md-tertiary-container",
    content: "text-md-on-tertiary-container",
    ripple: "md-on-tertiary-container",
    overlay:
      "bg-md-on-tertiary-container/0 transition-colors duration-150 group-hover:bg-md-on-tertiary-container/8 group-focus:bg-md-on-tertiary-container/12 group-active:bg-md-on-tertiary-container/12",
  },
  surface: {
    container: "bg-md-surface-container-high",
    content: "text-md-primary",
    ripple: "md-primary",
    overlay:
      "bg-md-primary/0 transition-colors duration-150 group-hover:bg-md-primary/8 group-focus:bg-md-primary/12 group-active:bg-md-primary/12",
  },
};

/** Corner per size — shared by the container and its state-layer overlay
 * (the overlay copies the root's rounding, per PATTERN A in ./tokens). */
function fabCorner(size: FabSize): string {
  switch (size) {
    case "small":
      return "rounded-md-md";
    case "medium":
    case "extended":
      return "rounded-md-lg";
    case "large":
      return "rounded-md-xl-inc";
  }
}

/** Height, corner and (when icon-only) width per size; a label adds padding + gap. */
function fabClasses(size: FabSize, hasLabel: boolean): string {
  const withLabel = hasLabel ? "px-5 gap-3" : "";
  switch (size) {
    case "small":
      return `h-10 ${fabCorner(size)} ${hasLabel ? "" : "w-10"} ${withLabel}`;
    case "medium":
      return `h-14 ${fabCorner(size)} ${hasLabel ? "" : "w-14"} ${withLabel}`;
    case "large":
      return `h-24 ${fabCorner(size)} ${hasLabel ? "" : "w-24"} ${withLabel}`;
    case "extended":
      return `h-14 ${fabCorner(size)} ${withLabel}`;
  }
}

/** The screen's most important action, floating above the content. */
export function Fab(props: FabProps) {
  const press = createMotion();

  return (
    <View
      role="button"
      disabled={props.disabled}
      onPress={props.disabled ? undefined : props.onPress}
      // Icon-only FABs need an accessible name (catalog §125 FAB a11y).
      accessibilityLabel={props.accessibilityLabel}
      hitSlop={props.size === "small" ? 4 : undefined}
      onPressDown={() => {
        if (!props.disabled) {
          Animated.spring(press.scale, { toValue: 0.97, ...SPRING_FAST_SPATIAL }).start();
        }
      }}
      onPressUp={() => {
        if (!props.disabled) {
          Animated.spring(press.scale, { toValue: 1, ...SPRING_FAST_SPATIAL }).start();
        }
      }}
      testID={props.testID}
      android={{
        ripple: {
          color: rippleColor(FAB_VARIANTS[props.variant ?? "primary"].ripple),
          foreground: true,
        },
      }}
      class={
        `group relative self-start flex-row items-center justify-center ` +
        `disabled:bg-md-on-surface/12 disabled:text-md-on-surface disabled:opacity-38 ` +
        `${fabClasses(props.size ?? "medium", props.label != null)} ` +
        `${FAB_VARIANTS[props.variant ?? "primary"].container} ${props.class ?? ""}`
      }
      // Elevation (mapping table §276, L3 row "FAB, extended FAB"): rest
      // = M3 Level 3 (ELEVATION.L3, ./tokens — dual key+ambient shadow)
      // for the container colorways; surface rests at Level 1 (ELEVATION.L1,
      // official surface-FAB elevation). Hover L3 → L4 not wired (a `hover:`
      // class can't carry an inline style; needs a hovered-state switch).
      style={[
        {
          boxShadow: (props.variant ?? "primary") === "surface" ? ELEVATION.L1 : ELEVATION.L3,
        },
        press.style,
        props.style,
      ]}
    >
      {/* State layer (PATTERN A, ./tokens) — first child, under the content. */}
      <View
        accessibilityElementsHidden
        class={`absolute inset-0 ${fabCorner(props.size ?? "medium")} ${FAB_VARIANTS[props.variant ?? "primary"].overlay}`}
      />
      {props.icon}
      {props.label != null ? (
        <Text
          class={
            `text-md-label-lg ` +
            `${props.disabled ? "text-md-on-surface opacity-38" : FAB_VARIANTS[props.variant ?? "primary"].content}`
          }
          style={typeStyle(TYPESCALE.labelLg)}
        >
          {props.label}
        </Text>
      ) : null}
    </View>
  );
}

/** Alias of [[Fab]] (the plan's name for the component). */
export const FAB = Fab;
export type FABProps = FabProps;
