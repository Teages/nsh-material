/**
 * MD3 Expressive slider for nsh, rebuilt on the token-data architecture
 * (L1 ./tokens/slider.json → L2 ./theme.ts → this renderer; ./button.tsx
 * is the reference implementation this follows).
 *
 * ── Where every value comes from (slider.json cites sources) ──────────
 * - Five Expressive size sets (md.comp.slider.{xsmall..xlarge}.*): the
 *   default `xs` is the pre-rebuild look (16dp track, 44dp handle,
 *   8dp corners — the hub's "XS (existing default)"); S 24/8, M 40/12,
 *   L 56/16, XL 96/28 with handle heights 44/44/44/68/108 (the M token
 *   set's 44 wins over the Measurements table's 52 — hubInternalDelta
 *   recorded in the JSON). Handle width is 4dp at every size.
 * - The track is SEGMENTED per androidx drawTrack + the hub gap token:
 *   the active track ends (and the inactive track resumes) half a
 *   handle + 6dp away from the handle center (active.handle.*-space 6dp;
 *   androidx ThumbTrackGapSize = ActiveHandleLeadingSpace). Outer
 *   corners carry the size's track corner; the edges FACING the handle
 *   are square (md.comp.slider.active.track.inner-corner.corner-size 0;
 *   androidx's 2dp TrackInsideCornerSize loses — delta recorded).
 * - The trailing END stop indicator (4dp, on-secondary-container on its
 *   inactive segment, inset by the track corner — androidx draws it at
 *   end − cornerSize) renders whenever that segment exists: guidelines
 *   "All sliders have stops at the end of the inactive track" (3:1
 *   contrast rule). `stops` adds one 4dp dot per step-grid value
 *   (active on-primary / inactive on-secondary-container) — the hub's
 *   stops configuration.
 * - The handle NARROWS 4→2dp while pressed, dragged or focused
 *   (md.comp.slider.pressed/focus.handle.width 2dp; androidx
 *   ThumbContent halves the thumb width under ANY interaction and it
 *   SNAPS — no animation, so none is invented). Colors do NOT change
 *   across hover/focus/pressed in the current generation — the hub's
 *   per-state track/stop rows equal the rest rows.
 * - NO ripple and NO state layer: the hub's state-layer rows are all
 *   [Deprecated per b/323475024] and accessibility.md pins the pressed
 *   cue — "The slider handle shrinks in width and the value appears".
 *   The library's single-ripple strategy governs press-host controls;
 *   this drag control uses its spec's own feedback.
 * - Value indicator (labeled): inverse-surface pill with inverse-on-
 *   surface text at the hub's mixed type row — size/line-height from
 *   label-large (14/20), weight/tracking from body-large (400/0.5),
 *   verbatim token rows — 12dp above the handle top
 *   (value-indicator.active.bottom-space). This VERIFIES what the
 *   pre-rebuild header had to mark UNVERIFIED: the snapshot now carries
 *   the value-indicator rows.
 * - Disabled: active track + handle on-surface @0.38, inactive track
 *   on-surface @0.12, stops on-surface / inverse-on-surface @0.38, and
 *   the handle rests at its FULL 4dp width (disabled.handle.width — the
 *   narrowing is an interaction cue a disabled slider never shows).
 *
 * ── Drag semantics (the pre-rebuild machinery, kept) ──────────────────
 * Direction-locked: the slider does not claim the touch on start — it
 * claims on move, once horizontal intent dominates
 * (`|dx| >= 6 && |dx| > |dy|`), and PanResponder then holds the claim
 * until release, so a captured drag follows the finger even when it
 * later wanders vertically. On grant (the first claim) it measures the
 * track once (`pagePosition` + `bounds`), then converts each move's
 * centroid (`x0 + dx`) into a value, clamped to `min..max` and snapped
 * onto the step grid. A tap seeks to where it landed (`onPress`, the
 * same measured path). The trade: a mostly-vertical drag starting on
 * the slider never seeks — the surrounding vertical Scroll scrolls the
 * page instead, as it should.
 *
 * Range mode (value2 present): two handles, the active track drawn
 * between the SORTED values (slots may cross while dragging —
 * "whichever end you grab is the end you drag", held for the whole
 * gesture and remembered in the `activeEnd` signal, which the keyboard
 * also drives). Range reports through `onChangeRange([value, value2])`
 * in slot order; single mode keeps plain `onChange`. Both end stops and
 * the segment gaps apply per end. Single-mode geometry, callbacks and
 * keyboard behavior are identical to the pre-range component when
 * `value2` is absent. Grab TIMING: a move can be dispatched between the
 * grant and the measure resolution (headless engine pointer.rs), so the
 * grab is decided SYNCHRONOUSLY at grant from the last-measured
 * geometry, and the async measure only refreshes geometry once a grab
 * was made (see measureAndSeekAt) — never a mid-gesture re-pick.
 * (androidx diverges: its thumbs are captured at pointer-down, re-decided
 * by drag direction only when stacked, clamped against each other so
 * they never cross, and reported sorted — slider.json
 * apiMapping.rangeAndroidxDelta.)
 *
 * Accessibility + keyboard: the adjustable role + `accessibilityValue`
 * carry min/max/now (accessibility.md: the slider role, focus lands on
 * the handle via the framework's Tab cycling — the root takes presses).
 * While focused — and never when disabled — `keymap` bindings step:
 * left/right ∓/± one `step` (repeat: true, so a held arrow walks),
 * home/end jump to min/max, all through the step-grid clamp; they act
 * on the ACTIVE end (slot 0 in single mode). The inset icon, when
 * rendered (standard mode, sizes m+), is decorative to the a11y tree.
 *
 * Reactivity: nsh re-evaluates JSX expressions, not component bodies —
 * every props/signal/role() read below lives in an accessor called from
 * JSX (the pre-rebuild build computed its track fractions as body-level
 * consts, which froze at mount; accessors fix that class of staleness).
 */

