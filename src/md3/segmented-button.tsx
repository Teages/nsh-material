/**
 * MD3 Expressive segmented buttons for nsh: a connected group of 2–5
 * segments (component-catalog.md §Segmented Buttons).
 *
 * Look: a 1px `md-outline` pill around the group, 1px `md-outline`
 * dividers between segments, the selected segment filled with
 * `md-secondary-container` and marked with a leading check icon
 * (`md-on-secondary-container`, replaces the segment's own icon while
 * selected). Labels are label-large; heights are 40 (sm) and 56 (md,
 * default). Press feedback is a half-strength state layer
 * (`active:bg-md-secondary-container/50`); disabled segments are 38%
 * opacity and swallow presses.
 *
 * Single-select groups keep one id selected (pressing selects it, like a
 * radio group); `multiple` toggles ids in the `value` array.
 */

import { Text, View, token } from "nsh";
import type { JSX } from "nsh";
import { Icon } from "./icon";

export interface SegmentedButtonOption {
  id: string;
  label?: string;
  /** Leading icon element, shown while the segment is unselected. */
  icon?: JSX.Element;
  /** This segment ignores presses and draws at 38% opacity. */
  disabled?: boolean;
}

export interface SegmentedButtonProps {
  /** The segments, in order. */
  options: SegmentedButtonOption[];
  /** Selected ids (one of them for single-select, any set with `multiple`). */
  value: string[];
  /** Allow several selected segments at once (default: pick exactly one). */
  multiple?: boolean;
  /** Called with the next selection after a press. */
  onChange?: (next: string[]) => void;
  /** "sm" (40 high) or "md" (56 high, default). */
  size?: "sm" | "md";
  /** Extra classes, merged after the component's own (can override). */
  class?: string;
  /** Extra style, merged over the component's own. */
  style?: any;
  /** Test id of the group; each segment gets `<testID>-<id>`. */
  testID?: string;
}

/** A connected group of selectable segments (single- or multi-select). */
export function SegmentedButton(props: SegmentedButtonProps) {
  return (
    <View
      testID={props.testID}
      class={
        `flex-row items-stretch self-start overflow-hidden rounded-md-full border border-md-outline bg-md-surface ` +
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
            onPress={() => {
              if (o().disabled) return;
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
              `${props.value.includes(o().id) ? "bg-md-secondary-container " : ""}` +
              `active:bg-md-secondary-container/50 disabled:opacity-38`
            }
          >
            {props.value.includes(o().id) ? (
              <Icon
                name="check"
                size={18}
                color={token("md-on-secondary-container")}
              />
            ) : (
              o().icon
            )}
            {o().label != null ? (
              <Text
                class={`text-md-label-lg font-medium tracking-wide ${
                  props.value.includes(o().id)
                    ? "text-md-on-secondary-container"
                    : "text-md-on-surface"
                }`}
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
