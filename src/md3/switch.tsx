/**
 * MD3 switch for nsh.
 *
 * A 52×32 pill track (`rounded-md-full`) with a spring-animated thumb:
 * off the track is `md-surface-container-highest` with a 2px `md-outline`
 * border and a 16px `md-outline` thumb; on it is `md-primary` with no border
 * and a 24px `md-on-primary` thumb. With `icons` (catalog §Switch:
 * "Show on/off icons") the on thumb holds a 16px `md-primary` check and the
 * off thumb a 12px `md-on-surface-variant` close — the two render
 * exclusively, per state. The thumb slides 12pt with SPRING_FAST_SPATIAL
 * and, while the switch is pressed, the thumb scales up Expressive-style
 * (`group-active:scale-125`, ≈28pt). Pressing the switch also arms a
 * LayoutAnimation (spring) for the next commit, so the thumb's 16↔24 size
 * step glides instead of jumping. The press target is 40pt tall (the track
 * centered inside it).
 *
 * States (component-catalog §Switch; disabled percentages per
 * ./tokens DISABLED — container = on-surface 12%):
 * - off:      track `md-surface-container-highest` + `md-outline` border,
 *             thumb `md-outline`
 * - on:       track `md-primary`, thumb `md-on-primary`
 * - disabled: track and border `md-on-surface/12` (the disabled container
 *             AND outline = on-surface 12%), thumb `md-on-surface/38`
 *             (disabled content)
 *
 * Press feedback is the MD3 state layer on the track as the container
 * (PATTERN A in ./tokens): the track's content color — `md-on-surface` in
 * the off state, `md-on-primary` in the on state — layered at hover 8% /
 * focus 12% / pressed 12% by an overlay inside the `group` root; the
 * former `active:opacity-80` approximation was replaced by it.
 *
 * Accessibility: state goes through `accessibilityState.checked`/`.disabled`;
 * `accessibilityLabel` names the control (fallback "Switch", above —
 * callers should pass the adjacent visible label).
 */

import { createAnimatedValue, effect, LayoutAnimation, token, View } from "nsh";
import { Icon } from "./icon";
import { SPRING_FAST_SPATIAL } from "./motion";

/** Horizontal distance the thumb travels, in points. */
const TRAVEL = 12;

export type SwitchProps = {
  /** Whether the switch is on. */
  checked: boolean;
  /** Called with the next state when pressed. */
  onChange?: (next: boolean) => void;
  /** Shows the state icons (catalog §Switch `icons` — "Show on/off
   * icons"): a 16px check in the on thumb, a 12px close in the off thumb
   * (mutually exclusive — one icon per state); neither while disabled. */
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
    // 40pt-tall target (52pt track) + hitSlop 4 = 48dp effective touch target
    // (catalog §89 Buttons a11y: "Minimum touch target 48x48dp"; button.tsx
    // hitSlop precedent).
    <View
      role="switch"
      class={`group h-10 items-center ${props.class ?? ""}`}
      style={props.style}
      disabled={props.disabled}
      hitSlop={4}
      accessibilityState={{ checked: props.checked, disabled: props.disabled }}
      accessibilityLabel={props.accessibilityLabel ?? "Switch"}
      onPress={() => {
        if (props.disabled) return;
        // Arm a layout animation for the commit this press triggers: the
        // thumb resizes 16↔24 with `checked`, and the spring glides that
        // frame change instead of jumping (animation.md — LayoutAnimation
        // animates the NEXT commit's frame changes; spring preset,
        // default springDamping 0.7). LayoutAnimation is global to the
        // next frame's WHOLE layout, so it is armed only from this
        // component's own press — external `checked` updates (a controlled
        // parent) re-render without it, keeping the blast radius to presses
        // on this switch.
        LayoutAnimation.spring();
        props.onChange?.(!props.checked);
      }}
      testID={props.testID}
    >
      <View
        disabled={props.disabled}
        class={`relative h-8 w-[52px] flex-row items-center rounded-md-full border-2 ${
          // Disabled: container AND outline = md-on-surface/12 (spec:
          // disabled container 12% — was the wrong /38 container token;
          // ./tokens DISABLED.containerPct), thumb stays on-surface/38.
          props.checked
            ? "border-transparent bg-md-primary disabled:border-md-on-surface/12 disabled:bg-md-on-surface/12"
            : "border-md-outline bg-md-surface-container-highest disabled:border-md-on-surface/12 disabled:bg-md-on-surface/12"
        }`}
      >
        {/* State layer on the track (PATTERN A, ./tokens) — first child,
            under the thumb; the root is the `group`. */}
        {!props.disabled ? (
          <View
            accessibilityElementsHidden
            class={`absolute inset-0 rounded-md-full ${
              props.checked
                ? "bg-md-on-primary/0 transition-colors duration-150 group-hover:bg-md-on-primary/8 group-focus:bg-md-on-primary/12 group-active:bg-md-on-primary/12"
                : "bg-md-on-surface/0 transition-colors duration-150 group-hover:bg-md-on-surface/8 group-focus:bg-md-on-surface/12 group-active:bg-md-on-surface/12"
            }`}
          />
        ) : null}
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
          {/* On/off icons (catalog §Switch `icons` — "Show on/off icons"):
              check in the on thumb, close in the off thumb — mutually
              exclusive, one per state; none while disabled. The 12pt close
              fits the 16pt off thumb. */}
          <If when={!!props.icons && !props.disabled && props.checked}>
            <Icon name="check" size={16} color={token("md-primary")} />
          </If>
          <If when={!!props.icons && !props.disabled && !props.checked}>
            <Icon name="close" size={12} color={token("md-on-surface-variant")} />
          </If>
        </View>
      </View>
    </View>
  );
}
