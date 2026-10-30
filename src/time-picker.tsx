/**
 * MD3 time pickers for nsh, rebuilt on the token-data architecture (L1
 * ./tokens/time-picker.json + sys.json → L2 ./theme.ts → this renderer;
 * ./button.tsx is the reference layering, ./dialog.tsx the overlay/scrim/
 * exit-bookkeeping precedent). The whole official family is here:
 * `TimePicker` (the **dial** picker, hub token set md.comp.time-picker),
 * `TimeInput` (the **text-input** mode, md.comp.time-input),
 * `SwitchableTimePicker` (one component, both modes, the official
 * keyboard/clock toggle), `TimeScroll` (the Expressive scrolling fields,
 * androidx ScrollField.kt) and `TimePickerDialog` (a modal draft + confirm
 * around the input mode or the dial — md.comp.dialog, tokens/dialog.json;
 * androidx's TimePickerDialogDefaults resolves the same DialogTokens).
 * Sources: the hub docs/components/time-pickers/* (specs/guidelines/
 * accessibility) + androidx TimePicker.kt / TimePickerDialog.kt /
 * ScrollField.kt / tokens/TimePickerTokens.kt / tokens/TimeInputTokens.kt
 * (v0_210). Every value's source is cited in the JSON; the notes below
 * carry only the renderer's own decisions.
 *
 * ## HONESTY — what is implemented (read before use)
 *
 * `TimePicker` — the dial: a 256dp clock face drawn on `Canvas` (face,
 * the 60-mark minute rim, the selector track + handle + centre dot) with
 * the 12 clock numbers as real 48×48 pressable views on top of it (the
 * hub's Targets rule, and the reason every number is individually
 * addressable/testable), two phases (hour, minute), 12 outer numbers plus
 * the second ring of 12 on the 24-hour clock, tap-to-select (quantized to
 * the hour / 5-minute marks) AND drag-to-select (nearest hour / nearest
 * minute), the androidx automatic hour→minute advance, the display row
 * (hour + minute time selectors, the 12h AM/PM column), the disabled
 * state, `vibrant` (Expressive colors + metrics) and `contained={false}`
 * (the container-less form).
 *
 * Still NOT implemented, and not claimed: second granularity, the official
 * display-mode / layout-type / selection-mode enums, the horizontal
 * (landscape) layout with its 216×38 period selector, androidx's inline
 * BasicTextField inside the selected dial display field (typing edits the
 * dial value there; here the input mode is the typing surface), and
 * `VibrantTimePickerDialog` as a dialog variant (the vibrant styles are
 * per-component; the dialog card keeps tokens/dialog.json). AM/PM labels
 * are en-US only. Keyboard: the fields are real inputs (Tab reachable);
 * the hour field's return key moves focus to the minute field (androidx
 * ImeAction.Next), whose return key blurs.
 *
 * ## DIAL ANATOMY — the decisions this wave made (all in the JSON too)
 *
 * GEOMETRY. The face is the official 256dp circle in surface-container-
 * highest with the selector's 48dp primary handle, 8dp centre dot and 2dp
 * track (all hub rows). The three numbers the hub does NOT publish come
 * from androidx and are cited in tokens/time-picker.json
 * dial.clockDial.(outerRadius|innerRadius|ringSplit): the labels ride
 * 101dp (outer) and 69dp (inner) rings, and a touch whose distance from
 * the centre is ≥ 74dp (androidx MaxDistance) belongs to the inner ring.
 * The 101/69 label radii sit one on each side of 74, so a number press is
 * never ambiguous; a tap on empty face space is projected onto the nearest
 * 30° (hour) / 30° (5-minute) sector exactly like androidx's onTap.
 *
 * 24-HOUR RINGS. Outer ring = hours 0–11 labeled 12,1,…,11 (so the outer
 * 12 o'clock slot IS midnight, hour 0) and the inner ring = hours 12–23
 * labeled 12,13,…,23 (inner 12 o'clock = noon) — androidx's Hours /
 * ExtraHours lists plus its state.moveSelector ring rule. Note the hub's
 * guidelines prose describes a NEWER 24h dial ("even numbers appear in an
 * inner ring, and odd numbers in an outer ring"); androidx v0_210 does not
 * do that, and the ring-split interaction only works with androidx's
 * arrangement, so this port follows androidx and records the divergence as
 * androidxDelta.dialRingLabels. Hour 0 highlights the outer "12" (the slot
 * its handle occupies) where androidx's own label comparison loses it —
 * androidxDelta.dialHourZero.
 *
 * AM/PM COLUMN. There is NO AM/PM column inside the dial face, and there
 * is none in androidx either: the dial carries no period marks; its
 * 12-hour layout puts a VERTICAL period toggle (52×80, the dial set's own
 * row — not the input's 52×72) beside the display fields
 * (VerticalClockDisplay → VerticalPeriodToggle, TimePicker.kt:2444-2490).
 * This port renders exactly that: the toggle is a sibling of the hour and
 * minute display fields, same role="radio" halves, same tertiary-container
 * selected row and the vibrant primary-container one. Recorded as a
 * decision because the brief asked for it (dial.periodAnatomy in the JSON).
 *
 * PHASES. Hour and minute are androidx's TimePickerSelectionMode: the
 * active phase is the display field wearing the time-selector.selected
 * rows, pressing the other field switches, and an HOUR selection advances
 * to the minute phase when `autoSwitchToMinute` (default true) — androidx
 * does the same on tap (after its 100 ms delay) and at the end of a drag.
 * Tap and drag quantize differently, again androidx's own behaviour: a tap
 * snaps to the hour / 5-minute marks, a drag to the nearest hour / nearest
 * minute (androidxDelta.tapVsDragQuantization). `valueFromPoint` /
 * `pointForValue` are exported pure functions and pinned independently by
 * ../src/time-picker.test.tsx, so the angle mapping is verifiable without
 * a rendered dial.
 *
 * The minutes rim (60 marks, every 5th enlarged) is a RENDERER DECISION:
 * neither source publishes tick rows, but the hub's "always mimic a round
 * watch face" rule plus the wave-7 brief ("minute ticks every 5") fix the
 * anatomy — see dial.clockDial.minuteTick.source.
 *
 * a11y: every number is a role="button" labeled "Hour <n> of <12|24>" /
 * "Minute <n> of 60" (hub accessibility.md dial-selector row: "{Value}
 * Hours or minutes of {Total}", role Button) and the face itself carries
 * the live label of the current selection; the 12h halves stay
 * role="radio" with checked state (hub: "Radio button (in list)"). Targets
 * are the hub's 48×48dp.
 *
 * ## TIME SEMANTICS — read before use (critical)
 *
 * The time-math layer lives in ./time — read that module's header for the
 * full contract; it applies here verbatim. Short version: values are local
 * wall-clock 24-hour "HH:MM" strings ("09:05", "23:59"), no date, no
 * seconds, no timezone; parsing is strict (null on garbage), formatting
 * zero-pads; the 12h view maps 0→12 AM and 12→12 PM. This file re-exports
 * the public helpers (`parseTime`, `formatTime`, `normalizeTime`,
 * `isValidTime`, `format12h`) so the barrel exposes them through
 * ./time-picker, exactly how ./date-picker re-exports ./calendar.
 *
 * The DIAL is controlled the same way TimeInput is: `value` seeds the
 * local hour/minute draft (an external change re-seeds, a parent echoing
 * our own commit does not), every interaction commits "HH:MM" through
 * `onChange`, and an `undefined` value renders 00:00 (androidx's
 * rememberTimePickerState default) without committing anything until the
 * first interaction. The dial can only express a complete time, so it has
 * no invalid state and no clear path of its own — `undefined` stays
 * `undefined` until the user touches the face.
 *
 * ## EDIT + COMMIT POLICY (TimeInput)
 *
 * Each field keeps a local text buffer so typing stays free: digits only
 * (sanitized on every change, maxLength 2). Range problems are NOT clamped
 * while typing — a garbage buffer ("27" in the hour field) shows the error
 * state instead — and **blur normalizes**: clamps into the field's range
 * and zero-pads (hour and minute in 24h mode, minute only on the 12h face).
 * `onChange` fires only with a fully valid, normalized time; clearing
 * either field commits `undefined` (a clear). Echo suppression via
 * `lastEmitted` means the parent echoing `value` back never clobbers
 * mid-typing buffers, while an external `value` change or a `variant`
 * flip (24↔12) re-seeds the buffers.
 *
 * `minuteStep` drives the optional +/- steppers only (they wrap across
 * midnight); typed and quick-picked times need not align with the step.
 * It is a UI knob, not a trusted number, and goes through the
 * progress-style input policy (`clampStepMinutes` in ./time): NaN/±Infinity
 * → 1; <1 → 1 (after rounding); >60 → 60 — garbage can never reach
 * `stepTime` and format a "NaN:NaN" draft.
 *
 * ## VISIBLE-BUFFER VALIDITY (TimeInput)
 *
 * The visible buffers have a documented validity, independent of
 * `minuteStep` (the steppers only ever make legal moves): **valid** = both
 * fields parse on the current clock (a complete time); **valid-empty** =
 * both fields empty (the legitimate clear — confirmable per the clear
 * semantics); **invalid** = everything else (a half-filled pair, a garbage
 * or out-of-face field). `onValidityChange` fires on every flip of that
 * state — never for the initial state, since seeded buffers are always
 * valid or valid-empty — and the error supporting text keys off the same
 * predicate, so an incomplete pair is explained, not just gated.
 *
 * ## SWITCHABLE POLICY (SwitchableTimePicker)
 *
 * The value and the dial PHASE survive the swap (both live above the mode
 * branch); the TimeInput's half-typed buffers do not — the input remounts
 * on switch and re-seeds from the committed value, which is the documented
 * consequence of two independent modes. The toggle is an IconButton with
 * the official glyph pair (keyboard ⇄ clock) drawn locally (./icon.tsx
 * does not carry them and this wave must not edit other components).
 *
 * ## SCROLL POLICY (TimeScroll)
 *
 * The field is a drag wheel over the androidx ScrollField geometry (100dp
 * wide, 120dp tall — 136dp uncontained —, 52dp rows — 60dp uncontained):
 * a vertical drag moves the wheel by distance / row height, the row nearest
 * the centre is the selection, and the release snaps to it. No fling
 * inertia (androidx gets that from the native scroll view; notExposed.
 * scrollFieldMomentum records the delta). Every row is a real target and
 * the field reports through the same `onChange` as the rest of the family.
 *
 * ## DRAFT + CONFIRM POLICY (TimePickerDialog)
 *
 * DatePickerDialog semantics: the draft is seeded from `value` when the
 * dialog opens (the overlay mounts fresh per open and seeds its draft
 * signal at mount — the same re-seed guarantee), edits (typing, steppers,
 * quick-pick chips, the dial when mode="dial") touch only the draft, and
 * `confirm` commits it via `onChange` — an `undefined` draft commits a
 * clear, the documented erase path. In the default input mode confirm
 * tracks the embedded TimeInput's visible-buffer validity
 * (`onValidityChange`): while the user sits on an invalid pair (garbage or
 * half-filled — "25", or "13" on the 12h face, or an hour with no minute),
 * confirm is disabled AND the commit path refuses (defense in depth, the
 * DatePickerDialog pattern), so the dialog can never commit something
 * other than the text the user sees. Valid states — a complete time or
 * valid-empty — keep confirm enabled; confirming valid-empty commits the
 * clear. The dial mode has no invalid state, so its confirm is always
 * enabled. Every close path — scrim tap, Escape, confirm — dismisses the
 * keyboard first, and Escape is bound while open with `when: "always"`
 * (exactly the dialog.tsx pattern; see that header for the keymap.rs
 * `edits_text` reason the default binding would drop Escape while a field
 * holds keyboard focus).
 *
 * a11y: the inputs carry "… — hour" / "… — minute" labels (prefixed by
 * `accessibilityLabel` or `label`, default "Time") and report through the
 * inputs' own semantics (hub accessibility.md input-selector table: text
 * inputs); the AM/PM halves are role="radio" pressables reporting
 * `accessibilityState.checked` (hub: "Radio button (in list)"). The
 * dialog scrim carries role="alert" labeled with the headline (the
 * dialog.json ruling). The dial's semantics are in DIAL ANATOMY above.
 */

import type { CanvasRenderingContext2D, YNode } from "nsh";
import { Canvas, cleanup, createMotion, effect, Keyboard, keymap, platform, signal, Text, View } from "nsh";
import { Input } from "nsh/base";

import { Button, IconButton } from "./button";
import { Chip } from "./chip";
import { Icon } from "./icon";
import { createSpringFade, ENTER_OVERLAY, EXIT_OVERLAY } from "./motion";
import { createRipple } from "./ripple";
import {
  STATE_LAYER_OPACITY,
  blend,
  type CornerToken,
  type ElevationLevel,
  type RoleName,
  type TypeRole,
  cornerRadius,
  elevationStyle,
  hitSlopForTarget,
  role,
  typeStyle,
  withAlpha,
} from "./theme";
import data from "./tokens/time-picker.json";
import dialogData from "./tokens/dialog.json";
import { clampStepMinutes, formatTime, format12h, from12h, normalizeTime, nowTime, parseTime, stepTime, to12h } from "./time";
import type { AmPm } from "./time";

