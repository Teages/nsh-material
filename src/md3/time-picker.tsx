/**
 * MD3 time pickers for nsh, rebuilt on the token-data architecture (L1
 * ./tokens/time-picker.json + sys.json → L2 ./theme.ts → this renderer;
 * ./button.tsx is the reference layering, ./dialog.tsx the overlay/scrim/
 * exit-bookkeeping precedent): `TimeInput` (the official **text-input
 * mode**, hub token set md.comp.time-input) and `TimePickerDialog` (a modal
 * draft + confirm around it, wrapped in the md.comp.dialog token set —
 * see tokens/dialog.json; androidx's TimePickerDialogDefaults resolves the
 * same DialogTokens). Sources: the hub docs/components/time-pickers/*
 * (specs/guidelines/accessibility) + androidx TimePicker.kt /
 * TimePickerDialog.kt / tokens/TimeInputTokens.kt + TimePickerTokens.kt
 * (v0_210). Every value's source is cited in the JSON; the notes below
 * carry only the renderer's own decisions.
 *
 * ## HONESTY — what is implemented (read before use)
 *
 * The official Compose trio is `TimePicker` (a **clock dial** with drag
 * selection, toggled to a text-input mode), `TimeInput` (text-input only)
 * and `TimePickerDialog` (a dialog surface around either), plus the
 * Expressive `VibrantTimePickerDialog`. We ship the **input-mode pair**:
 * TimeInput + TimePickerDialog. **The clock dial is not implemented**:
 * dial hit-testing (angle→minute mapping, the inner/outer AM/PM ring
 * split) needs drag gestures over a Canvas that we cannot yet verify
 * reliably headlessly, and a half-working dial is worse than an excellent
 * field. The dial set (md.comp.time-picker, 99 rows) is transcribed
 * NOT-applied in the JSON (the `dial` block); this header, the README row
 * and the matrix all say so — nothing here claims to be a full TimePicker.
 *
 * Also not implemented: second granularity, the official
 * display-mode/layout-type/selection-mode enums, and
 * `VibrantTimePickerDialog`. AM/PM labels are en-US only. Keyboard: the
 * fields are real inputs (Tab reachable); the hour field's return key
 * moves focus to the minute field (androidx ImeAction.Next), whose return
 * key blurs (a standalone field has no confirm to reach).
 *
 * ## TOKEN ANATOMY — what the rebuild changed visually (all in the JSON)
 *
 * The field pair is the official filled geometry: 96×72 boxes, corner
 * small(8), surface-container-highest fill, display-medium on-surface
 * digits, joined by the display-large on-surface ":" separator (24dp —
 * androidx DisplaySeparatorWidth). The FOCUSED field (the real input
 * focus) swaps to the focus rows: primary-container fill, 2dp primary
 * outline (rendered always, transparent at rest — no layout shift),
 * on-primary-container label. Hover is the on-surface state layer @8%
 * blended flat into the fill; the fields draw NO ripple (the set defines
 * no field pressed rows — a text input's indication is the focus outline).
 * The 12h AM/PM selector is the set's own vertical 52×72 selector
 * (tertiary-container/on-tertiary-container selected, transparent/
 * on-surface-variant unselected, 1dp outline + divider, title-medium
 * labels, role="radio" halves with checked state, ink ripple) — it
 * replaces the legacy SegmentedButton host whose secondary-container tint
 * was wrong for this family. The `label` prop rides the headline row
 * (label-medium on-surface-variant); the supporting text rides body-small
 * on-surface-variant (androidx's 7dp top gap), turning the error color
 * while the visible buffers are invalid (androidx SupportingText). The
 * dialog card carries the container rows (surface-container-high @ level3
 * @ extra-large, 24dp padding) — see tokens/time-picker.json apiMapping
 * for why the container rows are the modal card's, and legacyDelta for the
 * full visual diff against the pre-rebuild file (field geometry, separator
 * added, selector restyled, per-field garbage rings dropped, dialog motion
 * adopted from ./dialog).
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
 * dialog opens (the overlay mounts fresh per open and seeds its draft
 * signal at mount — the same re-seed guarantee), edits (typing, steppers,
 * quick-pick chips) touch only the draft, and `confirm` commits it via
 * `onChange` — an `undefined` draft commits a clear, the documented erase
 * path. Confirm tracks the embedded TimeInput's visible-buffer validity
 * (`onValidityChange`): while the user sits on an invalid pair (garbage or
 * half-filled — "25", or "13" on the 12h face, or an hour with no minute),
 * confirm is disabled AND the commit path refuses (defense in depth, the
 * DatePickerDialog pattern), so the dialog can never commit something
 * other than the text the user sees. Valid states — a complete time or
 * valid-empty — keep confirm enabled; confirming valid-empty commits the
 * clear. Every close path — scrim tap, Escape, confirm — dismisses the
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
 * dialog.json ruling). There is no dial, so no dial semantics are
 * announced either.
 */