import { PanResponder, cleanup, createMotion, effect, keymap, signal } from "nsh";
import type { Bounds, JSX, TextStyle, YNode } from "nsh";
import { Text, View } from "nsh";

import { Icon, type IconName } from "./icon";
import { ENTER_TRANSIENT, EXIT_OVERLAY } from "./motion";
import {
  type RoleName,
  type TypeRole,
  cornerRadius,
  hitSlopForTarget,
  role,
  typeStyle,
  withAlpha,
} from "./theme";
import data from "./tokens/slider.json";

export type SliderSize = "xs" | "s" | "m" | "l" | "xl";
/** An inset icon slot: a name from ./icon (sized + colored by the
 * slider) or a caller-built element (caller owns size and color). */
export type SliderIcon = IconName | JSX.Element;

export interface SliderProps {
  /** The current value (the source of truth; seek calls report, never own).
   * In range mode this is the FIRST end (the "start" handle's slot). */
  value: number;
  /** The second end's value — its PRESENCE turns on range (dual-handle)
   * mode (hub variant table "Range"). Slots may cross; the drawn track
   * sorts them. */
  value2?: number;
  /** Lowest value (default 0). */
  min?: number;
  /** Highest value (default 100). */
  max?: number;
  /** Value granularity (default 1); the value rounds onto the step grid
   * measured from `min` — which is also the `stops` grid. */
  step?: number;
  /** Called continuously while the value follows a drag or a tap — single
   * mode only (range mode reports through `onChangeRange`). */
  onChange?: (next: number) => void;
  /** Range mode's callback, called continuously with BOTH slots in slot
   * order `[value, value2]` (not sorted) while either end follows a drag,
   * tap or key. */
  onChangeRange?: (next: [number, number]) => void;
  /** Shows the value indicator above the active handle while dragging
   * (hub "Value Indicator: No (default), Yes"). */
  labeled?: boolean;
  /** Expressive size (hub size sets): xs 16dp track (default) / s 24 /
   * m 40 / l 56 / xl 96, handles 44/44/44/68/108 × 4dp. */
  size?: SliderSize;
  /** The hub's stops configuration: one 4dp stop indicator per selectable
   * step-grid value. The trailing end stop is NOT this — it is part of
   * the standard track (guidelines contrast rule) and always renders
   * while its inactive segment exists. */
  stops?: boolean;
  /** Inset icon (standard sliders only, sizes m/l/xl — the hub gives XS
   * and S no icon rows): a name (colored on-primary on the active track)
   * or an element. Ignored in range mode. */
  insetIcon?: SliderIcon;
  /** Shows the disabled colors and takes no touches or keys. */
  disabled?: boolean;
  /** What screen readers read for the control. Defaults to "Slider": the
   * track draws no text, so with no label at all the control would be
   * unnamed in the accessibility tree — pass the adjacent label's text
   * (accessibility.md labeling). */
  accessibilityLabel?: string;
  /** On the track container (the drag/press host). */
  testID?: string;
  /** Layout-only classes for the caller (visual overrides go through
   * `style`, which merges after the component's own styles). */
  class?: string;
  /** Style passthrough for the track container. */
  style?: any;
}

