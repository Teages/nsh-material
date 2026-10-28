/**
 * MD3 Expressive connected button group for nsh: `ConnectedButtonGroup` —
 * related ACTIONS with the connected visual treatment (the local catalog's
 * `md-button-group`, component-catalog.md §Button Group: "Grouping related
 * actions together with connected visual treatment").
 *
 * This is deliberately a DISTINCT component from SegmentedButton
 * (./segmented-button), even though they share the connected look (1px
 * `md-outline` pill, inner dividers, selected segment `md-secondary-container`):
 * a segmented button is a persistent SELECTION control (radio-like state),
 * while the connected button group groups momentary ACTIONS — pressing a
 * segment fires it (and, for convenience, reports it through `value` /
 * `onChange` so demos and forms can echo the last action). Selected segments
 * keep their own icon recolored (`md-on-secondary-container`); no check mark
 * replaces it, unlike the segmented button.
 *
 * Official Compose counterpart (fetched, developer.android.com/reference/
 * kotlin/androidx/compose/material3/ButtonGroup.composable): a horizontal
 * sequence where "When a child uses `ButtonGroupScope.animateWidth` … this
 * button group can listen to the interactions and expand the width of the
 * pressed child as well as compress the neighboring child elements";
 * `expandedRatio = ButtonGroupDefaults.ExpandedRatio` caps the expansion.
 *
 * APPROXIMATIONS (vs the official spec):
 * - Press-expand (`expandOnPress`): Compose animates each child's measured
 *   width via `ButtonGroupScope.animateWidth(interactionSource)` inside a
 *   SubcomposeLayout. nsh animated values cannot bind to `width`/`flex`
 *   (createAnimatedValue binds opacity/transform/colors only), so the
 *   redistribution is done with LAYOUT: segments share the group's width via
 *   `flexGrow` (resting 1, pressed 1.5, compressed neighbors 0.75 — the
 *   pressed segment's gain is funded exactly by its neighbors' loss) and the
 *   frame change is animated with `LayoutAnimation.configureNext` (a native
 *   layout spring). With `expandOnPress` the group stretches to its parent's
 *   width (Compose's weighted children do the same); without it the group
 *   hugs its content and pressing is static.
 * - The 1.5 / 0.75 ratios are ours: the fetched reference documents the
 *   mechanism and the `expandedRatio` knob but not the default's value.
 * - The layout spring's damping fraction (0.9) mirrors motion.ts's
 *   SPRING_FAST_SPATIAL dampingFraction; LayoutAnimation expresses springs
 *   as a damping fraction + duration, so the motion.ts preset (stiffness/
 *   damping/mass) cannot be spread in directly.
 * - The Compose `overflowIndicator` slot (a trailing menu host) is not
 *   implemented — SplitButton (./split-button) covers the action+menu need.
 *
 * Sizes follow the segmented-button conventions: `sm` 40 high, `md` 56
 * (default). Disabled segments draw at 38% opacity and swallow presses.
 * Press feedback is the MD3 state layer, as in SegmentedButton (./tokens):
 * unselected segments tint `md-on-surface` on the root (PATTERN B);
 * selected segments draw an `md-on-secondary-container` overlay (PATTERN
 * A; the former half-strength `/50` approximation was replaced by it).
 * Android: native ripple via `android.ripple` (./tokens `rippleColor` —
 * the segment's content color at the 12% pressed state-layer alpha,
 * on-surface unselected / on-secondary-container selected); non-Android
 * platforms ignore the `android` bag and keep the state layers.
 */

import { LayoutAnimation, signal, Text, token, View } from "nsh";
import type { IconName } from "./icon";
import { Icon } from "./icon";
import { rippleColor } from "./tokens";
import { TYPESCALE, typeStyle } from "./typography";

/** flexGrow of a resting segment (expandOnPress mode): an equal share. */
const GROW_REST = 1;
/** flexGrow of the pressed segment: 1.5× its resting share. */
const GROW_PRESSED = 1.5;
/** flexGrow of the neighbors while a segment is pressed: their share shrinks
 * by a quarter, funding the pressed segment's half-share gain exactly. */
const GROW_COMPRESSED = 0.75;

/** Damping fraction of the layout spring (mirrors SPRING_FAST_SPATIAL's
 * 0.9 dampingFraction — see the header's approximation notes). */
const PRESS_SPRING_DAMPING = 0.9;
/** Layout-spring duration, ~DURATION.medium1. */
const PRESS_SPRING_DURATION = 250;

/** The one config used for both the expand and the release commit. */
const PRESS_LAYOUT_SPRING: import("nsh").LayoutAnimationConfig = {
  duration: PRESS_SPRING_DURATION,
  update: { type: "spring", springDamping: PRESS_SPRING_DAMPING },
};

export type ButtonGroupSize = "sm" | "md";

export interface ButtonGroupOption {
  id: string;
  label?: string;
  /** The action's icon (`IconName`, drawn at 18 like SegmentedButton's). */
  icon?: IconName;
  /** This segment ignores presses and draws at 38% opacity. */
  disabled?: boolean;
}

