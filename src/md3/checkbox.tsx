/**
 * MD3 tri-state checkbox for nsh.
 *
 * An 18×18 box (`rounded-md-xs`) with a 2px outline: unchecked it is
 * transparent with an `md-on-surface-variant` border; checked it fills with
 * `md-primary` and shows a white (md-on-primary) check icon; mixed fills the
 * same `md-primary` box and shows a 10×2 md-on-primary dash bar instead of
 * the check (the M3 indeterminate mark). Toggling plays an expressive pop on
 * the box — mixed → checked pops too: a quick squash, then a springy return
 * (SPRING_FAST_SPATIAL slightly overshoots). The press target is 40×40
 * (the box centered inside it).
 *
 * Check motion (radio.tsx dot precedent): the check never hard-cuts in or
 * out — checked it springs in (scale + opacity, SPRING_FAST_EFFECTS,
 * ./motion's "selection pops" effects spring) and unchecked it fades out
 * over EXIT_OVERLAY (200ms emphasized-accelerate, the §338 exit pairing).
 * The values start from the mount state, so a checkbox mounted checked
 * doesn't play the entrance. The mixed dash keeps its `<If>`: it swaps
 * with the check (the M3 indeterminate mark has no pop of its own) and
 * stays centered — the resident check layer is absolute, so it takes no
 * layout space beside it.
 *
 * Press feedback is the MD3 state layer (./tokens) on the transparent
 * 40×40 target: the `md-on-surface` content color tinted at hover 8% /
 * focus 12% / pressed 12% on the root (PATTERN B; the former
 * `active:opacity-70` approximation was replaced by it). Android: native
 * ripple via `android.ripple` (./tokens `rippleColor` — the `md-on-surface`
 * content color at the 12% pressed state-layer alpha); non-Android
 * platforms ignore the `android` bag and keep the state layers.
 *
 * Tri-state press rule: pressing a boolean checkbox flips it
 * (`onChange(!checked)`); pressing a mixed one selects all (`onChange(true)`)
 * — the universal select-all convention, since a mixed parent means "some
 * selected". There is no built-in cycle: parents derive `checked` from their
 * children (all → true, none → false, else "mixed") and fan the resolved
 * boolean out to them in `onChange`, which yields the familiar
 * mixed → all → none → mixed cycle as children change.
 *
 * States (component-catalog §Checkbox, incl. Compose `TriStateCheckbox`):
 * - unchecked: transparent container, `md-on-surface-variant` outline
 * - checked:   `md-primary` container, no outline, `md-on-primary` check
 * - mixed:     `md-primary` container, no outline, `md-on-primary` dash
 * - disabled:  container `md-on-surface/12`, outline `md-on-surface/38`,
 *              check/dash `md-on-surface` at 38% opacity
 *
 * Accessibility: state goes through `accessibilityState.checked` (nsh's
 * `AccessibilityState.checked` is `boolean | "mixed"` — the "mixed" literal
 * is announced as indeterminate)/`.disabled`; `accessibilityLabel` names the
 * control (fallback "Checkbox", above — callers should pass the adjacent
 * visible label).
 */

import { createAnimatedValue, createMotion, effect, token, View } from "nsh";
import { Icon } from "./icon";
import { rippleColor } from "./tokens";
import {
  DURATION,
  EASING_STANDARD,
  EXIT_OVERLAY,
  SPRING_FAST_EFFECTS,
  SPRING_FAST_SPATIAL,
} from "./motion";

export type CheckboxProps = {
  /** Whether the box is checked; `"mixed"` renders the indeterminate dash. */
  checked?: boolean | "mixed";
  /** Called with the next state when pressed: `!checked` for boolean
   * states, `true` when mixed (pressing a mixed box selects all). */
  onChange?: (next: boolean) => void;
  /** Takes no presses and shows the disabled colors. */
  disabled?: boolean;
  /** What screen readers read for the control. Defaults to "Checkbox": the
   * box draws no text, so with no label at all the control would be unnamed
   * in the accessibility tree — pass the visible row's label ("Sync", …). */
  accessibilityLabel?: string;
  /** On the 40×40 press target. */
  testID?: string;
  /** Extra classes for the press target, merged after the component's own. */
  class?: string;
  /** Style passthrough for the press target. */
  style?: any;
};