/** Which end a gesture or the keyboard drives: 0 = `value`, 1 = `value2`. */
type End = 0 | 1;

/** Typed views over the JSON data (JSON values arrive widened to string;
 * the cast documents the schema, which is ours and reviewed by tests). */
interface SizeRow {
  track: number;
  trackCorner: number;
  handle: number;
  handleWidth: number;
  insetIconSize?: number;
  insetIconPadding?: number;
}
interface StopIndicatorData {
  size: number;
  shape: "full";
  trailingSpace: number;
  color: RoleName;
  colorSelected: RoleName;
}
interface CommonData {
  gap: number;
  handleWidthRest: number;
  handleWidthInteracted: number;
  trackInnerCorner: number;
  stopIndicator: StopIndicatorData;
}
interface EnabledColors {
  activeTrack: RoleName;
  inactiveTrack: RoleName;
  handle: RoleName;
  stopActive: RoleName;
  stopInactive: RoleName;
}
interface DisabledColors {
  activeTrack: { color: RoleName; opacity: number };
  inactiveTrack: { color: RoleName; opacity: number };
  handle: { color: RoleName; opacity: number };
  stopActive: { color: RoleName; opacity: number };
  stopInactive: { color: RoleName; opacity: number };
}
interface ValueIndicatorData {
  container: RoleName;
  text: RoleName;
  bottomSpace: number;
  typeMix: { sizeAndLineHeight: TypeRole; weightAndTracking: TypeRole };
}

const SIZES = data.size as unknown as Record<SliderSize, SizeRow>;
const COMMON = data.common as unknown as CommonData;
const COLORS = data.color as unknown as { enabled: EnabledColors; disabled: DisabledColors };
const VALUE_INDICATOR = data.valueIndicator as unknown as ValueIndicatorData;

/** The slider's colors for a state, resolved through the theme roles.
 * Exported because the headless tests can only read TEXT spans
 * (spanStyle) and the track/handle/stops are View-drawn — the fixture
 * binds probe Texts to this same resolver; that verifies the RESOLVER's
 * values and reactivity, NOT the rendered visuals (docs/tokens.md).
 * Pure data resolution: call it inside JSX/computed when it must be
 * reactive. */
export interface SliderColorsState {
  disabled?: boolean;
}

export interface SliderColors {
  activeTrack: string;
  inactiveTrack: string;
  handle: string;
  /** Per-step stop indicators on the active span (on-primary; disabled:
   * inverse-on-surface @0.38). */
  stopActive: string;
  /** Stop indicators + the end stops on an inactive segment. */
  stopInactive: string;
  valueIndicatorContainer: string;
  valueIndicatorText: string;
}

