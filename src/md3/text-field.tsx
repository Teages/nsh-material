/**
 * MD3 text field for nsh: `TextField` with the "outlined" (default) and
 * "filled" variants (.agents/skills/material-3/references/component-catalog.md
 * §Text Field):
 *
 * - Outlined: transparent container, min height 56, `rounded-md-sm`, a 1px
 *   `md-outline` border that becomes a 2px `md-primary` (focused) or
 *   `md-error` border. The 2px active border is an absolutely-positioned
 *   overlay so the border-width swap never shifts layout.
 * - Filled: `md-surface-container-highest` fill with square bottom corners
 *   (`rounded-t-md-sm`) and a bottom active indicator — 1px
 *   `md-on-surface-variant` idle, 2px `md-primary` focused / `md-error` on
 *   error. The indicator is a thin absolute line; its height change moves
 *   no layout.
 *
 * Floating label: focus is tracked with a local signal from the base
 * `Input`'s `onFocus`/`onBlur` (see forms-and-keyboard.md); the label
 * floats (small `text-md-body-sm` above the input) when the field is
 * focused or filled, and otherwise sits inline as the input's placeholder
 * text (`text-md-body-lg`, `md-on-surface-variant`). The swap is a clean
 * re-render, not an animated transition — acceptable per the plan.
 *
 * State layer (audit FIX-1b): the field container carries a hover-only MD3
 * state layer — an `md-on-surface` 8% tint on an absolute overlay matching
 * the variant's top rounding (`duration-150` = DURATION.short3). Focus is
 * already expressed by the border/active indicator, so no focus/pressed
 * tint is added; the container itself takes no presses.
 *
 * States: error colors win over focus; disabled shows `md-on-surface/38`
 * content on a `md-on-surface/12` container/border and blocks edits
 * (`disabled` + `readonly` on the base input). `supportingText` renders
 * below the field, `md-error` while in error.
 *
 * Icons are caller-provided elements (typically `<Icon name="…" />` from
 * ./icon); color them to match the state — `md-on-surface-variant` idle,
 * `md-primary` focused, `md-error` on error — since the icon draws its own
 * color.
 *
 * Accessibility: the input's screen-reader name is `accessibilityLabel`,
 * defaulting to `label` — the visible floating label is not associated
 * with the input (nsh has no label-for mechanism; it only doubles as the
 * placeholder while the field is empty).
 *
 * Focus: pass `inputRef={(node) => …}` to receive the base input's node and
 * call imperative methods on it (`node.focus()` / `node.blur()`, see
 * jsx-and-components.md §Refs) — e.g. to focus the field from a button or
 * after validation. `autoFocus` focuses the field natively when it first
 * appears (the base `Input`'s prop, forwarded).
 */

import { signal } from "nsh";
import { Input } from "nsh/base";
import { Text, View } from "nsh";
import type { JSX, YNode } from "nsh";
import { TYPESCALE, typeStyle } from "./typography";

export type TextFieldVariant = "filled" | "outlined";

export interface TextFieldProps {
  /** "outlined" (default, transparent with a border) or "filled" (surface container fill). */
  variant?: TextFieldVariant;
  /** Floating label; sits inline as the placeholder while the field is idle. */
  label?: string;
  /** What screen readers read for the input. Defaults to the `label`: nsh
   * has no label-for association (the floating label is a separate text
   * that only doubles as the placeholder while the field is empty), so the
   * input is named this way at all times, filled or not. */
  accessibilityLabel?: string;
  /** The controlled text. */
  value: string;
  /** Called with the next text on every edit. */
  onChange?: (next: string) => void;
  /** Shown while the input is empty (overrides the idle label). */
  placeholder?: string;
  /** Leading icon element (typically `<Icon name="…" />`); color it per state. */
  leadingIcon?: JSX.Element;
  /** Trailing icon element, held in a 24px area. */
  trailingIcon?: JSX.Element;
  /** Error state: error-colored border, label and supporting text. */
  error?: boolean;
  /** Blocks edits and focus, and applies the disabled colors. */
  disabled?: boolean;
  /** Receives the base input's node for imperative calls — `node.focus()` /
   * `node.blur()` (jsx-and-components.md §Refs) — to focus the field
   * programmatically. */
  inputRef?: (node: YNode) => void;
  /** Focuses the field natively when it first appears (the base `Input`'s
   * `autoFocus`, forwarded). */
  autoFocus?: boolean;
  /** Helper text below the field (`md-error` while in error). */
  supportingText?: string;
  /** Extra classes, merged after the component's own (can override). */
  class?: string;
  /** Extra style, merged over the component's own. */
  style?: any;
  testID?: string;
}