export function Checkbox(props: CheckboxProps) {
  const pop = createMotion();

  // The check's entrance/exit (radio.tsx dot precedent): two animated
  // values bound to the resident check layer below, started from the mount
  // state so mounting checked doesn't play the entrance (animation.md
  // §Animated values; runs on the UI thread — reduced motion is not
  // special-cased, like ./radio).
  const checkScale = createAnimatedValue(props.checked === true ? 1 : 0);
  const checkOpacity = createAnimatedValue(props.checked === true ? 1 : 0);
  // Checked: spring in (SPRING_FAST_EFFECTS — ./motion "selection pops").
  // Unchecked/mixed: quick fade-out over EXIT_OVERLAY (200ms emphasized
  // accelerate, ./motion — the §338 exit pairing). A new animation
  // interrupts the running one smoothly (animation.md §Animated values).
  effect(() => {
    if (props.checked === true) {
      checkScale.spring(1, SPRING_FAST_EFFECTS);
      checkOpacity.spring(1, SPRING_FAST_EFFECTS);
    } else {
      checkScale.timing(0, EXIT_OVERLAY);
      checkOpacity.timing(0, EXIT_OVERLAY);
    }
  });

  const toggle = () => {
    if (props.disabled) return;
    // Expressive pop: quick squash to 85%, then a springy return.
    void pop.scale
      .keyframes([1, 0.85], { duration: DURATION.short2, easing: EASING_STANDARD })
      .then((finished) => {
        if (finished) pop.scale.spring(1, SPRING_FAST_SPATIAL);
      });
    // Tri-state rule: mixed → select all; boolean → flip. (Reads
    // `props.checked` at press time, so it is always current.)
    props.onChange?.(props.checked === "mixed" ? true : !(props.checked ?? false));
  };

  return (
    // 40×40 target + hitSlop 4 = 48dp effective touch target (catalog §89
    // Buttons a11y: "Minimum touch target 48x48dp"; button.tsx hitSlop
    // precedent).
    <View
      role="checkbox"
      class={`h-10 w-10 items-center justify-center rounded-md-xs hover:bg-md-on-surface/8 focus:bg-md-on-surface/12 active:bg-md-on-surface/12 ${props.class ?? ""}`}
      style={props.style}
      disabled={props.disabled}
      hitSlop={4}
      accessibilityState={{ checked: props.checked ?? false, disabled: props.disabled }}
      accessibilityLabel={props.accessibilityLabel ?? "Checkbox"}
      onPress={toggle}
      testID={props.testID}
      android={{ ripple: { color: rippleColor("md-on-surface"), foreground: true } }}
    >
      <View
        disabled={props.disabled}
        class={`relative h-[18px] w-[18px] items-center justify-center rounded-md-xs border-2 ${
          props.checked
            ? "border-transparent bg-md-primary disabled:bg-md-on-surface/12"
            : "border-md-on-surface-variant disabled:border-md-on-surface/38"
        }`}
        style={pop.style}
      >
        {/* The check is always in the tree (values above — no <If> hard
            cut, radio.tsx dot precedent); absolute so it takes no layout
            space and the mixed dash below stays centered. */}
        <View
          class="absolute inset-0 items-center justify-center"
          style={{ opacity: checkOpacity, transform: [{ scale: checkScale }] }}
        >
          <Icon
            name="check"
            size={16}
            color={props.disabled ? token("md-on-surface") : token("md-on-primary")}
            class={props.disabled ? "opacity-[0.38]" : ""}
          />
        </View>
        <If when={props.checked === "mixed"}>
          <View
            class={`h-[2px] w-[10px] rounded-md-full ${
              props.disabled ? "bg-md-on-surface opacity-[0.38]" : "bg-md-on-primary"
            }`}
          />
        </If>
      </View>
    </View>
  );
}