export function sliderColors(state: SliderColorsState = {}): SliderColors {
  if (state.disabled) {
    const d = COLORS.disabled;
    return {
      activeTrack: withAlpha(role(d.activeTrack.color), d.activeTrack.opacity),
      inactiveTrack: withAlpha(role(d.inactiveTrack.color), d.inactiveTrack.opacity),
      handle: withAlpha(role(d.handle.color), d.handle.opacity),
      stopActive: withAlpha(role(d.stopActive.color), d.stopActive.opacity),
      stopInactive: withAlpha(role(d.stopInactive.color), d.stopInactive.opacity),
      // The value indicator never shows while disabled (it rides a drag);
      // resolved from the enabled rows for completeness.
      valueIndicatorContainer: role(VALUE_INDICATOR.container),
      valueIndicatorText: role(VALUE_INDICATOR.text),
    };
  }
  const e = COLORS.enabled;
  return {
    activeTrack: role(e.activeTrack),
    inactiveTrack: role(e.inactiveTrack),
    handle: role(e.handle),
    stopActive: role(e.stopActive),
    stopInactive: role(e.stopInactive),
    valueIndicatorContainer: role(VALUE_INDICATOR.container),
    valueIndicatorText: role(VALUE_INDICATOR.text),
  };
}

/** The handle width for an interaction state: 4dp resting, 2dp while
 * pressed/dragged/focused (md.comp.slider.pressed/focus.handle.width;
 * androidx ThumbContent — the change SNAPS, no transition). No role()
 * reads — safe to call from anywhere. */
export function sliderHandleWidth(interacted: boolean): number {
  return interacted ? COMMON.handleWidthInteracted : COMMON.handleWidthRest;
}

/** The value indicator's text style — the hub's VERBATIM mixed row:
 * size/line-height from label-large, weight/tracking from body-large
 * (slider.json valueIndicator.typeMix). Composed through theme.ts
 * typeStyle of both rows, so no token value is restated here. */
export function sliderValueTextStyle(): TextStyle {
  const sizeRow = typeStyle(VALUE_INDICATOR.typeMix.sizeAndLineHeight);
  const weightRow = typeStyle(VALUE_INDICATOR.typeMix.weightAndTracking);
  return {
    fontSize: sizeRow.fontSize,
    lineHeight: sizeRow.lineHeight,
    fontWeight: weightRow.fontWeight,
    letterSpacing: weightRow.letterSpacing,
  };
}

