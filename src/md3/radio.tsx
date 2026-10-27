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
 * Accessibility: state goes through `accessibilityState.checked`/`.disabled`;
 * `accessibilityLabel` names the control (fallback "Radio", above — callers
 * should pass the visible label; RadioGroup passes each option's `label`).
 */

import { Text, View } from "nsh";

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
  return (
    <View
      role="radio"
      class={`h-10 w-10 items-center justify-center rounded-md-full active:opacity-70 ${props.class ?? ""}`}
      style={props.style}
      disabled={props.disabled}
      accessibilityState={{ checked: props.checked, disabled: props.disabled }}
      accessibilityLabel={props.accessibilityLabel ?? "Radio"}
      onPress={() => {
        if (!props.disabled) props.onChange?.();
      }}
      testID={props.testID}
    >
      <View
        disabled={props.disabled}
        class={`h-5 w-5 items-center justify-center rounded-md-full border-2 ${
          props.checked
            ? "border-md-primary disabled:border-md-on-surface/38"
            : "border-md-on-surface-variant disabled:border-md-on-surface/38"
        }`}
      >
        <If when={props.checked}>
          <View disabled={props.disabled} class="h-2.5 w-2.5 rounded-md-full bg-md-primary disabled:bg-md-on-surface/38" />
        </If>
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
          class="h-12 flex-row items-center gap-3 rounded-md-md px-2 active:opacity-70"
          onPress={() => props.onChange?.(option.id)}
          testID={props.testID ? `${props.testID}-${option.id}` : option.id}
        >
          <Radio
            checked={props.value === option.id}
            onChange={() => props.onChange?.(option.id)}
            accessibilityLabel={option.label}
          />
          <Text class="text-md-body-lg text-md-on-surface">{option.label}</Text>
        </View>
      ))}
    </View>
  );
}
