/**
 * MD3 time pickers: `TimePicker` (the dial), `TimeInput` (the text-entry mode),
 * `SwitchableTimePicker` (both modes with the keyboard/clock toggle),
 * `TimeScroll` (the Expressive scrolling fields) and `TimePickerDialog` (a modal
 * draft + confirm around either mode).
 *
 * References:
 * - .agents/skills/material-design/references/components/time-pickers/
 *   {specs,guidelines,accessibility}.md
 * - .agents/skills/material-3/references/androidx-material3/
 *   {TimePicker,TimePickerDialog,ScrollField}.kt
 * - .agents/skills/material-3/references/androidx-material3/tokens/
 *   {TimePicker,TimeInput}Tokens.kt
 *
 * ## HONESTY — what is implemented (read before use)
 *
 * `TimePicker` — the dial: a 256dp clock face drawn on `Canvas` (face,
 * the 60-mark minute rim, the selector track + centre dot) with the 12
 * clock numbers as real 48×48 pressable views on top of the face (the
 * hub's Targets rule, and the reason every number is individually
 * addressable/testable). The 48dp handle is a view above those numbers,
 * so the other ring's glyphs cannot show through the circle. Two phases
 * (hour, minute), 12 outer numbers plus
 * the second ring of 12 on the 24-hour clock, tap-to-select (quantized to
 * the hour / 5-minute marks) AND drag-to-select (nearest hour / nearest
 * minute), the androidx automatic hour→minute advance, the display row
 * (hour + minute time selectors, the 12h AM/PM column), the disabled
 * state, `vibrant` (Expressive colors + metrics) and `contained={false}`
 * (the container-less form).
 *
 * UNIMPLEMENTED(variant): second granularity — accessibility.md §Use cases:
 * "Select or enter hours/minutes, and in some cases, seconds/milliseconds".
 * NARROWED / UNVERIFIED — a HUB-vs-PINNED information gap, NOT a fixed row
 * and NOT a verified exclusion. No pinned source defines the scope for THIS
 * component: the anatomy enumeration (guidelines.md:57 "17 elements of a
 * dial time picker", :79 "13 elements of an input time picker") has no
 * seconds element; §Input selector (:111) says "Hours and minutes should
 * have separate inputs" and describes only the AM/PM selector; both spec
 * token sets (`md.comp.time-picker`, `md.comp.time-input`) publish no
 * seconds rows (the only "second" in specs.md is `md.sys.color.secondary`);
 * the a11y labeling tables name Hour/Minute/AM-PM/toggles/Cancel/OK only
 * (accessibility.md:71-86); the pinned TimePicker.kt/TimeInputTokens have no
 * seconds path (rg: no matches); and guidelines.md:31 says time pickers are
 * "not ideal for nuanced or granular time selection, such as milliseconds
 * for a stopwatch application". Whether "in some cases" requires this
 * component to model seconds is therefore UNVERIFIED — do not add a
 * `seconds` prop, dial phase or token rows on a guess. The time math stays
 * HH:MM. (Re-open if a pinned seconds row/anatomy row appears.)
 *
 * The HORIZONTAL (landscape) layout is implemented by `TimePicker.layout`
 * ("auto" by default: the guidelines' §Landscape orientation rule, width >
 * height → side-by-side; the 12h period selector uses the published 216×38
 * horizontal rows, and the dial keeps its 256dp face — no density).
 * `TimePickerDialog` owns the constrained-viewport fallback: when the window
 * cannot fit the dial chrome (the derived thresholds above the dialog), it
 * renders the input picker instead of clipping/scrolling the dial
 * (guidelines.md §Adaptive design / §Density: "use an input picker"). The
 * docs publish no number; the threshold derivation is documented at the
 * constants.
 *
 * The dial display fields are REAL text fields with inline entry
 * (guidelines.md §Behavior: "Type in a specific value in the hour and
 * minute fields" / "Select the hour or minute field from the text input and
 * adjust the clock dial to simultaneously change the corresponding time
 * field above"): focusing a field selects its phase, legal typing moves the
 * dial live, and return/blur commits/normalizes (out-of-range/partial
 * buffers revert — the androidx TimeInputTransformation rule). The
 * display-large look comes from the time-selector token rows.
 *
 * Not claimed / no M3 row: the official display-mode / layout-type /
 * selection-mode enum types, `VibrantTimePickerDialog` (the vibrant styles
 * are per-component; the dialog card keeps ../dialog/tokens.ts), and the
 * en-US-only AM/PM labels. Keyboard: the fields are real inputs (Tab
 * reachable); the hour field's return key moves focus to the minute field
 * (androidx ImeAction.Next), whose return key blurs.
 *
 * ## DIAL ANATOMY — the decisions this wave made
 *
 * GEOMETRY. The face is the official 256dp circle in surface-container-
 * highest with the selector's 48dp primary handle, 8dp centre dot and 2dp
 * track (all hub rows). The three numbers the hub does NOT publish come
 * from androidx: the labels ride 101dp (outer) and 69dp (inner) rings, and
 * a touch whose distance from the centre is ≥ 74dp (androidx MaxDistance)
 * belongs to the inner ring.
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
 * arrangement, so this port follows androidx (the divergence is recorded
 * upstream). Hour 0 highlights the outer "12" (the slot its handle
 * occupies) where androidx's own label comparison loses it.
 *
 * AM/PM COLUMN. There is NO AM/PM column inside the dial face, and there
 * is none in androidx either: the dial carries no period marks; its
 * 12-hour layout puts a VERTICAL period toggle (52×80, the dial set's own
 * row — not the input's 52×72) beside the display fields
 * (VerticalClockDisplay → VerticalPeriodToggle, TimePicker.kt:2444-2490).
 * This port renders exactly that: the toggle is a sibling of the hour and
 * minute display fields, same role="radio" halves, same tertiary-container
 * selected row and the vibrant primary-container one.
 *
 * PHASES. Hour and minute are androidx's TimePickerSelectionMode: the
 * active phase is the display field wearing the time-selector.selected
 * rows, pressing the other field switches, and an HOUR selection advances
 * to the minute phase when `autoSwitchToMinute` (default true) — androidx
 * does the same on tap (after its 100 ms delay) and at the end of a drag.
 * Tap and drag quantize differently, again androidx's own behaviour: a tap
 * snaps to the hour / 5-minute marks, a drag to the nearest hour / nearest
 * minute. `valueFromPoint` /
 * `pointForValue` are exported pure functions and pinned independently by
 * tests/components/time-picker/, so the angle mapping is verifiable without
 * a rendered dial.
 *
 * The minutes rim (60 marks, every 5th enlarged) is a RENDERER DECISION:
 * neither source publishes tick rows, but the hub's "always mimic a round
 * watch face" rule plus the wave-7 brief ("minute ticks every 5") fix the
 * anatomy.
 *
 * a11y: every number is a role="button" labeled "Hour <n> of <12|24>" /
 * "Minute <n> of 60" (hub accessibility.md dial-selector row: "{Value}
 * Hours or minutes of {Total}", role Button); the face is a named
 * role="group" whose label is the live selection — a label on a bare
 * wrapper would make it ONE element on iOS and hide the numbers, while
 * `group` is one of nsh's container roles. The 12h period pair is a named
 * "AM or PM" group of role="radio" halves with checked state (hub: "Radio
 * button (in list)"). Targets are the hub's 48×48dp.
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
 * consequence of two independent modes. The toggle is an IconButton in the
 * card's lower left (guidelines.md) with the official glyph pair
 * (keyboard ⇄ clock) drawn locally (../../foundation/icon.tsx
 * does not carry them and this wave must not edit other components).
 *
 * ## SCROLL POLICY (TimeScroll)
 *
 * TimeScroll now COMPOSES the generic ./scroll-field `ScrollField` — one
 * wheel implementation for the whole library. The field keeps the androidx
 * ScrollField geometry (100dp wide, 120dp tall — 136dp uncontained —, 52dp
 * rows — 60dp uncontained), the vibrant time-picker colors/typescale, and
 * the same testIDs/`onChange` contract; the generic wheel adds endless
 * wrapping (androidx's infinite pager) and tap-to-select. A vertical drag
 * moves by distance / row height; the release leaves the nearest row
 * selected. No fling inertia (androidx gets that from the native scroll
 * view).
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
 * enabled. Every close path — the visible Cancel, the scrim, Escape/back,
 * confirm — dismisses the keyboard first. The dialog rides
 * foundation/modal-surface (nsh's one native modal layer): Escape/back
 * arrive as `onDismissAttempt('cancel')`, the family's scrim press as
 * `onDismissAttempt('backdrop')`, and the family keeps ONE
 * focus-independent Escape keymap (`when: "always"`) because a focused form
 * field swallows the native Escape keydown before the modal's cancel (the
 * audited dialog.tsx rule). On open the first interactive field gets the
 * screen-reader AND keyboard focus (the audited Dialog ruling "focus should
 * automatically land on the first interactive element"); no field carries
 * `autoFocus`, so nothing steals it. The card stays a named role="group"
 * (nsh has no dialog/alertdialog role). iOS VoiceOver containment remains a
 * framework gap (no `accessibilityViewIsModal`; `OverFullScreen` keeps the
 * presenting view in the hierarchy) — documented, not faked.
 *
 * a11y: the inputs carry the hub's "Hour"/"Minute" names (an explicit
 * `accessibilityLabel` may prefix them; the visible headline does not) and
 * report through the inputs' own semantics (hub accessibility.md
 * input-selector table: text inputs); each AM/PM pair is a named "AM or PM"
 * role="group" of role="radio" halves reporting `accessibilityState.checked`
 * (hub: "Radio button (in list)"). The dialog card is a named role="group"
 * and the scrim is a hidden backdrop (the audited dialog.tsx pattern — a
 * labelled pressable scrim would hide the card on iOS). The dial's semantics
 * are in DIAL ANATOMY above.
 */

import type { CanvasRenderingContext2D, InputRef, TextStyle } from 'nsh'
import type { TimingPairing } from '../../foundation/motion'
import type { AmPm } from '../../foundation/time'
import type { StaticColor } from '../../foundation/token/component-tokens'

import type { CornerToken } from '../../foundation/token/keys'
import type { DialogTokenContract } from '../dialog/tokens'
import type { DialLabel, TimePickerPhase, TimePickerVariant } from './geometry'
import type { TimeInputTokenContract, TimePickerTokenContract } from './tokens'
import { Canvas, cleanup, createMotion, effect, Keyboard, keymap, platform, setAccessibilityFocus, signal, Text, View, windowSize } from 'nsh'
import { Input } from 'nsh/base'
import { Icon } from '../../foundation/icon'
import { ModalSurface } from '../../foundation/modal-surface'
import { createSpringFade, enterOverlayFrom, exitOverlayFrom, specFromCurrent } from '../../foundation/motion'
import { createRipple } from '../../foundation/ripple'
import { blend, hitSlopForTarget, withAlpha } from '../../foundation/style'
import { clampStepMinutes, format12h, formatTime, from12h, normalizeTime, nowTime, parseTime, stepTime, to12h } from '../../foundation/time'
import { useCompTokens } from '../../foundation/token/component-tokens'
import { useMaterialTheme } from '../../foundation/token/material-theme'
import { cornerRadiusFrom, stateLayerOpacityFrom } from '../../foundation/token/read'
import { Button, IconButton } from '../button'
import { Chip } from '../chip'
import { DIALOG_TOKEN_NAME, DIALOG_TOKENS } from '../dialog/tokens'

import { ScrollField } from '../scroll-field'
// Geometry, metrics and colors live in ./geometry (pure — pinned headlessly);
// re-exported so the family keeps one public surface.
import {
  CARD_PADDING,
  CONTROL_TARGET,
  DEG,
  DIAL_METRICS,
  dialFaceHour,
  dialHourFromSector,
  dialLabels,
  dialLabelSelected,
  DIALOG_ACTIONS_GAP,
  dialPoint,
  dialRingFromPoint,
  dialValueFromPoint,
  DISABLED_CONTENT_OPACITY,
  DISABLED_OUTLINE_OPACITY,
  HORIZONTAL_PERIOD_GAP,
  PERIOD_GAP,
  SCROLL_LABEL_TYPE_ROLE,
  SUPPORTING_TEXT_TOP_GAP,
  timePickerColors,
  timePickerMetrics,
} from './geometry'
import {
  TIME_INPUT_TOKEN_NAME,
  TIME_INPUT_TOKENS,
  TIME_PICKER_TOKEN_NAME,
  TIME_PICKER_TOKENS,
  timeInputFocusIndicator,

} from './tokens'

// Public time-math surface, re-exported so the barrel keeps exposing these
// through ./time-picker. Implementations live in ./time (internal module —
// see its header), the time twin of ./calendar feeding ./date-picker.
export { format12h, formatTime, isValidTime, normalizeTime, parseTime } from '../../foundation/time'