// Public time-math surface, re-exported so the barrel keeps exposing these
// through ./time-picker. Implementations live in ./time (internal module —
// see its header), the time twin of ./calendar feeding ./date-picker.
export { format12h, formatTime, isValidTime, normalizeTime, parseTime } from "./time";
export type { AmPm } from "./time";

/** Clock face: 24-hour (default) or 12-hour with an AM/PM segment. */
export type TimePickerVariant = 24 | 12;

/** Android gets its pressed feedback from the native ripple (see
 * ./button.tsx's header); other platforms render the ported ink. */
const IS_ANDROID = platform.os === "android";

/** Typed view over the JSON data (JSON values arrive widened to string;
 * the cast documents the schema, which is ours and reviewed by tests). */
interface TimePickerData {
  container: { color: RoleName; elevation: ElevationLevel; shape: CornerToken; padding: number };
  headline: { color: RoleName; typeRole: TypeRole };
  field: {
    container: { color: RoleName; width: number; height: number; shape: CornerToken };
    label: { color: RoleName; typeRole: TypeRole };
    focus: { container: RoleName; outline: RoleName; outlineWidth: number; label: RoleName };
    hover: { stateLayer: RoleName };
  };
  separator: { width: number; color: RoleName; typeRole: TypeRole };
  periodSelector: {
    container: { width: number; height: number; shape: CornerToken };
    outline: { color: RoleName; width: number };
    selected: { container: RoleName; label: RoleName };
    unselected: { container: RoleName | null; label: RoleName };
    label: { typeRole: TypeRole };
    stateLayers: { selected: RoleName; unselected: RoleName };
    startGap: number;
  };
  supportingText: { color: RoleName; typeRole: TypeRole; topGap: number; errorColor: RoleName };
  dialog: {
    title: { color: RoleName; typeRole: TypeRole };
    contentPadding: number;
    actionsGap: number;
  };
  disabled: { contentOpacity: number; outlineOpacity: number };
  /** The applied dial set (md.comp.time-picker) — typed by DialData below. */
  dial: unknown;
}

const D = data as unknown as TimePickerData;

/** The dialog-set rows the time dialog borrows for its legacy additions
 * (the draft line renders the supporting-text style — see
 * behavior.quickPicks in the JSON). */
const DLG = dialogData as unknown as {
  supportingText: { color: RoleName; typeRole: TypeRole };
};

/** The resolved colors of the rebuilt input family, through the theme
 * roles. Exported because the headless tests can only read TEXT spans
 * (spanStyle) — the field boxes, the selector container and the dialog
 * card draw on Views — so fixtures can bind probe Texts to this same
 * resolver; the CDP probe is the visual cross-check (docs/tokens.md
 * verification status). Pure data resolution: call it inside JSX/computed
 * when it must be reactive. */
export function timeInputColors(): {
  fieldContainer: string;
  fieldFocusContainer: string;
  fieldFocusOutline: string;
  fieldLabel: string;
  fieldFocusLabel: string;
  fieldHoverLayer: string;
  separator: string;
  periodOutline: string;
  periodSelectedContainer: string;
  periodSelectedLabel: string;
  periodUnselectedLabel: string;
  periodSelectedLayer: string;
  periodUnselectedLayer: string;
  headline: string;
  supporting: string;
  supportingError: string;
  dialogContainer: string;
  dialogTitle: string;
  draft: string;
} {
  return {
    fieldContainer: role(D.field.container.color),
    fieldFocusContainer: role(D.field.focus.container),
    fieldFocusOutline: role(D.field.focus.outline),
    fieldLabel: role(D.field.label.color),
    fieldFocusLabel: role(D.field.focus.label),
    fieldHoverLayer: blend(role(D.field.container.color), role(D.field.hover.stateLayer), STATE_LAYER_OPACITY.hover),
    separator: role(D.separator.color),
    periodOutline: role(D.periodSelector.outline.color),
    periodSelectedContainer: role(D.periodSelector.selected.container),
    periodSelectedLabel: role(D.periodSelector.selected.label),
    periodUnselectedLabel: role(D.periodSelector.unselected.label),
    periodSelectedLayer: role(D.periodSelector.stateLayers.selected),
    periodUnselectedLayer: role(D.periodSelector.stateLayers.unselected),
    headline: role(D.headline.color),
    supporting: role(D.supportingText.color),
    supportingError: role(D.supportingText.errorColor),
    dialogContainer: role(D.container.color),
    dialogTitle: role(D.dialog.title.color),
    draft: role(DLG.supportingText.color),
  };
}

// ---------------------------------------------------------------------------
// Expressive data (L1 views) + resolvers
// ---------------------------------------------------------------------------

/** The Expressive (vibrant) rows — hub-silent, androidx v0_210 (the JSON
 * cites every row to TimePicker.kt / ScrollField.kt). */
interface VibrantData {
  container: { color: RoleName };
  clockDial: { color: RoleName };
  clockDialLabels: { selected: RoleName; unselected: RoleName };
  selector: { color: RoleName };
  timeSelector: {
    selectedContainer: RoleName;
    unselectedContainer: RoleName;
    selectedLabel: RoleName;
    unselectedLabel: RoleName;
  };
  periodSelector: {
    selectedContainer: RoleName;
    unselectedContainer: RoleName;
    selectedLabel: RoleName;
    unselectedLabel: RoleName;
    outline: RoleName;
  };
  input: {
    fieldContainer: RoleName;
    fieldFocusContainer: RoleName;
    fieldFocusOutline: RoleName;
    fieldLabel: RoleName;
    fieldFocusLabel: RoleName;
    fieldErrorContainer: RoleName;
    fieldErrorOutline: RoleName;
    separator: RoleName;
  };
  scroll: { container: RoleName; content: RoleName; selectedContent: RoleName };
  geometry: {
    fieldWidth: number;
    fieldWidthPortrait24h: number;
    fieldHeight: number;
    separatorWidth: number;
    periodSelectorWidth: number;
    periodSelectorHeight: number;
    periodSelectorHorizontalHeight: number;
    periodTogglePadding: number;
    periodToggleLargePadding: number;
    verticalGap: number;
    horizontalGap: number;
    uncontainedFieldHeight: number;
    uncontainedToggleHeight: number;
    scrollItemHeight: number;
    dialBottomMargin: number;
    shape: CornerToken;
    periodSelectorShape: CornerToken;
  };
}

/** The dial token set as the renderer reads it (the applied block). */
interface DialData {
  applied: boolean;
  container: { color: RoleName; elevation: ElevationLevel; shape: CornerToken; padding: number };
  clockDial: {
    color: RoleName;
    shape: CornerToken;
    size: number;
    selectedLabel: RoleName;
    unselectedLabel: RoleName;
    labelTypeRole: TypeRole;
    outerRadius: number;
    innerRadius: number;
    ringSplit: number;
    selector: {
      handle: { color: RoleName; shape: CornerToken; size: number };
      center: { color: RoleName; shape: CornerToken; size: number };
      track: { color: RoleName; width: number };
    };
    minuteTick: {
      count: number;
      size: number;
      minorRadius: number;
      majorRadius: number;
      majorEvery: number;
    };
  };
  timeSelector: {
    selectedContainer: RoleName;
    unselectedContainer: RoleName;
    shape: CornerToken;
    width: number;
    width24hVertical: number;
    height: number;
    selectedLabel: RoleName;
    unselectedLabel: RoleName;
    labelTypeRole: TypeRole;
    separator: { color: RoleName; typeRole: TypeRole; width: number };
  };
  periodSelector: {
    selectedContainer: RoleName;
    unselectedContainer: RoleName | null;
    shape: CornerToken;
    outline: { color: RoleName; width: number };
    verticalWidth: number;
    verticalHeight: number;
    horizontalWidth: number;
    horizontalHeight: number;
    selectedLabel: RoleName;
    unselectedLabel: RoleName;
    labelTypeRole: TypeRole;
    startGap: number;
  };
  headline: { color: RoleName; typeRole: TypeRole };
  vertical: { displayToDial: number; bottomMargin: number };
}

/** The uncontained deltas (the container rows are dropped, the androidx
 * uncontained metrics are kept). */
interface UncontainedData {
  deltas: {
    containerPadding: number;
    fieldHeight: number;
    toggleHeight: number;
    scrollItemHeight: number;
  };
}

/** The TimeScroll (androidx ScrollField) rows. */
interface TimeScrollData {
  fieldWidth: number;
  fieldHeight: number;
  fieldHeightUncontained: number;
  itemHeight: number;
  itemHeightUncontained: number;
  separatorWidth: number;
  container: RoleName;
  content: RoleName;
  selectedContent: RoleName;
  labelTypeRole: TypeRole;
}

const DD = D.dial as unknown as DialData;
const V = data.vibrant as unknown as VibrantData;
const U = data.uncontained as unknown as UncontainedData;
const TS = data.timeScroll as unknown as TimeScrollData;

// ---------------------------------------------------------------------------
// Geometry + metrics (pure; pinned independently by the tests)
// ---------------------------------------------------------------------------

/** The dial's numeric geometry, mirrored from tokens/time-picker.json
 * (dial.clockDial) so the pure angle helpers need no theme context. */
export const DIAL_METRICS = {
  size: DD.clockDial.size,
  outerRadius: DD.clockDial.outerRadius,
  innerRadius: DD.clockDial.innerRadius,
  ringSplit: DD.clockDial.ringSplit,
  handleSize: DD.clockDial.selector.handle.size,
  centerSize: DD.clockDial.selector.center.size,
  trackWidth: DD.clockDial.selector.track.width,
  /** The hub's dial target size (accessibility.md: "Targets for dial
   * selectors should be 48x48dp"); also androidx's MinimumInteractiveSize. */
  labelBox: 48,
  tickCount: DD.clockDial.minuteTick.count,
  tickSize: DD.clockDial.minuteTick.size,
  tickMinor: DD.clockDial.minuteTick.minorRadius,
  tickMajor: DD.clockDial.minuteTick.majorRadius,
  tickEvery: DD.clockDial.minuteTick.majorEvery,
  /** Degrees per hour sector / per minute. */
  degreesPerHour: 30,
  degreesPerMinute: 6,
} as const;

/** Big enough to reach a 12-hour ring: what a `ring` is. */
export type DialRing = "outer" | "inner";

/** The dial phase (androidx TimePickerSelectionMode). */
export type TimePickerPhase = "hour" | "minute";

const DEG = Math.PI / 180;

/** The clock bearing of a point measured from the dial centre: degrees,
 * 0 at 12 o'clock, growing CLOCKWISE, in [0, 360). `dx` grows to the right
 * and `dy` DOWN (screen coordinates), so (0, -r) is 0° and (r, 0) is 90°. */
export function dialBearing(dx: number, dy: number): number {
  const deg = Math.atan2(dx, -dy) / DEG;
  return ((deg % 360) + 360) % 360;
}

/** Which ring a point belongs to — androidx MaxDistance (74dp): at or past
 * it the INNER ring, inside it the OUTER ring. Only the 24h hour phase
 * uses the inner ring. */
export function dialRingFromPoint(dx: number, dy: number): DialRing {
  return Math.hypot(dx, dy) >= DIAL_METRICS.ringSplit ? "outer" : "inner";
}

/** The number a dial point selects, as androidx's onTap/rotateTo compute
 * it. Hours come back on the 12-hour FACE (1..12, 12 = the 12 o'clock
 * sector); minutes in the phase's granularity: `"tick"` (a tap) snaps to
 * the 5-minute marks, `"precise"` (a drag) to the nearest minute. */
export function dialValueFromPoint(
  dx: number,
  dy: number,
  phase: TimePickerPhase,
  granularity: "tick" | "precise" = "tick",
): number {
  const bearing = dialBearing(dx, dy);
  if (phase === "hour") {
    const face = Math.round(bearing / DIAL_METRICS.degreesPerHour) % 12;
    return face === 0 ? 12 : face;
  }
  const step = granularity === "tick" ? 5 : 1;
  const per = DIAL_METRICS.degreesPerMinute * step;
  return (Math.round(bearing / per) * step) % 60;
}

/** The 12-hour FACE number of an hour value (12 for 0 and 12). */
export function dialFaceHour(hour: number): number {
  const h = ((hour % 24) + 24) % 24;
  const face = h % 12;
  return face === 0 ? 12 : face;
}

/** The ring an hour value's selector handle rides: the inner ring is the
 * 24h clock's 12–23 half (androidx selectorPos `is24hour && isPm`). */
export function dialRingForHour(hour: number, variant: TimePickerVariant): DialRing {
  const h = ((hour % 24) + 24) % 24;
  return variant === 24 && h >= 12 ? "inner" : "outer";
}

/** The radius of the ring a value's handle rides. */
export function dialRadiusForValue(
  phase: TimePickerPhase,
  value: number,
  variant: TimePickerVariant,
): number {
  if (phase === "minute") return DIAL_METRICS.outerRadius;
  return dialRingForHour(value, variant) === "inner"
    ? DIAL_METRICS.innerRadius
    : DIAL_METRICS.outerRadius;
}

/** The offset of a value's selector handle from the dial centre (points,
 * y down) — `pointForValue`'s counterpart of dialValueFromPoint. */
export function dialPoint(
  phase: TimePickerPhase,
  value: number,
  variant: TimePickerVariant = 24,
): { x: number; y: number } {
  const deg =
    phase === "hour"
      ? (dialFaceHour(value) % 12) * DIAL_METRICS.degreesPerHour
      : (((value % 60) + 60) % 60) * DIAL_METRICS.degreesPerMinute;
  const r = dialRadiusForValue(phase, value, variant);
  const rad = deg * DEG;
  return { x: r * Math.sin(rad), y: -r * Math.cos(rad) };
}

