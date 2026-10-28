/**
 * MD3 time pickers for nsh: `TimeInput` (the official **text-input mode**)
 * and `TimePickerDialog` (a modal draft + confirm around it).
 *
 * ## HONESTY — what is implemented (read before use)
 *
 * The official Compose trio is `TimePicker` (a **clock dial** with drag
 * selection, toggled to a text-input mode), `TimeInput` (text-input only)
 * and `TimePickerDialog` (a dialog surface around either), plus the
 * Expressive `VibrantTimePickerDialog` (docs/expressive-matrix.md, Input
 * section). We ship the **input-mode pair**: TimeInput + TimePickerDialog.
 * **The clock dial is not implemented**: dial hit-testing (angle→minute
 * mapping, the inner/outer AM/PM ring split) needs drag gestures over a
 * Canvas that we cannot yet verify reliably headlessly, and a half-working
 * dial is worse than an excellent field. This header, the README row and
 * the matrix all say so — nothing here claims to be a full TimePicker.
 *
 * Also not implemented: second granularity, the official
 * display-mode/layout-type/selection-mode enums, and
 * `VibrantTimePickerDialog`. AM/PM labels are en-US only. Keyboard: the
 * fields are real inputs (Tab reachable); the hour field's return key
 * moves focus to the minute field, whose return key blurs (a standalone
 * field has no confirm to reach).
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
 * midnight); typed and quick-picked times need not align with the step —
 * the same policy as the official text-input mode, where the step belongs
 * to the dial we do not have. It is a UI knob, not a trusted number, and
 * goes through the progress-style input policy (`clampStepMinutes` in
 * ./time): NaN/±Infinity → 1; <1 → 1 (after rounding); >60 → 60 — garbage
 * can never reach `stepTime` and format a "NaN:NaN" draft.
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
 * ## DRAFT + CONFIRM POLICY (TimePickerDialog)
 *
 * DatePickerDialog semantics: the draft is seeded from `value` when the
 * dialog opens, edits (typing, steppers, quick-pick chips) touch only the
 * draft, and `confirm` commits it via `onChange` — an `undefined` draft
 * commits a clear, the documented erase path. Confirm tracks the embedded
 * TimeInput's visible-buffer validity (`onValidityChange`): while the user
 * sits on an invalid pair (garbage or half-filled — "25", or "13" on the
 * 12h face, or an hour with no minute), confirm is disabled AND the commit
 * path refuses (defense in depth, the DatePickerDialog pattern), so the
 * dialog can never commit something other than the text the user sees.
 * Valid states — a complete time or valid-empty — keep confirm enabled;
 * confirming valid-empty commits the clear. Reopening re-seeds the draft
 * from `value` and resets confirm to enabled (fresh buffers are always
 * valid or valid-empty). Every close path — scrim tap, Escape, confirm —
 * dismisses the keyboard first, and Escape is bound while open with
 * `when: "always"` (exactly the dialog.tsx pattern; see that header for
 * the keymap.rs `edits_text` reason the default binding would drop Escape
 * while a field holds keyboard focus).
 *
 * a11y: the inputs carry "… — hour" / "… — minute" labels (prefixed by
 * `accessibilityLabel` or `label`, default "Time") and report through the
 * inputs' own semantics; the AM/PM toggle is a segmented button with text
 * segments. There is no dial, so no dial semantics are announced either.
 */

import { cleanup, effect, Keyboard, keymap, signal, Text, View } from "nsh";
import { Input } from "nsh/base";
import type { YNode } from "nsh";

import { Button, IconButton } from "./button";
import { Chip } from "./chip";
import { Icon } from "./icon";
import { SegmentedButton } from "./segmented-button";
import { clampStepMinutes, formatTime, format12h, from12h, normalizeTime, nowTime, parseTime, stepTime, to12h } from "./time";
import type { AmPm } from "./time";
import { ELEVATION } from "./tokens";
import { TYPESCALE, typeStyle } from "./typography";

// Public time-math surface, re-exported so the barrel keeps exposing these
// through ./time-picker. Implementations live in ./time (internal module —
// see its header), the time twin of ./calendar feeding ./date-picker.
export { format12h, formatTime, isValidTime, normalizeTime, parseTime } from "./time";
export type { AmPm } from "./time";

