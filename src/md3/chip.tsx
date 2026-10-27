/**
 * MD3 Chip — a compact element representing an input, an attribute or an
 * action (material-3 component-catalog.md §Chips).
 *
 * Variants:
 * - "assist"      — a shortcut/smart suggestion; pressable.
 * - "filter"      — a filter tag; `selected` fills `md-secondary-container`,
 *                   drops the outline and swaps the leading icon for a check.
 * - "input"       — a user-input token (e.g. an email recipient); removable
 *                   through `onDelete`'s trailing ✕. Per the M3 chip spec the
 *                   flat input chip has a transparent container + outline,
 *                   like assist — the catalog documents no input-specific fill.
 * - "suggestion"  — a suggested response/query; pressable.
 *
 * Shared anatomy: 32px tall, `rounded-md-sm` (8), 1px `md-outline` border
 * (`border-transparent` when selected — keeps the metrics identical),
 * `text-md-label-lg`, 16px horizontal padding, 8px gaps. A `hitSlop` of 8
 * grows the 32px chip toward the 48px minimum touch target, and the trailing
 * delete hit area grows from its 24px glyph box to 40×40 the same way (the
 * plain-number `hitSlop` approach `IconButton` uses). Press feedback is a
 * true MD3 state layer (a `group-active:` on-surface 8 % tint overlay clipped
 * to the chip's shape) so it reads correctly on both the transparent and the
 * selected containers. `disabled` dims the chip and removes press handling.
 * Presses only reach the innermost pressable view (touch-and-gestures.md), so
 * pressing the delete ✕ never triggers the chip's own `onPress`.
 */

import { Text, View, token } from "nsh";
import type { JSX, PressEvent } from "nsh";
import { Icon } from "./icon";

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
  return (
    <View
      testID={props.testID}
      role={props.onPress ? "button" : undefined}
      disabled={props.disabled}
      onPress={props.onPress}
      hitSlop={8}
      class={`group relative h-8 flex-row items-center gap-2 overflow-hidden rounded-md-sm px-4 disabled:opacity-40 ${
        props.selected
          ? "border border-transparent bg-md-secondary-container"
          : "border border-md-outline"
      } ${props.class ?? ""}`}
      style={props.style}
    >
      {props.onPress ? (
        <View
          pointerEvents="none"
          class="absolute inset-0 rounded-md-sm bg-md-on-surface/0 transition-colors duration-150 group-active:bg-md-on-surface/8"
        />
      ) : null}
      {props.selected ? (
        <Icon name="check" size={18} color={token("md-on-secondary-container")} />
      ) : (
        props.icon
      )}
      <Text
        class={`text-md-label-lg font-medium tracking-[0.1px] ${
          props.selected ? "text-md-on-secondary-container" : "text-md-on-surface"
        }`}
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
          class="-mr-3 size-6 items-center justify-center rounded-md-full active:bg-md-on-surface/8"
        >
          <Icon name="close" size={18} color={token("md-on-surface-variant")} />
        </View>
      ) : null}
    </View>
  );
}
