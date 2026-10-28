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
 * Range mode (catalog §Slider `range` / `value-start` / `value-end`): pass
 * `value2` and the slider renders TWO handles with the active track drawn
 * between the two values (sorted — the values are slots, not ordered
 * bounds, so they may cross while dragging). A press or drag-grab takes
 * the NEAREST handle and keeps it for the whole gesture ("whichever end
 * you grab is the end you drag" — the grabbed slot is remembered in the
 * `activeEnd` signal, which the keyboard also drives: the arrows/home/end
 * act on the last-touched end). Range reports through
 * `onChangeRange([value, value2])` (slot order, not sorted); single mode
 * keeps reporting plain `onChange`. Single-mode geometry, callbacks and
 * keyboard behavior are byte-identical to the pre-range component when
 * `value2` is absent.
 *
 * Value label (catalog §Slider `labeled` — "Shows value label"): with
 * `labeled`, a value bubble (`md-inverse-surface` pill, `md-inverse-on-
 * surface` `text-md-label-md` — the plain tooltip's container convention,
 * tooltip.tsx; the official value-label container token is not in the
 * vendored references — UNVERIFIED against m3.material.io) floats above
 * the ACTIVE handle while a drag is in flight and hides on release. It
 * mounts on drag start and stays mounted until its fade-out finishes (the
 * tooltip's mount/exit pattern): enter = fade + rise at motion.ts's
 * ENTER_TRANSIENT pairing (emphasized decelerate, 150 ms), exit = fade at
 * EXIT_OVERLAY (emphasized accelerate, 200 ms). Only granted drags show
 * it — a tap neither claims the responder nor holds a press-down state,
 * so it seeks without the label.
 *
 * States (component-catalog §Slider):
 * - enabled:  active track and handle `md-primary`, inactive
 *             `md-secondary-container`
 * - disabled: active track and handle `md-on-surface/38` (content),
 *             inactive track `md-on-surface/12` (container — disabled
 *             containers are on-surface 12%, ./tokens DISABLED)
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
 * (min 0 max 10 step 6: `end` → 6). Every binding acts on the ACTIVE end
 * (slot 0 in single mode, so behavior there is unchanged; in range mode
 * the last-dragged end). Bindings use keymap's default `when`, so they
 * cannot steal the arrows from a focused text input (the input consumes
 * caret keys itself, `KeyBindingOptions` doc) — and an editing input
 * would have taken the focus, blurring the slider and unbinding anyway.
 * With no binding active, arrows keep the framework behavior (scrolling)
 * and are untouched.
 */

import { PanResponder, cleanup, createMotion, effect, keymap, signal, Text, View } from "nsh";
import type { YNode } from "nsh";
import { ENTER_TRANSIENT, EXIT_OVERLAY } from "./motion";
import { TYPESCALE, typeStyle } from "./typography";

export type SliderProps = {
  /** The current value (the source of truth; seek calls report, never own).
   * In range mode this is the FIRST end (the "start" handle's slot). */
  value: number;
  /** The second end's value — its PRESENCE turns on range (dual-handle)
   * mode (catalog §Slider `range`). Slots may cross; the drawn track sorts
   * them. */
  value2?: number;
  /** Lowest value (default 0). */
  min?: number;
  /** Highest value (default 100). */
  max?: number;
  /** Value granularity (default 1); the value rounds to a multiple of it. */
  step?: number;
  /** Called continuously while the value follows a drag or a tap — single
   * mode only (range mode reports through `onChangeRange`). */
  onChange?: (next: number) => void;
  /** Range mode's callback, called continuously with BOTH slots in slot
   * order `[value, value2]` (not sorted) while either end follows a drag,
   * tap or key. */
  onChangeRange?: (next: [number, number]) => void;
  /** Shows the value bubble above the active handle while dragging. */
  labeled?: boolean;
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

/** Which end a gesture or the keyboard drives: 0 = `value`, 1 = `value2`. */
type End = 0 | 1;

export function Slider(props: SliderProps) {
  let track: YNode | undefined;
  // Gesture state, kept in plain closures: measured once per drag on grant,
  // then reused for every move.
  let originX = 0;
  let width = 0;
  // The end the current gesture grabbed (decided at claim time by nearest
  // handle, then HELD for the whole gesture); the keyboard's active end is
  // the `activeEnd` signal (the last end a gesture or key drove).
  let dragEnd: End = 0;
  const activeEnd = signal<End>(0);

  // Whether the slider root holds the keyboard focus (drives the arrow
  // bindings below; the framework's Tab cycling delivers onFocus/onBlur
  // to press-taking views on macOS and the web — the root already takes
  // presses: its seek tap).
  const focused = signal(false);
  // Whether a granted drag is in flight (drives the value label).
  const dragging = signal(false);
  // The value label mounts on drag start and STAYS mounted until its
  // fade-out finishes (the value label reports back via `onExited`) —
  // the tooltip's mount/exit pattern.
  const labelMounted = signal(false);

  // Range mode is "value2 is present" — evaluated per render (reactive).
  const isRange = () => props.value2 !== undefined;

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

  /** 0..1 where `value` sits in the range. */
  const fracOf = (value: number) => {
    const min = props.min ?? 0;
    const max = props.max ?? 100;
    if (max <= min) return 0;
    return Math.min(1, Math.max(0, (value - min) / (max - min)));
  };

  /**
   * Reports `next` for slot `end`: slot 1 — or slot 0 in range mode — goes
   * through `onChangeRange` with both slots in slot order; slot 0 in single
   * mode keeps the plain `onChange` (identical to the pre-range behavior).
   * Ends are NOT clamped against each other: slots may cross, and the
   * drawn track sorts them ("whichever end you grab is the end you drag").
   */
  const applyEnd = (end: End, next: number) => {
    if (isRange()) {
      props.onChangeRange?.(end === 0 ? [next, props.value2 ?? props.value] : [props.value, next]);
    } else {
      props.onChange?.(next);
    }
  };

  /** In range mode, the end whose handle lies NEAREST `xInView` (track
   * positions in points; needs `width`, so only valid after a measure). */
  const nearestEnd = (xInView: number): End => {
    const d0 = Math.abs(xInView - fracOf(props.value) * width);
    const d1 = Math.abs(xInView - fracOf(props.value2 ?? props.value) * width);
    return d0 <= d1 ? 0 : 1;
  };

  /**
   * Seeks to a position in the track container, in points. This is the
   * CLAIM/TAP moment: in range mode it decides which end the gesture
   * drives — the handle NEAREST the touch — and remembers it for the
   * moves that follow (a drag never re-picks mid-gesture).
   */
  const seek = (xInView: number) => {
    if (props.disabled || width <= 0) return;
    const min = props.min ?? 0;
    const max = props.max ?? 100;
    const frac = Math.min(1, Math.max(0, xInView / width));
    const next = clampStep(min + frac * (max - min));
    dragEnd = isRange() ? nearestEnd(xInView) : 0;
    // Only signal on a real end change: in single mode this is always 0,
    // so seeks never re-render through `activeEnd` (the value change does
    // that anyway).
    if (activeEnd() !== dragEnd) activeEnd.set(dragEnd);
    applyEnd(dragEnd, next);
  };

  /** Applies `next` to the end the current gesture grabbed. */
  const moveGrabbedEnd = (xInView: number) => {
    if (props.disabled || width <= 0) return;
    const min = props.min ?? 0;
    const max = props.max ?? 100;
    const frac = Math.min(1, Math.max(0, xInView / width));
    applyEnd(dragEnd, clampStep(min + frac * (max - min)));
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
      dragging.set(true);
      measureAndSeekAt(e.pageX);
    },
    onPanResponderMove: (_, g) => {
      if (width > 0) moveGrabbedEnd(g.x0 + g.dx - originX);
    },
    // Release (and the system stealing the touch) end the drag — and with
    // it the value label's shown state (its exit fade plays first).
    onPanResponderRelease: () => dragging.set(false),
    onPanResponderTerminate: () => dragging.set(false),
  });

  // Arrow-key stepping while the slider has keyboard focus — never while
  // disabled. Bindings are app-global, so they exist only while focused
  // (effect + cleanup). Handlers read `props` at call time, so the effect
  // never rebinds on mere value changes; reading `props.disabled` here
  // means flipping it mid-focus re-runs this effect and unbinds. Every
  // binding drives the ACTIVE end (slot 0 in single mode — the pre-range
  // behavior, unchanged; in range mode the last-dragged end).
  effect(() => {
    if (!focused() || props.disabled) return;
    const stepBy = (delta: number) => {
      const step = props.step && props.step > 0 ? props.step : 1;
      const base = activeEnd() === 1 ? props.value2 ?? props.value : props.value;
      applyEnd(activeEnd(), clampStep(base + delta * step));
    };
    // `repeat: true` on the whole group: it is what lets a HELD arrow walk
    // (per `KeyBindingOptions`, off means fire once until release); home/end
    // are idempotent, so repeating them is harmless.
    const unbind = keymap.bind(
      {
        left: () => stepBy(-1),
        right: () => stepBy(1),
        home: () => applyEnd(activeEnd(), clampStep(props.min ?? 0)),
        end: () => applyEnd(activeEnd(), clampStep(props.max ?? 100)),
      },
      { repeat: true },
    );
    cleanup(unbind);
  });

  // Value-label mount/unmount (tooltip.tsx's pattern): drag start mounts
  // the label (its `enter` motion plays at creation); only the label's own
  // finished fade-out unmounts it.
  effect(() => {
    if (props.labeled && dragging()) labelMounted.set(true);
  });

  // Geometry (reactive): both ends' fracs; the drawn active track spans
  // the SORTED pair in range mode and 0..value in single mode.
  const frac0 = fracOf(props.value);
  const frac1 = fracOf(props.value2 ?? props.value);
  const range = isRange();
  const lo = Math.min(frac0, frac1);
  const hi = Math.max(frac0, frac1);
  // The label follows the ACTIVE handle (the end being dragged).
  const activeFrac = activeEnd() === 1 ? frac1 : frac0;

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
        // Disabled: the INACTIVE track is a container — on-surface 12%
        // (./tokens DISABLED.containerPct; was the wrong content /38).
        class="relative h-4 w-full rounded-md-full bg-md-secondary-container disabled:bg-md-on-surface/12"
      >
        <View
          disabled={props.disabled}
          class="absolute inset-y-0 left-0 rounded-md-full bg-md-primary disabled:bg-md-on-surface/38"
          style={
            range
              // Range: the active track spans the sorted value pair.
              ? { left: `${lo * 100}%`, width: `${(hi - lo) * 100}%` }
              : { width: `${frac0 * 100}%` }
          }
        />
      </View>
      {/* The handles: 4×44 vertical bars centered on their values; they may
          draw past the 16pt track, so they hang off the 44pt container
          instead. Single mode renders exactly one (the pre-range DOM);
          range mode renders both ends. */}
      <View
        disabled={props.disabled}
        class="absolute top-0 h-11 w-1 rounded-md-full bg-md-primary disabled:bg-md-on-surface/38"
        style={{ left: `${frac0 * 100}%`, marginLeft: -2 }}
      />
      <If when={range}>
        <View
          disabled={props.disabled}
          class="absolute top-0 h-11 w-1 rounded-md-full bg-md-primary disabled:bg-md-on-surface/38"
          style={{ left: `${frac1 * 100}%`, marginLeft: -2 }}
        />
      </If>
      <If when={labelMounted()}>
        <ValueLabel
          shown={dragging()}
          onExited={() => labelMounted.set(false)}
          pct={activeFrac * 100}
          text={String(activeEnd() === 1 ? props.value2 ?? props.value : props.value)}
          testID={props.testID ? `${props.testID}-value-label` : undefined}
        />
      </If>
    </View>
  );
}