import type { YNode } from "nsh";
import { cleanup, createMotion, effect, Keyboard, keymap, platform, signal, Text, View } from "nsh";
import { Input } from "nsh/base";

import { Button, IconButton } from "./button";
import { Chip } from "./chip";
import { Icon } from "./icon";
import { ENTER_OVERLAY, EXIT_OVERLAY } from "./motion";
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

  const fieldRadius = cornerRadius(D.field.container.shape, D.field.container.height);
  const periodRadius = cornerRadius(
    D.periodSelector.container.shape,
    D.periodSelector.container.height,
  );
  const periodHalfHeight = D.periodSelector.container.height / 2;

  /** A field box's state colors (all called inside JSX expressions —
   * reactive to theme, focus and props). Disabled keeps the fills and dims
   * the content (the JSON `disabled` projection); the caller `error` prop
   * outlines both fields in the error color (legacy keep). */
  const fieldFill = (focused: boolean) =>
    focused && !props.disabled ? role(D.field.focus.container) : role(D.field.container.color);
  const fieldLabelColor = (focused: boolean) =>
    props.disabled
      ? withAlpha(role(D.field.label.color), D.disabled.contentOpacity)
      : focused
        ? role(D.field.focus.label)
        : role(D.field.label.color);
  const fieldOutlineColor = (focused: boolean) =>
    props.error
      ? role(D.supportingText.errorColor)
      : focused && !props.disabled
        ? role(D.field.focus.outline)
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
          width: D.field.container.width,
          height: D.field.container.height,
          borderRadius: fieldRadius,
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
                  role(D.field.container.color),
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
    const layer = () =>
      selected() ? D.periodSelector.stateLayers.selected : D.periodSelector.stateLayers.unselected;
    const container = () =>
      selected() ? role(D.periodSelector.selected.container) : D.periodSelector.unselected.container;
    const layerBackground = (alpha: number) =>
      container() === null
        ? withAlpha(role(layer()), alpha)
        : blend(container() as string, role(layer()), alpha);
    const labelColor = () =>
      props.disabled
        ? withAlpha(role(D.periodSelector.unselected.label), D.disabled.contentOpacity)
        : selected()
          ? role(D.periodSelector.selected.label)
          : role(D.periodSelector.unselected.label);
    const ripple = ripples[half];
    return (
      <View
        role="radio"
        disabled={props.disabled}
        accessibilityState={{ checked: selected(), disabled: props.disabled }}
        accessibilityLabel={half}
        hitSlop={hitSlopForTarget(D.periodSelector.container.width, periodHalfHeight)}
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
          ripple: { color: withAlpha(role(layer()), STATE_LAYER_OPACITY.pressed), foreground: true },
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
        {IS_ANDROID ? null : ripple.ink(role(layer()))}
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
        width: D.periodSelector.container.width,
        height: D.periodSelector.container.height,
        borderRadius: periodRadius,
        borderWidth: D.periodSelector.outline.width,
        borderColor: props.disabled
          ? withAlpha(role(D.periodSelector.outline.color), D.disabled.outlineOpacity)
          : role(D.periodSelector.outline.color),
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
            ? withAlpha(role(D.periodSelector.outline.color), D.disabled.outlineOpacity)
            : role(D.periodSelector.outline.color),
        }}
      />
      {renderPeriodHalf("PM")}
    </View>
  );

  const contentOpacity = () =>
    props.disabled ? withAlpha(role(D.separator.color), D.disabled.contentOpacity) : role(D.separator.color);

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
            width: D.separator.width,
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
  const scrim = createMotion({
    enter: "fadeIn",
    duration: ENTER_OVERLAY.duration,
    easing: ENTER_OVERLAY.easing,
  });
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
      if (exiting) {
        exiting = false;
        void scrim.play("fadeIn", {
          duration: ENTER_OVERLAY.duration,
          easing: ENTER_OVERLAY.easing,
        });
        void card.play(CARD_ENTER);
      }
      return;
    }
    exiting = true;
    const s = seq.n;
    void (async () => {
      await Promise.all([
        scrim.play("fadeOut", {
          duration: EXIT_OVERLAY.duration,
          easing: EXIT_OVERLAY.easing,
        }),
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
        <TimeInput
          value={draft()}
          onChange={(next) => draft.set(next)}
          onValidityChange={(valid) => draftValid.set(valid)}
          variant={props.variant}
          minuteStep={props.minuteStep}
          testID={props.testID ? `${props.testID}-input` : undefined}
        />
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
