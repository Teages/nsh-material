/**
 * MD3 Chip — a compact element representing an input, an attribute or an
 * action (material-3 component-catalog.md §Chips).
 *
 * Variants:
 * - "assist"      — a shortcut/smart suggestion; pressable.
 * - "filter"      — a filter tag; `selected` fills `md-secondary-container`,
 *                   drops the outline and swaps the leading icon for a check.
 *                   Pressable filter chips expose the selection to screen
 *                   readers through `accessibilityState.selected`.
 * - "input"       — a user-input token (e.g. an email recipient); removable
 *                   through `onDelete`'s trailing ✕. Per the M3 chip spec the
 *                   flat input chip has a transparent container + outline,
 *                   like assist — the catalog documents no input-specific fill.
 * - "suggestion"  — a suggested response/query; pressable.
 * - `elevated`     — an optional elevation treatment for assist/filter/
 *                   suggestion chips (ignored for input, which stays the
 *                   flat transparent-container + outline token): the
 *                   unselected container becomes `md-surface-container-low`
 *                   with the outline removed (border kept transparent so
 *                   the 32px metrics match the flat chip — the selected
 *                   state's own trick), plus the M3 Level 1 rest shadow.
 *                   Source: typography-and-shape.md §280 Component
 *                   Elevation Mapping — level 1 includes "elevated chips";
 *                   ELEVATION.L1 from ./tokens. The selected look is
 *                   unchanged (`md-secondary-container` fill).
 *
 * Check motion (radio.tsx dot precedent): a selected filter chip's check
 * is resident in the tree — it springs in (scale + opacity,
 * SPRING_FAST_EFFECTS, ./motion's "selection pops" effects spring) when
 * the chip selects and fades out over EXIT_OVERLAY when it deselects (the
 * §338 exit pairing). With a leading `icon` the two share one slot (the
 * icon keeps its old hard swap while selected; the slot keeps both
 * metrics, min 18pt); without one the check occupies its slot only while
 * selected, exactly as before (its entrance still plays there — the layer
 * mounts reading the 0 value, then the effect springs it). Values start
 * from the mount state, so a chip mounted selected doesn't play the
 * entrance.
 *
 * Shared anatomy: 32px tall, `rounded-md-sm` (8), 1px `md-outline` border
 * (`border-transparent` when selected — keeps the metrics identical),
 * `text-md-label-lg`, 16px horizontal padding, 8px gaps. A `hitSlop` of 8
 * grows the 32px chip toward the 48px minimum touch target, and the trailing
 * delete hit area grows from its 24px glyph box to 40×40 the same way (the
 * plain-number `hitSlop` approach `IconButton` uses). Press feedback is a
 * true MD3 state layer (./tokens): an `md-on-surface` tint overlay clipped
 * to the chip's shape at hover 8% / focus 12% / pressed 12% (the overlay
 * previously stopped at the 8% hover value while pressed), and the delete
 * ✕ tints its root the same way. This reads correctly on both the
 * transparent and the selected containers. Android: native ripple via
 * `android.ripple` (./tokens `rippleColor` — the content color at the 12%
 * pressed state-layer alpha: on-surface, on-secondary-container when
 * selected); non-Android platforms ignore the `android` bag and keep the
 * state layers. `disabled` dims the chip and
 * removes press handling. Presses only reach the innermost pressable view
 * (touch-and-gestures.md), so pressing the delete ✕ never triggers the
 * chip's own `onPress`.
 */

import { createAnimatedValue, effect, Text, View, token } from "nsh";
import type { JSX, PressEvent } from "nsh";
import { Icon } from "./icon";
import { EXIT_OVERLAY, SPRING_FAST_EFFECTS } from "./motion";
import { ELEVATION, rippleColor } from "./tokens";
import { TYPESCALE, typeStyle } from "./typography";

export type ChipVariant = "assist" | "filter" | "input" | "suggestion";

export type ChipProps = {
  /** Kind of chip (default `"assist"`). */
  variant?: ChipVariant;
  /** The chip's text. */
  label: string;
  /** Leading element (typically `<Icon name="…" size={18}/>`); a selected
   * filter chip shows a check instead. */
  icon?: JSX.Element;
  /** Selection state — styles as a selected filter chip. */
  selected?: boolean;
  /** Elevated-chip look (assist/filter/suggestion only — ignored for
   * input): unselected container `md-surface-container-low`, no outline,
   * M3 Level 1 rest shadow (typography-and-shape.md §280 "elevated chips";
   * ELEVATION.L1, ./tokens). The selected look is unchanged. */
  elevated?: boolean;
  /** Shows a trailing ✕ (40×40 hit area) and calls back when pressed. */
  onDelete?: () => void;
  /** What screen readers read for the delete button (default `"Remove"`). */
  deleteLabel?: string;
  /** Blocks presses and dims the chip. */
  disabled?: boolean;
  /** Press handler (assist/filter/suggestion chips). */
  onPress?: (e?: PressEvent) => void;
  testID?: string;
  /** Extra classes, merged after the chip's own (later classes win). */
  class?: string;
  style?: any;
};