/** Props of the mounted value label: `shown` (a getter-backed boolean —
 * `shown={dragging()}` stays reactive), the unmount report, and where/what
 * to draw. */
type ValueLabelProps = {
  shown: boolean;
  onExited: () => void;
  /** The active handle's position, in % of the track width. */
  pct: number;
  text: string;
  testID?: string;
};

/**
 * The slider's value bubble (catalog §Slider `labeled`). Mounted fresh per
 * drag (Slider's `<If>` re-creates it), so the `enter` motion — which plays
 * when `createMotion` runs, i.e. when this body runs — animates every
 * appearance. Enter: fade + small rise at ENTER_TRANSIENT (emphasized
 * decelerate, 150 ms, ./motion); exit: fade at EXIT_OVERLAY (emphasized
 * accelerate, 200 ms) with the unmount waiting for it — the tooltip's
 * exit bookkeeping.
 *
 * Positioning: a zero-width anchor View sits at the active handle's x
 * (`pct`%); `items-start` lets the pill shrink-wrap its nowrap label
 * instead of stretching to the 0-width anchor, and the middle wrapper's
 * `-translate-x-1/2` centers the pill ON the handle (the pill itself
 * cannot carry a class translate — the motion's `style` owns the
 * transform while it plays).
 */
function ValueLabel(props: ValueLabelProps) {
  const pill = createMotion({
    // A motion of our own: opacity 0→1 with a 4pt rise (motion.ts channels
    // only — no new timing values; ENTER_TRANSIENT supplies both).
    enter: { keyframes: { opacity: [0, 1], translateY: [4, 0] } },
    duration: ENTER_TRANSIENT.duration,
    easing: ENTER_TRANSIENT.easing,
  });

  // Exit bookkeeping (tooltip.tsx's): `exiting` marks a fade-out in flight
  // (a re-grab then replays the enter); `seq` invalidates stale fades —
  // only the LATEST may report the unmount.
  let exiting = false;
  const seq = { n: 0 };
  effect(() => {
    if (props.shown) {
      seq.n++;
      if (exiting) {
        exiting = false;
        void pill.play(
          { keyframes: { opacity: [0, 1], translateY: [4, 0] } },
          { duration: ENTER_TRANSIENT.duration, easing: ENTER_TRANSIENT.easing },
        );
      }
      return;
    }
    exiting = true;
    const s = seq.n;
    void (async () => {
      await pill.play("fadeOut", {
        duration: EXIT_OVERLAY.duration,
        easing: EXIT_OVERLAY.easing,
      });
      // Only the latest fade unmounts, and only while still hidden.
      if (s === seq.n && !props.shown) props.onExited();
    })();
  });

  return (
    // Zero-width anchor at the handle's x; `pointerEvents="none"` so the
    // bubble never intercepts the drag (badge.tsx precedent).
    <View
      pointerEvents="none"
      testID={props.testID}
      class="absolute bottom-full z-50 mb-1 h-0 items-start"
      style={{ left: `${props.pct}%`, width: 0 }}
    >
      <View class="-translate-x-1/2">
        <View
          // Container: the plain tooltip's pill convention (tooltip.tsx —
          // md-inverse-surface / md-inverse-on-surface, extra-small
          // corner). Catalog's official value-label tokens are NOT in the
          // vendored references — container choice UNVERIFIED.
          class="whitespace-nowrap rounded-md-xs bg-md-inverse-surface px-2 py-0.5"
          style={pill.style}
        >
          <Text
            class="text-md-label-md text-md-inverse-on-surface"
            style={typeStyle(TYPESCALE.labelMd)}
          >
            {props.text}
          </Text>
        </View>
      </View>
    </View>
  );
}
