/**
 * MD3 switch for nsh.
 *
 * A 52×32 pill track (`rounded-md-full`) with a spring-animated thumb:
 * off the track is `md-surface-container-highest` with a 2px `md-outline`
 * border and a 16px `md-outline` thumb; on it is `md-primary` with no border
 * and a 24px `md-on-primary` thumb (optionally holding a 16px `md-primary`
 * check icon — set `icons`). The thumb slides 12pt with
 * SPRING_FAST_SPATIAL and, while the switch is pressed, the thumb scales up
 * Expressive-style (`group-active:scale-125`, ≈28pt). The press target is
 * 40pt tall (the track centered inside it).
 *
 * States (component-catalog §Switch):
 * - off:      track `md-surface-container-highest` + `md-outline` border,
 *             thumb `md-outline`
 * - on:       track `md-primary`, thumb `md-on-primary`
 * - disabled: track `md-surface-container-highest/38` with
 *             `md-on-surface/12` border, thumb `md-on-surface/38`
 *
 * Accessibility: state goes through `accessibilityState.checked`/`.disabled`;
 * `accessibilityLabel` names the control (fallback "Switch", above —
 * callers should pass the adjacent visible label).
 */

import { createAnimatedValue, effect, token, View } from "nsh";
import { Icon } from "./icon";
import { SPRING_FAST_SPATIAL } from "./motion";

/** Horizontal distance the thumb travels, in points. */
const TRAVEL = 12;

export type SwitchProps = {
  /** Whether the switch is on. */
  checked: boolean;
  /** Called with the next state when pressed. */
  onChange?: (next: boolean) => void;
  /** Shows a check icon in the on-state thumb. */
  icons?: boolean;
  /** Takes no presses and shows the disabled colors. */
  disabled?: boolean;
  /** What screen readers read for the control. Defaults to "Switch": the
   * track draws no text, so with no label at all the control would be
   * unnamed in the accessibility tree — pass the visible row's label
   * ("Wi-Fi", …). */
  accessibilityLabel?: string;
  /** On the press target around the track. */
  testID?: string;
  /** Extra classes for the press target, merged after the component's own. */
  class?: string;
  /** Style passthrough for the press target. */
  style?: any;
};

export function Switch(props: SwitchProps) {
  const x = createAnimatedValue(props.checked ? TRAVEL : 0);
  // Spring the thumb to its side whenever `checked` changes (the first run
  // restates where it already is, so nothing moves on mount).
  effect(() => {
    x.spring(props.checked ? TRAVEL : 0, SPRING_FAST_SPATIAL);
  });

  return (
    <View
      role="switch"
      class={`group h-10 items-center active:opacity-80 ${props.class ?? ""}`}
      style={props.style}
      disabled={props.disabled}
      accessibilityState={{ checked: props.checked, disabled: props.disabled }}
      accessibilityLabel={props.accessibilityLabel ?? "Switch"}
      onPress={() => {
        if (!props.disabled) props.onChange?.(!props.checked);
      }}
      testID={props.testID}
    >
      <View
        disabled={props.disabled}
        class={`h-8 w-[52px] flex-row items-center rounded-md-full border-2 ${
          props.checked
            ? "border-transparent bg-md-primary disabled:border-md-on-surface/12 disabled:bg-md-surface-container-highest/38"
            : "border-md-outline bg-md-surface-container-highest disabled:border-md-on-surface/12 disabled:bg-md-surface-container-highest/38"
        }`}
      >
        <View
          disabled={props.disabled}
          class={`items-center justify-center rounded-md-full group-active:scale-125 ${
            props.checked
              ? "bg-md-on-primary disabled:bg-md-on-surface/38"
              : "bg-md-outline disabled:bg-md-on-surface/38"
          }`}
          style={{
            // 6pt after the 2pt border = 8pt from the track's outer edge;
            // + TRAVEL puts the 24pt on-thumb 8pt from the other end.
            marginLeft: 6,
            width: props.checked ? 24 : 16,
            height: props.checked ? 24 : 16,
            transform: [{ translateX: x }],
          }}
        >
          <If when={!!props.icons && props.checked && !props.disabled}>
            <Icon name="check" size={16} color={token("md-primary")} />
          </If>
        </View>
      </View>
    </View>
  );
}