/**
 * The MD3 Expressive slider: a thick rounded track (active `primary`,
 * inactive `secondary-container`) with a vertical handle bar that
 * narrows while pressed/dragged/focused, segment gaps around the
 * handle, a trailing end stop, optional per-step stops, an optional
 * inset icon, five sizes and a range mode. Drag or tap to seek; arrows
 * step while keyboard-focused.
 */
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
  // Track width in points (root onLayout) — the per-step stops skip the
  // dots that fall inside a handle's gap, which is a px test.
  const trackWidth = signal(0);

  // Whether the slider root holds the keyboard focus (drives the arrow
  // bindings below AND the handle narrowing — focus.handle.width 2dp).
  const focused = signal(false);
  // Whether a granted drag is in flight (drives the narrowing + label).
  const dragging = signal(false);
  // The value indicator mounts on drag start and STAYS mounted until its
  // fade-out finishes (the value label reports back via `onExited`).
  const labelMounted = signal(false);

  // Range mode is "value2 is present" — evaluated per render (reactive).
  const isRange = () => props.value2 !== undefined;
  const sizeRow = () => SIZES[props.size ?? "xs"];

  /**
   * Clamps `raw` to the range and snaps it to the nearest step value that
   * lies within the range.
   *
   * MD3 semantics (pre-rebuild decision, documented in slider.json
   * apiMapping.step): the value is always a multiple of `step` measured
   * from `min` — the step grid, which is also the stops grid — and always
   * inside `[min, max]`. A non-divisible range therefore never reports
   * its `max`, and rounding cannot overshoot into an out-of-range step.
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

  /** 0..1 where `v` sits in the range. */
  const fracOf = (v: number) => {
    const min = props.min ?? 0;
    const max = props.max ?? 100;
    if (max <= min) return 0;
    return Math.min(1, Math.max(0, (v - min) / (max - min)));
  };

  /** The two ends' fractions (accessors — reactive in JSX). */
  const frac0 = () => fracOf(props.value);
  const frac1 = () => fracOf(props.value2 ?? props.value);
  /** The drawn active span (the SORTED pair in range mode). */
  const lo = () => (isRange() ? Math.min(frac0(), frac1()) : 0);
  const hi = () => (isRange() ? Math.max(frac0(), frac1()) : frac0());

  /** The step-grid fractions for the stops configuration: one per
   * selectable grid value. The LAST point coincides with the trailing
   * end stop (androidx skips it whenever the stop indicator draws), and
   * in range mode the first coincides with the LEADING end stop. */
  const stopFractions = (): number[] => {
    const min = props.min ?? 0;
    const max = props.max ?? 100;
    const step = props.step && props.step > 0 ? props.step : 1;
    const lastIndex = Math.floor((max - min) / step);
    if (lastIndex <= 0) return [];
    const all: number[] = [];
    for (let i = 0; i <= lastIndex; i++) {
      const g = (i * step) / (max - min);
      if (g >= 1) break; // the trailing end stop owns the last position
      if (isRange() && g <= 0) continue; // the leading end stop owns 0
      if (all.length >= MAX_STOPS) break;
      all.push(g);
    }
    return all;
  };

  /** A grid stop hides inside a handle's gap (androidx skips ticks within
   * endGap = half handle + 6dp of a thumb center); px test, so it needs
   * the measured width (0 pre-layout → nothing skipped, harmless). */
  const inHandleGap = (g: number) => {
    const w = trackWidth();
    if (w <= 0) return false;
    const gap = COMMON.handleWidthRest / 2 + COMMON.gap;
    const px = g * w;
    const near = (f: number) => Math.abs(px - f * w) < gap;
    return isRange() ? near(frac0()) || near(frac1()) : near(frac0());
  };

  /** The stops layer's hard cap (guidelines: "Avoid having too many stop
   * indicators on a slider, because it can become visually crowded") —
   * also the guard against an unsane step flooding the tree with dots. */
  const MAX_STOPS = 100;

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
    const d0 = Math.abs(xInView - frac0() * width);
    const d1 = Math.abs(xInView - frac1() * width);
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

  /**
   * Measures the track and seeks to `pageX`. The GRAB is decided
   * SYNCHRONOUSLY whenever the geometry is already known (width > 0 — a
   * previous gesture measured it): a pan-responder move can be
   * dispatched BETWEEN the grant and the measure resolution (headless
   * engine pointer.rs), and it would run `moveGrabbedEnd` on the STALE
   * `dragEnd` of the previous gesture before the async seek could pick
   * the nearest end. So a grant-time seek runs at once from the
   * last-measured geometry, deciding `dragEnd`/`activeEnd` and applying
   * the value before any move can run; the async measure then only
   * REFRESHES originX/width — no re-pick, no value re-apply (a late
   * re-pick is exactly the bug this guards). On the very first gesture
   * (width <= 0) there is no geometry to decide from: the .then sets it
   * and runs the seek once, and earlier moves no-op on the width guard,
   * as before.
   */
  const measureAndSeekAt = (pageX: number) => {
    const known = width > 0;
    if (known) seek(pageX - originX);
    void track?.measure().then((m) => {
      if (!m) return;
      originX = m.pagePosition.x;
      width = m.bounds.size.width;
      if (!known) seek(pageX - originX);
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
    // it the value indicator's shown state (its exit fade plays first).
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

  // Value-indicator mount/unmount (tooltip.tsx's pattern): drag start
  // mounts the indicator (its `enter` motion plays at creation); only the
  // indicator's own finished fade-out unmounts it.
  effect(() => {
    if (props.labeled && dragging()) labelMounted.set(true);
  });

  // ── Geometry (all resolved inside JSX accessors — reactive) ──────────
  // The track sits vertically centered in the handle-height root.
  const trackTop = () => (sizeRow().handle - sizeRow().track) / 2;
  // The gap each side of a handle center: half the REST width + 6dp
  // (androidx keeps the gap on the rest width — the drawn bar narrows
  // inside an unchanged footprint).
  const gapPx = COMMON.handleWidthRest / 2 + COMMON.gap;
  // The inset icon renders only on standard sliders at sizes with icon
  // rows (m/l/xl; the hub gives xs/s none).
  const insetIconSpec = () =>
    props.insetIcon !== undefined && !isRange() && sizeRow().insetIconSize !== undefined
      ? props.insetIcon
      : undefined;
  const renderInsetIcon = (spec: SliderIcon | undefined): JSX.Element | null => {
    if (spec === undefined) return null;
    const size = sizeRow().insetIconSize ?? 24;
    return typeof spec === "string" ? (
      // No token row colors the inset icon; it sits on the active track,
      // so the hub color section's on-primary role is applied (an
      // interpretation recorded in slider.json size.iconColorNote).
      <Icon name={spec as IconName} size={size} color={sliderColors().stopActive} />
    ) : (
      spec
    );
  };

  return (
    <View
      {...responder.panHandlers}
      ref={(node) => (track = node)}
      role="adjustable"
      disabled={props.disabled}
      accessibilityValue={{ min: props.min ?? 0, max: props.max ?? 100, now: props.value }}
      accessibilityLabel={props.accessibilityLabel ?? "Slider"}
      testID={props.testID}
      hitSlop={hitSlopForTarget(sizeRow().handle, sizeRow().handle)}
      class={props.class}
      onLayout={(b: Bounds) => trackWidth.set(b.size.width)}
      onFocus={() => focused.set(true)}
      onBlur={() => focused.set(false)}
      onPress={(e) => {
        // A tap seeks to where it landed (the same measured path a drag uses).
        if (e) measureAndSeekAt(e.pagePosition.x);
      }}
      style={[
        {
          width: "100%",
          height: sizeRow().handle,
          justifyContent: "center",
        },
        props.style,
      ]}
    >
      {/* ── The leading inactive segment (range mode only): from the
          track's leading edge to the start handle's gap. Outer (leading)
          corners round; the edge facing the handle is square. When it
          exists, the LEADING end stop sits at the segment's start,
          inset by the corner (androidx drawTrack). */}
      <If when={isRange() && lo() > 0}>
        <View
          disabled={props.disabled}
          style={{
            position: "absolute",
            left: 0,
            right: `${(1 - lo()) * 100}%`,
            top: trackTop(),
            height: sizeRow().track,
          }}
        >
          <View
            style={{
              flex: 1,
              marginRight: gapPx,
              backgroundColor: sliderColors().inactiveTrack,
              borderTopLeftRadius: sizeRow().trackCorner,
              borderBottomLeftRadius: sizeRow().trackCorner,
            }}
          >
            <View
              pointerEvents="none"
              style={{
                position: "absolute",
                left: sizeRow().trackCorner - COMMON.stopIndicator.size / 2,
                top: (sizeRow().track - COMMON.stopIndicator.size) / 2,
                width: COMMON.stopIndicator.size,
                height: COMMON.stopIndicator.size,
                borderRadius: cornerRadius(COMMON.stopIndicator.shape, COMMON.stopIndicator.size),
                backgroundColor: sliderColors().stopInactive,
              }}
            />
          </View>
        </View>
      </If>

      {/* ── The active span: leading-anchored (0..value single mode, or
          between the sorted range slots), ending `gapPx` short of the
          handle center. Leading corners round in single mode; in range
          mode both edges face handles and stay square. At the spans'
          minimum widths the inner views clamp to 0 and draw nothing. */}
      <View
        disabled={props.disabled}
        style={{
          position: "absolute",
          left: `${lo() * 100}%`,
          right: `${(1 - hi()) * 100}%`,
          top: trackTop(),
          height: sizeRow().track,
        }}
      >
        <View
          style={{
            flex: 1,
            marginLeft: isRange() ? gapPx : 0,
            marginRight: gapPx,
            backgroundColor: sliderColors().activeTrack,
            borderTopLeftRadius: isRange() ? COMMON.trackInnerCorner : sizeRow().trackCorner,
            borderBottomLeftRadius: isRange() ? COMMON.trackInnerCorner : sizeRow().trackCorner,
            borderTopRightRadius: COMMON.trackInnerCorner,
            borderBottomRightRadius: COMMON.trackInnerCorner,
          }}
        />
      </View>

      {/* ── The trailing inactive segment: from the (last) handle's gap
          to the track end. Outer (trailing) corners round; the TRAILING
          end stop sits at the segment's end, inset by the corner — the
          guidelines' contrast anchor. Exists only below the max (the
          segment — and the stop with it — disappears at the end). */}
      <If when={hi() < 1}>
        <View
          disabled={props.disabled}
          style={{
            position: "absolute",
            left: `${hi() * 100}%`,
            right: 0,
            top: trackTop(),
            height: sizeRow().track,
          }}
        >
          <View
            style={{
              flex: 1,
              marginLeft: gapPx,
              backgroundColor: sliderColors().inactiveTrack,
              borderTopRightRadius: sizeRow().trackCorner,
              borderBottomRightRadius: sizeRow().trackCorner,
            }}
          >
            <View
              pointerEvents="none"
              style={{
                position: "absolute",
                right: sizeRow().trackCorner - COMMON.stopIndicator.size / 2,
                top: (sizeRow().track - COMMON.stopIndicator.size) / 2,
                width: COMMON.stopIndicator.size,
                height: COMMON.stopIndicator.size,
                borderRadius: cornerRadius(COMMON.stopIndicator.shape, COMMON.stopIndicator.size),
                backgroundColor: sliderColors().stopInactive,
              }}
            />
          </View>
        </View>
      </If>

      {/* ── The stops configuration: one 4dp dot per step-grid value,
          active side inside the drawn span, skipping the dots that fall
          in a handle's gap (androidx tick-gap rule) — the handles draw
          over the layer regardless. */}
      <If when={props.stops === true}>
        <View
          pointerEvents="none"
          style={{ position: "absolute", top: 0, left: 0, right: 0, bottom: 0 }}
        >
          {stopFractions().map((g) =>
            inHandleGap(g) ? null : (
              <View
                style={{
                  position: "absolute",
                  left: `${g * 100}%`,
                  marginLeft: -COMMON.stopIndicator.size / 2,
                  top: (sizeRow().handle - COMMON.stopIndicator.size) / 2,
                  width: COMMON.stopIndicator.size,
                  height: COMMON.stopIndicator.size,
                  borderRadius: cornerRadius(COMMON.stopIndicator.shape, COMMON.stopIndicator.size),
                  backgroundColor:
                    g >= lo() && g <= hi() ? sliderColors().stopActive : sliderColors().stopInactive,
                }}
              />
            ),
          )}
        </View>
      </If>

      {/* ── The inset icon: inside the track's leading end (sizes m/l/xl,
          standard sliders only). Icon padding from the leading edge;
          drawn under the handles. */}
      <If when={insetIconSpec() !== undefined}>
        <View
          pointerEvents="none"
          style={{
            position: "absolute",
            left: sizeRow().insetIconPadding,
            top: trackTop(),
            height: sizeRow().track,
            justifyContent: "center",
          }}
        >
          {renderInsetIcon(insetIconSpec())}
        </View>
      </If>

      {/* ── The handles: 4dp-wide anchors centered on their values
          (marginLeft -half), each holding a bar that NARROWS to 2dp
          while pressed/dragged/focused (snap, per androidx
          ThumbContent; the anchor keeps the gap geometry stable).
          Disabled rests at the full width (disabled.handle.width).
          Single mode renders exactly one (the pre-range DOM); range
          mode renders both ends. */}
      <Handle
        disabled={props.disabled}
        interacted={dragging() || focused()}
        color={sliderColors().handle}
        frac={frac0()}
        height={sizeRow().handle}
        width={sizeRow().handleWidth}
      />
      <If when={isRange()}>
        <Handle
          disabled={props.disabled}
          interacted={dragging() || focused()}
          color={sliderColors().handle}
          frac={frac1()}
          height={sizeRow().handle}
          width={sizeRow().handleWidth}
        />
      </If>

      <If when={labelMounted()}>
        <ValueIndicator
          shown={dragging()}
          onExited={() => labelMounted.set(false)}
          pct={(activeEnd() === 1 ? frac1() : frac0()) * 100}
          text={String(activeEnd() === 1 ? props.value2 ?? props.value : props.value)}
          testID={props.testID ? `${props.testID}-value-indicator` : undefined}
        />
      </If>
    </View>
  );
}

/** One handle: a 4dp anchor centered on `frac` (marginLeft −half keeps the
 * position fixed while the inner bar's width snaps 4↔2). */
function Handle(props: {
  disabled?: boolean;
  interacted: boolean;
  color: string;
  frac: number;
  height: number;
  width: number;
}) {
  return (
    <View
      disabled={props.disabled}
      pointerEvents="none"
      style={{
        position: "absolute",
        top: 0,
        height: props.height,
        width: props.width,
        marginLeft: -props.width / 2,
        left: `${props.frac * 100}%`,
        alignItems: "center",
      }}
    >
      <View
        style={{
          width: sliderHandleWidth(props.disabled === true ? false : props.interacted),
          height: "100%",
          borderRadius: cornerRadius("full", props.width),
          backgroundColor: props.color,
        }}
      />
    </View>
  );
}

/** Props of the mounted value indicator: `shown` (a getter-backed boolean —
 * `shown={dragging()}` stays reactive), the unmount report, and where/what
 * to draw. */
type ValueIndicatorProps = {
  shown: boolean;
  onExited: () => void;
  /** The active handle's position, in % of the track width. */
  pct: number;
  text: string;
  testID?: string;
};

/**
 * The slider's value indicator (catalog value-indicator rows; hub
 * accessibility: "the value appears to provide a visual cue that the
 * handle is being pressed"). Mounted fresh per drag (Slider's `<If>`
 * re-creates it), so the `enter` motion — which plays when
 * `createMotion` runs, i.e. when this body runs — animates every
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
 * transform while it plays). The pill rides `bottomSpace` (12dp) above
 * the handle top (`value-indicator.active.bottom-space`); its paddings
 * and extra-small corner are the pre-rebuild values (no active token row
 * sizes the container — slider.json valueIndicator.containerGeometry).
 */
function ValueIndicator(props: ValueIndicatorProps) {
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
    // Zero-width anchor at the handle's x (12dp above the handle top =
    // value-indicator.active.bottom-space); `pointerEvents="none"` so the
    // bubble never intercepts the drag (badge.tsx precedent).
    <View
      pointerEvents="none"
      testID={props.testID}
      style={{
        position: "absolute",
        bottom: "100%",
        left: `${props.pct}%`,
        width: 0,
        height: 0,
        alignItems: "flex-start",
        marginBottom: VALUE_INDICATOR.bottomSpace,
      }}
    >
      {/* The pill centers ON the handle via a -50% translate — the one
          class carry-over from the pre-rebuild build: nsh's TransformStep
          takes numeric translates only, so the percentage form has no
          structured equivalent (the motion owns the pill's transform while
          it plays, hence the wrapper). */}
      <View class="-translate-x-1/2">
        <View
          style={{
            borderRadius: cornerRadius("extraSmall", 20),
            backgroundColor: sliderColors().valueIndicatorContainer,
            paddingHorizontal: 8,
            paddingVertical: 2,
            flexShrink: 0,
            ...pill.style,
          }}
        >
          <Text
            style={[sliderValueTextStyle(), { color: sliderColors().valueIndicatorText }]}
          >
            {props.text}
          </Text>
        </View>
      </View>
    </View>
  );
}