export type { AmPm } from '../../foundation/time'
// Public surface of the split-out module (data views stay internal).
export { DIAL_METRICS, dialBearing, dialFaceHour, dialHourFromSector, dialHourLabel, dialLabels, dialLabelSelected, dialPoint, dialRadiusForValue, dialRingForHour, dialRingFromPoint, dialValueFromPoint, timePickerColors, timePickerMetrics } from './geometry'

export type { DialLabel, DialRing, PickerMetrics, TimePickerColorSet, TimePickerPhase, TimePickerVariant } from './geometry'
export * from './tokens'

/**
 * Android gets its pressed feedback from the native ripple (see
 * ../button/index.tsx's header); other platforms render the ported ink.
 */
const IS_ANDROID = platform.os === 'android'

// ---------------------------------------------------------------------------
// TimeInput (text-input mode)
// ---------------------------------------------------------------------------

export interface TimeInputProps {
  /** Selected time as a local 24-hour "HH:MM" string; `undefined` = none. */
  value?: string
  /**
   * Called with the next normalized "HH:MM" whenever both fields are
   * valid, or with `undefined` when either field is cleared. Never called
   * with garbage — invalid buffers stay local until blur normalizes them.
   */
  onChange?: (next: string | undefined) => void
  /**
   * Called whenever the visible buffers' validity flips (never for the
   * initial state — seeded buffers are always valid or valid-empty). Valid
   * = both fields parse on the current clock, or both are empty
   * (valid-empty, the legitimate clear); a half-filled pair or a garbage /
   * out-of-face field is invalid. minuteStep-independent — the steppers
   * only ever make legal moves. TimePickerDialog binds this to its confirm
   * button (see the VISIBLE-BUFFER VALIDITY and DRAFT + CONFIRM POLICY
   * headers).
   */
  onValidityChange?: (valid: boolean) => void
  /** Clock: 24 (default, hh 00–23) or 12 (hh 1–12 + an AM/PM segment). */
  variant?: TimePickerVariant
  /**
   * The Expressive (vibrant) style: androidx's vibrant colors + metrics —
   * 120dp fields with the primary label, the 16dp separator and the
   * 56×120 period column.
   */
  vibrant?: boolean
  /**
   * Minutes each +/- stepper press moves by (default 1; 5 is a useful
   * coarse step). Steppers only — typed/quick-picked times need not align.
   * Clamped through `clampStepMinutes`: NaN/±Infinity → 1, otherwise
   * rounded and clamped into 1..60.
   */
  minuteStep?: number
  /** Shows the +/- minute steppers (default true). */
  steppers?: boolean
  /** Blocks edits, the segment and the steppers; dims everything. */
  disabled?: boolean
  /**
   * Optional small caption above the fields (the token set's headline row,
   * label-medium). No visible label by default (the M3 time input has none).
   * It does NOT name the inputs: the hub's input-selector table names them
   * "Hour"/"Minute".
   */
  label?: string
  /**
   * Optional a11y prefix for both inputs and the steppers (the caller's
   * context, e.g. "Appointment — hour"). Omitted, the inputs read the hub's
   * "Hour"/"Minute".
   */
  accessibilityLabel?: string
  /**
   * The hour field's native ref — a host's initial-focus channel (the
   * audited dialog's "focus lands on the first interactive element").
   * Reported when the field mounts.
   */
  initialFocusRef?: (node: InputRef) => void
  /**
   * Caller-driven error state: error outlines on the fields + error
   * supporting text (no token row — a recorded legacy keep; loses to
   * nothing, same precedence as TextField).
   */
  error?: boolean
  /**
   * Helper text below the fields (error-colored while invalid or in
   * `error`; replaced by a range hint while the visible pair is invalid —
   * a garbage field or a half-filled one).
   */
  supportingText?: string
  testID?: string
  /** Extra classes for the root, merged after the component's own. */
  class?: string
  /** Style passthrough for the root. */
  style?: any
}

/**
 * Select the whole field on focus. A click places the caret on mouseup,
 * after `onFocus`, which lands it between the two digits; the timeout
 * runs after that placement.
 */
function selectFieldContents(node: InputRef | null, length: number) {
  if (node == null || length <= 0)
    return
  node.setSelection(0, length)
  setTimeout(() => node.setSelection(0, length), 0)
}

/**
 * The MD3 time input: the official filled hh/mm field pair with its ":"
 * separator (96×72, corner small, display-medium digits), the 12h clock's
 * vertical AM/PM selector and the legacy +/- minute steppers.
 */
