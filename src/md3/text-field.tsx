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
 * Floating label (M3's signature text-field transition): focus is tracked
 * with a local signal from the base `Input`'s `onFocus`/`onBlur` (see
 * forms-and-keyboard.md); the label floats (small `text-md-body-sm` above
 * the input) when the field is focused or filled, and otherwise the input's
 * placeholder stands in for it (`text-md-body-lg`, `md-on-surface-variant`).
 * The label element is permanent and ANIMATED between the two rests: a
 * spring progress value (SPRING_FAST_EFFECTS, ./motion — typography-and-shape.md
 * §289 spring-based motion; the standard scheme, not the bouncy expressive
 * one, suits a utility form control, and a spring reverses mid-flight
 * smoothly when focus taps rapid-fire) drives translateY + scale + opacity
 * on the label and a counter-shift on the input row, so both rests keep
 * the exact pre-animation layout (the derivation lives with the label
 * element). The 16 → 12 px size step is a transform-scale approximation —
 * font size is not a bindable channel (animation.md); color stays an
 * instant class swap, imperceptible during the brief move.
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

import { createAnimatedValue, effect, signal } from "nsh";
import { Input } from "nsh/base";
import { Text, View } from "nsh";
import type { JSX, YNode } from "nsh";
import { SPRING_FAST_EFFECTS } from "./motion";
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

  // Floating label color: error > focus > disabled > idle. Instant class
  // swap (not animated): color retints in <50 ms while the label is moving;
  // the disabled 38% dim is an OPACITY class that must not fight the
  // animated opacity binding — it lands on the inner Text so the two
  // multiply (checkbox.tsx nests its dim the same way).
  const labelColor = () =>
    props.disabled
      ? "text-md-on-surface opacity-38"
      : props.error
        ? "text-md-error"
        : focused()
          ? "text-md-primary"
          : "text-md-on-surface-variant";

  // The label's motion progress: 0 = idle (the placeholder stands in for
  // the label), 1 = floating (the label rests above the input). A spring,
  // not a fixed-duration timing: a new animation continues the value's
  // velocity (animation.md), so rapid focus/blur taps reverse mid-flight;
  // SPRING_FAST_EFFECTS is the standard-scheme fast spring ./motion reserves
  // for brief indicator moves (typography-and-shape.md §289: "Two schemes:
  // standard (utilitarian) and expressive (bouncy)" — utilitarian fits a
  // form control). Skipped entirely without a label: t then never leaves 0,
  // so every binding below rests at its idle value and the row keeps the
  // label-less layout.
  const t = createAnimatedValue(0);
  effect(() => {
    if (props.label == null) return;
    t.spring(floating() ? 1 : 0, SPRING_FAST_EFFECTS);
  });
  // Idle → floating: the label starts +12 px down (≈ one body-lg line,
  // sitting over the input's placeholder line; exact overlap is unnecessary
  // because the label rests at opacity 0), scale 16/12 → 1, opacity 0 → 1.
  // Scale stands in for the font-size step body-lg 16 → body-sm 12 (font
  // size cannot be bound or animated — animation.md's bindable channels are
  // opacity/color/transform) — an approximation in kind, exact at both
  // rests: native text re-rasterizes at the animated scale, and at rest the
  // sizes read as real 16 px / 12 px type.
  const labelShift = t.interpolate({ inputRange: [0, 1], outputRange: [12, 0] });
  const labelScale = t.interpolate({ inputRange: [0, 1], outputRange: [16 / 12, 1] });
  const labelOpacity = t.interpolate({ inputRange: [0, 1], outputRange: [0, 1] });
  // The input row counter-shifts by HALF the label's 18 px slot (16 px
  // body-sm line + pb-0.5): with the slot permanently in flow,
  // justify-center would center [slot + row] and leave the row 9 px lower
  // at idle and 9 px higher while floating than the pre-animation layout
  // (both rests centered the row over just its own height); shifting the
  // row by −slot/2 while idle restores both rests exactly. Assumes slot +
  // row fit the min-h-14 box (single-line labels — anything longer grows
  // the field today too). A getter: label-less fields must apply no
  // transform at all (reactivity.md — props are read where used).
  const rowShift = t.interpolate({ inputRange: [0, 1], outputRange: [-9, 0] });
  const rowStyle = () =>
    props.label != null ? { transform: [{ translateY: rowShift }] } : undefined;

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
        {/* The floating label is PERMANENT — no <If> hard cut (checkbox.tsx's
            "always in the tree" precedent). A wrapper carries the animated
            transform + opacity; the Text inside keeps the color/dim classes,
            so the disabled 38% dim multiplies with the animated opacity
            instead of competing for one property. Rests: t = 1 (floating)
            is the pre-animation flow slot exactly — 16 px body-sm line +
            pb-0.5 above the row, scale 1, opacity 1; t = 0 (idle) the label
            rests invisible over the placeholder line and the placeholder
            alone carries the idle look, as before. transform-origin left:
            M3 labels anchor their left edge while floating. */}
        {props.label != null ? (
          <View
            class="pb-0.5"
            style={{
              opacity: labelOpacity,
              transformOrigin: "top left",
              transform: [{ translateY: labelShift }, { scale: labelScale }],
            }}
          >
            <Text class={`text-md-body-sm ${labelColor()}`} style={typeStyle(TYPESCALE.bodySm)}>
              {props.label}
            </Text>
          </View>
        ) : null}
        <View class="flex-row items-center gap-3" style={rowStyle()}>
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
