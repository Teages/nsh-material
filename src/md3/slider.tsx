/**
 * MD3 slider for nsh.
 *
 * An expressive horizontal slider: a 16pt-thick track (`rounded-md-full`)
 * whose inactive portion is `md-secondary-container` and active portion
 * `md-primary`, with a vertical handle bar (4×44, `md-primary`,
 * `rounded-md-full`) centered on the value. The whole 44pt-tall track is
 * the touch target.
 *
 * Dragging: direction-locked. The slider does not claim the touch on
 * start — it claims on move, once horizontal intent dominates
 * (`|dx| >= 6 && |dx| > |dy|`), and PanResponder then holds the claim
 * until release, so a captured drag follows the finger even when it later
 * wanders vertically. On grant (the first claim) it measures the track
 * once (`pagePosition` + `bounds`), then converts each move's centroid
 * (`x0 + dx`) into a value, clamped to `min..max` and rounded to `step`.
 * A tap seeks to where it landed (`onPress`, the same measured path).
 * The trade: a mostly-vertical drag starting on the slider never seeks —
 * the surrounding vertical Scroll scrolls the page instead, as it should.
 *
 * States (component-catalog §Slider):
 * - enabled:  active track and handle `md-primary`, inactive
 *             `md-secondary-container`
 * - disabled: track and handle `md-on-surface/38`, no seeking
 *
 * Accessibility: the "adjustable" role plus `accessibilityValue`
 * (min/max/now reads as a percentage) carry the value;
 * `accessibilityLabel` names the control — fallback "Slider" (a decision:
 * the track draws no text, so with no label the control would be unnamed
 * in the accessibility tree; a generic name beats none). Callers should
 * pass a real name.
 *
 * Keyboard (desktop/web — arrow stepping): the root takes presses (the
 * seek tap), so it is already a keyboard focus stop per the framework
 * (types.d.ts: Tab reaches "views that take presses"; `focusable` only
 * opts out, and `onKeyPress` is input-only — types.d.ts — so keymap is the
 * only way a view hears keys). onFocus/onBlur track whether the slider
 * holds the keyboard focus; while it does — and never when `disabled` —
 * `keymap` bindings adjust the value (keystroke names per nsh's `Keymap`
 * docs: `left`, `right`, `home`, `end`): `left`/`right` step minus/plus
 * one `step` (bound with `repeat: true`, so a held arrow walks), `home`
 * jumps to `min`, `end` to `max` — all through `clampStep`, so home/end
 * land on the last in-range step when the bounds are off the step grid
 * (min 0 max 10 step 6: `end` → 6). Bindings use keymap's default `when`,
 * so they cannot steal the arrows from a focused text input (the input
 * consumes caret keys itself, `KeyBindingOptions` doc) — and an editing
 * input would have taken the focus, blurring the slider and unbinding
 * anyway. With no binding active, arrows keep the framework behavior
 * (scrolling) and are untouched.
 */

import { PanResponder, View, cleanup, effect, keymap, signal } from "nsh";
import type { YNode } from "nsh";

export type SliderProps = {
  /** The current value (the source of truth; seek calls report, never own). */
  value: number;
  /** Lowest value (default 0). */
  min?: number;
  /** Highest value (default 100). */
  max?: number;
  /** Value granularity (default 1); the value rounds to a multiple of it. */
  step?: number;
  /** Called continuously while the value follows a drag or a tap. */
  onChange?: (next: number) => void;
  /** Shows the disabled colors and takes no touches. */
  disabled?: boolean;
  /** What screen readers read for the control. Defaults to "Slider": the
   * track draws no text, so with no label at all the control would be
   * unnamed in the accessibility tree — pass a real name ("Volume", …). */
  accessibilityLabel?: string;
  /** On the 44pt-tall track container. */
  testID?: string;
  /** Extra classes for the track container, merged after the component's own. */
  class?: string;
  /** Style passthrough for the track container. */
  style?: any;
};