/** The 24h hour value of a 12-hour face sector on a ring: the outer ring
 * is hours 0–11 (its 12 o'clock sector IS midnight) and the inner ring is
 * hours 12–23 (12,13,…,23). The 12h clock ignores the ring and keeps the
 * period's own half-day, so 12 AM stays midnight. */
export function dialHourFromSector(
  sector: number,
  ring: DialRing,
  variant: TimePickerVariant,
  period: AmPm,
): number {
  const face = ((Math.round(sector) % 12) + 12) % 12; // 0 = the 12 o'clock sector
  if (variant === 12) {
    const h = face === 0 ? 12 : face;
    return from12h(h, period) ?? 0;
  }
  if (ring === "inner") return face === 0 ? 12 : face + 12;
  return face;
}

/** One pressable number on the dial. `value` is the number PRINTED on it
 * (hours 1..12 / 12..23, minutes 0..55 in steps of 5). */
export interface DialLabel {
  phase: TimePickerPhase;
  ring: DialRing;
  value: number;
  /** Zero-padded for minutes ("05"), bare for hours. */
  text: string;
  /** Offset of the label's centre from the dial centre (points, y down). */
  x: number;
  y: number;
}

const HOUR_FACE = [12, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11];
const MINUTE_FACE = [0, 5, 10, 15, 20, 25, 30, 35, 40, 45, 50, 55];

/** The numbers a phase shows: 12 outer hour labels (all clocks), the 12
 * inner labels of the 24h clock (12,13,…,23), or the 12 five-minute marks.
 * Positions come from dialPoint, so the printed number and the handle for
 * that value always sit on the same spot. */
export function dialLabels(phase: TimePickerPhase, variant: TimePickerVariant = 24): DialLabel[] {
  const out: DialLabel[] = [];
  if (phase === "minute") {
    for (const m of MINUTE_FACE) {
      const p = dialPoint("minute", m, variant);
      out.push({ phase, ring: "outer", value: m, text: String(m).padStart(2, "0"), x: p.x, y: p.y });
    }
    return out;
  }
  for (const h of HOUR_FACE) {
    // The outer slot's own hour value: 12 o'clock is hour 0 on the 24h
    // clock and hour 12 on the 12h one; dialPoint only reads the slot.
    const p = dialPoint("hour", h % 12, variant);
    out.push({ phase, ring: "outer", value: h, text: String(h), x: p.x, y: p.y });
  }
  if (variant === 24) {
    for (let h = 12; h <= 23; h++) {
      const p = dialPoint("hour", h, variant);
      out.push({ phase, ring: "inner", value: h, text: String(h), x: p.x, y: p.y });
    }
  }
  return out;
}

/** Whether a label carries the current value's highlight: the hour label on
 * the value's ring, or the minute label nearest the value (androidx rounds
 * the minutes to the nearest 5 for this comparison). */
export function dialLabelSelected(
  label: DialLabel,
  hour: number,
  minute: number,
  variant: TimePickerVariant,
): boolean {
  if (label.phase === "hour") {
    return (
      label.ring === dialRingForHour(hour, variant) &&
      label.value === (variant === 12 ? dialFaceHour(hour) : dialHourLabel(hour, variant))
    );
  }
  const m = ((minute % 60) + 60) % 60;
  return label.value === (Math.round(m / 5) * 5) % 60;
}

/** The number printed on the hour label that carries `hour`: on the 12h
 * clock the face number (12 for 12 AM and 12 PM), on the 24h clock the
 * outer ring's 12,1..11 for 0..11 and the inner ring's 12..23 for 12..23. */
export function dialHourLabel(hour: number, variant: TimePickerVariant): number {
  const h = ((hour % 24) + 24) % 24;
  if (variant === 12) return dialFaceHour(h);
  return h < 12 ? dialFaceHour(h) : h;
}

/** The picker's geometry for the current style knobs. Everything the
 * renderers lay out comes from here, so the vibrant and uncontained
 * deltas are one function (and pinnable headlessly). */
export interface PickerMetrics {
  kind: "dial" | "input" | "scroll";
  fieldW: number;
  fieldH: number;
  sepW: number;
  periodW: number;
  periodH: number;
  shape: CornerToken;
  periodShape: CornerToken;
  containerColor: RoleName | null;
  containerShape: CornerToken;
  containerElevation: ElevationLevel;
  padding: number;
  displayToDial: number;
  bottomMargin: number;
  itemH: number;
}

export function timePickerMetrics(opts: {
  kind?: "dial" | "input" | "scroll";
  vibrant?: boolean;
  contained?: boolean;
  is24?: boolean;
}): PickerMetrics {
  const kind = opts.kind ?? "dial";
  const vibrant = opts.vibrant === true;
  const contained = opts.contained !== false;
  const is24 = opts.is24 === true;
  const g = V.geometry;
  const containerPad = contained ? DD.container.padding : U.deltas.containerPadding;
  const shared = {
    kind,
    containerColor: contained ? ((vibrant ? V.container.color : DD.container.color) as RoleName) : null,
    containerShape: DD.container.shape,
    containerElevation: DD.container.elevation,
    padding: containerPad,
  } as const;
  if (kind === "dial") {
    return {
      ...shared,
      fieldW: vibrant
        ? is24
          ? g.fieldWidthPortrait24h
          : g.fieldWidth
        : is24
          ? DD.timeSelector.width24hVertical
          : DD.timeSelector.width,
      fieldH: vibrant ? g.fieldHeight : DD.timeSelector.height,
      sepW: vibrant ? g.separatorWidth : DD.timeSelector.separator.width,
      periodW: vibrant ? g.periodSelectorWidth : DD.periodSelector.verticalWidth,
      periodH: vibrant ? g.periodSelectorHeight : DD.periodSelector.verticalHeight,
      shape: vibrant ? g.shape : DD.timeSelector.shape,
      periodShape: vibrant ? g.periodSelectorShape : DD.periodSelector.shape,
      displayToDial: vibrant ? g.verticalGap : DD.vertical.displayToDial,
      bottomMargin: vibrant ? g.dialBottomMargin : DD.vertical.bottomMargin,
      itemH: TS.itemHeight,
    };
  }
  if (kind === "scroll") {
    return {
      ...shared,
      fieldW: TS.fieldWidth,
      fieldH: contained ? TS.fieldHeight : TS.fieldHeightUncontained,
      sepW: TS.separatorWidth,
      periodW: vibrant ? g.periodSelectorWidth : DD.periodSelector.verticalWidth,
      periodH: contained ? g.periodSelectorHeight : U.deltas.toggleHeight,
      shape: g.shape,
      periodShape: g.periodSelectorShape,
      displayToDial: 0,
      bottomMargin: 0,
      itemH: contained ? TS.itemHeight : TS.itemHeightUncontained,
    };
  }
  return {
    ...shared,
    fieldW: vibrant ? (is24 ? g.fieldWidthPortrait24h : g.fieldWidth) : D.field.container.width as number,
    fieldH: vibrant ? g.fieldHeight : (D.field.container.height as number),
    sepW: vibrant ? g.separatorWidth : D.separator.width,
    periodW: vibrant ? g.periodSelectorWidth : D.periodSelector.container.width,
    periodH: vibrant ? g.periodSelectorHeight : D.periodSelector.container.height,
    shape: vibrant ? g.shape : D.field.container.shape,
    periodShape: vibrant ? g.periodSelectorShape : D.periodSelector.container.shape,
    displayToDial: 0,
    bottomMargin: 0,
    itemH: TS.itemHeight,
  };
}

/** The resolved colors of the whole time-picker family (the dial, the
 * input, the scroll field, the display row and the period selector), for
 * `vibrant` or the standard set. Pure data resolution — call it inside
 * JSX/computed when it must be reactive; exported because headless tests
 * can only read TEXT spans, so fixtures bind probes to the same resolver
 * (the timeInputColors pattern). */
export interface TimePickerColorSet {
  container: string;
  dial: string;
  dialSelected: string;
  dialUnselected: string;
  handle: string;
  center: string;
  track: string;
  timeSelectorSelectedContainer: string;
  timeSelectorUnselectedContainer: string;
  timeSelectorSelectedLabel: string;
  timeSelectorUnselectedLabel: string;
  periodSelectedContainer: string;
  periodUnselectedContainer: string | null;
  periodSelectedLabel: string;
  periodUnselectedLabel: string;
  periodOutline: string;
  inputFieldContainer: string;
  inputFieldFocusContainer: string;
  inputFieldFocusOutline: string;
  inputFieldLabel: string;
  inputFieldFocusLabel: string;
  inputFieldErrorContainer: string;
  inputFieldErrorOutline: string;
  inputSeparator: string;
  scrollContainer: string;
  scrollContent: string;
  scrollSelectedContent: string;
  headline: string;
  supporting: string;
  supportingError: string;
}

export function timePickerColors(opts?: { vibrant?: boolean }): TimePickerColorSet {
  if (opts?.vibrant === true) {
    return {
      container: role(V.container.color),
      dial: role(V.clockDial.color),
      dialSelected: role(V.clockDialLabels.selected),
      dialUnselected: role(V.clockDialLabels.unselected),
      handle: role(V.selector.color),
      center: role(V.selector.color),
      track: role(V.selector.color),
      timeSelectorSelectedContainer: role(V.timeSelector.selectedContainer),
      timeSelectorUnselectedContainer: role(V.timeSelector.unselectedContainer),
      timeSelectorSelectedLabel: role(V.timeSelector.selectedLabel),
      timeSelectorUnselectedLabel: role(V.timeSelector.unselectedLabel),
      periodSelectedContainer: role(V.periodSelector.selectedContainer),
      periodUnselectedContainer: role(V.periodSelector.unselectedContainer),
      periodSelectedLabel: role(V.periodSelector.selectedLabel),
      periodUnselectedLabel: role(V.periodSelector.unselectedLabel),
      periodOutline: role(V.periodSelector.outline),
      inputFieldContainer: role(V.input.fieldContainer),
      inputFieldFocusContainer: role(V.input.fieldFocusContainer),
      inputFieldFocusOutline: role(V.input.fieldFocusOutline),
      inputFieldLabel: role(V.input.fieldLabel),
      inputFieldFocusLabel: role(V.input.fieldFocusLabel),
      inputFieldErrorContainer: role(V.input.fieldErrorContainer),
      inputFieldErrorOutline: role(V.input.fieldErrorOutline),
      inputSeparator: role(V.input.separator),
      scrollContainer: role(V.scroll.container),
      scrollContent: role(V.scroll.content),
      scrollSelectedContent: role(V.scroll.selectedContent),
      headline: role(DD.headline.color),
      supporting: role(D.supportingText.color),
      supportingError: role(D.supportingText.errorColor),
    };
  }
  return {
    container: role(DD.container.color),
    dial: role(DD.clockDial.color),
    dialSelected: role(DD.clockDial.selectedLabel),
    dialUnselected: role(DD.clockDial.unselectedLabel),
    handle: role(DD.clockDial.selector.handle.color),
    center: role(DD.clockDial.selector.center.color),
    track: role(DD.clockDial.selector.track.color),
    timeSelectorSelectedContainer: role(DD.timeSelector.selectedContainer),
    timeSelectorUnselectedContainer: role(DD.timeSelector.unselectedContainer),
    timeSelectorSelectedLabel: role(DD.timeSelector.selectedLabel),
    timeSelectorUnselectedLabel: role(DD.timeSelector.unselectedLabel),
    periodSelectedContainer: role(DD.periodSelector.selectedContainer),
    periodUnselectedContainer:
      DD.periodSelector.unselectedContainer === null ? null : role(DD.periodSelector.unselectedContainer),
    periodSelectedLabel: role(DD.periodSelector.selectedLabel),
    periodUnselectedLabel: role(DD.periodSelector.unselectedLabel),
    periodOutline: role(DD.periodSelector.outline.color),
    inputFieldContainer: role(D.field.container.color),
    inputFieldFocusContainer: role(D.field.focus.container),
    inputFieldFocusOutline: role(D.field.focus.outline),
    inputFieldLabel: role(D.field.label.color),
    inputFieldFocusLabel: role(D.field.focus.label),
    inputFieldErrorContainer: role(D.field.container.color),
    inputFieldErrorOutline: role(D.supportingText.errorColor),
    inputSeparator: role(D.separator.color),
    scrollContainer: role(TS.container),
    scrollContent: role(TS.content),
    scrollSelectedContent: role(TS.selectedContent),
    headline: role(DD.headline.color),
    supporting: role(D.supportingText.color),
    supportingError: role(D.supportingText.errorColor),
  };
}

// ---------------------------------------------------------------------------
// TimeInput (text-input mode)
// ---------------------------------------------------------------------------