/** The MD3 text field: a labeled, single-line text input in two variants. */
export function TextField(props: TextFieldProps) {
  const focused = signal(false);
  // Floating = focused or filled; re-evaluated when either changes.
  const floating = () => focused() || props.value !== "";
  const outlined = () => (props.variant ?? "outlined") === "outlined";

  // Floating label color: error > focus > disabled > idle.
  const labelColor = () =>
    props.disabled
      ? "text-md-on-surface opacity-38"
      : props.error
        ? "text-md-error"
        : focused()
          ? "text-md-primary"
          : "text-md-on-surface-variant";

  return (
    <View testID={props.testID} class={`self-stretch ${props.class ?? ""}`} style={props.style}>
      <View
        disabled={props.disabled}
        // Shape (audit P1-7): both variants use corner `small` (8) on the top
        // corners only — the component mapping table (typography-and-shape.md
        // §193) rows "Text fields → small (top corners)"; small = 8 per the
        // corner scale (typography-and-shape.md §167). Previously medium (12).
        class={`group relative min-h-14 flex-col justify-center px-4 py-1 ${
          outlined()
            ? "rounded-md-sm border border-md-outline disabled:border-md-on-surface/12"
            : "rounded-t-md-sm bg-md-surface-container-highest disabled:bg-md-on-surface/12"
        }`}
      >
        {/* State-layer overlay mirrors the root's rounding so the tint never
            spills past the field's corners. */}
        <View
          pointerEvents="none"
          class={`absolute inset-0 bg-md-on-surface/0 transition-colors duration-150 group-hover:bg-md-on-surface/8 ${
            outlined() ? "rounded-md-sm" : "rounded-t-md-sm"
          }`}
        />
        {outlined() ? (
          // 2px focus/error ring over the 1px border (no layout shift);
          // mirrors the outlined root's rounding.
          <If when={focused() || props.error}>
            <View
              pointerEvents="none"
              class={`absolute inset-0 rounded-md-sm border-2 ${
                props.error ? "border-md-error" : "border-md-primary"
              }`}
            />
          </If>
        ) : (
          // Bottom active indicator: 1px idle, 2px focused/error.
          <View
            pointerEvents="none"
            class={`absolute bottom-0 left-0 right-0 ${
              props.disabled
                ? "h-px bg-md-on-surface/12"
                : props.error
                  ? "h-0.5 bg-md-error"
                  : focused()
                    ? "h-0.5 bg-md-primary"
                    : "h-px bg-md-on-surface-variant"
            }`}
          />
        )}
        <If when={floating() && props.label != null}>
          <Text
            class={`pb-0.5 text-md-body-sm ${labelColor()}`}
            style={typeStyle(TYPESCALE.bodySm)}
          >
            {props.label}
          </Text>
        </If>
        <View class="flex-row items-center gap-3">
          {props.leadingIcon}
          <Input
            ref={props.inputRef}
            autoFocus={props.autoFocus}
            value={props.value}
            onChange={props.onChange}
            placeholder={props.placeholder ?? props.label}
            accessibilityLabel={props.accessibilityLabel ?? props.label}
            disabled={props.disabled}
            readonly={props.disabled}
            onFocus={() => focused.set(true)}
            onBlur={() => focused.set(false)}
            class="min-w-0 flex-1 bg-transparent text-md-body-lg text-md-on-surface placeholder:text-md-on-surface-variant disabled:text-md-on-surface disabled:opacity-38"
            style={typeStyle(TYPESCALE.bodyLg)}
          />
          {props.trailingIcon ? (
            <View class="h-6 w-6 items-center justify-center">{props.trailingIcon}</View>
          ) : null}
        </View>
      </View>
      {props.supportingText != null ? (
        <Text
          class={`mt-1 px-4 text-md-body-sm ${
            props.disabled
              ? "text-md-on-surface opacity-38"
              : props.error
                ? "text-md-error"
                : "text-md-on-surface-variant"
          }`}
          style={typeStyle(TYPESCALE.bodySm)}
        >
          {props.supportingText}
        </Text>
      ) : null}
    </View>
  );
}