export function Slider(props: SliderProps) {
  let track: YNode | undefined;
  // Gesture state, kept in plain closures: measured once per drag on grant,
  // then reused for every move.
  let originX = 0;
  let width = 0;

  // Whether the slider root holds the keyboard focus (drives the arrow
  // bindings below; the framework's Tab cycling delivers onFocus/onBlur
  // to press-taking views on macOS and the web — the root already takes
  // presses: its seek tap).
  const focused = signal(false);

  /**
   * Clamps `raw` to the range and snaps it to the nearest step value that
   * lies within the range.
   *
   * MD3 semantics (a decision, documented): the value is always a multiple
   * of `step` measured from `min` — the step grid — and always inside
   * `[min, max]`. So the step INDEX is rounded, then clamped to the last
   * full step, `floor((max - min) / step)`; the value is never re-clamped
   * onto a non-step value. A non-divisible range therefore never reports
   * its `max` (min 0 max 10 step 3 tops out at 9, never 10), and rounding
   * cannot overshoot into an out-of-range step (min 0 max 10 step 6 tops
   * out at 6, the nearest in-range step to 10 — the old value-first clamp
   * reported 12 for a seek to the end).
   */
  const clampStep = (raw: number) => {
    const min = props.min ?? 0;
    const max = props.max ?? 100;
    const step = props.step && props.step > 0 ? props.step : 1;
    const clamped = Math.min(max, Math.max(min, raw));
    const lastIndex = Math.floor((max - min) / step);
    const index = Math.min(lastIndex, Math.max(0, Math.round((clamped - min) / step)));
    const stepped = index * step + min;
    // Clean up float noise so equal values compare equal.
    return Math.round(stepped * 1e6) / 1e6;
  };

  /** Seeks to a position in the track container, in points. */
  const seek = (xInView: number) => {
    if (props.disabled || width <= 0) return;
    const min = props.min ?? 0;
    const max = props.max ?? 100;
    const frac = Math.min(1, Math.max(0, xInView / width));
    props.onChange?.(clampStep(min + frac * (max - min)));
  };

  /** Measures the track (fresh origin and width), then seeks to `pageX`. */
  const measureAndSeekAt = (pageX: number) => {
    void track?.measure().then((m) => {
      if (!m) return;
      originX = m.pagePosition.x;
      width = m.bounds.size.width;
      seek(pageX - originX);
    });
  };

  const responder = PanResponder.create({
    // Never claim on touch down: a vertical scroll beginning on the slider
    // must keep the touch and scroll the page. Claim on move instead, only
    // once horizontal intent dominates (6pt across and more than vertical);
    // the claim then holds until release, so a granted drag stays captured.
    onStartShouldSetPanResponder: () => false,
    onMoveShouldSetPanResponder: (_, g) =>
      !props.disabled && Math.abs(g.dx) >= 6 && Math.abs(g.dx) > Math.abs(g.dy),
    onPanResponderGrant: (e) => {
      measureAndSeekAt(e.pageX);
    },
    onPanResponderMove: (_, g) => {
      if (width > 0) seek(g.x0 + g.dx - originX);
    },
  });

  // Arrow-key stepping while the slider has keyboard focus — never while
  // disabled. Bindings are app-global, so they exist only while focused
  // (effect + cleanup). Handlers read `props` at call time, so the effect
  // never rebinds on mere value changes; reading `props.disabled` here
  // means flipping it mid-focus re-runs this effect and unbinds.
  effect(() => {
    if (!focused() || props.disabled) return;
    const stepBy = (delta: number) => {
      const step = props.step && props.step > 0 ? props.step : 1;
      props.onChange?.(clampStep(props.value + delta * step));
    };
    // `repeat: true` on the whole group: it is what lets a HELD arrow walk
    // (per `KeyBindingOptions`, off means fire once until release); home/end
    // are idempotent, so repeating them is harmless.
    const unbind = keymap.bind(
      {
        left: () => stepBy(-1),
        right: () => stepBy(1),
        home: () => props.onChange?.(clampStep(props.min ?? 0)),
        end: () => props.onChange?.(clampStep(props.max ?? 100)),
      },
      { repeat: true },
    );
    cleanup(unbind);
  });

  /** 0..1 where the value sits in the range (reactive). */
  const frac = () => {
    const min = props.min ?? 0;
    const max = props.max ?? 100;
    if (max <= min) return 0;
    return Math.min(1, Math.max(0, (props.value - min) / (max - min)));
  };

  return (
    <View
      {...responder.panHandlers}
      ref={(node) => (track = node)}
      role="adjustable"
      class={`relative h-11 w-full justify-center ${props.class ?? ""}`}
      style={props.style}
      disabled={props.disabled}
      accessibilityValue={{ min: props.min ?? 0, max: props.max ?? 100, now: props.value }}
      accessibilityLabel={props.accessibilityLabel ?? "Slider"}
      onFocus={() => focused.set(true)}
      onBlur={() => focused.set(false)}
      onPress={(e) => {
        // A tap seeks to where it landed (the same measured path a drag uses).
        if (e) measureAndSeekAt(e.pagePosition.x);
      }}
      testID={props.testID}
    >
      <View
        disabled={props.disabled}
        class="relative h-4 w-full rounded-md-full bg-md-secondary-container disabled:bg-md-on-surface/38"
      >
        <View
          disabled={props.disabled}
          class="absolute inset-y-0 left-0 rounded-md-full bg-md-primary disabled:bg-md-on-surface/38"
          style={{ width: `${frac() * 100}%` }}
        />
      </View>
      {/* The handle: a 4×44 vertical bar centered on the value; it may draw
          past the 16pt track, so it hangs off the 44pt container instead. */}
      <View
        disabled={props.disabled}
        class="absolute top-0 h-11 w-1 rounded-md-full bg-md-primary disabled:bg-md-on-surface/38"
        style={{ left: `${frac() * 100}%`, marginLeft: -2 }}
      />
    </View>
  );
}