export interface TimeInputProps {
  /** Selected time as a local 24-hour "HH:MM" string; `undefined` = none. */
  value?: string;
  /** Called with the next normalized "HH:MM" whenever both fields are
   * valid, or with `undefined` when either field is cleared. Never called
   * with garbage — invalid buffers stay local until blur normalizes them. */
  onChange?: (next: string | undefined) => void;
  /** Called whenever the visible buffers' validity flips (never for the
   * initial state — seeded buffers are always valid or valid-empty). Valid
   * = both fields parse on the current clock, or both are empty
   * (valid-empty, the legitimate clear); a half-filled pair or a garbage /
   * out-of-face field is invalid. minuteStep-independent — the steppers
   * only ever make legal moves. TimePickerDialog binds this to its confirm
   * button (see the VISIBLE-BUFFER VALIDITY and DRAFT + CONFIRM POLICY
   * headers). */
  onValidityChange?: (valid: boolean) => void;
  /** Clock: 24 (default, hh 00–23) or 12 (hh 1–12 + an AM/PM segment). */
  variant?: TimePickerVariant;
  /** The Expressive (vibrant) style: androidx's vibrant colors + metrics
   * (tokens/time-picker.json `vibrant`) — 120dp fields with the primary
   * label, the 16dp separator and the 56×120 period column. */
  vibrant?: boolean;
  /** Minutes each +/- stepper press moves by (default 1; 5 is a useful
   * coarse step). Steppers only — typed/quick-picked times need not align.
   * Clamped through `clampStepMinutes`: NaN/±Infinity → 1, otherwise
   * rounded and clamped into 1..60. */
  minuteStep?: number;
  /** Shows the +/- minute steppers (default true). */
  steppers?: boolean;
  /** Blocks edits, the segment and the steppers; dims everything. */
  disabled?: boolean;
  /** Optional small caption above the fields (the token set's headline
   * row, label-medium); also the a11y prefix for the two inputs ("Time —
   * hour"). No visible label by default (the M3 time input has none); the
   * a11y prefix still defaults to "Time". */
  label?: string;
  /** Overrides the a11y prefix for both inputs and the steppers. */
  accessibilityLabel?: string;
  /** Caller-driven error state: error outlines on the fields + error
   * supporting text (no token row — a recorded legacy keep; loses to
   * nothing, same precedence as TextField). */
  error?: boolean;
  /** Helper text below the fields (error-colored while invalid or in
   * `error`; replaced by a range hint while the visible pair is invalid —
   * a garbage field or a half-filled one). */
  supportingText?: string;
  testID?: string;
  /** Extra classes for the root, merged after the component's own. */
  class?: string;
  /** Style passthrough for the root. */
  style?: any;
}

/** The MD3 time input: the official filled hh/mm field pair with its ":"
 * separator (96×72, corner small, display-medium digits), the 12h clock's
 * vertical AM/PM selector and the legacy +/- minute steppers. */
export function TimeInput(props: TimeInputProps) {
  const is12 = () => (props.variant ?? 24) === 12;
  // The stepper step is a UI knob, not a trusted number: the documented
  // input policy (the clampWavy style in ./progress) takes NaN/±Infinity
  // to 1 and clamps everything else to 1..60 — `Math.max(1, NaN)` is NaN
  // and `stepTime("00:00", Infinity)` formats "NaN:NaN".
  const step = () => clampStepMinutes(props.minuteStep);
  const groupLabel = () => props.accessibilityLabel ?? props.label ?? "Time";

  // Per-field text buffers (free while typing, normalized on blur) plus the
  // 12h half-day. `lastEmitted` mirrors what we last reported via onChange,
  // so the seed effect can tell "parent echoed our commit" (buffers left
  // alone mid-typing) from "external value change" (buffers re-seeded).
  const hhText = signal("");
  const mmText = signal("");
  const ampm = signal<AmPm>("AM");
  const hourFocused = signal(false);
  const mmFocused = signal(false);
  let lastEmitted: string | undefined = normalizeTime(props.value);
  let lastVariant: TimePickerVariant | undefined = props.variant;
  let mmNode: YNode | null = null; // return-key focus chain: hh → mm

  /** Fill the buffers from a normalized (or `undefined`) value, converting
   * the hour to the current clock face. */
  const seedFrom = (t: string | undefined) => {
    if (t === undefined) {
      hhText.set("");
      mmText.set("");
      return;
    }
    const p = parseTime(t);
    if (p === null) return; // unreachable: t is normalized
    if (is12()) {
      const v = to12h(p.hour);
      hhText.set(String(v.hour12));
      ampm.set(v.ampm);
    } else {
      hhText.set(String(p.hour).padStart(2, "0"));
    }
    mmText.set(String(p.minute).padStart(2, "0"));
  };

  // Seed at setup and re-seed on external changes: when the parent merely
  // echoes our own commit back (`norm === lastEmitted`) the buffers survive
  // mid-typing; a `value` change from outside, or a 24↔12 `variant` flip,
  // re-seeds them (reactive reads inside the effect track both props).
  effect(() => {
    const norm = normalizeTime(props.value);
    const variant = props.variant;
    if (norm === lastEmitted && variant === lastVariant) return;
    lastVariant = variant;
    lastEmitted = norm;
    seedFrom(norm);
  });
  seedFrom(lastEmitted);

  // Field parsers: digits-only buffers → the field's clock number, or null
  // when empty / out of the current face's range.
  const hourField = (text: string): number | null => {
    if (text === "") return null;
    const n = Number(text);
    if (!Number.isInteger(n)) return null;
    if (is12()) return n >= 1 && n <= 12 ? n : null;
    return n >= 0 && n <= 23 ? n : null;
  };
  const minuteField = (text: string): number | null => {
    if (text === "") return null;
    const n = Number(text);
    return Number.isInteger(n) && n >= 0 && n <= 59 ? n : null;
  };

  // Visible-buffer validity (the VISIBLE-BUFFER VALIDITY header): complete
  // (both fields parse on this clock) or valid-empty (both cleared — the
  // legitimate clear); a half-filled pair or a garbage field is invalid.
  // minuteStep-independent — the steppers only make legal moves.
  const buffersValid = () =>
    (hourField(hhText()) !== null && minuteField(mmText()) !== null) ||
    (hhText() === "" && mmText() === "");

  // Report validity FLIPS only: `lastValidity` starts true (seeded buffers
  // always are, valid or valid-empty), so parents binding confirm gating
  // get no initial call — just every flip, from buffer edits, blur
  // normalizations and variant re-seeds alike.
  let lastValidity = true;
  effect(() => {
    const valid = buffersValid();
    if (valid !== lastValidity) {
      lastValidity = valid;
      props.onValidityChange?.(valid);
    }
  });

  // The supporting-text slot's invalid state: garbage OR a half-filled pair
  // (both explain a gated confirm).
  const invalid = () => !buffersValid();

  /** Re-derive the value from the buffers and report it: both valid →
   * "HH:MM"; either empty → `undefined` (a clear, only when the value
   * actually changes); garbage → no report (the error state shows). */
  const commit = () => {
    const h = hourField(hhText());
    const m = minuteField(mmText());
    if (h === null || m === null) {
      if ((hhText() === "" || mmText() === "") && lastEmitted !== undefined) {
        lastEmitted = undefined;
        props.onChange?.(undefined);
      }
      return;
    }
    const h24 = is12() ? from12h(h, ampm()) : h;
    if (h24 === null) return; // unreachable: h is 1..12 on the 12h face
    const next = formatTime(h24, m);
    if (next === lastEmitted) return;
    lastEmitted = next;
    props.onChange?.(next);
  };

  /** Digits only, two at most (pastes included; belt and braces with the
   * inputs' own `maxLength`). */
  const digits = (raw: string) => raw.replace(/\D+/g, "").slice(0, 2);

  // Blur = normalize: clamp a non-empty buffer into the field's range and
  // zero-pad (hour + minute on the 24h clock; the minute only on the 12h
  // face, whose hour keeps its face form — "9", not "09") — then commit.
  const blurHour = () => {
    hourFocused.set(false);
    const raw = hhText();
    if (raw === "") return;
    let n = Number(raw);
    if (is12()) {
      n = n < 1 || n > 12 ? 12 : n; // a typed "0" on the 12h face means 12
    } else {
      n = Math.min(23, Math.max(0, n));
    }
    hhText.set(is12() ? String(n) : String(n).padStart(2, "0"));
    commit();
  };
  const blurMinute = () => {
    mmFocused.set(false);
    const raw = mmText();
    if (raw === "") return;
    const n = Math.min(59, Math.max(0, Number(raw)));
    mmText.set(String(n).padStart(2, "0"));
    commit();
  };

  /** +/- one step, wrapping across midnight; seeds from midnight when the
   * field has no value yet. */
  const stepBy = (deltaSteps: number) => {
    const next = stepTime(lastEmitted ?? "00:00", deltaSteps * step());
    if (next === undefined) return; // unreachable: base is normalized
    lastEmitted = next;
    seedFrom(next);
    props.onChange?.(next);
  };

  const hourA11y = () => `${groupLabel()} — hour`;
  const mmA11y = () => `${groupLabel()} — minute`;

  // ── Renderer (L4): the official filled field, separator, selector ──────

  // Every geometry/color read below is an ACCESSOR: the body runs once at
  // mount, so `vibrant` (and the theme) must be read where it is used.
  const pm = () =>
    timePickerMetrics({ kind: "input", vibrant: props.vibrant, is24: is12() });
  const pcs = () => timePickerColors({ vibrant: props.vibrant });
  const fieldRadius = () => cornerRadius(pm().shape, pm().fieldH);
  const periodRadius = () => cornerRadius(pm().periodShape, pm().periodH);
  const periodHalfHeight = () => pm().periodH / 2;

  /** A field box's state colors (all called inside JSX expressions —
   * reactive to theme, focus and props). Disabled keeps the fills and dims
   * the content (the JSON `disabled` projection); the caller `error` prop
   * outlines both fields in the error color (legacy keep). */
  const fieldFill = (focused: boolean) =>
    focused && !props.disabled
      ? pcs().inputFieldFocusContainer
      : props.error
        ? pcs().inputFieldErrorContainer
        : pcs().inputFieldContainer;
  const fieldLabelColor = (focused: boolean) =>
    props.disabled
      ? withAlpha(pcs().inputFieldLabel, D.disabled.contentOpacity)
      : focused
        ? pcs().inputFieldFocusLabel
        : pcs().inputFieldLabel;
  const fieldOutlineColor = (focused: boolean) =>
    props.error
      ? pcs().inputFieldErrorOutline
      : focused && !props.disabled
        ? pcs().inputFieldFocusOutline
        : "transparent";

  /** One filled field box (hour or minute): the 96×72 container with its
   * always-rendered 2dp outline and the real <Input> centered inside —
   * a helper called in JSX (no component semantics, body runs once). */
  const renderField = (opts: {
    text: () => string;
    onDigit: (raw: string) => void;
    focused: () => boolean;
    onFocusChange: (next: boolean) => void;
    blur: () => void;
    submit?: () => void;
    ref?: (node: YNode) => void;
    placeholder: string;
    a11y: () => string;
    testID: string | undefined;
  }) => {
    const focused = () => opts.focused() && !props.disabled;
    return (
      <View
        style={{
          width: pm().fieldW,
          height: pm().fieldH,
          borderRadius: fieldRadius(),
          borderWidth: D.field.focus.outlineWidth,
          borderColor: fieldOutlineColor(focused()),
          backgroundColor: fieldFill(focused()),
          alignItems: "center",
          justifyContent: "center",
        }}
        hoverStyle={
          props.disabled || focused()
            ? undefined
            : {
                backgroundColor: blend(
                  pcs().inputFieldContainer,
                  role(D.field.hover.stateLayer),
                  STATE_LAYER_OPACITY.hover,
                ),
              }
        }
      >
        <Input
          ref={opts.ref}
          value={opts.text()}
          onChange={opts.onDigit}
          onFocus={() => opts.onFocusChange(true)}
          onBlur={opts.blur}
          onSubmit={opts.submit}
          placeholder={opts.placeholder}
          keyboardType="number-pad"
          maxLength={2}
          disabled={props.disabled}
          readonly={props.disabled}
          accessibilityLabel={opts.a11y()}
          testID={opts.testID}
          style={{
            width: "100%",
            backgroundColor: "transparent",
            textAlign: "center",
            ...typeStyle(D.field.label.typeRole),
            color: fieldLabelColor(focused()),
          }}
        />
      </View>
    );
  };

  // The period selector halves are the ripple hosts (the set's pressed
  // state-layer rows) — one stable ink per half, created in the body.
  const ripples: Record<AmPm, ReturnType<typeof createRipple>> = {
    AM: createRipple(),
    PM: createRipple(),
  };

  /** One AM/PM half (52×36, the container's corner clip + 1dp divider
   * between): role="radio" per the hub input-selector table, ink ripple,
   * per-selection state layers. */
  const renderPeriodHalf = (half: AmPm) => {
    const selected = () => ampm() === half;
    // md.comp.time-(input|picker).period-selector.(selected|unselected):
    // the state layers carry the LABEL color of their own selection (every
    // hover/focus/pressed label row equals the rest row), and the vibrant
    // set swaps the selected container to primary-container.
    const layer = () =>
      selected() ? pcs().periodSelectedLabel : pcs().periodUnselectedLabel;
    const container = () =>
      selected() ? pcs().periodSelectedContainer : pcs().periodUnselectedContainer;
    const layerBackground = (alpha: number) =>
      container() === null
        ? withAlpha(layer(), alpha)
        : blend(container() as string, layer(), alpha);
    const labelColor = () =>
      props.disabled
        ? withAlpha(pcs().periodUnselectedLabel, D.disabled.contentOpacity)
        : selected()
          ? pcs().periodSelectedLabel
          : pcs().periodUnselectedLabel;
    const ripple = ripples[half];
    return (
      <View
        role="radio"
        disabled={props.disabled}
        accessibilityState={{ checked: selected(), disabled: props.disabled }}
        accessibilityLabel={half}
        hitSlop={hitSlopForTarget(pm().periodW, periodHalfHeight())}
        onPress={
          props.disabled
            ? undefined
            : () => {
                ampm.set(half);
                commit();
              }
        }
        testID={props.testID ? `${props.testID}-ampm-${half}` : undefined}
        onTouchStart={(e) => {
          if (!props.disabled) ripple.touchProps.onTouchStart(e);
        }}
        onHoverMove={ripple.touchProps.onHoverMove}
        onHoverOut={ripple.touchProps.onHoverOut}
        onPressDown={() => {
          if (!props.disabled) ripple.touchProps.onPressDown();
        }}
        onPressUp={ripple.touchProps.onPressUp}
        onLayout={ripple.touchProps.onLayout}
        android={{
          ripple: { color: withAlpha(layer(), STATE_LAYER_OPACITY.pressed), foreground: true },
        }}
        style={{
          flex: 1,
          alignItems: "center",
          justifyContent: "center",
          backgroundColor: container() ?? undefined,
        }}
        hoverStyle={
          props.disabled ? undefined : { backgroundColor: layerBackground(STATE_LAYER_OPACITY.hover) }
        }
        focusStyle={
          props.disabled ? undefined : { backgroundColor: layerBackground(STATE_LAYER_OPACITY.focus) }
        }
      >
        {/* The pressed ink (non-Android), clipped by the selector's rounded
         * frame (overflow:hidden below); color = the state layer's color. */}
        {IS_ANDROID ? null : ripple.ink(layer())}
        <Text style={[typeStyle(D.periodSelector.label.typeRole), { color: labelColor() }]}>
          {half}
        </Text>
      </View>
    );
  };

  const renderPeriodSelector = () => (
    <View
      testID={props.testID ? `${props.testID}-ampm` : undefined}
      style={{
        width: pm().periodW,
        height: pm().periodH,
        borderRadius: periodRadius(),
        borderWidth: D.periodSelector.outline.width,
        borderColor: props.disabled
          ? withAlpha(pcs().periodOutline, D.disabled.outlineOpacity)
          : pcs().periodOutline,
        marginLeft: D.periodSelector.startGap,
        flexDirection: "column",
        overflow: "hidden",
      }}
    >
      {renderPeriodHalf("AM")}
      <View
        style={{
          height: D.periodSelector.outline.width,
          backgroundColor: props.disabled
            ? withAlpha(pcs().periodOutline, D.disabled.outlineOpacity)
            : pcs().periodOutline,
        }}
      />
      {renderPeriodHalf("PM")}
    </View>
  );

  const contentOpacity = () =>
    props.disabled ? withAlpha(pcs().inputSeparator, D.disabled.contentOpacity) : pcs().inputSeparator;

  return (
    <View
      testID={props.testID}
      class={props.class}
      style={[{ flexDirection: "column" }, props.style]}
    >
      {props.label != null ? (
        <Text
          style={[typeStyle(D.headline.typeRole), { color: role(D.headline.color), marginBottom: 8 }]}
        >
          {props.label}
        </Text>
      ) : null}
      <View style={{ flexDirection: "row", flexWrap: "wrap", alignItems: "center", rowGap: 8 }}>
        {renderField({
          text: () => hhText(),
          onDigit: (raw) => {
            hhText.set(digits(raw));
            commit();
          },
          focused: () => hourFocused(),
          onFocusChange: (next) => hourFocused.set(next),
          blur: blurHour,
          // Return key walks hh → mm; mm's return blurs (no confirm to
          // reach from a standalone field).
          submit: () => mmNode?.focus(),
          placeholder: "hh",
          a11y: hourA11y,
          testID: props.testID ? `${props.testID}-hour` : undefined,
        })}
        <View
          testID={props.testID ? `${props.testID}-separator` : undefined}
          style={{
            width: pm().sepW,
            alignItems: "center",
            justifyContent: "center",
          }}
        >
          <Text
            style={{
              textAlign: "center",
              ...typeStyle(D.separator.typeRole),
              color: contentOpacity(),
            }}
          >
            :
          </Text>
        </View>
        {renderField({
          text: () => mmText(),
          onDigit: (raw) => {
            mmText.set(digits(raw));
            commit();
          },
          focused: () => mmFocused(),
          onFocusChange: (next) => mmFocused.set(next),
          blur: blurMinute,
          ref: (node: YNode) => {
            mmNode = node;
          },
          placeholder: "mm",
          a11y: mmA11y,
          testID: props.testID ? `${props.testID}-minute` : undefined,
        })}
        {is12() ? renderPeriodSelector() : null}
        {props.steppers !== false ? (
          <View style={{ flexDirection: "row", alignItems: "center", columnGap: 4, marginLeft: 8 }}>
            <IconButton
              variant="standard"
              icon={<Icon name="remove" size={18} />}
              accessibilityLabel={`Decrease ${groupLabel()} by ${step()} minutes`}
              disabled={props.disabled}
              onPress={() => stepBy(-1)}
              testID={props.testID ? `${props.testID}-step-down` : undefined}
            />
            <IconButton
              variant="standard"
              icon={<Icon name="add" size={18} />}
              accessibilityLabel={`Increase ${groupLabel()} by ${step()} minutes`}
              disabled={props.disabled}
              onPress={() => stepBy(1)}
              testID={props.testID ? `${props.testID}-step-up` : undefined}
            />
          </View>
        ) : null}
      </View>
      {invalid() ? (
        <View
          testID={props.testID ? `${props.testID}-error` : undefined}
          style={{ marginTop: D.supportingText.topGap }}
        >
          <Text
            style={[
              typeStyle(D.supportingText.typeRole),
              { color: role(D.supportingText.errorColor) },
            ]}
          >
            {`Enter a valid time: ${is12() ? "hour 1–12" : "hour 0–23"}, minute 0–59.`}
          </Text>
        </View>
      ) : props.supportingText != null ? (
        <Text
          style={[
            typeStyle(D.supportingText.typeRole),
            {
              color: props.error
                ? role(D.supportingText.errorColor)
                : role(D.supportingText.color),
              marginTop: D.supportingText.topGap,
            },
          ]}
        >
          {props.supportingText}
        </Text>
      ) : null}
    </View>
  );
}