export interface ConnectedButtonGroupProps {
  /** The action segments, in order. */
  options: ButtonGroupOption[];
  /** Selected (last-fired) ids: one of them for single-select, any set with
   * `multiple`. Pressing re-fires the action and reports it either way. */
  value: string[];
  /** Allow several selected segments at once (default: pick exactly one). */
  multiple?: boolean;
  /** Called with the next selection after a press. */
  onChange?: (next: string[]) => void;
  /** Expressive press-expand: while pressed, a segment grows to 1.5× its
   * resting share and its neighbors compress (native layout spring). The
   * group then stretches to the parent's width and segments share it;
   * without it the group hugs its content. */
  expandOnPress?: boolean;
  /** "sm" (40 high) or "md" (56 high, default). */
  size?: ButtonGroupSize;
  /** Extra classes, merged after the component's own (can override). */
  class?: string;
  /** Extra style, merged over the component's own. */
  style?: any;
  /** Test id of the group; each segment gets `<testID>-<id>`. */
  testID?: string;
}

/** A connected group of related actions (NOT a selection control — see the
 * header for the distinction from SegmentedButton). */
export function ConnectedButtonGroup(props: ConnectedButtonGroupProps) {
  // The segment currently held down (expandOnPress mode only).
  const pressed = signal<string | null>(null);

  // Reactive: read per use so a later `expandOnPress` change applies (a
  // captured const would keep the mode the component first ran with).
  const expand = () => props.expandOnPress === true;

  /** Announces the frame change, then grows/shrinks the segments. */
  const setPressed = (id: string | null) => {
    if (!expand()) return;
    LayoutAnimation.configureNext(PRESS_LAYOUT_SPRING);
    pressed.set(id);
  };

  /** A segment's flexGrow: only meaningful in expand mode. */
  const growFor = (id: string, disabled: boolean | undefined): number | undefined => {
    if (!expand()) return undefined;
    if (pressed() !== null) {
      return pressed() === id && !disabled ? GROW_PRESSED : GROW_COMPRESSED;
    }
    return GROW_REST;
  };

  return (
    <View
      testID={props.testID}
      class={
        `flex-row items-stretch overflow-hidden rounded-md-full border border-md-outline bg-md-surface ` +
        `${expand() ? "self-stretch" : "self-start"} ` +
        `${props.class ?? ""}`
      }
      style={props.style}
    >
      <Each of={props.options} key={(o) => o.id}>
        {(o, index) => (
          <View
            role="button"
            disabled={o().disabled}
            testID={props.testID ? `${props.testID}-${o().id}` : o().id}
            onPressDown={() => setPressed(o().disabled ? null : o().id)}
            onPressUp={() => setPressed(null)}
            onPress={() => {
              if (o().disabled) return;
              setPressed(null);
              const id = o().id;
              if (props.multiple) {
                const current = props.value;
                props.onChange?.(
                  current.includes(id)
                    ? current.filter((v) => v !== id)
                    : [...current, id],
                );
              } else {
                props.onChange?.([id]);
              }
            }}
            class={
              `${props.size === "sm" ? "h-10" : "h-14"} ` +
              `flex-row items-center justify-center gap-2 px-4 ` +
              `${index() > 0 ? "border-l border-l-md-outline " : ""}` +
              `${
                props.value.includes(o().id)
                  ? // Selected: filled container + state-layer overlay root (PATTERN A).
                    "bg-md-secondary-container group relative "
                  : // Unselected: transparent, content-color tint on the root (PATTERN B).
                    "hover:bg-md-on-surface/8 focus:bg-md-on-surface/12 active:bg-md-on-surface/12 "
              }` +
              `disabled:opacity-38`
            }
            android={{
              ripple: {
                color: rippleColor(
                  props.value.includes(o().id) ? "md-on-secondary-container" : "md-on-surface",
                ),
                foreground: true,
              },
            }}
            style={{ flexGrow: growFor(o().id, o().disabled) }}
          >
            {/* State layer on the selected segment (PATTERN A, ./tokens). */}
            {props.value.includes(o().id) ? (
              <View
                accessibilityElementsHidden
                class="absolute inset-0 bg-md-on-secondary-container/0 transition-colors duration-150 group-hover:bg-md-on-secondary-container/8 group-focus:bg-md-on-secondary-container/12 group-active:bg-md-on-secondary-container/12"
              />
            ) : null}
            {o().icon ? (
              <Icon
                // The truthy check above is on the accessor call, so TS
                // cannot narrow across it — the name is defined here.
                name={o().icon as IconName}
                size={18}
                color={token(
                  props.value.includes(o().id)
                    ? "md-on-secondary-container"
                    : "md-on-surface",
                )}
              />
            ) : null}
            {o().label != null ? (
              <Text
                class={`text-md-label-lg ${
                  props.value.includes(o().id)
                    ? "text-md-on-secondary-container"
                    : "text-md-on-surface"
                }`}
                style={typeStyle(TYPESCALE.labelLg)}
              >
                {o().label}
              </Text>
            ) : null}
          </View>
        )}
      </Each>
    </View>
  );
}
