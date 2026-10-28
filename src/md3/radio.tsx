/**
 * MD3 radio button and radio group for nsh.
 *
 * Radio: a 20×20 circle (`rounded-md-full`) with a 2px outline — unchecked it
 * is `md-on-surface-variant`; checked the outline turns `md-primary` and a
 * 10px `md-primary` dot appears in the middle. The press target is 40×40.
 *
 * RadioGroup renders its options as 48px-tall pressable rows of a Radio and
 * a `text-md-body-lg` label, 4px apart, selecting one `id` at a time.
 *
 * States (component-catalog §Radio Button):
 * - unchecked: `md-on-surface-variant` outline, no dot
 * - checked:   `md-primary` outline, `md-primary` dot
 * - disabled:  outline `md-on-surface/38`, dot `md-on-surface/38`
 *
 * Press feedback is the MD3 state layer (./tokens) on the transparent
 * press targets: the `md-on-surface` content color tinted at hover 8% /
 * focus 12% / pressed 12% on the root (PATTERN B; the former
 * `active:opacity-70` approximations were replaced by it). Android: native
 * ripple via `android.ripple` (./tokens `rippleColor` — the `md-on-surface`
 * content color at the 12% pressed state-layer alpha); non-Android
 * platforms ignore the `android` bag and keep the state layers.
 *
 * Dot motion (audit P1): the dot is always in the tree — no `<If>` hard
 * cut. Checking springs it in (scale + opacity 0→1, `SPRING_FAST_EFFECTS`,
 * ./motion — the "selection pops" effects spring); unchecking fades it out
 * with a `timing` over `EXIT_OVERLAY` (200ms emphasized-accelerate, the
 * pairing typography-and-shape.md §338 suggests for exits). Animated values run on
 * the UI thread (animation.md §Animated values); like ./switch, reduced
 * motion is not special-cased.
 *
 * Accessibility: state goes through `accessibilityState.checked`/`.disabled`;
 * `accessibilityLabel` names the control (fallback "Radio", above — callers
 * should pass the visible label; RadioGroup passes each option's `label`).
 * RadioGroup rows additionally expose the selection on the row itself
 * (`accessibilityState.selected`, row id === group value), so screen readers
 * announce "selected" for the chosen row as they do for a selected radio.
 */

import { createAnimatedValue, effect, Text, View } from "nsh";
import { EXIT_OVERLAY, SPRING_FAST_EFFECTS } from "./motion";
import { rippleColor } from "./tokens";
import { TYPESCALE, typeStyle } from "./typography";

export type RadioProps = {
  /** Whether the dot is shown. */
  checked: boolean;
  /** Called when pressed. */
  onChange?: () => void;
  /** Takes no presses and shows the disabled colors. */
  disabled?: boolean;
  /** What screen readers read for the control. Defaults to "Radio": the
   * circle draws no text, so with no label at all the control would be
   * unnamed in the accessibility tree — pass the visible row's label. */
  accessibilityLabel?: string;
  /** On the 40×40 press target. */
  testID?: string;
  /** Extra classes for the press target, merged after the component's own. */
  class?: string;
  /** Style passthrough for the press target. */
  style?: any;
};

export function Radio(props: RadioProps) {
  // The dot never mounts/unmounts (no <If> hard cut): two animated values
  // (scale, opacity) bound to its style, started from the initial state so
  // mounting doesn't play the entrance.
  const scale = createAnimatedValue(props.checked ? 1 : 0);
  const opacity = createAnimatedValue(props.checked ? 1 : 0);
  // Checked: spring in (SPRING_FAST_EFFECTS — ./motion "selection pops").
  // Unchecked: quick fade-out over EXIT_OVERLAY (200ms emphasized
  // accelerate, ./motion). A new animation interrupts the running one
  // smoothly (animation.md §Animated values).
  effect(() => {
    if (props.checked) {
      scale.spring(1, SPRING_FAST_EFFECTS);
      opacity.spring(1, SPRING_FAST_EFFECTS);
    } else {
      scale.timing(0, EXIT_OVERLAY);
      opacity.timing(0, EXIT_OVERLAY);
    }
  });

  return (
    // 40×40 target + hitSlop 4 = 48dp effective touch target (catalog §89
    // Buttons a11y: "Minimum touch target 48x48dp"; button.tsx hitSlop
    // precedent). RadioGroup rows are h-12 (48dp) already.
    <View
      role="radio"
      class={`h-10 w-10 items-center justify-center rounded-md-full hover:bg-md-on-surface/8 focus:bg-md-on-surface/12 active:bg-md-on-surface/12 ${props.class ?? ""}`}
      style={props.style}
      disabled={props.disabled}
      hitSlop={4}
      accessibilityState={{ checked: props.checked, disabled: props.disabled }}
      accessibilityLabel={props.accessibilityLabel ?? "Radio"}
      onPress={() => {
        if (!props.disabled) props.onChange?.();
      }}
      testID={props.testID}
      android={{ ripple: { color: rippleColor("md-on-surface"), foreground: true } }}
    >
      <View
        disabled={props.disabled}
        class={`h-5 w-5 items-center justify-center rounded-md-full border-2 ${
          props.checked
            ? "border-md-primary disabled:border-md-on-surface/38"
            : "border-md-on-surface-variant disabled:border-md-on-surface/38"
        }`}
      >
        {/* Always in the tree; opacity+scale (above) carry the in/out. */}
        <View
          disabled={props.disabled}
          class="h-2.5 w-2.5 rounded-md-full bg-md-primary disabled:bg-md-on-surface/38"
          style={{ opacity, transform: [{ scale }] }}
        />
      </View>
    </View>
  );
}

export type RadioGroupOption = { id: string; label: string };

export type RadioGroupProps = {
  /** The choices, in order. Each row's `label` also names its radio for
   * screen readers. */
  options: RadioGroupOption[];
  /** The selected option's `id`. */
  value: string;
  /** Called with the chosen option's `id`. */
  onChange?: (id: string) => void;
  /** On the group; each row gets `${testID}-${id}` (or just `id` when omitted). */
  testID?: string;
  /** Extra classes for the group, merged after the component's own. */
  class?: string;
  /** Style passthrough for the group. */
  style?: any;
};

export function RadioGroup(props: RadioGroupProps) {
  return (
    <View
      role="radiogroup"
      class={`flex-col gap-1 ${props.class ?? ""}`}
      style={props.style}
      testID={props.testID}
    >
      {props.options.map((option) => (
        <View
          role="button"
          accessibilityState={{ selected: props.value === option.id }}
          class="h-12 flex-row items-center gap-3 rounded-md-md px-2 hover:bg-md-on-surface/8 focus:bg-md-on-surface/12 active:bg-md-on-surface/12"
          onPress={() => props.onChange?.(option.id)}
          testID={props.testID ? `${props.testID}-${option.id}` : option.id}
          android={{ ripple: { color: rippleColor("md-on-surface"), foreground: true } }}
        >
          <Radio
            checked={props.value === option.id}
            onChange={() => props.onChange?.(option.id)}
            accessibilityLabel={option.label}
          />
          <Text
            class="text-md-body-lg text-md-on-surface"
            style={typeStyle(TYPESCALE.bodyLg)}
          >
            {option.label}
          </Text>
        </View>
      ))}
    </View>
  );
}