/** Clock face: 24-hour (default) or 12-hour with an AM/PM segment. */
export type TimePickerVariant = 24 | 12;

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
  /** Minutes each +/- stepper press moves by (default 1; 5 is a useful
   * coarse step). Steppers only — typed/quick-picked times need not align.
   * Clamped through `clampStepMinutes`: NaN/±Infinity → 1, otherwise
   * rounded and clamped into 1..60. */
  minuteStep?: number;
  /** Shows the +/- minute steppers (default true). */
  steppers?: boolean;
  /** Blocks edits, the segment and the steppers; dims everything. */
  disabled?: boolean;
  /** Optional small caption above the fields; also the a11y prefix for the
   * two inputs ("Time — hour"). No visible label by default (the M3 time
   * input has none); the a11y prefix still defaults to "Time". */
  label?: string;
  /** Overrides the a11y prefix for both inputs and the steppers. */
  accessibilityLabel?: string;
  /** Caller-driven error state: error borders + error supporting text
   * (wins over focus, loses to nothing — same precedence as TextField). */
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

/** The MD3 time input: two outlined hh/mm boxes (the official text-input
 * mode), optionally with an AM/PM segment and +/- steppers. */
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

  // "Garbage while typing" = non-empty buffer that doesn't parse. Shows the
  // error border (per the TextField conventions) but never reaches onChange.
  const hourInvalid = () => hhText() !== "" && hourField(hhText()) === null;
  const mmInvalid = () => mmText() !== "" && minuteField(mmText()) === null;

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
  // (both explain a gated confirm). The per-field rings stay keyed to
  // garbage only — an empty field is unfinished, not an error.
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

  // One outlined box per field (the TextField look, compact): 1px md-outline
  // border that becomes a 2px primary (focused) / error ring — the ring is
  // an absolute overlay so the border-width swap never shifts layout.
  const boxClasses = (bad: boolean) =>
    `relative h-14 w-16 flex-col justify-center rounded-md-md border disabled:border-md-on-surface/12 ${
      bad || props.error ? "border-md-error" : "border-md-outline"
    }`;
  const ringClasses = (bad: boolean) =>
    `absolute inset-0 rounded-md-md border-2 ${bad || props.error ? "border-md-error" : "border-md-primary"}`;
  const inputClasses =
    "w-full bg-transparent text-center text-md-headline-sm text-md-on-surface placeholder:text-md-on-surface-variant disabled:text-md-on-surface disabled:opacity-38";

  return (
    <View testID={props.testID} class={`flex-col gap-2 ${props.class ?? ""}`} style={props.style}>
      {props.label != null ? (
        <Text class="text-md-body-sm text-md-on-surface-variant" style={typeStyle(TYPESCALE.bodySm)}>
          {props.label}
        </Text>
      ) : null}
      <View disabled={props.disabled} class="flex-row flex-wrap items-center gap-x-3 gap-y-2">
        <View disabled={props.disabled} class={boxClasses(hourInvalid())}>
          <If when={hourFocused() || hourInvalid() || props.error}>
            <View pointerEvents="none" class={ringClasses(hourInvalid())} />
          </If>
          <Input
            value={hhText()}
            onChange={(raw) => {
              hhText.set(digits(raw));
              commit();
            }}
            onFocus={() => hourFocused.set(true)}
            onBlur={blurHour}
            // Return key walks hh → mm; mm's return blurs (no confirm to
            // reach from a standalone field).
            onSubmit={() => mmNode?.focus()}
            placeholder="hh"
            keyboardType="number-pad"
            maxLength={2}
            disabled={props.disabled}
            readonly={props.disabled}
            accessibilityLabel={hourA11y()}
            class={inputClasses}
            testID={props.testID ? `${props.testID}-hour` : undefined}
          />
        </View>
        <View disabled={props.disabled} class={boxClasses(mmInvalid())}>
          <If when={mmFocused() || mmInvalid() || props.error}>
            <View pointerEvents="none" class={ringClasses(mmInvalid())} />
          </If>
          <Input
            ref={(node: YNode) => {
              mmNode = node;
            }}
            value={mmText()}
            onChange={(raw) => {
              mmText.set(digits(raw));
              commit();
            }}
            onFocus={() => mmFocused.set(true)}
            onBlur={blurMinute}
            placeholder="mm"
            keyboardType="number-pad"
            maxLength={2}
            disabled={props.disabled}
            readonly={props.disabled}
            accessibilityLabel={mmA11y()}
            class={inputClasses}
            testID={props.testID ? `${props.testID}-minute` : undefined}
          />
        </View>
        <If when={is12()}>
          <SegmentedButton
            options={[
              { id: "AM", label: "AM", disabled: props.disabled },
              { id: "PM", label: "PM", disabled: props.disabled },
            ]}
            value={[ampm()]}
            size="sm"
            onChange={(next) => {
              const id = next[0];
              ampm.set(id === "PM" ? "PM" : "AM");
              commit();
            }}
            testID={props.testID ? `${props.testID}-ampm` : undefined}
          />
        </If>
        <If when={props.steppers !== false}>
          <View class="flex-row items-center gap-1">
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
        </If>
      </View>
      {invalid() ? (
        <Text
          class="text-md-body-sm text-md-error"
          style={typeStyle(TYPESCALE.bodySm)}
          testID={props.testID ? `${props.testID}-error` : undefined}
        >
          Enter a valid time: {is12() ? "hour 1–12" : "hour 0–23"}, minute 0–59.
        </Text>
      ) : props.supportingText != null ? (
        <Text
          class={`text-md-body-sm ${props.error ? "text-md-error" : "text-md-on-surface-variant"}`}
          style={typeStyle(TYPESCALE.bodySm)}
        >
          {props.supportingText}
        </Text>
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
  /** Clock for the inner TimeInput: 24 (default) or 12. */
  variant?: TimePickerVariant;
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

/** Modal time picker (input-mode; no clock dial): the Dialog surface (scrim
 * + surface-container-high card resting at M3 Level 3 — the dual key+ambient
 * `ELEVATION.L3` shadow, ./tokens; mapping table §276, L3 row "time
 * pickers", Escape with `when:"always"`) holding a
 * headline, the draft in both clocks, a TimeInput bound to the draft,
 * quick-pick chips (Now / 09:00 / 12:00 / 18:00) and the confirm action.
 * Draft semantics match DatePickerDialog: edits touch only the draft;
 * reopening re-seeds it from `value` (a garbage `value` seeds no draft);
 * confirm commits it — an `undefined` draft commits a clear. Confirm is
 * gated by the inner TimeInput's visible-buffer validity: invalid buffers
 * (garbage or a half-filled pair) disable it and are refused in the commit
 * path too, so a confirm can never commit text other than what the user
 * sees (see the VISIBLE-BUFFER VALIDITY and DRAFT + CONFIRM POLICY headers). */
export function TimePickerDialog(props: TimePickerDialogProps) {
  const draft = signal<string | undefined>(normalizeTime(props.value));
  // The embedded TimeInput's visible-buffer validity, via onValidityChange.
  // Starts true — seeded buffers are always valid or valid-empty.
  const draftValid = signal(true);

  // Re-seed the draft from the committed value every time the dialog opens
  // (the DatePickerDialog pattern) and reset confirm with it: a fresh
  // TimeInput seeds valid-or-empty buffers, and a stale invalid flag from
  // a previous open (dismissed mid-edit) must not disable the fresh one.
  effect(() => {
    if (props.open) {
      draft.set(normalizeTime(props.value));
      draftValid.set(true);
    }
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
  // (the draft line renders the current clock's form).
  const quickPicks: { label: string; time: string | undefined; id: string }[] = [
    { label: "Now", time: undefined, id: "now" }, // resolved at press time
    { label: "09:00", time: "09:00", id: "0900" },
    { label: "12:00", time: "12:00", id: "1200" },
    { label: "18:00", time: "18:00", id: "1800" },
  ];

  return (
    <If when={props.open}>
      <View
        /* M3 scrim: black @ 32% opacity — androidx material3 ScrimTokens.ContainerOpacity = 0.32f (Scrim.kt ScrimDefaults.color). */
        class="absolute inset-0 z-50 justify-center bg-md-scrim/32"
        onPress={dismiss}
        testID={props.testID ? `${props.testID}-scrim` : undefined}
        accessibilityLabel={props.headline ?? "Select time"}
        role="alert"
      >
        <View
          testID={props.testID}
          onPress={() => {}}
          focusable={false}
          class={`w-[328px] flex-col gap-4 self-center rounded-md-xl bg-md-surface-container-high p-6 ${props.class ?? ""}`}
          // Elevation (mapping table §276, L3 row "time pickers"): rest =
          // M3 Level 3 (ELEVATION.L3, ./tokens — dual key+ambient shadow).
          style={[{ boxShadow: ELEVATION.L3 }, props.style]}
        >
          <Text class="text-md-headline-sm text-md-on-surface">
            {props.headline ?? "Select time"}
          </Text>
          <Text
            class="text-md-body-md text-md-on-surface-variant"
            style={typeStyle(TYPESCALE.bodyMd)}
            testID={props.testID ? `${props.testID}-draft` : undefined}
          >
            {draftText()}
          </Text>
          <TimeInput
            value={draft()}
            onChange={(next) => draft.set(next)}
            onValidityChange={(valid) => draftValid.set(valid)}
            variant={props.variant}
            minuteStep={props.minuteStep}
            testID={props.testID ? `${props.testID}-input` : undefined}
          />
          <View class="flex-row flex-wrap gap-2">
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
            <View class="flex-row justify-end gap-2">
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
    </If>
  );
}