// ---------------------------------------------------------------------------
// The 12h period selector (shared: the input, the dial display row, the
// scroll field all carry the same two-half radio column, only the geometry
// and the color rows differ)
// ---------------------------------------------------------------------------

interface PeriodSelectorColors {
  selectedContainer: string;
  unselectedContainer: string | null;
  selectedLabel: string;
  unselectedLabel: string;
  outline: string;
}

/** md.comp.time-(input|picker).period-selector: a 1dp-outlined column of two
 * role="radio" halves split by a 1dp divider. */
function PeriodSelector(props: {
  value: () => AmPm;
  onSelect: (next: AmPm) => void;
  disabled?: boolean;
  width: number;
  height: number;
  shape: CornerToken;
  colors: PeriodSelectorColors;
  labelTypeRole: TypeRole;
  outlineWidth?: number;
  testID?: string;
  accessibilityLabel?: string;
  startGap?: number;
}) {
  const ripples: Record<AmPm, ReturnType<typeof createRipple>> = {
    AM: createRipple(),
    PM: createRipple(),
  };
  const radius = () => cornerRadius(props.shape, props.height);
  const halfHeight = () => props.height / 2;
  const outline = () =>
    props.disabled ? withAlpha(props.colors.outline, D.disabled.outlineOpacity) : props.colors.outline;

  const renderHalf = (half: AmPm) => {
    const selected = () => props.value() === half;
    const container = () => (selected() ? props.colors.selectedContainer : props.colors.unselectedContainer);
    const layer = () => (selected() ? props.colors.selectedLabel : props.colors.unselectedLabel);
    const layerBackground = (alpha: number) => {
      const fill = container();
      return fill === null ? withAlpha(layer(), alpha) : blend(fill, layer(), alpha);
    };
    const labelColor = () =>
      props.disabled
        ? withAlpha(props.colors.unselectedLabel, D.disabled.contentOpacity)
        : selected()
          ? props.colors.selectedLabel
          : props.colors.unselectedLabel;
    const ripple = ripples[half];
    return (
      <View
        role="radio"
        disabled={props.disabled}
        accessibilityState={{ checked: selected(), disabled: props.disabled }}
        accessibilityLabel={half}
        hitSlop={hitSlopForTarget(props.width, halfHeight())}
        onPress={
          props.disabled
            ? undefined
            : () => {
                if (!selected()) props.onSelect(half);
              }
        }
        testID={props.testID ? `${props.testID}-${half}` : undefined}
        onTouchStart={(e) => {
          if (!props.disabled) ripple.touchProps.onTouchStart(e);
        }}
        onHoverMove={ripple.touchProps.onHoverMove}
        onHoverOut={ripple.touchProps.onHoverOut}
        onPressDown={() => {
          if (!props.disabled) ripple.touchProps.onPressDown();
        }}
        onPressUp={ripple.touchProps.onPressUp}
        onLayout={ripple.touchProps.onLayout}
        android={{
          ripple: { color: withAlpha(layer(), STATE_LAYER_OPACITY.pressed), foreground: true },
        }}
        style={{
          flex: 1,
          alignItems: "center",
          justifyContent: "center",
          backgroundColor: container() ?? undefined,
        }}
        hoverStyle={
          props.disabled ? undefined : { backgroundColor: layerBackground(STATE_LAYER_OPACITY.hover) }
        }
        focusStyle={
          props.disabled ? undefined : { backgroundColor: layerBackground(STATE_LAYER_OPACITY.focus) }
        }
      >
        {IS_ANDROID ? null : ripple.ink(layer())}
        <Text style={[typeStyle(props.labelTypeRole), { color: labelColor() }]}>{half}</Text>
      </View>
    );
  };

  return (
    <View
      testID={props.testID}
      accessibilityLabel={props.accessibilityLabel}
      style={{
        width: props.width,
        height: props.height,
        borderRadius: radius(),
        borderWidth: props.outlineWidth ?? DD.periodSelector.outline.width,
        borderColor: outline(),
        marginLeft: props.startGap ?? 0,
        flexDirection: "column",
        overflow: "hidden",
      }}
    >
      {renderHalf("AM")}
      <View style={{ height: props.outlineWidth ?? DD.periodSelector.outline.width, backgroundColor: outline() }} />
      {renderHalf("PM")}
    </View>
  );
}

// ---------------------------------------------------------------------------
// TimePicker (the dial)
// ---------------------------------------------------------------------------

export interface TimePickerProps {
  /** Selected time as a local 24-hour "HH:MM" string; `undefined` renders
   * 00:00 (androidx's initial hour/minute) and commits nothing until the
   * first interaction. */
  value?: string;
  /** Called with the next "HH:MM" on every dial selection. */
  onChange?: (next: string) => void;
  /** Clock: 24 (default, two hour rings) or 12 (one ring + the AM/PM
   * column). */
  variant?: TimePickerVariant;
  /** The active phase, controlled. Omit to let the dial own it. */
  phase?: TimePickerPhase;
  /** Called when the user switches phase (pressing a display field, or the
   * automatic hour→minute advance). */
  onPhaseChange?: (next: TimePickerPhase) => void;
  /** Advances to the minute phase after an hour selection (default true —
   * androidx's autoSwitchToMinute). */
  autoSwitchToMinute?: boolean;
  /** Blocks the face, the numbers, the display fields and the period
   * column; dims the content. */
  disabled?: boolean;
  /** The Expressive (vibrant) style: androidx's vibrant colors + metrics
   * (tokens/time-picker.json `vibrant`). */
  vibrant?: boolean;
  /** Renders the picker's own container card (default true). `false` is
   * the uncontained form: no fill, elevation, shape or padding. */
  contained?: boolean;
  /** Optional caption above the display row (the headline row,
   * label-medium on-surface-variant). */
  label?: string;
  /** Helper text below the face (body-small on-surface-variant). */
  supportingText?: string;
  /** Overrides the dial's accessibility labels' prefix (default "Time"). */
  accessibilityLabel?: string;
  testID?: string;
  /** Extra classes for the root, merged after the component's own. */
  class?: string;
  /** Style passthrough for the root. */
  style?: any;
}

/** The MD3 dial time picker: the display row (hour + minute time selectors,
 * the 12h AM/PM column), the 256dp clock face with the hour and minute
 * phases, the selector handle/track and 12 pressable numbers per ring. */
