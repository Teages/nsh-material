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
 * spring (./motion) while pressed, plus an `active:opacity` state layer.
 * Icons are caller-provided (`<Icon name="…" color={token("md-on-primary-container")} />`)
 * — the FAB cannot recolor a foreign element, so pick the variant's `on-*`
 * token for the icon color.
 */

import { Animated, createMotion, Text, View } from "nsh";
import type { JSX } from "nsh";
import { SPRING_FAST_SPATIAL } from "./motion";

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
  disabled?: boolean;
  onPress?: () => void;
  class?: string;
  style?: any;
  testID?: string;
}

const FAB_VARIANTS: Record<FabVariant, { container: string; content: string }> = {
  primary: { container: "bg-md-primary-container", content: "text-md-on-primary-container" },
  secondary: { container: "bg-md-secondary-container", content: "text-md-on-secondary-container" },
  tertiary: { container: "bg-md-tertiary-container", content: "text-md-on-tertiary-container" },
  surface: { container: "bg-md-surface-container-high", content: "text-md-primary" },
};

/** Height, corner and (when icon-only) width per size; a label adds padding + gap. */
function fabClasses(size: FabSize, hasLabel: boolean): string {
  const withLabel = hasLabel ? "px-5 gap-3" : "";
  switch (size) {
    case "small":
      return `h-10 rounded-md-md ${hasLabel ? "" : "w-10"} ${withLabel}`;
    case "medium":
      return `h-14 rounded-md-lg ${hasLabel ? "" : "w-14"} ${withLabel}`;
    case "large":
      return `h-24 rounded-md-xl-inc ${hasLabel ? "" : "w-24"} ${withLabel}`;
    case "extended":
      return `h-14 rounded-md-lg ${withLabel}`;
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
      class={
        `self-start flex-row items-center justify-center shadow-md active:opacity-90 ` +
        `disabled:bg-md-on-surface/12 disabled:text-md-on-surface disabled:opacity-38 ` +
        `${fabClasses(props.size ?? "medium", props.label != null)} ` +
        `${FAB_VARIANTS[props.variant ?? "primary"].container} ${props.class ?? ""}`
      }
      style={[press.style, props.style]}
    >
      {props.icon}
      {props.label != null ? (
        <Text
          class={
            `text-md-label-lg font-medium tracking-wide ` +
            `${props.disabled ? "text-md-on-surface opacity-38" : FAB_VARIANTS[props.variant ?? "primary"].content}`
          }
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