export function TimeInput(props: TimeInputProps) {
  const md = useMaterialTheme()
  const tokens = useCompTokens<TimeInputTokenContract>(TIME_INPUT_TOKEN_NAME, TIME_INPUT_TOKENS)
  const pickerTokens = useCompTokens<TimePickerTokenContract>(
    TIME_PICKER_TOKEN_NAME,
    TIME_PICKER_TOKENS,
  )
  const is12 = () => (props.variant ?? 24) === 12
  // The stepper step is a UI knob, not a trusted number: the documented
  // input policy (the clampWavy style in ./progress) takes NaN/±Infinity
  // to 1 and clamps everything else to 1..60 — `Math.max(1, NaN)` is NaN
  // and `stepTime("00:00", Infinity)` formats "NaN:NaN".
  const step = () => clampStepMinutes(props.minuteStep)
  const groupLabel = () => props.accessibilityLabel ?? props.label ?? 'Time'

  // Per-field text buffers (free while typing, normalized on blur) plus the
  // 12h half-day. `lastEmitted` mirrors what we last reported via onChange,
  // so the seed effect can tell "parent echoed our commit" (buffers left
  // alone mid-typing) from "external value change" (buffers re-seeded).
  const hhText = signal('')
  const mmText = signal('')
  const ampm = signal<AmPm>('AM')
  const hourFocused = signal(false)
  const mmFocused = signal(false)
  let lastEmitted: string | undefined = normalizeTime(props.value)
  let lastVariant: TimePickerVariant | undefined = props.variant
  let mmNode: InputRef | null = null // return-key focus chain: hh → mm

  /**
   * Fill the buffers from a normalized (or `undefined`) value, converting
   * the hour to the current clock face.
   */
  const seedFrom = (t: string | undefined) => {
    if (t === undefined) {
      hhText.set('')
      mmText.set('')
      return
    }
    const p = parseTime(t)
    if (p === null)
      return // unreachable: t is normalized
    if (is12()) {
      const v = to12h(p.hour)
      // Same two-digit hour the dial display prints ("09", not "9").
      hhText.set(String(v.hour12).padStart(2, '0'))
      ampm.set(v.ampm)
    }
    else {
      hhText.set(String(p.hour).padStart(2, '0'))
    }
    mmText.set(String(p.minute).padStart(2, '0'))
  }

  // Seed at setup and re-seed on external changes: when the parent merely
  // echoes our own commit back (`norm === lastEmitted`) the buffers survive
  // mid-typing; a `value` change from outside, or a 24↔12 `variant` flip,
  // re-seeds them (reactive reads inside the effect track both props).
  effect(() => {
    const norm = normalizeTime(props.value)
    const variant = props.variant
    if (norm === lastEmitted && variant === lastVariant)
      return
    lastVariant = variant
    lastEmitted = norm
    seedFrom(norm)
  })
  seedFrom(lastEmitted)

  // Field parsers: digits-only buffers → the field's clock number, or null
  // when empty / out of the current face's range.
  const hourField = (text: string): number | null => {
    if (text === '')
      return null
    const n = Number(text)
    if (!Number.isInteger(n))
      return null
    if (is12()) {
      return n >= 1 && n <= 12
        ? n
        : null
    }
    return n >= 0 && n <= 23
      ? n
      : null
  }
  const minuteField = (text: string): number | null => {
    if (text === '')
      return null
    const n = Number(text)
    return Number.isInteger(n) && n >= 0 && n <= 59
      ? n
      : null
  }

  // Visible-buffer validity (the VISIBLE-BUFFER VALIDITY header): complete
  // (both fields parse on this clock) or valid-empty (both cleared — the
  // legitimate clear); a half-filled pair or a garbage field is invalid.
  // minuteStep-independent — the steppers only make legal moves.
  const buffersValid = () =>
    (hourField(hhText()) !== null && minuteField(mmText()) !== null)
    || (hhText() === '' && mmText() === '')

  // Report validity FLIPS only: `lastValidity` starts true (seeded buffers
  // always are, valid or valid-empty), so parents binding confirm gating
  // get no initial call — just every flip, from buffer edits, blur
  // normalizations and variant re-seeds alike.
  let lastValidity = true
  effect(() => {
    const valid = buffersValid()
    if (valid !== lastValidity) {
      lastValidity = valid
      props.onValidityChange?.(valid)
    }
  })

  // The supporting-text slot's invalid state: garbage OR a half-filled pair
  // (both explain a gated confirm).
  const invalid = () => !buffersValid()

  /**
   * Re-derive the value from the buffers and report it: both valid →
   * "HH:MM"; either empty → `undefined` (a clear, only when the value
   * actually changes); garbage → no report (the error state shows).
   */
  const commit = () => {
    const h = hourField(hhText())
    const m = minuteField(mmText())
    if (h === null || m === null) {
      if ((hhText() === '' || mmText() === '') && lastEmitted !== undefined) {
        lastEmitted = undefined
        props.onChange?.(undefined)
      }
      return
    }
    const h24 = is12()
      ? from12h(h, ampm())
      : h
    if (h24 === null)
      return // unreachable: h is 1..12 on the 12h face
    const next = formatTime(h24, m)
    if (next === lastEmitted)
      return
    lastEmitted = next
    props.onChange?.(next)
  }

  /**
   * Digits only, two at most (pastes included; belt and braces with the
   * inputs' own `maxLength`).
   */
  const digits = (raw: string) => raw.replace(/\D+/g, '').slice(0, 2)

  // Blur = normalize: clamp a non-empty buffer into the field's range and
  // zero-pad both fields (the dial display is two digits on either clock)
  // — then commit.
  const blurHour = () => {
    hourFocused.set(false)
    const raw = hhText()
    if (raw === '')
      return
    let n = Number(raw)
    if (is12()) {
      n = n < 1 || n > 12
        ? 12
        : n // a typed "0" on the 12h face means 12
    }
    else {
      n = Math.min(23, Math.max(0, n))
    }
    hhText.set(String(n).padStart(2, '0'))
    commit()
  }
  const blurMinute = () => {
    mmFocused.set(false)
    const raw = mmText()
    if (raw === '')
      return
    const n = Math.min(59, Math.max(0, Number(raw)))
    mmText.set(String(n).padStart(2, '0'))
    commit()
  }

  /**
   * +/- one step, wrapping across midnight; seeds from midnight when the
   * field has no value yet.
   */
  const stepBy = (deltaSteps: number) => {
    const next = stepTime(lastEmitted ?? '00:00', deltaSteps * step())
    if (next === undefined)
      return // unreachable: base is normalized
    lastEmitted = next
    seedFrom(next)
    props.onChange?.(next)
  }

  // accessibility.md's input-selector table names the two fields "Hour" and
  // "Minute"; an explicit accessibilityLabel may prefix them (the caller's
  // context), but the visible headline (`label`) does not — the hub's field
  // name stays the name.
  const hourA11y = () => props.accessibilityLabel
    ? `${props.accessibilityLabel} — hour`
    : 'Hour'
  const mmA11y = () => props.accessibilityLabel
    ? `${props.accessibilityLabel} — minute`
    : 'Minute'

  // ── Renderer (L4): the official filled field, separator, selector ──────

  // Every geometry/color read below is an ACCESSOR: the body runs once at
  // mount, so `vibrant` (and the theme) must be read where it is used.
  const pm = () =>
    timePickerMetrics(
      { picker: pickerTokens, input: tokens },
      {
        kind: 'input',
        vibrant: props.vibrant,
        is24: !is12(),
      },
    )
  const pcs = () =>
    timePickerColors({ picker: pickerTokens, input: tokens }, { vibrant: props.vibrant })
  const fieldRadius = () => cornerRadiusFrom(md, pm().shape, pm().fieldH)
  const periodRadius = () => cornerRadiusFrom(md, pm().periodShape, pm().periodH)
  const periodHalfHeight = () => pm().periodH / 2

  /**
   * A field box's state colors (all called inside JSX expressions —
   * reactive to theme, focus and props). Disabled keeps the fills and dims
   * the content; the caller `error` prop
   * outlines both fields in the error color (legacy keep).
   */
  const fieldFill = (focused: boolean) =>
    focused && !props.disabled
      ? pcs().inputFieldFocusContainer
      : props.error
        ? pcs().inputFieldErrorContainer
        : pcs().inputFieldContainer
  const fieldLabelColor = (focused: boolean) =>
    props.disabled
      ? withAlpha(pcs().inputFieldLabel, DISABLED_CONTENT_OPACITY)
      : focused
        ? pcs().inputFieldFocusLabel
        : pcs().inputFieldLabel
  const fieldOutlineColor = (focused: boolean) =>
    props.error
      ? pcs().inputFieldErrorOutline
      : focused && !props.disabled
        ? pcs().inputFieldFocusOutline
        : 'transparent'

  /**
   * One filled field box (hour or minute): the 96×72 container with its
   * always-rendered 2dp outline and the real <Input> centered inside —
   * a helper called in JSX (no component semantics, body runs once).
   */
  const renderField = (opts: {
    text: () => string
    onDigit: (raw: string) => void
    focused: () => boolean
    onFocusChange: (next: boolean) => void
    blur: () => void
    submit?: () => void
    ref?: (node: InputRef) => void
    placeholder: string
    a11y: () => string
    testID: string | undefined
  }) => {
    const focused = () => opts.focused() && !props.disabled
    let fieldNode: InputRef | null = null
    return (
      <View
        style={{
          width: pm().fieldW,
          height: pm().fieldH,
          borderRadius: fieldRadius(),
          borderWidth: tokens.timeInputField.focus.outline.width(),
          borderColor: fieldOutlineColor(focused()),
          backgroundColor: fieldFill(focused()),
          alignItems: 'center',
          justifyContent: 'center',
          // A theme that assigns the set's focus.indicator.thickness/offset
          // gets the native ring (default null = no ring, unchanged).
          ...(focused()
            ? timeInputFocusIndicator(tokens)
            : {}),
        }}
        hoverStyle={
          props.disabled || focused()
            ? undefined
            : {
                backgroundColor: blend(
                  pcs().inputFieldContainer,
                  tokens.timeInputField.hover.stateLayer.color(),
                  stateLayerOpacityFrom(md, 'hover'),
                ),
              }
        }
      >
        <Input
          // Always a function: the compiler writes anything a ref is not (a
          // signal or a function) back into `opts`, and a props object refuses
          // that write (the Button groups / Text fields crash).
          ref={(node) => {
            fieldNode = node
            opts.ref?.(node)
          }}
          value={opts.text()}
          onChange={({ value }) => opts.onDigit(value)}
          onFocus={() => {
            opts.onFocusChange(true)
            selectFieldContents(fieldNode, opts.text().length)
          }}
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
            width: '100%',
            backgroundColor: 'transparent',
            textAlign: 'center',
            ...tokens.timeInputField.labelText.type(),
            color: fieldLabelColor(focused()),
          }}
        />
      </View>
    )
  }

  // The period selector halves are the ripple hosts (the set's pressed
  // state-layer rows) — one stable ink per half, created in the body.
  const ripples: Record<AmPm, ReturnType<typeof createRipple>> = {
    AM: createRipple(),
    PM: createRipple(),
  }

  /**
   * One AM/PM half (52×36, the container's corner clip + 1dp divider
   * between): role="radio" per the hub input-selector table, ink ripple,
   * per-selection state layers.
   */
  const renderPeriodHalf = (half: AmPm) => {
    const selected = () => ampm() === half
    // md.comp.time-(input|picker).period-selector.(selected|unselected):
    // the state layers carry the LABEL color of their own selection (every
    // hover/focus/pressed label row equals the rest row), and the vibrant
    // set swaps the selected container to primary-container.
    const layer = () =>
      selected()
        ? pcs().inputPeriodSelectedLabel
        : pcs().inputPeriodUnselectedLabel
    const container = () =>
      selected()
        ? pcs().inputPeriodSelectedContainer
        : pcs().inputPeriodUnselectedContainer
    const layerBackground = (alpha: number) =>
      container() === null
        ? withAlpha(layer(), alpha)
        : blend(container() as string, layer(), alpha)
    const labelColor = () =>
      props.disabled
        ? withAlpha(pcs().inputPeriodUnselectedLabel, DISABLED_CONTENT_OPACITY)
        : selected()
          ? pcs().inputPeriodSelectedLabel
          : pcs().inputPeriodUnselectedLabel
    const ripple = ripples[half]
    return (
      <View
        role="radio"
        disabled={props.disabled}
        accessibilityState={{
          checked: selected(),
          disabled: props.disabled,
        }}
        accessibilityLabel={half}
        hitSlop={hitSlopForTarget(pm().periodW, periodHalfHeight())}
        onPress={
          props.disabled
            ? undefined
            : () => {
                ampm.set(half)
                commit()
              }
        }
        testID={props.testID
          ? `${props.testID}-ampm-${half}`
          : undefined}
        onTouchStart={(e) => {
          if (!props.disabled)
            ripple.touchProps.onTouchStart(e)
        }}
        onPressDown={(e) => {
          if (!props.disabled)
            ripple.touchProps.onPressDown(e)
        }}
        onPressUp={ripple.touchProps.onPressUp}
        onLayout={ripple.touchProps.onLayout}
        android={{
          ripple: {
            color: withAlpha(layer(), stateLayerOpacityFrom(md, 'pressed')),
            foreground: true,
          },
        }}
        style={{
          flex: 1,
          alignItems: 'center',
          justifyContent: 'center',
          backgroundColor: container() ?? undefined,
        }}
        hoverStyle={
          props.disabled
            ? undefined
            : {
                backgroundColor: layerBackground(stateLayerOpacityFrom(md, 'hover')),
              }
        }
        focusStyle={
          props.disabled
            ? undefined
            : {
                backgroundColor: layerBackground(stateLayerOpacityFrom(md, 'focus')),
              }
        }
      >
        {/* The pressed ink (non-Android), clipped by the selector's rounded
         * frame (overflow:hidden below); color = the state layer's color. */}
        {IS_ANDROID
          ? null
          : ripple.ink(layer())}
        <Text style={[
          tokens.periodSelector.labelText.type(),
          {
            color: labelColor(),
          },
        ]}
        >
          {half}
        </Text>
      </View>
    )
  }

  const renderPeriodSelector = () => (
    <View
      testID={props.testID
        ? `${props.testID}-ampm`
        : undefined}
      role="group"
      accessibilityLabel="AM or PM"
      style={{
        width: pm().periodW,
        height: pm().periodH,
        borderRadius: periodRadius(),
        borderWidth: tokens.periodSelector.outline.width(),
        borderColor: props.disabled
          ? withAlpha(pcs().inputPeriodOutline, DISABLED_OUTLINE_OPACITY)
          : pcs().inputPeriodOutline,
        marginLeft: PERIOD_GAP,
        flexDirection: 'column',
        overflow: 'hidden',
      }}
    >
      {renderPeriodHalf('AM')}
      <View
        style={{
          height: tokens.periodSelector.outline.width(),
          backgroundColor: props.disabled
            ? withAlpha(pcs().inputPeriodOutline, DISABLED_OUTLINE_OPACITY)
            : pcs().inputPeriodOutline,
        }}
      />
      {renderPeriodHalf('PM')}
    </View>
  )

  const contentOpacity = () =>
    props.disabled
      ? withAlpha(pcs().inputSeparator, DISABLED_CONTENT_OPACITY)
      : pcs().inputSeparator

  return (
    <View
      testID={props.testID}
      class={props.class}
      style={[
        { flexDirection: 'column' },
        props.style,
      ]}
    >
      {props.label != null
        ? (
            <Text
              style={[
                tokens.headline.type(),
                { color: pcs().inputHeadline, marginBottom: 8 },
              ]}
            >
              {props.label}
            </Text>
          )
        : null}
      <View style={{
        flexDirection: 'row',
        flexWrap: 'wrap',
        alignItems: 'center',
        rowGap: 8,
      }}
      >
        {renderField({
          text: () => hhText(),
          onDigit: (raw) => {
            hhText.set(digits(raw))
            commit()
          },
          focused: () => hourFocused(),
          onFocusChange: next => hourFocused.set(next),
          blur: blurHour,
          // Return key walks hh → mm; mm's return blurs (no confirm to
          // reach from a standalone field).
          submit: () => mmNode?.focus(),
          ref: (node: InputRef) => {
            props.initialFocusRef?.(node)
          },
          placeholder: 'hh',
          a11y: hourA11y,
          testID: props.testID
            ? `${props.testID}-hour`
            : undefined,
        })}
        <View
          testID={props.testID
            ? `${props.testID}-separator`
            : undefined}
          style={{
            width: pm().sepW,
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          <Text
            style={{
              textAlign: 'center',
              ...tokens.timeInputField.separator.type(),
              color: contentOpacity(),
            }}
          >
            :
          </Text>
        </View>
        {renderField({
          text: () => mmText(),
          onDigit: (raw) => {
            mmText.set(digits(raw))
            commit()
          },
          focused: () => mmFocused(),
          onFocusChange: next => mmFocused.set(next),
          blur: blurMinute,
          ref: (node: InputRef) => {
            mmNode = node
          },
          placeholder: 'mm',
          a11y: mmA11y,
          testID: props.testID
            ? `${props.testID}-minute`
            : undefined,
        })}
        {is12()
          ? renderPeriodSelector()
          : null}
        {props.steppers !== false
          ? (
              <View style={{
                flexDirection: 'row',
                alignItems: 'center',
                columnGap: 4,
                marginLeft: 8,
              }}
              >
                <IconButton
                  variant="standard"
                  icon={<Icon name="remove" size={18} />}
                  accessibilityLabel={`Decrease ${groupLabel()} by ${step()} ${step() === 1
                    ? 'minute'
                    : 'minutes'}`}
                  disabled={props.disabled}
                  onPress={() => stepBy(-1)}
                  style={{ width: CONTROL_TARGET, height: CONTROL_TARGET }}
                  testID={props.testID
                    ? `${props.testID}-step-down`
                    : undefined}
                />
                <IconButton
                  variant="standard"
                  style={{ width: CONTROL_TARGET, height: CONTROL_TARGET }}
                  icon={<Icon name="add" size={18} />}
                  accessibilityLabel={`Increase ${groupLabel()} by ${step()} ${step() === 1
                    ? 'minute'
                    : 'minutes'}`}
                  disabled={props.disabled}
                  onPress={() => stepBy(1)}
                  testID={props.testID
                    ? `${props.testID}-step-up`
                    : undefined}
                />
              </View>
            )
          : null}
      </View>
      {invalid()
        ? (
            <View
              testID={props.testID
                ? `${props.testID}-error`
                : undefined}
              style={{ marginTop: SUPPORTING_TEXT_TOP_GAP }}
            >
              <Text
                style={[
                  tokens.timeInputField.supportingText.type(),
                  { color: pcs().inputSupportingError },
                ]}
              >
                {`Enter a valid time: ${is12()
                  ? 'hour 1–12'
                  : 'hour 0–23'}, minute 0–59.`}
              </Text>
            </View>
          )
        : props.supportingText != null
          ? (
              <Text
                style={[
                  tokens.timeInputField.supportingText.type(),
                  {
                    color: props.error
                      ? pcs().inputSupportingError
                      : pcs().inputSupporting,
                    marginTop: SUPPORTING_TEXT_TOP_GAP,
                  },
                ]}
              >
                {props.supportingText}
              </Text>
            )
          : null}
    </View>
  )
}

// ---------------------------------------------------------------------------
// The 12h period selector (shared: the input, the dial display row, the
// scroll field all carry the same two-half radio column, only the geometry
// and the color rows differ)
// ---------------------------------------------------------------------------

interface PeriodSelectorColors {
  selectedContainer: StaticColor
  unselectedContainer: StaticColor | null
  selectedLabel: StaticColor
  unselectedLabel: StaticColor
  outline: StaticColor
}

/**
 * md.comp.time-(input|picker).period-selector: a 1dp-outlined column of two
 * role="radio" halves split by a 1dp divider.
 */
function PeriodSelector(props: {
  value: () => AmPm
  onSelect: (next: AmPm) => void
  disabled?: boolean
  width: number
  height: number
  shape: CornerToken | 'full'
  colors: PeriodSelectorColors
  labelType: () => TextStyle
  outlineWidth?: number
  testID?: string
  accessibilityLabel?: string
  startGap?: number
  /**
   * The landscape form (md.comp.time-picker.period-selector.horizontal):
   * the two halves SIDE BY SIDE in the 216×38 row instead of the 52×80
   * column, one vertical divider between them.
   */
  horizontal?: boolean
}) {
  const md = useMaterialTheme()
  const ripples: Record<AmPm, ReturnType<typeof createRipple>> = {
    AM: createRipple(),
    PM: createRipple(),
  }
  const radius = () => cornerRadiusFrom(md, props.shape, props.height)
  const halfWidth = () => props.width / 2
  const outline = () =>
    props.disabled
      ? withAlpha(props.colors.outline, DISABLED_OUTLINE_OPACITY)
      : props.colors.outline

  const renderHalf = (half: AmPm) => {
    const selected = () => props.value() === half
    const container = () => (selected()
      ? props.colors.selectedContainer
      : props.colors.unselectedContainer)
    const layer = () => (selected()
      ? props.colors.selectedLabel
      : props.colors.unselectedLabel)
    const layerBackground = (alpha: number) => {
      const fill = container()
      return fill === null
        ? withAlpha(layer(), alpha)
        : blend(fill, layer(), alpha)
    }
    const labelColor = () =>
      props.disabled
        ? withAlpha(props.colors.unselectedLabel, DISABLED_CONTENT_OPACITY)
        : selected()
          ? props.colors.selectedLabel
          : props.colors.unselectedLabel
    const ripple = ripples[half]
    return (
      <View
        role="radio"
        disabled={props.disabled}
        accessibilityState={{
          checked: selected(),
          disabled: props.disabled,
        }}
        accessibilityLabel={half}
        hitSlop={hitSlopForTarget(
          props.horizontal
            ? halfWidth()
            : props.width,
          props.horizontal
            ? props.height
            : props.height / 2,
        )}
        onPress={
          props.disabled
            ? undefined
            : () => {
                if (!selected())
                  props.onSelect(half)
              }
        }
        testID={props.testID
          ? `${props.testID}-${half}`
          : undefined}
        onTouchStart={(e) => {
          if (!props.disabled)
            ripple.touchProps.onTouchStart(e)
        }}
        onPressDown={(e) => {
          if (!props.disabled)
            ripple.touchProps.onPressDown(e)
        }}
        onPressUp={ripple.touchProps.onPressUp}
        onLayout={ripple.touchProps.onLayout}
        android={{
          ripple: {
            color: withAlpha(layer(), stateLayerOpacityFrom(md, 'pressed')),
            foreground: true,
          },
        }}
        style={{
          flex: 1,
          alignItems: 'center',
          justifyContent: 'center',
          backgroundColor: container() ?? undefined,
        }}
        hoverStyle={
          props.disabled
            ? undefined
            : {
                backgroundColor: layerBackground(stateLayerOpacityFrom(md, 'hover')),
              }
        }
        focusStyle={
          props.disabled
            ? undefined
            : {
                backgroundColor: layerBackground(stateLayerOpacityFrom(md, 'focus')),
              }
        }
      >
        {IS_ANDROID
          ? null
          : ripple.ink(layer())}
        <Text style={[
          props.labelType(),
          {
            color: labelColor(),
          },
        ]}
        >{half}
        </Text>
      </View>
    )
  }

  return (
    <View
      testID={props.testID}
      role="group"
      accessibilityLabel={props.accessibilityLabel ?? 'AM or PM'}
      style={{
        width: props.width,
        height: props.height,
        borderRadius: radius(),
        borderWidth: props.outlineWidth ?? 1,
        borderColor: outline(),
        // The vertical form sits beside the fields (its start gap); the
        // horizontal form is stacked below them by its own column.
        marginLeft: props.horizontal
          ? 0
          : props.startGap ?? 0,
        flexDirection: props.horizontal
          ? 'row'
          : 'column',
        overflow: 'hidden',
      }}
    >
      {renderHalf('AM')}
      <View style={{
        width: props.horizontal
          ? props.outlineWidth ?? 1
          : undefined,
        height: props.horizontal
          ? undefined
          : props.outlineWidth ?? 1,
        alignSelf: props.horizontal
          ? 'stretch'
          : undefined,
        backgroundColor: outline(),
      }}
      />
      {renderHalf('PM')}
    </View>
  )
}

// ---------------------------------------------------------------------------
// TimePicker (the dial)
// ---------------------------------------------------------------------------

export interface TimePickerProps {
  /**
   * Selected time as a local 24-hour "HH:MM" string; `undefined` renders
   * 00:00 (androidx's initial hour/minute) and commits nothing until the
   * first interaction.
   */
  value?: string
  /** Called with the next "HH:MM" on every dial selection. */
  onChange?: (next: string) => void
  /**
   * Clock: 24 (default, two hour rings) or 12 (one ring + the AM/PM
   * column).
   */
  variant?: TimePickerVariant
  /** The active phase, controlled. Omit to let the dial own it. */
  phase?: TimePickerPhase
  /**
   * Called when the user switches phase (pressing a display field, or the
   * automatic hour→minute advance).
   */
  onPhaseChange?: (next: TimePickerPhase) => void
  /**
   * Advances to the minute phase after an hour selection (default true —
   * androidx's autoSwitchToMinute).
   */
  autoSwitchToMinute?: boolean
  /**
   * Blocks the face, the numbers, the display fields and the period
   * column; dims the content.
   */
  disabled?: boolean
  /**
   * The Expressive (vibrant) style: androidx's vibrant colors + metrics.
   */
  vibrant?: boolean
  /**
   * Renders the picker's own container card (default true). `false` is
   * the uncontained form: no fill, elevation, shape or padding.
   */
  contained?: boolean
  /**
   * Optional caption above the display row (the headline row,
   * label-medium on-surface-variant).
   */
  label?: string
  /** Helper text below the face (body-small on-surface-variant). */
  supportingText?: string
  /** Overrides the dial's accessibility labels' prefix (default "Time"). */
  accessibilityLabel?: string
  /**
   * The dial layout. "auto" (default) picks the landscape/portrait form from
   * the window (`windowSize().width > windowSize().height` → horizontal);
   * "horizontal" is the guidelines' §Landscape orientation form — the
   * display column (hour/minute fields + the 216×38 horizontal period
   * selector) SIDE-BY-SIDE with the 256dp face; "vertical" is the stacked
   * portrait form. The face never shrinks (the docs forbid density on a
   * constrained dial): a surface that cannot fit falls back to the input
   * picker instead (TimePickerDialog owns that decision).
   */
  layout?: 'auto' | 'vertical' | 'horizontal'
  /**
   * The active display field's native ref, reported on mount and on every
   * phase change — the TimePickerDialog's initial-focus channel (the hours
   * field in the default hour phase).
   */
  activeFieldRef?: (node: InputRef) => void
  testID?: string
  /** Extra classes for the root, merged after the component's own. */
  class?: string
  /** Style passthrough for the root. */
  style?: any
}

/**
 * The MD3 dial time picker: the display row (hour + minute time selectors,
 * the 12h AM/PM column), the 256dp clock face with the hour and minute
 * phases, the selector handle/track and 12 pressable numbers per ring.
 */
export function TimePicker(props: TimePickerProps) {
  const tokens = useCompTokens<TimePickerTokenContract>(TIME_PICKER_TOKEN_NAME, TIME_PICKER_TOKENS)
  const inputTokens = useCompTokens<TimeInputTokenContract>(TIME_INPUT_TOKEN_NAME, TIME_INPUT_TOKENS)
  const md = useMaterialTheme()
  const variant = (): TimePickerVariant => props.variant ?? 24
  const is24 = () => variant() === 24
  const autoAdvance = () => props.autoSwitchToMinute !== false
  const groupLabel = () => props.accessibilityLabel ?? props.label ?? 'Time'

  const phase = signal<TimePickerPhase>('hour')
  const hour = signal(0)
  const minute = signal(0)
  const period = signal<AmPm>('AM')
  // The last value we reported (or seeded from), so a parent echoing our own
  // commit back never clobbers the draft — the TimeInput contract.
  let lastEmitted: string | undefined = normalizeTime(props.value)
  // Drag bookkeeping (a plain closure state, not reactive: it only decides
  // tap-vs-drag on release).
  let pressOrigin: { x: number, y: number } | null = null
  let pressMoved = false
  let pressPhase: TimePickerPhase = 'hour'

  const seed = (t: string | undefined) => {
    const p = parseTime(t ?? '00:00') ?? { hour: 0, minute: 0 }
    hour.set(p.hour)
    minute.set(p.minute)
    period.set(p.hour < 12
      ? 'AM'
      : 'PM')
  }
  effect(() => {
    const norm = normalizeTime(props.value)
    if (norm === lastEmitted)
      return
    lastEmitted = norm
    seed(norm)
  })
  seed(lastEmitted)
  // A controlled phase follows the prop; the dial owns it otherwise.
  effect(() => {
    const next = props.phase
    if (next !== undefined && next !== phase())
      phase.set(next)
  })

  const commit = (h: number, m: number) => {
    const next = formatTime(h, m)
    if (next === lastEmitted)
      return
    lastEmitted = next
    props.onChange?.(next)
  }
  const setPhase = (next: TimePickerPhase) => {
    if (phase() === next)
      return
    phase.set(next)
    props.onPhaseChange?.(next)
  }
  const setHour = (h24: number) => {
    const h = ((h24 % 24) + 24) % 24
    hour.set(h)
    period.set(h < 12
      ? 'AM'
      : 'PM')
    commit(h, minute())
  }
  const setMinute = (m: number) => {
    const next = ((Math.round(m) % 60) + 60) % 60
    minute.set(next)
    commit(hour(), next)
  }
  const afterHourPick = () => {
    if (autoAdvance())
      setPhase('minute')
  }

  /** The hour a dial sector selects (androidx onTap's ring rule included). */
  const hourFromPoint = (dx: number, dy: number, granularity: 'tick' | 'precise') =>
    dialHourFromSector(
      dialValueFromPoint(dx, dy, 'hour', granularity),
      dialRingFromPoint(dx, dy),
      variant(),
      period(),
    )

  const tapPoint = (dx: number, dy: number) => {
    if (props.disabled)
      return
    if (phase() === 'hour') {
      setHour(hourFromPoint(dx, dy, 'tick'))
      afterHourPick()
      syncFieldText()
      return
    }
    setMinute(dialValueFromPoint(dx, dy, 'minute', 'tick'))
    syncFieldText()
  }

  const dragPoint = (dx: number, dy: number) => {
    if (props.disabled)
      return
    if (phase() === 'hour') {
      setHour(hourFromPoint(dx, dy, 'precise'))
      syncFieldText()
      return
    }
    setMinute(dialValueFromPoint(dx, dy, 'minute', 'precise'))
    syncFieldText()
  }

  const pressLabel = (label: DialLabel) => {
    if (props.disabled)
      return
    if (label.phase === 'hour') {
      const sector = label.value % 12 === 0
        ? 12
        : label.value % 12
      setHour(dialHourFromSector(sector, label.ring, variant(), period()))
      afterHourPick()
      syncFieldText()
      return
    }
    setMinute(label.value)
    syncFieldText()
  }

  // ── Renderer (L4) ──────────────────────────────────────────────────────

  /**
   * The resolved layout: "auto" is the guidelines' §Landscape orientation
   * rule — a landscape surface (width > height) gets the side-by-side form,
   * a portrait one the stacked form. An explicit `layout` wins.
   */
  const horizontal = () => {
    const wanted = props.layout ?? 'auto'
    if (wanted !== 'auto')
      return wanted === 'horizontal'
    const win = windowSize()
    return win.width > win.height
  }
  const m = () =>
    timePickerMetrics(
      { picker: tokens, input: inputTokens },
      {
        kind: 'dial',
        vibrant: props.vibrant,
        contained: props.contained,
        is24: is24(),
        layout: horizontal()
          ? 'horizontal'
          : 'vertical',
      },
    )
  const c = () =>
    timePickerColors({ picker: tokens, input: inputTokens }, { vibrant: props.vibrant })
  const dialSize = () => tokens.clockDial.container.size()
  const dim = (color: string) =>
    props.disabled
      ? withAlpha(color, DISABLED_CONTENT_OPACITY)
      : color
  const idOf = (suffix: string) => (props.testID
    ? `${props.testID}-${suffix}`
    : suffix)
  const periodColors = (): PeriodSelectorColors => {
    const set = c()
    return {
      selectedContainer: set.periodSelectedContainer,
      unselectedContainer: set.periodUnselectedContainer,
      selectedLabel: set.periodSelectedLabel,
      unselectedLabel: set.periodUnselectedLabel,
      outline: set.periodOutline,
    }
  }

  /** The number printed on the active phase's display field ("09", "05"). */
  const displayText = (field: TimePickerPhase) => {
    if (field === 'hour') {
      const h = is24()
        ? hour()
        : to12h(hour()).hour12
      return String(h).padStart(2, '0')
    }
    return String(minute()).padStart(2, '0')
  }

  // ── The dial display fields' inline text entry (#3) ────────────────────
  //
  // guidelines.md §Behavior: "Type in a specific value in the hour and
  // minute fields" / "Select the hour or minute field … and adjust the clock
  // dial to simultaneously change the corresponding time field above". The
  // fields are REAL text inputs now (the display-large look stays from the
  // time-selector token rows): focusing/pressing a field selects its phase,
  // typing updates the value — and therefore the dial — live for a valid
  // buffer, and return/blur commits/normalizes. An out-of-range or partial
  // buffer never reaches the value and reverts on blur (androidx's
  // TimeInputTransformation revert rule: non-digits/>2 chars/out-of-range
  // revert; the valid-state setter `hourInput` only moves the value when the
  // number is legal, TimePicker.kt:1508-1545, 3769-3810). No mask while
  // typing: the buffer holds the raw digits (max two), zero-padding happens
  // only on commit.
  const hourText = signal('')
  const minuteText = signal('')
  const editing = signal<TimePickerPhase | null>(null)
  let hourNode: InputRef | null = null
  let minuteNode: InputRef | null = null
  const fieldText = (field: TimePickerPhase) => field === 'hour'
    ? hourText
    : minuteText

  // The buffers follow the committed value whenever their field is not being
  // edited: a dial tap, the automatic phase advance or an external value
  // change re-seeds them; the field under the user's caret keeps its text.
  effect(() => {
    const h = displayText('hour')
    const m = displayText('minute')
    if (editing() !== 'hour')
      hourText.set(h)
    if (editing() !== 'minute')
      minuteText.set(m)
  })

  /** Digits only, two at most (the keyboards' own maxLength is belt and braces). */
  const fieldDigits = (raw: string) => raw.replace(/\D+/g, '').slice(0, 2)

  /**
   * The buffer's legal value on the current clock, or null (empty/partial/
   * out of range). 24h hours 0–23; 12h hours 1–12; minutes 0–59.
   */
  const fieldValue = (field: TimePickerPhase, text: string): number | null => {
    if (text === '')
      return null
    const n = Number(text)
    if (!Number.isInteger(n))
      return null
    if (field === 'hour') {
      return is24()
        ? (n >= 0 && n <= 23
            ? n
            : null)
        : (n >= 1 && n <= 12
            ? n
            : null)
    }
    return n >= 0 && n <= 59
      ? n
      : null
  }

  /** Move the value (and the dial) for a legal hour buffer. */
  const applyHourText = (n: number) => {
    if (is24()) {
      setHour(n)
      return
    }
    const h24 = from12h(n, period())
    if (h24 !== null)
      setHour(h24)
  }

  /** One keystroke: keep the raw digits, and move the dial only when legal. */
  const onFieldText = (field: TimePickerPhase, raw: string) => {
    const text = fieldDigits(raw)
    fieldText(field).set(text)
    // Editing a field selects its phase (a field may already hold the focus
    // after the automatic hour→minute advance, so focus alone is not enough).
    setPhase(field)
    const n = fieldValue(field, text)
    if (n === null)
      return
    if (field === 'hour')
      applyHourText(n)
    else
      setMinute(n)
  }

  /** Return/blur: commit a legal buffer and normalize, else revert to the value. */
  const commitField = (field: TimePickerPhase) => {
    const n = fieldValue(field, fieldText(field)())
    if (n !== null) {
      if (field === 'hour')
        applyHourText(n)
      else
        setMinute(n)
    }
    fieldText(field).set(displayText(field))
  }

  /**
   * A dial/tap/period interaction moved the value: the fields show it (the
   * guideline's two-way rule — the dial and the typed fields stay in sync).
   * A function declaration so the interaction handlers above can call it.
   */
  function syncFieldText() {
    hourText.set(displayText('hour'))
    minuteText.set(displayText('minute'))
  }

  // The active field's native ref, for a host's initial-focus pass (the
  // dialog). Re-reported when the phase changes; the ref callbacks below set
  // the nodes during the render that mounts the Inputs.
  effect(() => {
    const active = phase()
    const node = active === 'hour'
      ? hourNode
      : minuteNode
    if (node)
      props.activeFieldRef?.(node)
  })

  /**
   * specs.md time-selector hover: an 8% state layer of the side's label
   * color over the container. Both the active and resting fields take it.
   */
  const displayHoverFill = (selected: boolean) => {
    const set = c()
    const container = selected
      ? set.timeSelectorSelectedContainer
      : set.timeSelectorUnselectedContainer
    const layer = selected
      ? set.timeSelectorSelectedLabel
      : set.timeSelectorUnselectedLabel
    if (typeof container !== 'string' || typeof layer !== 'string')
      return undefined
    return blend(container, layer, stateLayerOpacityFrom(md, 'hover'))
  }

  /**
   * One display field: the token-row field box (selected/unselected
   * containers, display-large text) around a REAL text input. Tab/pointer
   * focus selects the phase; typing edits the value inline.
   */
  const renderDisplayField = (field: TimePickerPhase) => {
    const active = () => phase() === field && !props.disabled
    const fieldNode = () => field === 'hour'
      ? hourNode
      : minuteNode
    return (
      <View
        style={{
          width: m().fieldW,
          height: m().fieldH,
          borderRadius: cornerRadiusFrom(md, m().shape, m().fieldH),
          backgroundColor: active()
            ? c().timeSelectorSelectedContainer
            : c().timeSelectorUnselectedContainer,
          alignItems: 'center',
          justifyContent: 'center',
        }}
        hoverStyle={
          props.disabled
            ? undefined
            : {
                backgroundColor: displayHoverFill(active()),
              }
        }
      >
        <Input
          ref={(node: InputRef) => {
            if (field === 'hour')
              hourNode = node
            else
              minuteNode = node
            if (phase() === field && node)
              props.activeFieldRef?.(node)
          }}
          value={fieldText(field)()}
          onChange={({ value }) => onFieldText(field, value)}
          onFocus={() => {
            editing.set(field)
            setPhase(field)
            const node = fieldNode()
            if (node)
              props.activeFieldRef?.(node)
            selectFieldContents(node, fieldText(field)().length)
          }}
          onBlur={() => {
            editing.set(null)
            commitField(field)
          }}
          onSubmit={() => {
            commitField(field)
            // Return walks hour → minute like the input mode; the minute's
            // return commits and dismisses the keyboard.
            if (field === 'hour')
              minuteNode?.focus()
            else
              Keyboard.dismiss()
          }}
          submitBehavior="submit"
          keyboardType="number-pad"
          maxLength={2}
          disabled={props.disabled}
          readonly={props.disabled}
          accessibilityLabel={`${groupLabel()} — ${field === 'hour'
            ? 'hour'
            : 'minute'} ${displayText(field)}`}
          accessibilityState={{ selected: phase() === field, disabled: props.disabled }}
          testID={idOf(`${field}-field`)}
          style={{
            width: '100%',
            height: '100%',
            backgroundColor: 'transparent',
            textAlign: 'center',
            ...tokens.timeSelector.labelText.type(),
            color: dim(active()
              ? c().timeSelectorSelectedLabel
              : c().timeSelectorUnselectedLabel),
          }}
        />
      </View>
    )
  }

  /**
   * One dial number: a 48×48 target centered on its ring position, the
   * number under the handle in the selected color.
   */
  const renderLabel = (label: DialLabel) => {
    const selected = () => dialLabelSelected(label, hour(), minute(), variant())
    const box = DIAL_METRICS.labelBox
    const total = label.phase === 'hour'
      ? (is24()
          ? 24
          : 12)
      : 60
    return (
      <View
        role="button"
        disabled={props.disabled}
        accessibilityLabel={`${label.phase === 'hour'
          ? 'Hour'
          : 'Minute'} ${label.value} of ${total}`}
        accessibilityState={{
          selected: selected(),
          disabled: props.disabled,
        }}
        onPress={() => pressLabel(label)}
        testID={idOf(
          `dial-${label.phase}-${label.value}${label.ring === 'inner'
            ? '-inner'
            : ''}`,
        )}
        style={{
          position: 'absolute',
          left: dialSize() / 2 + label.x - box / 2,
          top: dialSize() / 2 + label.y - box / 2,
          width: box,
          height: box,
          alignItems: 'center',
          justifyContent: 'center',
        }}
      >
        <Text
          style={[
            tokens.clockDial.labelText.type(),
            {
              color: dim(selected()
                ? c().dialSelected
                : c().dialUnselected),
            },
          ]}
        >
          {label.text}
        </Text>
      </View>
    )
  }

  /**
   * The face's own drawing: the circle, the 60-mark minute rim, the
   * selector track + handle + centre dot (androidx drawSelector).
   */
  const drawFace = (cx: CanvasRenderingContext2D, size: { width: number, height: number }) => {
    const set = c()
    const cx0 = size.width / 2
    const cy0 = size.height / 2
    cx.fillStyle = dim(set.dial)
    cx.beginPath()
    cx.arc(cx0, cy0, dialSize() / 2, 0, Math.PI * 2)
    cx.fill()
    // The minute rim: 60 marks, every 5th emphasized (renderer decision).
    cx.fillStyle = withAlpha(set.dialUnselected, DISABLED_CONTENT_OPACITY)
    for (let i = 0; i < DIAL_METRICS.tickCount; i++) {
      const a = i * DIAL_METRICS.degreesPerMinute * DEG
      const major = i % DIAL_METRICS.tickEvery === 0
      cx.beginPath()
      cx.arc(
        cx0 + DIAL_METRICS.tickSize * Math.sin(a),
        cy0 - DIAL_METRICS.tickSize * Math.cos(a),
        major ? DIAL_METRICS.tickMajor : DIAL_METRICS.tickMinor,
        0,
        Math.PI * 2,
      )
      cx.fill()
    }
    // The selector track stops at the handle's edge. The handle itself is a
    // view above the numbers (see dialFace): drawing it here would leave
    // the other ring's glyphs on top of the circle.
    const value = phase() === 'hour'
      ? hour()
      : minute()
    const at = dialPoint(phase(), value, variant())
    const handle = tokens.clockDial.selector.handle.container.size() / 2
    const len = Math.hypot(at.x, at.y) || 1
    const trackColor = dim(set.track)
    cx.strokeStyle = trackColor
    cx.lineWidth = tokens.clockDial.selector.track.container.width()
    cx.lineCap = 'round'
    cx.beginPath()
    cx.moveTo(cx0, cy0)
    cx.lineTo(cx0 + at.x * (1 - handle / len), cy0 + at.y * (1 - handle / len))
    cx.stroke()
    cx.fillStyle = dim(set.center)
    cx.beginPath()
    cx.arc(cx0, cy0, tokens.clockDial.selector.center.container.size() / 2, 0, Math.PI * 2)
    cx.fill()
  }

  /** The live selection label the hub's a11y table asks the dial to read. */
  const faceA11y = () => {
    if (phase() === 'hour') {
      return `${groupLabel()} — hour ${is24()
        ? hour()
        : dialFaceHour(hour())} of ${is24()
        ? 24
        : 12}`
    }
    return `${groupLabel()} — minute ${minute()} of 60`
  }

  /**
   * The clock face: the canvas (face/rim/track/handle) with the phase's
   * numbers as 48×48 pressable views on top. The face OWNS the responder
   * (not the wrapper): the numbers are siblings drawn on top, so a press on
   * a number reaches the number and everything else reaches the canvas —
   * and the canvas sits at the wrapper's origin, so `locationX/Y` are dial
   * coordinates.
   */
  const dialFace = () => (
    <View
      role="group"
      accessibilityLabel={faceA11y()}
      style={{
        width: dialSize(),
        height: dialSize(),
      }}
    >
      {/* panActivation lets the PLATFORM claim the drag on the main thread
          once the finger travels (10 points, any direction), so a scroll
          view around the picker cannot take the gesture first
          (touch-and-gestures.md §Pans inside scroll views). A tap never
          activates the pan and reaches `onPress`. */}
      <Canvas
        testID={idOf('dial')}
        style={{
          width: dialSize(),
          height: dialSize(),
        }}
        draw={drawFace}
        panActivation={{}}
        onStartShouldSetResponder={() => !props.disabled}
        onResponderGrant={(e) => {
          pressOrigin = { x: e.locationX, y: e.locationY }
          pressPhase = phase()
          pressMoved = false
        }}
        onResponderMove={(e) => {
          if (pressOrigin === null)
            return
          const dx = e.locationX - dialSize() / 2
          const dy = e.locationY - dialSize() / 2
          if (!pressMoved) {
            // A little travel is still a tap (the platform's own slop is
            // wider); past it the gesture is a drag from the first pixel.
            pressMoved = Math.hypot(e.locationX - pressOrigin.x, e.locationY - pressOrigin.y) > 4
          }
          if (pressMoved)
            dragPoint(dx, dy)
        }}
        onResponderRelease={(e) => {
          const origin = pressOrigin
          pressOrigin = null
          if (origin !== null && !pressMoved) {
            tapPoint(e.locationX - dialSize() / 2, e.locationY - dialSize() / 2)
            return
          }
          if (pressMoved && pressPhase === 'hour')
            afterHourPick()
          pressMoved = false
        }}
        onResponderTerminate={() => {
          pressOrigin = null
          pressMoved = false
        }}
      />
      <If when={phase() === 'hour'}>
        {dialLabels('hour', variant()).map(label => renderLabel(label))}
      </If>
      <If when={phase() === 'minute'}>
        {dialLabels('minute', variant()).map(label => renderLabel(label))}
      </If>
      {/* The handle sits above every number (pointerEvents none, so a
          press still reaches the label or the face). The selected glyph is
          drawn again on top of the circle — androidx drawSelector's
          "redraw the selected number" step, without a blend mode. */}
      <View
        accessibilityElementsHidden
        importantForAccessibility="no-hide-descendants"
        style={{
          position: 'absolute',
          zIndex: 2,
          pointerEvents: 'none',
          width: tokens.clockDial.selector.handle.container.size(),
          height: tokens.clockDial.selector.handle.container.size(),
          borderRadius: tokens.clockDial.selector.handle.container.size() / 2,
          backgroundColor: dim(c().handle),
          left: dialSize() / 2
            + dialPoint(
              phase(),
              phase() === 'hour'
                ? hour()
                : minute(),
              variant(),
            ).x
            - tokens.clockDial.selector.handle.container.size() / 2,
          top: dialSize() / 2
            + dialPoint(
              phase(),
              phase() === 'hour'
                ? hour()
                : minute(),
              variant(),
            ).y
            - tokens.clockDial.selector.handle.container.size() / 2,
        }}
      />
      {dialLabels(phase(), variant()).map(label => (
        <If when={dialLabelSelected(label, hour(), minute(), variant())}>
          <View
            accessibilityElementsHidden
            importantForAccessibility="no-hide-descendants"
            style={{
              position: 'absolute',
              zIndex: 3,
              pointerEvents: 'none',
              left: dialSize() / 2 + label.x - DIAL_METRICS.labelBox / 2,
              top: dialSize() / 2 + label.y - DIAL_METRICS.labelBox / 2,
              width: DIAL_METRICS.labelBox,
              height: DIAL_METRICS.labelBox,
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            <Text
              style={[
                tokens.clockDial.labelText.type(),
                {
                  color: dim(c().dialSelected),
                },
              ]}
            >
              {label.text}
            </Text>
          </View>
        </If>
      ))}
    </View>
  )

  return (
    <View
      testID={props.testID}
      class={props.class}
      style={[
        {
          flexDirection: 'column',
          alignItems: 'center',
          padding: m().padding,
          backgroundColor: m().contained
            ? c().container
            : undefined,
          borderRadius: m().contained
            ? cornerRadiusFrom(md, m().containerShape, 0)
            : undefined,
          ...(m().contained && m().containerElevation.boxShadow
            ? { boxShadow: m().containerElevation.boxShadow }
            : {}),
        },
        props.style,
      ]}
    >
      {props.label != null
        ? (
            <View style={{ alignSelf: 'stretch', marginBottom: 8 }}>
              <Text style={[
                tokens.headline.type(),
                {
                  color: dim(c().headline),
                },
              ]}
              >
                {props.label}
              </Text>
            </View>
          )
        : null}
      {/* The display row: hour + minute fields; in the VERTICAL form the
          12h period toggle rides beside them (52×80), in the HORIZONTAL
      form it is the 216×38 row UNDER them (the landscape display column). */}
      {horizontal()
        ? (
            <View
              testID={idOf('layout-horizontal')}
              style={{ flexDirection: 'row', alignItems: 'center' }}
            >
              <View style={{ flexDirection: 'column', alignItems: 'flex-start' }}>
                <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                  {renderDisplayField('hour')}
                  <View
                    testID={idOf('separator')}
                    style={{ width: m().sepW, alignItems: 'center', justifyContent: 'center' }}
                  >
                    <Text
                      style={[
                        tokens.timeSelector.separator.type(),
                        {
                          textAlign: 'center',
                          color: dim(c().inputSeparator),
                        },
                      ]}
                    >
                      :
                    </Text>
                  </View>
                  {renderDisplayField('minute')}
                </View>
                <If when={!is24()}>
                  <View
                    testID={idOf('ampm-horizontal')}
                    style={{ paddingTop: HORIZONTAL_PERIOD_GAP }}
                  >
                    <PeriodSelector
                      value={period}
                      onSelect={(next) => {
                        period.set(next)
                        setHour(from12h(dialFaceHour(hour()), next) ?? hour())
                        syncFieldText()
                      }}
                      disabled={props.disabled}
                      width={m().periodW}
                      height={m().periodH}
                      shape={m().periodShape}
                      colors={periodColors()}
                      labelType={() => tokens.periodSelector.labelText.type()}
                      outlineWidth={tokens.periodSelector.outline.width()}
                      horizontal
                      testID={idOf('ampm')}
                    />
                  </View>
                </If>
              </View>
              <View style={{ width: m().horizontalGap }} />
              {dialFace()}
            </View>
          )
        : (
            <View
              testID={idOf('layout-vertical')}
              style={{ alignItems: 'center' }}
            >
              <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                {renderDisplayField('hour')}
                <View
                  testID={idOf('separator')}
                  style={{ width: m().sepW, alignItems: 'center', justifyContent: 'center' }}
                >
                  <Text
                    style={[
                      tokens.timeSelector.separator.type(),
                      {
                        textAlign: 'center',
                        color: dim(c().inputSeparator),
                      },
                    ]}
                  >
                    :
                  </Text>
                </View>
                {renderDisplayField('minute')}
                <If when={!is24()}>
                  <PeriodSelector
                    value={period}
                    onSelect={(next) => {
                      period.set(next)
                      setHour(from12h(dialFaceHour(hour()), next) ?? hour())
                      syncFieldText()
                    }}
                    disabled={props.disabled}
                    width={m().periodW}
                    height={m().periodH}
                    shape={m().periodShape}
                    colors={periodColors()}
                    labelType={() => tokens.periodSelector.labelText.type()}
                    outlineWidth={tokens.periodSelector.outline.width()}
                    startGap={props.vibrant
                      ? tokens.vibrant.periodToggleLargePadding()
                      : PERIOD_GAP}
                    testID={idOf('ampm')}
                  />
                </If>
              </View>
              <View style={{ height: m().displayToDial }} />
              {dialFace()}
              <View style={{ height: m().bottomMargin }} />
            </View>
          )}
      {props.supportingText != null
        ? (
            <View style={{ alignSelf: 'stretch', marginTop: SUPPORTING_TEXT_TOP_GAP }}>
              <Text style={[
                tokens.supportingText.type(),
                {
                  color: dim(c().supporting),
                },
              ]}
              >
                {props.supportingText}
              </Text>
            </View>
          )
        : null}
    </View>
  )
}

// ---------------------------------------------------------------------------
// The official mode-toggle glyphs (keyboard ⇄ clock)
// ---------------------------------------------------------------------------

/**
 * The two official toggle icons (hub: "Icon buttons are used to switch
 * between the input selector, represented by a keyboard, and the dial
 * selector, represented by a clock"). Drawn here on the same 24×24 grid as
 * ../../foundation/icon.tsx because that module's name union is another component's file
 * and this wave stays inside its own.
 */
function ToggleGlyph(props: { name: 'keyboard' | 'clock', size?: number, color?: string }) {
  const tokens = useCompTokens<TimePickerTokenContract>(TIME_PICKER_TOKEN_NAME, TIME_PICKER_TOKENS)
  const size = () => props.size ?? 24
  return (
    <Canvas
      style={{
        width: size(),
        height: size(),
      }}
      draw={(cx) => {
        const scale = size() / 24
        cx.scale(scale, scale)
        const color = props.color ?? tokens.clockDial.unselected.labelText.color()
        cx.strokeStyle = color
        cx.fillStyle = color
        cx.lineWidth = 2
        cx.lineCap = 'round'
        cx.lineJoin = 'round'
        if (props.name === 'keyboard') {
          cx.beginPath()
          cx.roundRect(2.5, 6, 19, 12, 2.5)
          cx.stroke()
          for (let row = 0; row < 2; row++) {
            for (let col = 0; col < 4; col++) {
              const x = 6 + col * 4
              const y = 10 + row * 3.5
              cx.beginPath()
              cx.moveTo(x, y)
              cx.lineTo(x + 1.4, y)
              cx.stroke()
            }
          }
          cx.beginPath()
          cx.moveTo(8.5, 15.4)
          cx.lineTo(15.5, 15.4)
          cx.stroke()
          return
        }
        cx.beginPath()
        cx.arc(12, 12, 8.5, 0, Math.PI * 2)
        cx.stroke()
        cx.beginPath()
        cx.moveTo(12, 7.5)
        cx.lineTo(12, 12)
        cx.lineTo(15.5, 14)
        cx.stroke()
      }}
    />
  )
}

// ---------------------------------------------------------------------------
// SwitchableTimePicker (dial ⇄ input)
// ---------------------------------------------------------------------------

export interface SwitchableTimePickerProps
  extends Omit<TimePickerProps, 'onChange' | 'phase' | 'onPhaseChange' | 'supportingText'> {
  /** The committed time ("HH:MM"); `undefined` = none. */
  value?: string | undefined
  /**
   * Called with the next "HH:MM", or `undefined` when the input mode
   * clears both fields.
   */
  onChange?: (next: string | undefined) => void
  /** The active mode, controlled. */
  mode?: 'dial' | 'input'
  /**
   * Called when the toggle (or a controlled `mode` change) moves between
   * the dial and the input.
   */
  onModeChange?: (next: 'dial' | 'input') => void
  /** Helper text under whichever mode renders. */
  supportingText?: string
}

/**
 * One picker, both official modes: the dial, the text input, and the
 * keyboard/clock IconButton that swaps them. The committed VALUE and the
 * dial PHASE survive the swap (see the file header's SWITCHABLE POLICY).
 */
export function SwitchableTimePicker(props: SwitchableTimePickerProps) {
  const tokens = useCompTokens<TimePickerTokenContract>(TIME_PICKER_TOKEN_NAME, TIME_PICKER_TOKENS)
  const inputTokens = useCompTokens<TimeInputTokenContract>(TIME_INPUT_TOKEN_NAME, TIME_INPUT_TOKENS)
  const md = useMaterialTheme()
  const mode = signal<'dial' | 'input'>('dial')
  const committed = signal<string | undefined>(normalizeTime(props.value))
  const phase = signal<TimePickerPhase>('hour')
  let lastEmitted = normalizeTime(props.value)

  effect(() => {
    const next = props.mode
    if (next !== undefined && next !== mode())
      mode.set(next)
  })
  effect(() => {
    const norm = normalizeTime(props.value)
    if (norm === lastEmitted)
      return
    lastEmitted = norm
    committed.set(norm)
  })

  const commit = (next: string | undefined) => {
    lastEmitted = next
    committed.set(next)
    props.onChange?.(next)
  }
  const setMode = (next: 'dial' | 'input') => {
    if (mode() === next)
      return
    mode.set(next)
    props.onModeChange?.(next)
  }

  const m = () =>
    timePickerMetrics(
      { picker: tokens, input: inputTokens },
      {
        kind: 'dial',
        vibrant: props.vibrant,
        contained: props.contained,
        is24: (props.variant ?? 24) === 24,
      },
    )
  const c = () =>
    timePickerColors({ picker: tokens, input: inputTokens }, { vibrant: props.vibrant })

  return (
    <View
      testID={props.testID}
      class={props.class}
      style={[
        {
          flexDirection: 'column',
          alignItems: 'stretch',
          padding: m().padding,
          backgroundColor: m().contained
            ? c().container
            : undefined,
          borderRadius: m().contained
            ? cornerRadiusFrom(md, m().containerShape, 0)
            : undefined,
          ...(m().contained && m().containerElevation.boxShadow
            ? { boxShadow: m().containerElevation.boxShadow }
            : {}),
        },
        props.style,
      ]}
    >
      <View
        style={{
          flexDirection: 'row',
          alignItems: 'center',
          marginBottom: props.label != null
            ? 8
            : 0,
        }}
      >
        {props.label != null
          ? (
              <Text style={[
                tokens.headline.type(),
                { color: c().headline },
              ]}
              >{props.label}
              </Text>
            )
          : null}
      </View>
      <If when={mode() === 'dial'}>
        <TimePicker
          value={committed()}
          onChange={next => commit(next)}
          variant={props.variant}
          phase={phase()}
          onPhaseChange={next => phase.set(next)}
          autoSwitchToMinute={props.autoSwitchToMinute}
          disabled={props.disabled}
          vibrant={props.vibrant}
          contained={false}
          accessibilityLabel={props.accessibilityLabel}
          supportingText={props.supportingText}
          testID={props.testID
            ? `${props.testID}-clock`
            : undefined}
        />
      </If>
      <If when={mode() === 'input'}>
        <TimeInput
          value={committed()}
          onChange={next => commit(next)}
          variant={props.variant}
          disabled={props.disabled}
          vibrant={props.vibrant}
          accessibilityLabel={props.accessibilityLabel}
          supportingText={props.supportingText}
          steppers={false}
          testID={props.testID
            ? `${props.testID}-input`
            : undefined}
        />
      </If>
      {/* guidelines.md "Toggle between dial & input": the keyboard icon
          sits in the lower left. The 48dp frame is the hub target. */}
      <View
        style={{
          flexDirection: 'row',
          justifyContent: 'flex-start',
          marginTop: 8,
        }}
      >
        <IconButton
          variant="standard"
          disabled={props.disabled}
          style={{ width: CONTROL_TARGET, height: CONTROL_TARGET }}
          icon={(
            <ToggleGlyph
              name={mode() === 'dial'
                ? 'keyboard'
                : 'clock'}
              size={24}
            />
          )}
          accessibilityLabel={mode() === 'dial'
            ? 'Toggle input picker'
            : 'Toggle dial picker'}
          onPress={() => setMode(mode() === 'dial'
            ? 'input'
            : 'dial')}
          testID={props.testID
            ? `${props.testID}-toggle`
            : 'timepicker-toggle'}
        />
      </View>
    </View>
  )
}

// ---------------------------------------------------------------------------
// TimeScroll (the Expressive scrolling hour/minute fields)
// ---------------------------------------------------------------------------

export interface TimeScrollProps {
  /** Selected time ("HH:MM"); `undefined` renders 00:00. */
  value?: string
  onChange?: (next: string) => void
  variant?: TimePickerVariant
  disabled?: boolean
  /** Default false: the uncontained form is androidx's toggle overload. */
  contained?: boolean
  /** Shows the container fill/shadow (defaults to `contained`). */
  label?: string
  supportingText?: string
  accessibilityLabel?: string
  testID?: string
  class?: string
  style?: any
}

/**
 * The MD3 Expressive scroll time picker: two wheel fields, hours and
 * minutes, in the vibrant style (androidx TimeScroll / ScrollField.kt).
 */
export function TimeScroll(props: TimeScrollProps) {
  const tokens = useCompTokens<TimePickerTokenContract>(TIME_PICKER_TOKEN_NAME, TIME_PICKER_TOKENS)
  const inputTokens = useCompTokens<TimeInputTokenContract>(TIME_INPUT_TOKEN_NAME, TIME_INPUT_TOKENS)
  const md = useMaterialTheme()
  const variant = (): TimePickerVariant => props.variant ?? 24
  const is24 = () => variant() === 24
  const groupLabel = () => props.accessibilityLabel ?? props.label ?? 'Time'
  const hourValue = signal(0)
  const minuteValue = signal(0)
  const period = signal<AmPm>('AM')
  let lastEmitted: string | undefined = normalizeTime(props.value)

  const seed = (t: string | undefined) => {
    const p = parseTime(t ?? '00:00') ?? { hour: 0, minute: 0 }
    hourValue.set(p.hour)
    minuteValue.set(p.minute)
    period.set(p.hour < 12
      ? 'AM'
      : 'PM')
  }
  effect(() => {
    const norm = normalizeTime(props.value)
    if (norm === lastEmitted)
      return
    lastEmitted = norm
    seed(norm)
  })
  seed(lastEmitted)

  const commit = (h: number, m: number) => {
    const next = formatTime(h, m)
    if (next === lastEmitted)
      return
    lastEmitted = next
    props.onChange?.(next)
  }
  const setHour = (h: number) => {
    const next = ((h % 24) + 24) % 24
    hourValue.set(next)
    period.set(next < 12
      ? 'AM'
      : 'PM')
    commit(next, minuteValue())
  }
  const setMinute = (m: number) => {
    const next = ((m % 60) + 60) % 60
    minuteValue.set(next)
    commit(hourValue(), next)
  }

  const m = () =>
    timePickerMetrics(
      { picker: tokens, input: inputTokens },
      {
        kind: 'scroll',
        vibrant: true,
        contained: props.contained,
        is24: is24(),
      },
    )
  const c = () => timePickerColors({ picker: tokens, input: inputTokens }, { vibrant: true })
  const itemH = () => m().itemH

  /**
   * The item's text: 12h hours read 1..12 (androidx scrolls 12 items), the
   * 24h clock reads 0..23, minutes are zero-padded.
   */
  const hourItems = () => (is24()
    ? 24
    : 12)
  const hourIndex = () => {
    const h = hourValue()
    return is24()
      ? h
      : h % 12 === 0
        ? 11
        : (h % 12) - 1
  }
  const hourAt = (index: number) => (is24()
    ? index
    : index + 1)
  const hourFromIndex = (index: number) => {
    if (is24())
      return index
    return from12h(index + 1, period()) ?? hourValue()
  }

  return (
    <View
      testID={props.testID}
      class={props.class}
      style={[
        {
          flexDirection: 'column',
          alignItems: 'center',
          padding: props.contained === true
            ? m().padding
            : 0,
          backgroundColor: props.contained === true
            ? c().container
            : undefined,
          borderRadius: props.contained === true
            ? cornerRadiusFrom(md, m().containerShape, 0)
            : undefined,
          ...(props.contained === true && m().containerElevation.boxShadow
            ? { boxShadow: m().containerElevation.boxShadow }
            : {}),
        },
        props.style,
      ]}
    >
      {props.label != null
        ? (
            <View style={{ alignSelf: 'stretch', marginBottom: 8 }}>
              <Text style={[
                tokens.headline.type(),
                { color: c().headline },
              ]}
              >{props.label}
              </Text>
            </View>
          )
        : null}
      <View style={{ flexDirection: 'row', alignItems: 'center' }}>
        <ScrollField
          count={hourItems()}
          value={hourIndex()}
          onValueChange={index => setHour(hourFromIndex(index))}
          formatItem={index => String(hourAt(index))}
          itemHeight={itemH()}
          height={m().fieldH}
          width={m().fieldW}
          shape={tokens.vibrant.fieldShape() as CornerToken}
          containerColor={c().scrollContainer}
          contentColor={c().scrollContent}
          selectedContentColor={c().scrollSelectedContent}
          itemTypeRole={SCROLL_LABEL_TYPE_ROLE}
          selectedTypeRole={SCROLL_LABEL_TYPE_ROLE}
          selectedTypeSet="baseline"
          disabled={props.disabled}
          disabledContainerColor={c().scrollContainer}
          disabledContentColor={withAlpha(c().scrollContent, DISABLED_CONTENT_OPACITY)}
          disabledSelectedContentColor={withAlpha(c().scrollContent, DISABLED_CONTENT_OPACITY)}
          accessibilityLabel={`${groupLabel()} — hour`}
          testID={props.testID
            ? `${props.testID}-hour`
            : 'hour'}
        />
        <View style={{ width: m().sepW, alignItems: 'center', justifyContent: 'center' }}>
          <Text
            style={[
              tokens.timeSelector.separator.type(),
              { textAlign: 'center', color: c().inputSeparator },
            ]}
          >
            :
          </Text>
        </View>
        <ScrollField
          count={60}
          value={minuteValue()}
          onValueChange={setMinute}
          formatItem={index => String(index).padStart(2, '0')}
          itemHeight={itemH()}
          height={m().fieldH}
          width={m().fieldW}
          shape={tokens.vibrant.fieldShape() as CornerToken}
          containerColor={c().scrollContainer}
          contentColor={c().scrollContent}
          selectedContentColor={c().scrollSelectedContent}
          itemTypeRole={SCROLL_LABEL_TYPE_ROLE}
          selectedTypeRole={SCROLL_LABEL_TYPE_ROLE}
          selectedTypeSet="baseline"
          disabled={props.disabled}
          disabledContainerColor={c().scrollContainer}
          disabledContentColor={withAlpha(c().scrollContent, DISABLED_CONTENT_OPACITY)}
          disabledSelectedContentColor={withAlpha(c().scrollContent, DISABLED_CONTENT_OPACITY)}
          accessibilityLabel={`${groupLabel()} — minute`}
          testID={props.testID
            ? `${props.testID}-minute`
            : 'minute'}
        />
        <If when={!is24()}>
          <PeriodSelector
            value={period}
            onSelect={(next) => {
              period.set(next)
              setHour(from12h(dialFaceHour(hourValue()), next) ?? hourValue())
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
            labelType={() => tokens.periodSelector.labelText.type()}
            outlineWidth={tokens.periodSelector.outline.width()}
            startGap={tokens.vibrant.periodTogglePadding()}
            testID={props.testID
              ? `${props.testID}-ampm`
              : 'timepicker-ampm'}
          />
        </If>
      </View>
      {props.supportingText != null
        ? (
            <View style={{ alignSelf: 'stretch', marginTop: SUPPORTING_TEXT_TOP_GAP }}>
              <Text style={[
                tokens.supportingText.type(),
                { color: c().supporting },
              ]}
              >
                {props.supportingText}
              </Text>
            </View>
          )
        : null}
    </View>
  )
}

// ---------------------------------------------------------------------------
// TimePickerDialog (modal draft + confirm)
// ---------------------------------------------------------------------------

export interface TimePickerDialogProps {
  /** Whether the dialog shows. */
  open: boolean
  /**
   * Called when the scrim is tapped or Escape pressed (closing is the
   * caller's job).
   */
  onDismiss?: () => void
  /** The committed time (local 24-hour "HH:MM"); `undefined` = none. */
  value?: string
  /**
   * Called when `confirm` is pressed, with the draft (may be `undefined`
   * — confirming with nothing entered commits a clear). Confirm only runs
   * while the inner buffers are valid or valid-empty (see the DRAFT +
   * CONFIRM POLICY in this file's header).
   */
  onChange?: (next: string | undefined) => void
  /** Clock for the inner picker: 24 (default) or 12. */
  variant?: TimePickerVariant
  /**
   * Which picker the card hosts: the text input (default — every existing
   * call site keeps its ids and behaviour) or the clock dial.
   */
  mode?: 'input' | 'dial'
  /** Stepper step for the inner TimeInput (see TimeInputProps). */
  minuteStep?: number
  /** Dialog title (default "Select time"). */
  headline?: string
  /**
   * The commit action; its `onPress` runs after the draft is committed via
   * `onChange` (close the dialog there). Omit for a look-at-only dialog.
   */
  confirm?: { label: string, onPress: () => void }
  /**
   * The visible Cancel action — the hub's text-button pair: guidelines.md
   * "Text buttons are used to exit the dialog (Cancel) and save the
   * selector input (OK)", accessibility.md's dial/input tables "Cancel
   * button | Cancel | Button". Default: shown (label "Cancel") when the
   * dialog has a dismiss path; its press reports `onPress` if given, else
   * `onDismiss`, through the same keyboard-dismiss-first path as
   * Escape/scrim, so the draft is never committed by a cancel. `false`
   * hides it; a look-at-only dialog with neither this nor `onDismiss`
   * renders no Cancel (there is nothing to cancel).
   */
  cancel?: { label?: string, onPress?: () => void } | false
  testID?: string
  /** Extra classes for the card, merged after the component's own. */
  class?: string
  /** Style passthrough for the card. */
  style?: any
}

/**
 * The card's enter: fades in while growing from 80% (the M3 dialog
 * scale-in — the same documented approximation as ./dialog's; neither
 * source tokenizes dialog motion).
 */
function cardEnter(timing: TimingPairing): import('nsh').MotionSpec {
  return {
    duration: timing.duration,
    easing: timing.easing,
    keyframes: {
      opacity: [0, 1],
      scale: [0.8, 1],
    },
  }
}

/**
 * The card's exit: the mirror image (the exit never returns to the enter
 * scale's 80%).
 */
function cardExit(timing: TimingPairing): import('nsh').MotionSpec {
  return {
    duration: timing.duration,
    easing: timing.easing,
    keyframes: {
      opacity: [1, 0],
      scale: [1, 0.9],
    },
  }
}

/**
 * The legacy fixed card width, kept as the FLOOR: the 12h fields row
 * (96+24+96+12+52 = 280dp of content) plus the card's 48dp padding is
 * exactly 328 — the official container width is dynamic above it.
 */
const CARD_MIN_WIDTH = 328

/**
 * The dialog's dial needs the 256dp face plus the card chrome (headline,
 * draft line, quick picks, action row, 24dp padding and the 16dp gaps) — the
 * docs publish no number (§Adaptive design only says "when there isn't
 * enough vertical real estate"). Derived from those rows: the portrait
 * (stacked) form is ~680pt tall (48 padding + 32 headline + 20 draft + 64
 * gaps + [24+80+36+256+24] picker + 32 chips + 40 actions), the landscape
 * (side-by-side) form ~540 (the picker collapses to the 256 face + padding).
 * Below its form's threshold the dialog falls back to the input picker
 * (§Density: "use an input picker", never density on the dial).
 */
const DIALOG_DIAL_MIN_PORTRAIT = 680
const DIALOG_DIAL_MIN_LANDSCAPE = 540

/**
 * Modal time picker (input-mode; no clock dial): the md.comp.dialog
 * wrapper (surface-container-high card at M3 Level 3, extra-large corners,
 * 24dp padding; scrim = the dialog set's androidx 32%) holding the headline, the draft
 * in both clocks, a TimeInput bound to the draft, quick-pick chips (Now /
 * 09:00 / 12:00 / 18:00) and the confirm action. Draft semantics match
 * DatePickerDialog: edits touch only the draft; the draft seeds from
 * `value` at each open (the overlay mounts fresh per open — a garbage
 * `value` seeds no draft); confirm commits it — an `undefined` draft
 * commits a clear. Confirm is gated by the inner TimeInput's
 * visible-buffer validity: invalid buffers (garbage or a half-filled pair)
 * disable it and are refused in the commit path too, so a confirm can
 * never commit text other than what the user sees (see the VISIBLE-BUFFER
 * VALIDITY and DRAFT + CONFIRM POLICY headers).
 */
export function TimePickerDialog(props: TimePickerDialogProps) {
  // The overlay mounts when opened and STAYS mounted until its surface's
  // exit animation finishes (the overlay reports back via `onExited`):
  // the unmount decision lives with the motions, so a close always
  // animates out (the dialog.tsx machinery). The native modal layer
  // (foundation/modal-surface) is held open for the whole exit
  // (`ModalSurface.open` follows `mounted`, not `props.open`).
  const mounted = signal(false)
  effect(() => {
    if (props.open)
      mounted.set(true)
  })

  // One dismissal path for the native modal attempts (Escape/back through
  // ModalSurface's onCancel), the family's own scrim press and the Cancel
  // action: keyboard first, then the caller closes. The caller's
  // `onDismiss` is optional: without it an attempt is refused and the layer
  // stays up.
  const dismiss = () => {
    Keyboard.dismiss()
    props.onDismiss?.()
  }

  // Escape is the ONE native attempt a focused form field swallows: the
  // platform's input editing consumes the keydown before the modal's cancel,
  // so the family keeps a focus-independent binding on top of
  // ModalSurface's native onCancel (the audited dialog.tsx rule;
  // when:"always", cleanup on close/unmount). Back, the backdrop press and a
  // sheet swipe are the native layer's attempts.
  effect(() => {
    if (!props.open)
      return
    const unbind = keymap.bind('escape', dismiss, { when: 'always' })
    cleanup(unbind)
  })

  return (
    <If when={mounted()}>
      <ModalSurface
        open={mounted()}
        onDismissAttempt={dismiss}
        placement="center"
      >
        <TimePickerDialogOverlay
          {...props}
          onDismissAttempt={dismiss}
          onExited={() => mounted.set(false)}
        />
      </ModalSurface>
    </If>
  )
}

/**
 * Props of the mounted dialog surface: the dialog's own plus the unmount
 * report and the family's own scrim-report channel. `{...props}` keeps every
 * prop a getter, so the surface follows `open` reactively
 * (jsx-and-components.md §Spreading props).
 */
type TimePickerDialogOverlayProps = TimePickerDialogProps & {
  onExited: () => void
  /** The scrim press reports its reason through the same channel. */
  onDismissAttempt: (reason: 'backdrop') => void
}

/**
 * The dialog surface: scrim + card, each with its own motion. Mounted
 * fresh per open (TimePickerDialog's `<If>` re-creates it), so the enter
 * motions replay on every opening AND the draft seeds from the current
 * `value` at mount — the DRAFT + CONFIRM POLICY's re-seed-on-open.
 */
function TimePickerDialogOverlay(props: TimePickerDialogOverlayProps) {
  const tokens = useCompTokens<TimeInputTokenContract>(TIME_INPUT_TOKEN_NAME, TIME_INPUT_TOKENS)
  // The dialog card's own tokens (the draft line uses the DIALOG set's
  // supporting-text row, the cross-family borrow recorded in
  // behavior.quickPicks) — read from the definition, never from its data.
  const dialogTokens = useCompTokens<DialogTokenContract>(DIALOG_TOKEN_NAME, DIALOG_TOKENS)
  // The reading scope for the scrim spring (sys.motion overrides).
  const md = useMaterialTheme()
  // The scrim: one opacity spring on the default-effects token (see
  // createSpringFade; NOT the enter/exit screen pairings, which snap an
  // opacity).
  const scrim = createSpringFade('defaultEffects', md)
  const card = createMotion({
    enter: cardEnter(enterOverlayFrom(md)),
  })

  // The draft + its validity are the overlay's own state: a fresh mount
  // per open seeds both (draft from `value` — read ONCE here, at mount,
  // i.e. at open time; validity always starts true).
  const draft = signal<string | undefined>(normalizeTime(props.value))
  const draftValid = signal(true)

  // Exit bookkeeping (the dialog.tsx pattern): `exiting` marks an exit in
  // flight (a re-open then reverses from the held progress, specFromCurrent); `seq`
  // invalidates stale exits — only the LATEST exit may report the unmount.
  let exiting = false
  const seq = { n: 0 }
  effect(() => {
    if (props.open) {
      seq.n++
      scrim.fadeIn() // re-targets an in-flight exit smoothly (one spring)
      if (exiting) {
        exiting = false
        void (async () => {
          card.play(await specFromCurrent(card, cardEnter(enterOverlayFrom(md))))
        })()
      }
      return
    }
    exiting = true
    const s = seq.n
    void (async () => {
      await Promise.all([
        scrim.fadeOut(),
        card.play(await specFromCurrent(card, cardExit(exitOverlayFrom(md)))),
      ])
      // Only the latest exit unmounts, and only while still closed.
      if (s === seq.n && !props.open)
        props.onExited()
    })()
  })

  const draftText = () => {
    const d = draft()
    return d === undefined
      ? 'No time selected'
      : `${d} · ${format12h(d) ?? d}`
  }

  const commit = () => {
    // Guard under the disabled button (the DatePickerDialog pattern): a
    // pair that went invalid between renders can never commit text the
    // user isn't seeing.
    if (!draftValid())
      return
    Keyboard.dismiss()
    props.onChange?.(draft())
    props.confirm?.onPress()
  }

  // accessibility.md §Initial focus: "When a dialog appears, focus should
  // automatically land on the first interactive element within the dialog."
  // The first field reports its native ref from either picker (the input's
  // hour field / the dial's active display field); this pass sets the
  // screen-reader focus AND the keyboard focus (the native layer has no
  // auto-focus of its own, and no field carries `autoFocus` that could steal
  // it). Guarded to run once per open.
  let firstNode: InputRef | undefined
  let focusedInitial = false
  effect(() => {
    if (!props.open || focusedInitial)
      return
    const node = firstNode
    if (!node)
      return
    focusedInitial = true
    setAccessibilityFocus(node)
    node.focus()
  })

  /**
   * The layout the dialog would use for the dial (auto: landscape when the
   * window is wider than tall), and whether the dial chrome fits its form's
   * height. The fallback is the input picker, per guidelines.md §Adaptive
   * design / §Density; the face is never shrunk or scrolled.
   */
  const horizontal = () => {
    const win = windowSize()
    return win.width > win.height
  }
  const dialFits = () => windowSize().height >= (horizontal()
    ? DIALOG_DIAL_MIN_LANDSCAPE
    : DIALOG_DIAL_MIN_PORTRAIT)
  const dialMode = () => props.mode === 'dial' && dialFits()

  /** The visible Cancel (the hub's text-button pair); see the prop docs. */
  const cancelVisible = () => props.cancel !== false
    && (props.onDismiss !== undefined
      || (typeof props.cancel === 'object' && props.cancel.onPress !== undefined))
  const cancelLabel = () => typeof props.cancel === 'object'
    ? props.cancel.label ?? 'Cancel'
    : 'Cancel'
  const cancelPress = () => {
    Keyboard.dismiss()
    const custom = typeof props.cancel === 'object'
      ? props.cancel.onPress
      : undefined
    if (custom)
      custom()
    else
      props.onDismiss?.()
  }

  // Quick picks: unambiguous 24h labels regardless of the dialog's clock
  // (the draft line renders the current clock's form). LEGACY ADDITIONS —
  // no official rows.
  const quickPicks: { label: string, time: string | undefined, id: string }[] = [
    { label: 'Now', time: undefined, id: 'now' }, // resolved at press time
    { label: '09:00', time: '09:00', id: '0900' },
    { label: '12:00', time: '12:00', id: '1200' },
    { label: '18:00', time: '18:00', id: '1800' },
  ]

  return (
    <>
      {/* The family's scrim + card INSIDE the native modal popup (the
         ModalSurface centers the card; the scrim fills the layer). The
         scrim: M3 black @ 32% (androidx ScrimTokens.ContainerOpacity =
          0.32f; the time set has no scrim rows). A BACKDROP, not a control:
          it takes the outside press and reports it through the family's
          dismissal channel (`onDismissAttempt('backdrop')`), and is hidden
          from assistive tech and the Tab order (the audited dialog.tsx
          pattern — a labelled pressable scrim would be ONE iOS element and
          hide the card's controls). */}
      <View
        testID={props.testID
          ? `${props.testID}-scrim`
          : undefined}
        focusable={false}
        accessibilityElementsHidden
        importantForAccessibility="no-hide-descendants"
        onPress={() => props.onDismissAttempt('backdrop')}
        style={[
          {
            position: 'absolute',
            left: 0,
            top: 0,
            right: 0,
            bottom: 0,
            backgroundColor: tokens.dialog.scrim(),
          },
          scrim.style,
        ]}
      />
      <View
        testID={props.testID}
        role="group"
        accessibilityLabel={props.headline ?? 'Select time'}
        focusable={false}
        class={props.class}
        style={[
          {
            alignSelf: 'center',
            minWidth: CARD_MIN_WIDTH,
            flexDirection: 'column',
            rowGap: 16,
            paddingTop: CARD_PADDING,
            paddingLeft: CARD_PADDING,
            paddingRight: CARD_PADDING,
            paddingBottom: CARD_PADDING,
            borderRadius: cornerRadiusFrom(md, tokens.container.shape(), CARD_MIN_WIDTH),
            backgroundColor: tokens.container.color(),
            ...(tokens.container.elevation().boxShadow
              ? { boxShadow: tokens.container.elevation().boxShadow }
              : {}),
          },
          card.style,
          props.style,
        ]}
      >
        <View testID={props.testID
          ? `${props.testID}-headline`
          : undefined}
        >
          <Text style={[
            dialogTokens.headline.type(),
            {
              color: tokens.dialog.title(),
            },
          ]}
          >
            {props.headline ?? 'Select time'}
          </Text>
        </View>
        <View testID={props.testID
          ? `${props.testID}-draft`
          : undefined}
        >
          <Text
            style={[
              dialogTokens.supportingText.type(),
              {
                color: tokens.dialog.supportingText(),
              },
            ]}
          >
            {draftText()}
          </Text>
        </View>
        <If when={dialMode()}>
          {/* The dial can express a complete time only, so nothing can be
             invalid: confirm stays enabled (draftValid starts true; only the
             input path flips it). The dial mounts as `<testID>-clock` so its
             number ids (`<testID>-clock-dial-hour-7`) never collide with the
             card's own testID. Its active display field reports the native
             ref for the initial-focus pass. */}
          <TimePicker
            value={draft()}
            onChange={next => draft.set(next)}
            variant={props.variant}
            activeFieldRef={(node) => {
              firstNode = node
            }}
            testID={props.testID
              ? `${props.testID}-clock`
              : undefined}
          />
        </If>
        <If when={!dialMode()}>
          {/* The input picker: the explicit `mode="input"` and the
             CONSTRAINED-viewport fallback (guidelines.md §Adaptive design /
             §Density: use an input picker, never density or scrolling on a
             dial that cannot fit — the thresholds above). Its visible-buffer
             validity gates confirm exactly like the standalone input mode;
             the hour field reports the initial-focus ref. */}
          <TimeInput
            value={draft()}
            onChange={next => draft.set(next)}
            onValidityChange={valid => draftValid.set(valid)}
            variant={props.variant}
            minuteStep={props.minuteStep}
            initialFocusRef={(node) => {
              firstNode = node
            }}
            testID={props.testID
              ? `${props.testID}-input`
              : undefined}
          />
        </If>
        <View style={{
          flexDirection: 'row',
          flexWrap: 'wrap',
          columnGap: 8,
          rowGap: 8,
        }}
        >
          {quickPicks.map(pick => (
            <Chip
              variant="suggestion"
              label={pick.label}
              onPress={() => draft.set(pick.time ?? nowTime())}
              testID={props.testID
                ? `${props.testID}-${pick.id}`
                : undefined}
            />
          ))}
        </View>
        {cancelVisible() || props.confirm != null
          ? (
              <View style={{ flexDirection: 'row', justifyContent: 'flex-end', columnGap: DIALOG_ACTIONS_GAP }}>
                {cancelVisible()
                  ? (
                      /* The hub's Cancel text button (accessibility.md's
                         dial/input tables; guidelines.md's Cancel/OK pair):
                         it dismisses through the family path and never
                         commits the draft. */
                      <Button
                        variant="text"
                        size="sm"
                        label={cancelLabel()}
                        onPress={cancelPress}
                        testID={props.testID
                          ? `${props.testID}-cancel`
                          : undefined}
                      />
                    )
                  : null}
                {props.confirm != null
                  ? (
                      <Button
                        variant="text"
                        size="sm"
                        label={props.confirm.label}
                        disabled={!draftValid()}
                        onPress={commit}
                        testID={props.testID
                          ? `${props.testID}-confirm`
                          : undefined}
                      />
                    )
                  : null}
              </View>
            )
          : null}
      </View>
    </>
  )
}