export function TimePicker(props: TimePickerProps) {
  const variant = (): TimePickerVariant => props.variant ?? 24;
  const is24 = () => variant() === 24;
  const autoAdvance = () => props.autoSwitchToMinute !== false;
  const groupLabel = () => props.accessibilityLabel ?? props.label ?? "Time";

  const phase = signal<TimePickerPhase>("hour");
  const hour = signal(0);
  const minute = signal(0);
  const period = signal<AmPm>("AM");
  // The last value we reported (or seeded from), so a parent echoing our own
  // commit back never clobbers the draft — the TimeInput contract.
  let lastEmitted: string | undefined = normalizeTime(props.value);
  // Drag bookkeeping (a plain closure state, not reactive: it only decides
  // tap-vs-drag on release).
  let pressOrigin: { x: number; y: number } | null = null;
  let pressMoved = false;
  let pressPhase: TimePickerPhase = "hour";

  const seed = (t: string | undefined) => {
    const p = parseTime(t ?? "00:00") ?? { hour: 0, minute: 0 };
    hour.set(p.hour);
    minute.set(p.minute);
    period.set(p.hour < 12 ? "AM" : "PM");
  };
  effect(() => {
    const norm = normalizeTime(props.value);
    if (norm === lastEmitted) return;
    lastEmitted = norm;
    seed(norm);
  });
  seed(lastEmitted);
  // A controlled phase follows the prop; the dial owns it otherwise.
  effect(() => {
    const next = props.phase;
    if (next !== undefined && next !== phase()) phase.set(next);
  });

  const commit = (h: number, m: number) => {
    const next = formatTime(h, m);
    if (next === lastEmitted) return;
    lastEmitted = next;
    props.onChange?.(next);
  };
  const setPhase = (next: TimePickerPhase) => {
    if (phase() === next) return;
    phase.set(next);
    props.onPhaseChange?.(next);
  };
  const setHour = (h24: number) => {
    const h = ((h24 % 24) + 24) % 24;
    hour.set(h);
    period.set(h < 12 ? "AM" : "PM");
    commit(h, minute());
  };
  const setMinute = (m: number) => {
    const next = ((Math.round(m) % 60) + 60) % 60;
    minute.set(next);
    commit(hour(), next);
  };
  const afterHourPick = () => {
    if (autoAdvance()) setPhase("minute");
  };

  /** The hour a dial sector selects (androidx onTap's ring rule included). */
  const hourFromPoint = (dx: number, dy: number, granularity: "tick" | "precise") =>
    dialHourFromSector(
      dialValueFromPoint(dx, dy, "hour", granularity),
      dialRingFromPoint(dx, dy),
      variant(),
      period(),
    );

  const tapPoint = (dx: number, dy: number) => {
    if (props.disabled) return;
    if (phase() === "hour") {
      setHour(hourFromPoint(dx, dy, "tick"));
      afterHourPick();
      return;
    }
    setMinute(dialValueFromPoint(dx, dy, "minute", "tick"));
  };

  const dragPoint = (dx: number, dy: number) => {
    if (props.disabled) return;
    if (phase() === "hour") {
      setHour(hourFromPoint(dx, dy, "precise"));
      return;
    }
    setMinute(dialValueFromPoint(dx, dy, "minute", "precise"));
  };

  const pressLabel = (label: DialLabel) => {
    if (props.disabled) return;
    if (label.phase === "hour") {
      const sector = label.value % 12 === 0 ? 12 : label.value % 12;
      setHour(dialHourFromSector(sector, label.ring, variant(), period()));
      afterHourPick();
      return;
    }
    setMinute(label.value);
  };

  // ── Renderer (L4) ──────────────────────────────────────────────────────

  const m = () =>
    timePickerMetrics({
      kind: "dial",
      vibrant: props.vibrant,
      contained: props.contained,
      is24: is24(),
    });
  const c = () => timePickerColors({ vibrant: props.vibrant });
  const dim = (color: string) =>
    props.disabled ? withAlpha(color, D.disabled.contentOpacity) : color;
  const idOf = (suffix: string) => (props.testID ? `${props.testID}-${suffix}` : suffix);
  const periodColors = (): PeriodSelectorColors => {
    const set = c();
    return {
      selectedContainer: set.periodSelectedContainer,
      unselectedContainer: set.periodUnselectedContainer,
      selectedLabel: set.periodSelectedLabel,
      unselectedLabel: set.periodUnselectedLabel,
      outline: set.periodOutline,
    };
  };

  /** The number printed on the active phase's display field ("09", "05"). */
  const displayText = (field: TimePickerPhase) => {
    if (field === "hour") {
      const h = is24() ? hour() : to12h(hour()).hour12;
      return String(h).padStart(2, "0");
    }
    return String(minute()).padStart(2, "0");
  };

  /** One pressable display field: the active phase wears the selected rows. */
  const renderDisplayField = (field: TimePickerPhase) => {
    const active = () => phase() === field && !props.disabled;
    return (
      <View
        role="button"
        disabled={props.disabled}
        accessibilityLabel={`${groupLabel()} — ${field === "hour" ? "hour" : "minute"} ${displayText(field)}`}
        accessibilityState={{ selected: phase() === field, disabled: props.disabled }}
        onPress={() => {
          if (!props.disabled) setPhase(field);
        }}
        testID={idOf(`${field}-field`)}
        style={{
          width: m().fieldW,
          height: m().fieldH,
          borderRadius: cornerRadius(m().shape, m().fieldH),
          backgroundColor: active()
            ? c().timeSelectorSelectedContainer
            : c().timeSelectorUnselectedContainer,
          alignItems: "center",
          justifyContent: "center",
        }}
      >
        <Text
          style={[
            typeStyle(DD.timeSelector.labelTypeRole),
            {
              color: dim(active() ? c().timeSelectorSelectedLabel : c().timeSelectorUnselectedLabel),
            },
          ]}
        >
          {displayText(field)}
        </Text>
      </View>
    );
  };

  /** One dial number: a 48×48 target centered on its ring position, the
   * number under the handle in the selected color. */
  const renderLabel = (label: DialLabel) => {
    const selected = () => dialLabelSelected(label, hour(), minute(), variant());
    const box = DIAL_METRICS.labelBox;
    const total = label.phase === "hour" ? (is24() ? 24 : 12) : 60;
    return (
      <View
        role="button"
        disabled={props.disabled}
        accessibilityLabel={`${label.phase === "hour" ? "Hour" : "Minute"} ${label.value} of ${total}`}
        accessibilityState={{ selected: selected(), disabled: props.disabled }}
        onPress={() => pressLabel(label)}
        testID={idOf(
          `dial-${label.phase}-${label.value}${label.ring === "inner" ? "-inner" : ""}`,
        )}
        style={{
          position: "absolute",
          left: DIAL_METRICS.size / 2 + label.x - box / 2,
          top: DIAL_METRICS.size / 2 + label.y - box / 2,
          width: box,
          height: box,
          alignItems: "center",
          justifyContent: "center",
        }}
      >
        <Text
          style={[
            typeStyle(DD.clockDial.labelTypeRole),
            { color: dim(selected() ? c().dialSelected : c().dialUnselected) },
          ]}
        >
          {label.text}
        </Text>
      </View>
    );
  };

  /** The face's own drawing: the circle, the 60-mark minute rim, the
   * selector track + handle + centre dot (androidx drawSelector). */
  const drawFace = (cx: CanvasRenderingContext2D, size: { width: number; height: number }) => {
    const set = c();
    const cx0 = size.width / 2;
    const cy0 = size.height / 2;
    cx.fillStyle = dim(set.dial);
    cx.beginPath();
    cx.arc(cx0, cy0, DIAL_METRICS.size / 2, 0, Math.PI * 2);
    cx.fill();
    // The minute rim: 60 marks, every 5th emphasized (renderer decision —
    // dial.clockDial.minuteTick in the JSON).
    cx.fillStyle = withAlpha(set.dialUnselected, D.disabled.contentOpacity);
    for (let i = 0; i < DIAL_METRICS.tickCount; i++) {
      const a = i * DIAL_METRICS.degreesPerMinute * DEG;
      const major = i % DIAL_METRICS.tickEvery === 0;
      cx.beginPath();
      cx.arc(
        cx0 + DIAL_METRICS.tickSize * Math.sin(a),
        cy0 - DIAL_METRICS.tickSize * Math.cos(a),
        major ? DIAL_METRICS.tickMajor : DIAL_METRICS.tickMinor,
        0,
        Math.PI * 2,
      );
      cx.fill();
    }
    // The selector: track from the centre to the handle's edge, the handle
    // on the value's ring, the fixed centre dot.
    const value = phase() === "hour" ? hour() : minute();
    const at = dialPoint(phase(), value, variant());
    const handle = DIAL_METRICS.handleSize / 2;
    const len = Math.hypot(at.x, at.y) || 1;
    const trackColor = dim(set.track);
    cx.strokeStyle = trackColor;
    cx.lineWidth = DIAL_METRICS.trackWidth;
    cx.lineCap = "round";
    cx.beginPath();
    cx.moveTo(cx0, cy0);
    cx.lineTo(cx0 + at.x * (1 - handle / len), cy0 + at.y * (1 - handle / len));
    cx.stroke();
    cx.fillStyle = dim(set.handle);
    cx.beginPath();
    cx.arc(cx0 + at.x, cy0 + at.y, handle, 0, Math.PI * 2);
    cx.fill();
    cx.fillStyle = dim(set.center);
    cx.beginPath();
    cx.arc(cx0, cy0, DIAL_METRICS.centerSize / 2, 0, Math.PI * 2);
    cx.fill();
  };

  /** The live selection label the hub's a11y table asks the dial to read. */
  const faceA11y = () => {
    if (phase() === "hour") {
      return `${groupLabel()} — hour ${is24() ? hour() : dialFaceHour(hour())} of ${is24() ? 24 : 12}`;
    }
    return `${groupLabel()} — minute ${minute()} of 60`;
  };

  return (
    <View
      testID={props.testID}
      class={props.class}
      style={[
        {
          flexDirection: "column",
          alignItems: "center",
          padding: m().padding,
          backgroundColor: m().containerColor === null ? undefined : c().container,
          borderRadius:
            m().containerColor === null ? undefined : cornerRadius(m().containerShape, 0),
          ...(m().containerColor === null ? {} : elevationStyle(m().containerElevation)),
        },
        props.style,
      ]}
    >
      {props.label != null ? (
        <View style={{ alignSelf: "stretch", marginBottom: 8 }}>
          <Text style={[typeStyle(DD.headline.typeRole), { color: dim(c().headline) }]}>
            {props.label}
          </Text>
        </View>
      ) : null}
      <View style={{ flexDirection: "row", alignItems: "center" }}>
        {renderDisplayField("hour")}
        <View
          testID={idOf("separator")}
          style={{ width: m().sepW, alignItems: "center", justifyContent: "center" }}
        >
          <Text
            style={[
              typeStyle(DD.timeSelector.separator.typeRole),
              { textAlign: "center", color: dim(c().inputSeparator) },
            ]}
          >
            :
          </Text>
        </View>
        {renderDisplayField("minute")}
        <If when={!is24()}>
          <PeriodSelector
            value={period}
            onSelect={(next) => {
              period.set(next);
              setHour(from12h(dialFaceHour(hour()), next) ?? hour());
            }}
            disabled={props.disabled}
            width={m().periodW}
            height={m().periodH}
            shape={m().periodShape}
            colors={periodColors()}
            labelTypeRole={DD.periodSelector.labelTypeRole}
            startGap={props.vibrant ? V.geometry.periodToggleLargePadding : DD.periodSelector.startGap}
            testID={idOf("ampm")}
            accessibilityLabel={`${groupLabel()} — period`}
          />
        </If>
      </View>
      <View style={{ height: m().displayToDial }} />
      <View
        accessibilityLabel={faceA11y()}
        style={{ width: DIAL_METRICS.size, height: DIAL_METRICS.size }}
      >
        {/* The face OWNS the responder (not the wrapper): the numbers are
         * siblings drawn on top, so a press on a number reaches the number
         * and everything else reaches the canvas — and the canvas sits at
         * the wrapper's origin, so `locationX/Y` are dial coordinates. */}
        <Canvas
          testID={idOf("dial")}
          style={{ width: DIAL_METRICS.size, height: DIAL_METRICS.size }}
          draw={drawFace}
          /* panActivation lets the PLATFORM claim the drag on the main
           * thread once the finger travels (10 points, any direction), so a
           * scroll view around the picker cannot take the gesture first
           * (touch-and-gestures.md §Pans inside scroll views). A tap never
           * activates the pan and reaches `onPress`. */
          panActivation={{}}
          onStartShouldSetResponder={() => !props.disabled}
          onResponderGrant={(e) => {
            pressOrigin = { x: e.locationX, y: e.locationY };
            pressPhase = phase();
            pressMoved = false;
          }}
          onResponderMove={(e) => {
            if (pressOrigin === null) return;
            const dx = e.locationX - DIAL_METRICS.size / 2;
            const dy = e.locationY - DIAL_METRICS.size / 2;
            if (!pressMoved) {
              // A little travel is still a tap (the platform's own slop is
              // wider); past it the gesture is a drag from the first pixel.
              pressMoved = Math.hypot(e.locationX - pressOrigin.x, e.locationY - pressOrigin.y) > 4;
            }
            if (pressMoved) dragPoint(dx, dy);
          }}
          onResponderRelease={(e) => {
            const origin = pressOrigin;
            pressOrigin = null;
            if (origin !== null && !pressMoved) {
              tapPoint(e.locationX - DIAL_METRICS.size / 2, e.locationY - DIAL_METRICS.size / 2);
              return;
            }
            if (pressMoved && pressPhase === "hour") afterHourPick();
            pressMoved = false;
          }}
          onResponderTerminate={() => {
            pressOrigin = null;
            pressMoved = false;
          }}
        />
        <If when={phase() === "hour"}>
          {dialLabels("hour", variant()).map((label) => renderLabel(label))}
        </If>
        <If when={phase() === "minute"}>
          {dialLabels("minute", variant()).map((label) => renderLabel(label))}
        </If>
      </View>
      <View style={{ height: m().bottomMargin }} />
      {props.supportingText != null ? (
        <View style={{ alignSelf: "stretch", marginTop: D.supportingText.topGap }}>
          <Text style={[typeStyle(D.supportingText.typeRole), { color: dim(c().supporting) }]}>
            {props.supportingText}
          </Text>
        </View>
      ) : null}
    </View>
  );
}

