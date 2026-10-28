/**
 * MD3 switch for nsh.
 *
 * A 52×32 pill track (`rounded-md-full`) with a spring-animated thumb:
 * off the track is `md-surface-container-highest` with a 2px `md-outline`
 * border and a 16px `md-outline` thumb; on it is `md-primary` with no border
 * and a 24px `md-on-primary` thumb. With `icons` (catalog §Switch:
 * "Show on/off icons") the on thumb holds a 16px `md-primary` check and the
 * off thumb a 12px `md-on-surface-variant` close — both live in the thumb
 * as resident absolute layers (centered per thumb size) and trade places
 * with a quick opacity crossfade (100ms = DURATION.short2 over
 * EASING_STANDARD, ./motion — the M3 utility pairing for small on-screen
 * transitions; the old exclusive `<If>` hard cut is gone). Both layers
 * fade out while disabled or without `icons`, preserving "none while
 * disabled". The thumb slides 12pt with SPRING_FAST_SPATIAL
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
 * former `active:opacity-80` approximation was replaced by it. Android:
 * native ripple via `android.ripple` (./tokens `rippleColor` — the track's
 * content color at the 12% pressed state-layer alpha, following the on/off
 * state); non-Android platforms ignore the `android` bag and keep the
 * state layers.
 *
 * Accessibility: state goes through `accessibilityState.checked`/`.disabled`;
 * `accessibilityLabel` names the control (fallback "Switch", above —
 * callers should pass the adjacent visible label).
 */

import { createAnimatedValue, effect, LayoutAnimation, token, View } from "nsh";
import { Icon } from "./icon";
import { DURATION, EASING_STANDARD, SPRING_FAST_SPATIAL } from "./motion";
import { rippleColor } from "./tokens";

/** Horizontal distance the thumb travels, in points. */
const TRAVEL = 12;

export type SwitchProps = {
  /** Whether the switch is on. */
  checked: boolean;
  /** Called with the next state when pressed. */
  onChange?: (next: boolean) => void;
  /** Shows the state icons (catalog §Switch `icons` — "Show on/off
   * icons"): a 16px check in the on thumb, a 12px close in the off thumb,
   * crossfading between states (./switch header); neither while disabled. */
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

  // On/off icon crossfade (catalog §Switch `icons`): both icons are
  // resident absolute layers in the thumb (below), trading places with a
  // quick opacity crossfade — timing over DURATION.short2 + EASING_STANDARD
  // (./motion; the M3 utility pairing for small on-screen transitions).
  // `icons` off or `disabled` fades both layers to 0, preserving "none
  // while disabled". Values start from the mount state, so mounting
  // doesn't flash the icons (animation.md §Animated values).
  const onIconOpacity = createAnimatedValue(
    !!props.icons && !props.disabled && props.checked ? 1 : 0,
  );
  const offIconOpacity = createAnimatedValue(
    !!props.icons && !props.disabled && !props.checked ? 1 : 0,
  );
  effect(() => {
    const show = !!props.icons && !props.disabled;
    onIconOpacity.timing(show && props.checked ? 1 : 0, {
      duration: DURATION.short2,
      easing: EASING_STANDARD,
    });
    offIconOpacity.timing(show && !props.checked ? 1 : 0, {
      duration: DURATION.short2,
      easing: EASING_STANDARD,
    });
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
      android={{
        ripple: {
          // The track's content color per state (PATTERN A parity):
          // on-primary while on, on-surface while off.
          color: props.checked ? rippleColor("md-on-primary") : rippleColor("md-on-surface"),
          foreground: true,
        },
      }}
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
          class={`relative items-center justify-center rounded-md-full group-active:scale-125 ${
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
              both live here as resident absolute layers (no layout
              footprint; each centers in the current thumb — the 16pt check
              fits the 24pt on-thumb, the 12pt close the 16pt off-thumb)
              and crossfade via the opacity values above; both fade out
              while disabled or without `icons`. The layers are hidden from
              accessibility (decorative), like the state layer overlay. */}
          <View
            accessibilityElementsHidden
            class="absolute inset-0 items-center justify-center"
            style={{ opacity: onIconOpacity }}
          >
            <Icon name="check" size={16} color={token("md-primary")} />
          </View>
          <View
            accessibilityElementsHidden
            class="absolute inset-0 items-center justify-center"
            style={{ opacity: offIconOpacity }}
          >
            <Icon name="close" size={12} color={token("md-on-surface-variant")} />
          </View>
        </View>
      </View>
    </View>
  );
}