export function Chip(props: ChipProps) {
  // Elevated is a variant-level treatment for pressable/filter chips; the
  // input chip keeps its spec'd flat transparent-container + outline look.
  const elevated = props.elevated === true && (props.variant ?? "assist") !== "input";
  // Selected-check motion (radio.tsx dot precedent): the check is resident;
  // scale + opacity spring in on select (SPRING_FAST_EFFECTS — ./motion
  // "selection pops") and fade out on deselect over EXIT_OVERLAY (§338
  // exit pairing). Created once per chip from the mount state, so a chip
  // mounted selected doesn't play the entrance (animation.md §Animated
  // values).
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
      onPress={props.onPress}
      hitSlop={8}
      class={`group relative h-8 flex-row items-center gap-2 overflow-hidden rounded-md-sm px-4 disabled:opacity-40 ${
        props.selected
          ? "border border-transparent bg-md-secondary-container"
          : elevated
            ? // Elevated: no outline (border kept transparent — same-metrics
              // trick the selected state uses) + container-low container.
              "border border-transparent bg-md-surface-container-low"
            : "border border-md-outline"
      } ${props.class ?? ""}`}
      // ELEVATION.L1 = the elevated chip's M3 level-1 rest elevation
      // (typography-and-shape.md §280; applied as a boxShadow style array
      // per ./tokens' policy — never a class-name builder).
      style={elevated ? [{ boxShadow: ELEVATION.L1 }, props.style] : props.style}
      android={
        props.onPress
          ? {
              ripple: {
                color: rippleColor(props.selected ? "md-on-secondary-container" : "md-on-surface"),
                foreground: true,
              },
            }
          : undefined
      }
    >
      {props.onPress ? (
        <View
          pointerEvents="none"
          class="absolute inset-0 rounded-md-sm bg-md-on-surface/0 transition-colors duration-150 group-hover:bg-md-on-surface/8 group-focus:bg-md-on-surface/12 group-active:bg-md-on-surface/12"
        />
      ) : null}
      {/* Leading slot: the selection check is resident (motion above).
          With an `icon` both share one slot — the icon keeps its hard swap
          (unmounts while selected, exactly the old ternary) while the
          absolute check layer springs in over it; the slot keeps the
          larger of the two metrics (min 18pt, the documented icon size),
          so resting widths match the old check-or-icon ternary. Without
          an `icon` the check occupies its slot only while selected,
          exactly as before (its entrance still plays there — the layer
          mounts reading the 0 value, then the effect springs it). */}
      {props.icon ? (
        <View class="relative min-h-[18px] min-w-[18px] shrink-0 items-center justify-center">
          <If when={!props.selected}>{props.icon}</If>
          <View
            class="absolute inset-0 items-center justify-center"
            style={{ opacity: checkOpacity, transform: [{ scale: checkScale }] }}
          >
            <Icon name="check" size={18} color={token("md-on-secondary-container")} />
          </View>
        </View>
      ) : (
        <If when={props.selected}>
          <View style={{ opacity: checkOpacity, transform: [{ scale: checkScale }] }}>
            <Icon name="check" size={18} color={token("md-on-secondary-container")} />
          </View>
        </If>
      )}
      <Text
        class={`text-md-label-lg ${
          props.selected ? "text-md-on-secondary-container" : "text-md-on-surface"
        }`}
        style={typeStyle(TYPESCALE.labelLg)}
      >
        {props.label}
      </Text>
      {props.onDelete ? (
        <View
          role="button"
          disabled={props.disabled}
          onPress={() => props.onDelete?.()}
          hitSlop={8}
          accessibilityLabel={props.deleteLabel ?? "Remove"}
          testID={props.testID ? `${props.testID}-delete` : undefined}
          class="-mr-3 size-6 items-center justify-center rounded-md-full hover:bg-md-on-surface/8 focus:bg-md-on-surface/12 active:bg-md-on-surface/12"
          android={{ ripple: { color: rippleColor("md-on-surface"), foreground: true } }}
        >
          <Icon name="close" size={18} color={token("md-on-surface-variant")} />
        </View>
      ) : null}
    </View>
  );
}