// ---------------------------------------------------------------------------
// The official mode-toggle glyphs (keyboard ⇄ clock)
// ---------------------------------------------------------------------------

/** The two official toggle icons (hub: "Icon buttons are used to switch
 * between the input selector, represented by a keyboard, and the dial
 * selector, represented by a clock"). Drawn here on the same 24×24 grid as
 * ./icon.tsx because that module's name union is another component's file
 * and this wave stays inside its own. */
function ToggleGlyph(props: { name: "keyboard" | "clock"; size?: number; color?: string }) {
  const size = () => props.size ?? 24;
  return (
    <Canvas
      style={{ width: size(), height: size() }}
      draw={(cx) => {
        const scale = size() / 24;
        cx.scale(scale, scale);
        const color = props.color ?? role(DD.clockDial.unselectedLabel);
        cx.strokeStyle = color;
        cx.fillStyle = color;
        cx.lineWidth = 2;
        cx.lineCap = "round";
        cx.lineJoin = "round";
        if (props.name === "keyboard") {
          cx.beginPath();
          cx.roundRect(2.5, 6, 19, 12, 2.5);
          cx.stroke();
          for (let row = 0; row < 2; row++) {
            for (let col = 0; col < 4; col++) {
              const x = 6 + col * 4;
              const y = 10 + row * 3.5;
              cx.beginPath();
              cx.moveTo(x, y);
              cx.lineTo(x + 1.4, y);
              cx.stroke();
            }
          }
          cx.beginPath();
          cx.moveTo(8.5, 15.4);
          cx.lineTo(15.5, 15.4);
          cx.stroke();
          return;
        }
        cx.beginPath();
        cx.arc(12, 12, 8.5, 0, Math.PI * 2);
        cx.stroke();
        cx.beginPath();
        cx.moveTo(12, 7.5);
        cx.lineTo(12, 12);
        cx.lineTo(15.5, 14);
        cx.stroke();
      }}
    />
  );
}

// ---------------------------------------------------------------------------
// SwitchableTimePicker (dial ⇄ input)
// ---------------------------------------------------------------------------

export interface SwitchableTimePickerProps
  extends Omit<TimePickerProps, "onChange" | "phase" | "onPhaseChange" | "supportingText"> {
  /** The committed time ("HH:MM"); `undefined` = none. */
  value?: string | undefined;
  /** Called with the next "HH:MM", or `undefined` when the input mode
   * clears both fields. */
  onChange?: (next: string | undefined) => void;
  /** The active mode, controlled. */
  mode?: "dial" | "input";
  /** Called when the toggle (or a controlled `mode` change) moves between
   * the dial and the input. */
  onModeChange?: (next: "dial" | "input") => void;
  /** Helper text under whichever mode renders. */
  supportingText?: string;
}

/** One picker, both official modes: the dial, the text input, and the
 * keyboard/clock IconButton that swaps them. The committed VALUE and the
 * dial PHASE survive the swap (see the file header's SWITCHABLE POLICY). */
export function SwitchableTimePicker(props: SwitchableTimePickerProps) {
  const mode = signal<"dial" | "input">("dial");
  const committed = signal<string | undefined>(normalizeTime(props.value));
  const phase = signal<TimePickerPhase>("hour");
  let lastEmitted = normalizeTime(props.value);

  effect(() => {
    const next = props.mode;
    if (next !== undefined && next !== mode()) mode.set(next);
  });
  effect(() => {
    const norm = normalizeTime(props.value);
    if (norm === lastEmitted) return;
    lastEmitted = norm;
    committed.set(norm);
  });

  const commit = (next: string | undefined) => {
    lastEmitted = next;
    committed.set(next);
    props.onChange?.(next);
  };
  const setMode = (next: "dial" | "input") => {
    if (mode() === next) return;
    mode.set(next);
    props.onModeChange?.(next);
  };

  const m = () =>
    timePickerMetrics({ kind: "dial", vibrant: props.vibrant, contained: props.contained, is24: (props.variant ?? 24) === 24 });
  const c = () => timePickerColors({ vibrant: props.vibrant });

  return (
    <View
      testID={props.testID}
      class={props.class}
      style={[
        {
          flexDirection: "column",
          alignItems: "stretch",
          padding: m().padding,
          backgroundColor: m().containerColor === null ? undefined : c().container,
          borderRadius: m().containerColor === null ? undefined : cornerRadius(m().containerShape, 0),
          ...(m().containerColor === null ? {} : elevationStyle(m().containerElevation)),
        },
        props.style,
      ]}
    >
      <View
        style={{
          flexDirection: "row",
          alignItems: "center",
          justifyContent: "space-between",
          columnGap: 8,
          marginBottom: 8,
        }}
      >
        <View style={{ flex: 1 }}>
          {props.label != null ? (
            <Text style={[typeStyle(DD.headline.typeRole), { color: c().headline }]}>{props.label}</Text>
          ) : null}
        </View>
        <IconButton
          variant="standard"
          disabled={props.disabled}
          icon={<ToggleGlyph name={mode() === "dial" ? "keyboard" : "clock"} size={20} />}
          accessibilityLabel={mode() === "dial" ? "Toggle input picker" : "Toggle dial picker"}
          onPress={() => setMode(mode() === "dial" ? "input" : "dial")}
          testID={props.testID ? `${props.testID}-toggle` : "timepicker-toggle"}
        />
      </View>
      <If when={mode() === "dial"}>
        <TimePicker
          value={committed()}
          onChange={(next) => commit(next)}
          variant={props.variant}
          phase={phase()}
          onPhaseChange={(next) => phase.set(next)}
          autoSwitchToMinute={props.autoSwitchToMinute}
          disabled={props.disabled}
          vibrant={props.vibrant}
          contained={false}
          accessibilityLabel={props.accessibilityLabel}
          supportingText={props.supportingText}
          testID={props.testID ? `${props.testID}-clock` : undefined}
        />
      </If>
      <If when={mode() === "input"}>
        <TimeInput
          value={committed()}
          onChange={(next) => commit(next)}
          variant={props.variant}
          disabled={props.disabled}
          vibrant={props.vibrant}
          accessibilityLabel={props.accessibilityLabel}
          supportingText={props.supportingText}
          steppers={false}
          testID={props.testID ? `${props.testID}-input` : undefined}
        />
      </If>
    </View>
  );
}

// ---------------------------------------------------------------------------
// TimeScroll (the Expressive scrolling hour/minute fields)
// ---------------------------------------------------------------------------

export interface TimeScrollProps {
  /** Selected time ("HH:MM"); `undefined` renders 00:00. */
  value?: string;
  onChange?: (next: string) => void;
  variant?: TimePickerVariant;
  disabled?: boolean;
  /** Default false: the uncontained form is androidx's toggle overload. */
  contained?: boolean;
  /** Shows the container fill/shadow (defaults to `contained`). */
  label?: string;
  supportingText?: string;
  accessibilityLabel?: string;
  testID?: string;
  class?: string;
  style?: any;
}

/** The MD3 Expressive scroll time picker: two wheel fields, hours and
 * minutes, in the vibrant style (androidx TimeScroll / ScrollField.kt). */
export function TimeScroll(props: TimeScrollProps) {
  const variant = (): TimePickerVariant => props.variant ?? 24;
  const is24 = () => variant() === 24;
  const groupLabel = () => props.accessibilityLabel ?? props.label ?? "Time";
  const hourValue = signal(0);
  const minuteValue = signal(0);
  const period = signal<AmPm>("AM");
  let lastEmitted: string | undefined = normalizeTime(props.value);

  const seed = (t: string | undefined) => {
    const p = parseTime(t ?? "00:00") ?? { hour: 0, minute: 0 };
    hourValue.set(p.hour);
    minuteValue.set(p.minute);
    period.set(p.hour < 12 ? "AM" : "PM");
  };
  effect(() => {
    const norm = normalizeTime(props.value);
    if (norm === lastEmitted) return;
    lastEmitted = norm;
    seed(norm);
  });
  seed(lastEmitted);

  const commit = (h: number, m: number) => {
    const next = formatTime(h, m);
    if (next === lastEmitted) return;
    lastEmitted = next;
    props.onChange?.(next);
  };
  const setHour = (h: number) => {
    const next = ((h % 24) + 24) % 24;
    hourValue.set(next);
    period.set(next < 12 ? "AM" : "PM");
    commit(next, minuteValue());
  };
  const setMinute = (m: number) => {
    const next = ((m % 60) + 60) % 60;
    minuteValue.set(next);
    commit(hourValue(), next);
  };

  const m = () =>
    timePickerMetrics({ kind: "scroll", vibrant: true, contained: props.contained, is24: is24() });
  const c = () => timePickerColors({ vibrant: true });
  const itemH = () => m().itemH;

  /** The item's text: 12h hours read 1..12 (androidx scrolls 12 items), the
   * 24h clock reads 0..23, minutes are zero-padded. */
  const hourItems = () => (is24() ? 24 : 12);
  const hourIndex = () => {
    const h = hourValue();
    return is24() ? h : h % 12 === 0 ? 11 : (h % 12) - 1;
  };
  const hourAt = (index: number) => (is24() ? index : index + 1);
  const hourFromIndex = (index: number) => {
    if (is24()) return index;
    return from12h(index + 1, period()) ?? hourValue();
  };

  /** The wheel gesture's state lives in the BODY, not in the render
   * closure: a value change re-evaluates the rows and re-invokes
   * renderWheel, and a closure-held origin would reset mid-drag (the dial's
   * pressOrigin rule). One wheel drags at a time, so one record serves
   * both. */
  const wheelDrag = { wheel: "", y: 0, index: 0, moved: false };

  /** One wheel: the rows around the current index, the centred one in the
   * selected color; a vertical drag moves the wheel by rows on release. */
  const renderWheel = (opts: {
    wheel: string;
    label: string;
    count: number;
    index: () => number;
    text: (index: number) => string;
    onPick: (index: number) => void;
    width: number;
    height: number;
  }) => {

    const rows = () => {
      const at = opts.index();
      const list: { index: number; offset: number }[] = [];
      for (let offset = -2; offset <= 2; offset++) {
        const raw = at + offset;
        if (raw < 0 || raw >= opts.count) continue;
        list.push({ index: raw, offset });
      }
      return list;
    };
    return (
      <View
        role="adjustable"
        disabled={props.disabled}
        accessibilityLabel={`${groupLabel()} — ${opts.label}`}
        accessibilityValue={{ text: opts.text(opts.index()) }}
        testID={props.testID ? `${props.testID}-${opts.wheel}` : opts.wheel}
        style={{
          width: opts.width,
          height: opts.height,
          borderRadius: cornerRadius(V.geometry.shape, 0),
          backgroundColor: c().scrollContainer,
          overflow: "hidden",
        }}
        panActivation={{ activeOffsetY: 4, failOffsetX: 40 }}
        onStartShouldSetResponder={() => !props.disabled}
        onResponderGrant={(e) => {
          wheelDrag.y = e.locationY;
          wheelDrag.index = opts.index();
          wheelDrag.wheel = opts.wheel;
          wheelDrag.moved = false;
        }}
        onResponderMove={(e) => {
          if (wheelDrag.wheel !== opts.wheel) return;
          const delta = wheelDrag.y - e.locationY;
          if (Math.abs(delta) < 4 && !wheelDrag.moved) return;
          wheelDrag.moved = true;
          const next = Math.min(
            opts.count - 1,
            Math.max(0, Math.round(wheelDrag.index + delta / itemH())),
          );
          if (next !== opts.index()) opts.onPick(next);
        }}
        onResponderRelease={() => {
          wheelDrag.moved = false;
          wheelDrag.wheel = "";
        }}
        onResponderTerminate={() => {
          wheelDrag.moved = false;
          wheelDrag.wheel = "";
        }}
      >
        {rows().map((row) => {
          const selected = () => row.index === opts.index();
          return (
            <View
              testID={props.testID ? `${props.testID}-${opts.wheel}-${row.index}` : `${opts.wheel}-${row.index}`}
              style={{
                position: "absolute",
                left: 0,
                right: 0,
                top: opts.height / 2 - itemH() / 2 + row.offset * itemH(),
                height: itemH(),
                alignItems: "center",
                justifyContent: "center",
              }}
            >
              <Text
                style={[
                  typeStyle(TS.labelTypeRole),
                  {
                    color: props.disabled
                      ? withAlpha(c().scrollContent, D.disabled.contentOpacity)
                      : selected()
                        ? c().scrollSelectedContent
                        : c().scrollContent,
                  },
                ]}
              >
                {opts.text(row.index)}
              </Text>
            </View>
          );
        })}
      </View>
    );
  };

  return (
    <View
      testID={props.testID}
      class={props.class}
      style={[
        {
          flexDirection: "column",
          alignItems: "center",
          padding: props.contained === true ? m().padding : 0,
          backgroundColor: props.contained === true ? c().container : undefined,
          borderRadius: props.contained === true ? cornerRadius(m().containerShape, 0) : undefined,
          ...(props.contained === true ? elevationStyle(m().containerElevation) : {}),
        },
        props.style,
      ]}
    >
      {props.label != null ? (
        <View style={{ alignSelf: "stretch", marginBottom: 8 }}>
          <Text style={[typeStyle(DD.headline.typeRole), { color: c().headline }]}>{props.label}</Text>
        </View>
      ) : null}
      <View style={{ flexDirection: "row", alignItems: "center" }}>
        {renderWheel({
          wheel: "hour",
          label: "hour",
          count: hourItems(),
          index: hourIndex,
          text: (index) => String(hourAt(index)),
          onPick: (index) => setHour(hourFromIndex(index)),
          width: m().fieldW,
          height: m().fieldH,
        })}
        <View style={{ width: m().sepW, alignItems: "center", justifyContent: "center" }}>
          <Text
            style={[
              typeStyle(DD.timeSelector.separator.typeRole),
              { textAlign: "center", color: c().inputSeparator },
            ]}
          >
            :
          </Text>
        </View>
        {renderWheel({
          wheel: "minute",
          label: "minute",
          count: 60,
          index: () => minuteValue(),
          text: (index) => String(index).padStart(2, "0"),
          onPick: setMinute,
          width: m().fieldW,
          height: m().fieldH,
        })}
        <If when={!is24()}>
          <PeriodSelector
            value={period}
            onSelect={(next) => {
              period.set(next);
              setHour(from12h(dialFaceHour(hourValue()), next) ?? hourValue());
            }}
            disabled={props.disabled}
            width={m().periodW}
            height={m().periodH}
            shape={m().periodShape}
            colors={{
              selectedContainer: c().periodSelectedContainer,
              unselectedContainer: c().periodUnselectedContainer,
              selectedLabel: c().periodSelectedLabel,
              unselectedLabel: c().periodUnselectedLabel,
              outline: c().periodOutline,
            }}
            labelTypeRole={DD.periodSelector.labelTypeRole}
            startGap={V.geometry.periodTogglePadding}
            testID={props.testID ? `${props.testID}-ampm` : "timepicker-ampm"}
          />
        </If>
      </View>
      {props.supportingText != null ? (
        <View style={{ alignSelf: "stretch", marginTop: D.supportingText.topGap }}>
          <Text style={[typeStyle(D.supportingText.typeRole), { color: c().supporting }]}>
            {props.supportingText}
          </Text>
        </View>
      ) : null}
    </View>
  );
}

// ---------------------------------------------------------------------------
// TimePickerDialog (modal draft + confirm)
// ---------------------------------------------------------------------------

export interface TimePickerDialogProps {
  /** Whether the dialog shows. */
  open: boolean;
  /** Called when the scrim is tapped or Escape pressed (closing is the
   * caller's job). */
  onDismiss?: () => void;
  /** The committed time (local 24-hour "HH:MM"); `undefined` = none. */
  value?: string;
  /** Called when `confirm` is pressed, with the draft (may be `undefined`
   * — confirming with nothing entered commits a clear). Confirm only runs
   * while the inner buffers are valid or valid-empty (see the DRAFT +
   * CONFIRM POLICY in this file's header). */
  onChange?: (next: string | undefined) => void;
  /** Clock for the inner picker: 24 (default) or 12. */
  variant?: TimePickerVariant;
  /** Which picker the card hosts: the text input (default — every existing
   * call site keeps its ids and behaviour) or the clock dial. */
  mode?: "input" | "dial";
  /** Stepper step for the inner TimeInput (see TimeInputProps). */
  minuteStep?: number;
  /** Dialog title (default "Select time"). */
  headline?: string;
  /** The commit action; its `onPress` runs after the draft is committed via
   * `onChange` (close the dialog there). Omit for a look-at-only dialog. */
  confirm?: { label: string; onPress: () => void };
  testID?: string;
  /** Extra classes for the card, merged after the component's own. */
  class?: string;
  /** Style passthrough for the card. */
  style?: any;
}

/** The card's enter: fades in while growing from 80% (the M3 dialog
 * scale-in — the same documented approximation as ./dialog's; neither
 * source tokenizes dialog motion). */
const CARD_ENTER: import("nsh").MotionSpec = {
  duration: ENTER_OVERLAY.duration,
  easing: ENTER_OVERLAY.easing,
  keyframes: { opacity: [0, 1], scale: [0.8, 1] },
};

/** The card's exit: the mirror image (the exit never returns to the enter
 * scale's 80%). */
const CARD_EXIT: import("nsh").MotionSpec = {
  duration: EXIT_OVERLAY.duration,
  easing: EXIT_OVERLAY.easing,
  keyframes: { opacity: [1, 0], scale: [1, 0.9] },
};

/** The legacy fixed card width, kept as the FLOOR: the 12h fields row
 * (96+24+96+12+52 = 280dp of content) plus the card's 48dp padding is
 * exactly 328 — the official container width is dynamic above it
 * (tokens/time-picker.json legacyDelta.dialogWidth). */
const CARD_MIN_WIDTH = 328;

/** Modal time picker (input-mode; no clock dial): the md.comp.dialog
 * wrapper (surface-container-high card at M3 Level 3, extra-large corners,
 * 24dp padding — tokens/time-picker.json container, realized here; scrim =
 * the androidx 32% per tokens/dialog.json) holding the headline, the draft
 * in both clocks, a TimeInput bound to the draft, quick-pick chips (Now /
 * 09:00 / 12:00 / 18:00) and the confirm action. Draft semantics match
 * DatePickerDialog: edits touch only the draft; the draft seeds from
 * `value` at each open (the overlay mounts fresh per open — a garbage
 * `value` seeds no draft); confirm commits it — an `undefined` draft
 * commits a clear. Confirm is gated by the inner TimeInput's
 * visible-buffer validity: invalid buffers (garbage or a half-filled pair)
 * disable it and are refused in the commit path too, so a confirm can
 * never commit text other than what the user sees (see the VISIBLE-BUFFER
 * VALIDITY and DRAFT + CONFIRM POLICY headers). */
export function TimePickerDialog(props: TimePickerDialogProps) {
  // The overlay mounts when opened and STAYS mounted until its surface's
  // exit animation finishes (the overlay reports back via `onExited`):
  // the unmount decision lives with the motions, so a close always
  // animates out (the dialog.tsx machinery).
  const mounted = signal(false);
  effect(() => {
    if (props.open) mounted.set(true);
  });

  // Escape closes while open — the same path as the scrim tap. The binding
  // is scoped to `open` (effect + cleanup unbind on close and on unmount)
  // and uses when:"always": the default would drop Escape while a form
  // field in the dialog holds the keyboard focus (see ./dialog's header).
  effect(() => {
    if (!props.open) return;
    const unbind = keymap.bind(
      "escape",
      () => {
        Keyboard.dismiss();
        props.onDismiss?.();
      },
      { when: "always" },
    );
    cleanup(unbind);
  });

  return (
    <If when={mounted()}>
      <TimePickerDialogOverlay {...props} onExited={() => mounted.set(false)} />
    </If>
  );
}

/** Props of the mounted dialog surface: the dialog's own plus the unmount
 * report. `{...props}` keeps every prop a getter, so the surface follows
 * `open` reactively (jsx-and-components.md §Spreading props). */
type TimePickerDialogOverlayProps = TimePickerDialogProps & { onExited: () => void };

/** The dialog surface: scrim + card, each with its own motion. Mounted
 * fresh per open (TimePickerDialog's `<If>` re-creates it), so the enter
 * motions replay on every opening AND the draft seeds from the current
 * `value` at mount — the DRAFT + CONFIRM POLICY's re-seed-on-open. */
function TimePickerDialogOverlay(props: TimePickerDialogOverlayProps) {
  // The scrim: one opacity spring on the default-effects token (see
  // createSpringFade; NOT the enter/exit screen pairings, which snap an
  // opacity).
  const scrim = createSpringFade("defaultEffects");
  const card = createMotion({ enter: CARD_ENTER });

  // The draft + its validity are the overlay's own state: a fresh mount
  // per open seeds both (draft from `value` — read ONCE here, at mount,
  // i.e. at open time; validity always starts true).
  const draft = signal<string | undefined>(normalizeTime(props.value));
  const draftValid = signal(true);

  // Exit bookkeeping (the dialog.tsx pattern): `exiting` marks an exit in
  // flight (a re-open then replays the entrances, interrupting it); `seq`
  // invalidates stale exits — only the LATEST exit may report the unmount.
  let exiting = false;
  const seq = { n: 0 };
  effect(() => {
    if (props.open) {
      seq.n++;
      scrim.fadeIn(); // re-targets an in-flight exit smoothly (one spring)
      if (exiting) {
        exiting = false;
        void card.play(CARD_ENTER);
      }
      return;
    }
    exiting = true;
    const s = seq.n;
    void (async () => {
      await Promise.all([
        scrim.fadeOut(),
        card.play(CARD_EXIT),
      ]);
      // Only the latest exit unmounts, and only while still closed.
      if (s === seq.n && !props.open) props.onExited();
    })();
  });

  const draftText = () => {
    const d = draft();
    return d === undefined ? "No time selected" : `${d} · ${format12h(d) ?? d}`;
  };

  const commit = () => {
    // Guard under the disabled button (the DatePickerDialog pattern): a
    // pair that went invalid between renders can never commit text the
    // user isn't seeing.
    if (!draftValid()) return;
    Keyboard.dismiss();
    props.onChange?.(draft());
    props.confirm?.onPress();
  };

  const dismiss = () => {
    Keyboard.dismiss();
    props.onDismiss?.();
  };

  // Quick picks: unambiguous 24h labels regardless of the dialog's clock
  // (the draft line renders the current clock's form). LEGACY ADDITIONS —
  // no official rows (tokens/time-picker.json behavior.quickPicks).
  const quickPicks: { label: string; time: string | undefined; id: string }[] = [
    { label: "Now", time: undefined, id: "now" }, // resolved at press time
    { label: "09:00", time: "09:00", id: "0900" },
    { label: "12:00", time: "12:00", id: "1200" },
    { label: "18:00", time: "18:00", id: "1800" },
  ];

  return (
    <View
      /* M3 scrim: black @ 32% opacity — androidx ScrimTokens.ContainerOpacity
         = 0.32f (the dialog.json scrim ruling; the time set has no scrim rows). */
      testID={props.testID ? `${props.testID}-scrim` : undefined}
      accessibilityLabel={props.headline ?? "Select time"}
      role="alert"
      style={{
        position: "absolute",
        left: 0,
        top: 0,
        right: 0,
        bottom: 0,
        zIndex: 50,
        justifyContent: "center",
        backgroundColor: withAlpha(role("scrim"), 0.32),
      }}
      onPress={dismiss}
    >
      <View
        testID={props.testID}
        onPress={() => {}}
        focusable={false}
        class={props.class}
        style={[
          {
            alignSelf: "center",
            minWidth: CARD_MIN_WIDTH,
            flexDirection: "column",
            rowGap: 16,
            paddingTop: D.container.padding,
            paddingLeft: D.container.padding,
            paddingRight: D.container.padding,
            paddingBottom: D.container.padding,
            borderRadius: cornerRadius(D.container.shape, CARD_MIN_WIDTH),
            backgroundColor: role(D.container.color),
            ...elevationStyle(D.container.elevation),
          },
          card.style,
          props.style,
        ]}
      >
        <View testID={props.testID ? `${props.testID}-headline` : undefined}>
          <Text style={[typeStyle(D.dialog.title.typeRole), { color: role(D.dialog.title.color) }]}>
            {props.headline ?? "Select time"}
          </Text>
        </View>
        <View testID={props.testID ? `${props.testID}-draft` : undefined}>
          <Text
            style={[typeStyle(DLG.supportingText.typeRole), { color: role(DLG.supportingText.color) }]}
          >
            {draftText()}
          </Text>
        </View>
        <If when={props.mode === "dial"}>
          {/* The dial can only express a complete time, so there is nothing
           * to invalidate: confirm stays enabled (draftValid starts true and
                   * only the input mode ever flips it). The dial mounts as
           * `<testID>-clock` so its number ids (`<testID>-clock-dial-hour-7`)
           * never collide with the card's own testID. */}
          <TimePicker
            value={draft()}
            onChange={(next) => draft.set(next)}
            variant={props.variant}
            testID={props.testID ? `${props.testID}-clock` : undefined}
          />
        </If>
        <If when={props.mode !== "dial"}>
          <TimeInput
            value={draft()}
            onChange={(next) => draft.set(next)}
            onValidityChange={(valid) => draftValid.set(valid)}
            variant={props.variant}
            minuteStep={props.minuteStep}
            testID={props.testID ? `${props.testID}-input` : undefined}
          />
        </If>
        <View style={{ flexDirection: "row", flexWrap: "wrap", columnGap: 8, rowGap: 8 }}>
          {quickPicks.map((pick) => (
            <Chip
              variant="suggestion"
              label={pick.label}
              onPress={() => draft.set(pick.time ?? nowTime())}
              testID={props.testID ? `${props.testID}-${pick.id}` : undefined}
            />
          ))}
        </View>
        {props.confirm != null ? (
          <View style={{ flexDirection: "row", justifyContent: "flex-end", columnGap: D.dialog.actionsGap }}>
            <Button
              variant="text"
              size="sm"
              label={props.confirm.label}
              disabled={!draftValid()}
              onPress={commit}
              testID={props.testID ? `${props.testID}-confirm` : undefined}
            />
          </View>
        ) : null}
      </View>
    </View>
  );
}
