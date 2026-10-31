/**
 * MD3 date pickers for nsh, rebuilt on the token-data architecture (L1
 * ./date-picker-tokens.ts (md.comp.date-picker.*) + ./tokens/date-picker.json's
 * non-color columns + sys.json → L2 ./theme.ts → this renderer; ./button.tsx
 * is the reference layering, ./dialog.tsx (R10) the
 * overlay/motion/exit-bookkeeping precedent, ./menu.tsx (R11) the row
 * ripple precedent). `DatePicker` applies the hub's DOCKED set
 * (md.comp.date-picker.docked), `DatePickerDialog` the MODAL set
 * (md.comp.date-picker.modal); the modal-input set is transcribed
 * not-applied in the JSON. Every value's source is cited in the JSON; the
 * notes below carry only the renderer's own decisions.
 *
 * ## DATE SEMANTICS — read before use (critical)
 *
 * The date-math layer (strict local ISO `"YYYY-MM-DD"` strings, noon-pinned
 * `Date`s, null-on-garbage parsing, lexicographic constraint checks) lives
 * in ./calendar — read that module's header for the full contract; it
 * applies here verbatim and is shared with ./date-range-picker. This file
 * re-exports the public helpers (`parseISODate`, `isoOf`, `isLeapYear`,
 * `daysInMonth`, `todayISO`, `formatLongISO`) so the barrel's surface is
 * unchanged.
 *
 * ## DATE INPUT MODE (DatePickerInputDialog)
 *
 * The hub's third set (md.comp.date-input.modal — the "modal date input")
 * applied: the R10 Dialog overlay pattern around a 328×512 surface-
 * container-high card (corner-extra-large, level-3) holding the SAME 120dp
 * header slots as the modal calendar (the `headline` prop as the
 * label-large supporting text, the live draft as the headline-large
 * display), androidx DateInputContent's outlined text field (label "Date",
 * pattern placeholder, 24dp side insets + 10dp top — DateInput.kt
 * InputTextFieldPadding), and the family divider + confirm chrome.
 * AndroidX ships the input as a display MODE of the same dialog (the
 * header's icon toggles calendar↔input); the toggle needs mode-state this
 * one-way API doesn't carry, so the input mode is its own component (the
 * toggle gap stays recorded under the JSON's notExposed.inputModeToggle).
 *
 * Entry semantics (androidx DateInput.kt, mapped to ./calendar): the field
 * holds a VISIBLE text buffer of at most the 8 digits of the en-US
 * MM/DD/YYYY pattern (the library's documented en-US convention), with the
 * "/" delimiters grouped into the display as the digits grow (androidx's
 * DateOutputTransformation). A complete buffer parses STRICTLY through
 * ./calendar (impossible dates like 02/30/2025 fail); a parsed date is
 * then validated against `min`/`max`/`disabledDates` (the DateInputValidator
 * order: pattern error, then range/not-allowed), and the failing case
 * turns the field's error state on with that message as the supporting
 * text. A PARTIAL buffer (a canonical prefix like "06/15") shows no parse
 * error (androidx evaluates errors only at full length) but keeps confirm
 * disabled. The live draft (the headline display and the commit value)
 * follows the visible buffer: complete+valid → the ISO date; empty →
 * `undefined` (a clear); anything else → the draft resets (androidx's
 * onDateSelectionChange(null)) — so the headline shows exactly what a
 * confirm would commit. Confirm policy (the family CONFIRM POLICY):
 * confirm is disabled and refused while the visible input is not
 * committable, so it can never commit anything but a strict ISO date or a
 * clear. Deviation from androidx, recorded: androidx's dialog commits the
 * CURRENT state on OK even while partial (silently clearing) — this
 * dialog disables confirm instead, matching the family's draft+confirm
 * contract. The buffer is surface state seeded from `value` at each open
 * (fresh mount) and does not follow mid-open `value` changes (the
 * DatePickerDialog draft rule).
 *
 * ## VISIBLE-BUFFER CONTRACT (the engine's real input, not a parallel model)
 *
 * The signal below holds EXACTLY what the input shows, and the engine's
 * own buffer is kept equal to it by construction: every change event is
 * stored raw (so the rendered value prop matches the buffer the keystroke
 * just produced), and a follow-up effect writes the buffer's canonical
 * display — stripping letters, symbols, typed delimiters and digits past
 * the 8th, and grouping the pattern's delimiters in. That follow-up write
 * is a value prop that DIFFERS from the raw buffer whenever anything was
 * rejected, and the engine applies it: `Prop::Value` overwrites the
 * buffer whenever it differs (core/mod.rs), and the InputValue's edit
 * count is unchanged, so the platform's "drop if the user typed since"
 * rule lets it through (mount.rs). Rejected characters are therefore
 * REMOVED from the actual input buffer (verified through app.value in the
 * tests) — androidx's revertAllChanges semantics — not merely hidden from
 * a parallel model. The remaining non-canonical window is the single
 * transient render between a noisy keystroke and the heal flush; commit
 * re-checks the live buffer's canonicality at press time, so the
 * displayed string and the committable date can never disagree (a
 * non-canonical display is hard-blocked even in that window).
 *
 * ## CONFIRM POLICY (DatePickerDialog)
 *
 * The draft is re-validated against `min`/`max`/`disabledDates` **at
 * confirm time**: a controlled `value` or a boundary update made while the
 * dialog is open can turn the current draft into a date the constraints no
 * longer allow, and committing it would bypass them. Such a draft disables
 * the confirm button (the user-visible guard) and is refused again inside
 * `commit` (defense in depth); the dialog stays open so the user can pick
 * an allowed date or dismiss. An `undefined` draft is NOT invalid —
 * confirming it commits a clear (`onChange(undefined)`), the documented
 * way to erase a selection. Seeding normalizes an invalid `value` string
 * to `undefined`, so garbage can never be committed either.
 *
 * v1 conventions (documented approximations): en-US month/weekday names and
 * the `"March 14, 2024"` long format; `startWeekday: 0` = Sunday-first
 * (default), `1` = Monday-first.
 *
 * Anatomy & interaction (all values in ./tokens/date-picker.json):
 * - DOCKED: a 360×456 surface-container-high card (corner-large, level-3
 *   shadow) holding the 64dp header — the month label riding the
 *   menu-button label rows (label-large, on-surface-variant; the dropdown
 *   itself is notExposed) + prev/next standard IconButtons — then the
 *   weekday row and the fixed 6-week grid of 48dp day cells.
 * - MODAL (DatePickerDialog): the R10 Dialog overlay pattern — 32% scrim,
 *   360×524 surface-container-high card (corner-extra-large, level-3) with
 *   the 120dp header (the headline prop as the SUPPORTING text, label-large;
 *   the draft as the HEADLINE display, headline-large — the modal set's own
 *   slots), the 40dp-cell grid with its month/nav row, a 1dp
 *   outline-variant divider and the confirm text button. Enter/exit ride
 *   the overlay pairing (./motion); Escape closes while open (the Dialog
 *   ruling); the overlay unmounts only when the exit finishes.
 * - Day cells: selected = primary fill + on-primary label; today = primary
 *   label + 1dp primary outline (when not selected); unselected =
 *   on-surface label; disabled = on-surface @38% (no set rows — the sys
 *   foundation default); outside-month labels (docked grid only) =
 *   on-surface @38%, non-interactive. Press feedback is the single ink
 *   strategy (Android native ripple, ported ./ripple ink elsewhere) with
 *   the cell's own flat hover/focus state layers — unselected layers
 *   on-surface-variant, today layers primary, selected layers on-primary
 *   at the sys state-layer opacities. No state-layer overlay children.
 * - Selection is controlled: `value` in, `onChange` out; navigating months
 *   never touches it. `min`/`max` clamp the navigable months AND disable
 *   out-of-range days; `disabledDates` days are inert.
 * - a11y: each grid is a `role="grid"` of row/cell views with
 *   `columnheader` weekday labels; each enabled day is a `role="button"`
 *   target labeled with the full local date (`"March 14, 2024"`) reporting
 *   `accessibilityState.selected`. Docked cells are 48dp; the 40dp modal
 *   cells lift to the 48dp target via hitSlop (hub accessibility).
 *
 * Compatibility: the public API is a backward-compatible superset of the
 * pre-rebuild one (all props, testID contract and re-exports unchanged —
 * index.ts, playground/fixtures/library.tsx + src/library.test.tsx's
 * 19 date/time boundary tests, the inputs showcase and date-range-picker.tsx keep compiling and
 * passing); the spec-forced visual changes are recorded in the JSON's
 * legacyDelta (the docked card, 360 widths, body-large day labels, the
 * dialog's supporting/headline header, today's primary ring/label, the
 * dimmed outside-month labels, dialog motion + Escape). Reactivity:
 * component bodies run once per mount — every reactive read (component
 * tokens, signals) lives inside a JSX expression or the accessor it calls.
 */

import {
  cleanup,
  createMotion,
  effect,
  keymap,
  platform,
  type Signal,
  signal,
  untracked,
  Keyboard,
  Text,
  View,
} from "nsh";

import { Button, IconButton } from "../button";
import { TextField } from "../text-field";
import {
  clampMonthIndex,
  daysInMonth,
  formatLongISO,
  isoOf,
  isSelectableISO,
  monthIndexOf,
  MONTH_NAMES,
  normalizeISO,
  noonDate,
  parseISODate,
  todayISO,
  WEEKDAY_LETTERS,
  WEEKDAY_NAMES,
} from "../../foundation/calendar";
import { useComponentTokens } from "../../foundation/component-tokens";
import { DATE_PICKER_TOKENS, type DatePickerTokenTree } from "./tokens";
import { createSpringFade, ENTER_OVERLAY, EXIT_OVERLAY } from "../../foundation/motion";
import { createRipple } from "../../foundation/ripple";
import {
  blend,
  type CornerToken,
  type ElevationLevel,
  hitSlopForTarget,
  spring,
  springTransition,
  STATE_LAYER_OPACITY,
  type TypeRole,
  typeStyle,
  withAlpha,
  cornerRadius,
  elevationStyle,
} from "../../foundation/theme";
import data from "../../tokens/date-picker.json";

export * from "./tokens";

// Public date-math surface, re-exported so the barrel keeps exposing these
// through ./date-picker exactly as before. The implementations live in
// ./calendar, shared with ./date-range-picker (see that module's header).
export { daysInMonth, formatLongISO, isLeapYear, isoOf, parseISODate, todayISO } from "../../foundation/calendar";

// ---------------------------------------------------------------------------
// Token data (typed view — JSON values arrive widened to string; the cast
// documents the schema, which is ours and reviewed by tests)
// ---------------------------------------------------------------------------

interface DatePickerData {
  container: { elevation: ElevationLevel; horizontalPadding: number };
  docked: {
    shape: CornerToken;
    width: number;
    height: number;
    header: { height: number };
    menuButton: {
      labelType: TypeRole;
      containerHeight: number;
      containerShape: CornerToken;
    };
  };
  modal: {
    shape: CornerToken;
    width: number;
    height: number;
    header: {
      containerHeight: number;
      headlineType: TypeRole;
      supportingType: TypeRole;
      titlePadding: { start: number; end: number; top: number };
      headlinePadding: { start: number; end: number; bottom: number };
      navRowHeight: number;
    };
    actions: { dividerHeight: number };
  };
  day: {
    labelType: TypeRole;
    today: { outlineWidth: number };
    dateSize: { docked: { width: number; height: number }; modal: { width: number; height: number } };
  };
  weekdays: { type: TypeRole };
}

const D = data as unknown as DatePickerData;

/** Android gets its pressed feedback from the native ripple (see the
 * header); other platforms render the ported ink. */
const IS_ANDROID = platform.os === "android";

/** The colors of a day cell for a selection/today/disabled state, resolved
 * through the theme roles (`container`/`outline` null = transparent/none).
 * Exported because the headless tests can only read TEXT spans
 * (spanStyle) — the cell's fill, outline and state layers draw on Views —
 * so color assertions run on the real label spans plus these resolver
 * values; the CDP probe is the visual cross-check (docs/tokens.md).
 * Selected wins over today and over disabled (JSON day.dateStates).
 * `tokens` is the component token tree (md.comp.date-picker.*) — the
 * component passes the tree it bound in its body; the paths are the same
 * ones a theme's `useTheme().comp.datePicker.*` reads. Pure data
 * resolution: call it inside JSX/computed when it must be reactive. */
export function datePickerDayColors(
  state: {
    selected?: boolean;
    today?: boolean;
    disabled?: boolean;
  },
  tokens: DatePickerTokenTree,
): {
  container: string | null;
  content: string;
  stateLayer: string;
  outline: string | null;
} {
  if (state.selected) {
    return {
      container: tokens.day.selected.container(),
      content: tokens.day.selected.content(),
      stateLayer: tokens.day.selected.stateLayer(),
      outline: null,
    };
  }
  if (state.disabled) {
    return {
      container: null,
      content: tokens.day.disabled.content(),
      // Unused while disabled (the engine skips hover/focus/active);
      // reported for completeness.
      stateLayer: tokens.day.unselected.stateLayer(),
      outline: null,
    };
  }
  if (state.today) {
    return {
      container: null,
      content: tokens.day.today.content(),
      stateLayer: tokens.day.today.stateLayer(),
      outline: tokens.day.today.outline(),
    };
  }
  return {
    container: null,
    content: tokens.day.unselected.content(),
    stateLayer: tokens.day.unselected.stateLayer(),
    outline: null,
  };
}

/** The surface-level colors of the date-picker family, through the
 * component token tree (the card fill and scrim draw on Views, unreadable
 * by spanStyle — the dialogColors precedent). Pure data resolution: call it
 * inside JSX/computed when it must be reactive. */
export function datePickerColors(tokens: DatePickerTokenTree): {
  container: string;
  scrim: string;
  weekday: string;
  monthLabel: string;
  headline: string;
  supporting: string;
  divider: string;
} {
  return {
    container: tokens.container(),
    scrim: tokens.scrim(),
    weekday: tokens.weekdays(),
    monthLabel: tokens.docked.menuButton.label(),
    headline: tokens.modal.header.headline(),
    supporting: tokens.modal.header.supporting(),
    divider: tokens.modal.divider(),
  };
}

// ---------------------------------------------------------------------------
// Shared month grid (nav row + weekday header + 6 fixed week rows) — mode
// "docked" (48dp cells, outside-month labels) for DatePicker, "modal"
// (40dp cells, blank outside-month slots) for DatePickerDialog.
// ---------------------------------------------------------------------------

export interface DatePickerProps {
  /** Selected date as a local ISO `"YYYY-MM-DD"` string; `undefined` = none. */
  value?: string;
  /** Called with the newly picked ISO date (or `undefined` if the API later
   * grows a clear affordance — day presses always produce a date). */
  onChange?: (iso: string | undefined) => void;
  /** Earliest selectable date (inclusive); clamps navigation too. */
  min?: string;
  /** Latest selectable date (inclusive); clamps navigation too. */
  max?: string;
  /** Dates that cannot be picked (e.g. booked-out days). */
  disabledDates?: string[];
  /** First day of week: 0 = Sunday (default), 1 = Monday (v1 convention). */
  startWeekday?: 0 | 1;
  testID?: string;
  /** Extra classes for the root, merged after the component's own. */
  class?: string;
  /** Style passthrough for the root. */
  style?: any;
}

export interface DatePickerDialogProps {
  /** Whether the dialog shows. */
  open: boolean;
  /** Called when the scrim is tapped or Escape pressed (closing is the
   * caller's job). */
  onDismiss?: () => void;
  /** The committed date (local ISO `YYYY-MM-DD`); `undefined` = none. */
  value?: string;
  /** Called when `confirm` is pressed, with the draft (may be `undefined` —
   * confirming with nothing selected commits a clear). */
  onChange?: (iso: string | undefined) => void;
  min?: string;
  max?: string;
  disabledDates?: string[];
  startWeekday?: 0 | 1;
  /** Dialog title (default "Select date") — rendered as the modal header's
   * supporting text above the draft display. */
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

/** A 40/48pt grid slot; `null` = blank slot outside the shown month (modal
 * mode), `outside` = a rendered, non-interactive outside-month label
 * (docked mode — the docked set's on-surface@0.38 rows). */
type DaySlot = { iso: string; day: number; outside: boolean } | null;

/** One enabled day cell: the element's own state layers for hover/focus,
 * the ink ripple for the press, the today outline and the selected fill.
 * A static child of the week row (the MenuItem precedent): the body runs
 * once per mount, so the ripple instance lives for the row's lifetime and
 * every varying value arrives as a getter prop read inside the JSX. */
function DayCell(props: {
  iso: string;
  day: number;
  selected: boolean;
  today: boolean;
  enabled: boolean;
  size: number;
  onChange?: (iso: string) => void;
  testID?: string;
}) {
  const ripple = createRipple();
  /** This family's component tokens (md.comp.date-picker.*), bound to the
   * nearest theme — each cell resolves the same paths a theme override
   * reads. */
  const tokens = useComponentTokens(DATE_PICKER_TOKENS);
  const colors = () =>
    datePickerDayColors(
      { selected: props.selected, today: props.today, disabled: !props.enabled },
      tokens,
    );

  /** The flat state-layer composite for hover/focus: the transparent
   * unselected/today cells get the layer color at the alpha, the selected
   * primary fill a pre-blended background (theme.blend). */
  const layered = (alpha: number): string => {
    const c = colors();
    return c.container === null ? withAlpha(c.stateLayer, alpha) : blend(c.container, c.stateLayer, alpha);
  };

  return (
    <View
      role="button"
      disabled={!props.enabled}
      onPress={props.enabled ? () => props.onChange?.(props.iso) : undefined}
      accessibilityLabel={formatLongISO(props.iso)}
      accessibilityState={{ selected: props.selected, disabled: !props.enabled }}
      hitSlop={hitSlopForTarget(props.size, props.size)}
      testID={props.testID}
      onTouchStart={(e) => {
        if (props.enabled) ripple.touchProps.onTouchStart(e);
      }}
      onHoverMove={ripple.touchProps.onHoverMove}
      onHoverOut={ripple.touchProps.onHoverOut}
      onPressDown={() => {
        if (props.enabled) ripple.touchProps.onPressDown();
      }}
      onPressUp={ripple.touchProps.onPressUp}
      onLayout={ripple.touchProps.onLayout}
      android={{
        ripple: {
          // The cell's state-layer color at the pressed alpha: on-surface-
          // variant plain, primary on today, on-primary on the selected
          // fill (md.comp.date-picker.day.*.state-layer).
          color: withAlpha(colors().stateLayer, STATE_LAYER_OPACITY.pressed),
          foreground: true,
        },
      }}
      style={[
        {
          width: props.size,
          height: props.size,
          borderRadius: cornerRadius("full", props.size),
          borderWidth: colors().outline ? D.day.today.outlineWidth : 0,
          borderColor: colors().outline ?? undefined,
          backgroundColor: colors().container ?? undefined,
          alignItems: "center",
          justifyContent: "center",
          transitionProperty: "backgroundColor, borderColor",
          ...springTransition(spring("defaultEffects")),
          overflow: "hidden",
        },
      ]}
      hoverStyle={{
        backgroundColor: layered(STATE_LAYER_OPACITY.hover),
      }}
      focusStyle={{
        backgroundColor: layered(STATE_LAYER_OPACITY.focus),
      }}
    >
      {/* The pressed ink (non-Android): clipped by this cell's own rounded
          frame (overflow:hidden above); color = the state layer's color. */}
      {IS_ANDROID ? null : ripple.ink(colors().stateLayer)}
      <Text style={[typeStyle(D.day.labelType), { color: colors().content }]}>
        {props.day}
      </Text>
    </View>
  );
}

/** The month grid shared by both pickers: the month/nav row (the docked
 * header token height; androidx MonthYearHeight on the modal), the weekday
 * header row and the fixed 6-week grid. Owns the shown-month machinery
 * (selection sync + boundary clamps — the legacy rules, boundary-tested),
 * so the docked and modal grids cannot drift. */
function PickerGrid(props: {
  mode: "docked" | "modal";
  value?: string;
  onChange?: (iso: string | undefined) => void;
  min?: string;
  max?: string;
  disabledDates?: string[];
  startWeekday?: 0 | 1;
  testID?: string;
}) {
  const tokens = useComponentTokens(DATE_PICKER_TOKENS);
  const mode = props.mode;
  const size = D.day.dateSize[mode].width;
  const navHeight = mode === "docked" ? D.docked.header.height : D.modal.header.navRowHeight;
  const today = todayISO(); // local date when the grid mounted
  const selected = () => normalizeISO(props.value);
  const start = () => props.startWeekday ?? 0;

  // Shown month, initialized from the selection (or today) and clamped into
  // [min, max] so an out-of-range seed still renders a sane month. Kept as a
  // separate signal from `value`: navigating never touches the selection.
  const initialIndex = clampMonthIndex(
    monthIndexOf(selected() ?? todayISO()),
    normalizeISO(props.min),
    normalizeISO(props.max),
  );
  const shown = signal({ y: Math.floor(initialIndex / 12), m: ((initialIndex % 12) + 12) % 12 });

  // Follow external changes to `value` OR `min` OR `max` (e.g. a form
  // resetting the field, or a caller tightening a boundary): the shown
  // month jumps to the new selection's month, then clamps into
  // [minMonth, maxMonth] — the same rule that shapes the initial month —
  // so a boundary update also corrects an out-of-range shown month.
  // Navigation (stepMonth) does not read `value`, so free navigation is
  // unaffected. Reading `shown` via `untracked` keeps this effect's
  // dependencies to the three props only: writing a signal it also tracked
  // would re-run the effect forever (reactivity.md).
  effect(() => {
    const v = normalizeISO(props.value);
    const d = v === undefined ? null : parseISODate(v);
    const target =
      d === null
        ? untracked(() => shown().y * 12 + shown().m)
        : d.getFullYear() * 12 + d.getMonth();
    const idx = clampMonthIndex(target, normalizeISO(props.min), normalizeISO(props.max));
    const y = Math.floor(idx / 12);
    const m = ((idx % 12) + 12) % 12;
    const cur = untracked(() => shown());
    if (cur.y !== y || cur.m !== m) shown.set({ y, m });
  });

  const shownIndex = () => shown().y * 12 + shown().m;

  const stepMonth = (delta: number) => {
    shown.update(({ y, m }) => {
      const idx = y * 12 + m + delta;
      return { y: Math.floor(idx / 12), m: ((idx % 12) + 12) % 12 };
    });
  };

  // Navigation bounds: cannot page before min's month or after max's month.
  const atStart = () => {
    const lo = normalizeISO(props.min);
    return lo !== undefined && shownIndex() <= monthIndexOf(lo);
  };
  const atEnd = () => {
    const hi = normalizeISO(props.max);
    return hi !== undefined && shownIndex() >= monthIndexOf(hi);
  };
  const isEnabled = (iso: string) =>
    isSelectableISO(iso, props.min, props.max, props.disabledDates);

  const monthLabel = () => `${MONTH_NAMES[shown().m]} ${shown().y}`;

  /** 42 slots for the shown month. Docked mode renders the outside-month
   * days as dimmed non-interactive labels (the docked set's outside-month
   * rows); modal mode pads with blank slots (its set has no rows for
   * them). */
  const slots = (): DaySlot[] => {
    const { y, m } = shown();
    const firstWeekday = noonDate(y, m, 1).getDay();
    const offset = (firstWeekday - start() + 7) % 7;
    const total = daysInMonth(y, m);
    const prevM = m === 0 ? 11 : m - 1;
    const prevY = m === 0 ? y - 1 : y;
    const prevDays = daysInMonth(prevY, prevM);
    const nextM = m === 11 ? 0 : m + 1;
    const nextY = m === 11 ? y + 1 : y;
    const out: DaySlot[] = [];
    for (let i = 0; i < 42; i++) {
      const day = i - offset + 1;
      if (day >= 1 && day <= total) {
        out.push({ iso: isoOf(noonDate(y, m, day)), day, outside: false });
      } else if (mode === "docked") {
        const dayInMonth = day < 1 ? prevDays + day : day - total;
        const iso =
          day < 1
            ? isoOf(noonDate(prevY, prevM, dayInMonth))
            : isoOf(noonDate(nextY, nextM, dayInMonth));
        out.push({ iso, day: dayInMonth, outside: true });
      } else {
        out.push(null);
      }
    }
    return out;
  };

  return (
    <View style={{ flexDirection: "column" }}>
      {/* flex-row is what lays the label + chevrons side by side. GEOMETRY
          BOUNDARY: the headless harness cannot assert layout, so the row
          composition is verified visually (CDP), not headlessly. */}
      <View style={{ height: navHeight, flexDirection: "row", alignItems: "center" }}>
        {/* The month label rides the docked set's menu-button label rows
            (label-large, on-surface-variant) on the 40dp pill row — it IS
            the hub's month menu button minus the dropdown
            (notExposed.monthYearMenus). */}
        <View
          style={{
            flex: 1,
            height: D.docked.menuButton.containerHeight,
            borderRadius: cornerRadius(
              D.docked.menuButton.containerShape,
              D.docked.menuButton.containerHeight,
            ),
            justifyContent: "center",
          }}
        >
          <Text
            style={[
              typeStyle(D.docked.menuButton.labelType),
              { color: tokens.docked.menuButton.label() },
            ]}
          >
            {monthLabel()}
          </Text>
        </View>
        <IconButton
          variant="standard"
          icon="arrow-back"
          accessibilityLabel="Previous month"
          disabled={atStart()}
          onPress={() => stepMonth(-1)}
          testID={props.testID ? `${props.testID}-prev` : undefined}
        />
        <IconButton
          variant="standard"
          icon="arrow-forward"
          accessibilityLabel="Next month"
          disabled={atEnd()}
          onPress={() => stepMonth(1)}
          testID={props.testID ? `${props.testID}-next` : undefined}
        />
      </View>
      <View role="grid" testID={props.testID ? `${props.testID}-grid` : undefined}>
        <View role="row" style={{ flexDirection: "row" }}>
          {WEEKDAY_LETTERS.map((_, i) => (
            <View
              role="columnheader"
              accessibilityLabel={WEEKDAY_NAMES[(i + start()) % 7]}
              style={{ width: size, height: size, alignItems: "center", justifyContent: "center" }}
            >
              <Text style={[typeStyle(D.weekdays.type), { color: tokens.weekdays() }]}>
                {WEEKDAY_LETTERS[(i + start()) % 7]}
              </Text>
            </View>
          ))}
        </View>
        {slots()
          .reduce<DaySlot[][]>((rows, slot, i) => {
            if (i % 7 === 0) rows.push([]);
            rows[rows.length - 1]!.push(slot);
            return rows;
          }, [])
          .map((week) => (
            <View role="row" style={{ flexDirection: "row", height: size }}>
              {week.map((slot) => {
                if (slot === null) {
                  return <View role="none" style={{ width: size, height: size }} />;
                }
                if (slot.outside) {
                  return (
                    <View
                      role="none"
                      testID={props.testID ? `${props.testID}-day-${slot.iso}` : undefined}
                      style={{
                        width: size,
                        height: size,
                        alignItems: "center",
                        justifyContent: "center",
                      }}
                    >
                      <Text
                        style={[
                          typeStyle(D.day.labelType),
                          { color: tokens.day.outsideMonth.content() },
                        ]}
                      >
                        {slot.day}
                      </Text>
                    </View>
                  );
                }
                return (
                  <DayCell
                    iso={slot.iso}
                    day={slot.day}
                    selected={selected() === slot.iso}
                    today={slot.iso === today}
                    enabled={isEnabled(slot.iso)}
                    size={size}
                    onChange={props.onChange}
                    testID={props.testID ? `${props.testID}-day-${slot.iso}` : undefined}
                  />
                );
              })}
            </View>
          ))}
      </View>
    </View>
  );
}

// ---------------------------------------------------------------------------
// DatePicker (docked)
// ---------------------------------------------------------------------------

/** Docked month grid on its spec surface: a 360×456 surface-container-high
 * card (corner-large, level-3 shadow) holding the month/nav header, the
 * weekday row and the fixed 6-week grid of 48dp day cells (the legacy
 * build rendered a bare 280px grid — the container rows are spec-forced;
 * JSON legacyDelta.dockedSurface). Selecting a day reports through
 * `onChange` immediately; constraints gate presses, never committed
 * state. */
export function DatePicker(props: DatePickerProps) {
  const tokens = useComponentTokens(DATE_PICKER_TOKENS);
  return (
    <View
      testID={props.testID}
      class={props.class}
      style={[
        {
          width: D.docked.width,
          height: D.docked.height,
          flexDirection: "column",
          justifyContent: "center",
          paddingLeft: D.container.horizontalPadding,
          paddingRight: D.container.horizontalPadding,
          borderRadius: cornerRadius(D.docked.shape, D.docked.height),
          backgroundColor: tokens.container(),
          ...elevationStyle(D.container.elevation),
        },
        props.style,
      ]}
    >
      <PickerGrid
        mode="docked"
        value={props.value}
        onChange={props.onChange}
        min={props.min}
        max={props.max}
        disabledDates={props.disabledDates}
        startWeekday={props.startWeekday}
        testID={props.testID}
      />
    </View>
  );
}

// ---------------------------------------------------------------------------
// DatePickerDialog (modal draft + confirm)
// ---------------------------------------------------------------------------

/** The card's enter: fades in while growing from 80% (the M3 dialog
 * scale-in approximation — ./tokens/date-picker.json motion.scaleNote; the
 * R10 Dialog's documented values, no numeric spec in either source). */
const CARD_ENTER: import("nsh").MotionSpec = {
  duration: ENTER_OVERLAY.duration,
  easing: ENTER_OVERLAY.easing,
  keyframes: { opacity: [0, 1], scale: [0.8, 1] },
};

/** The card's exit: the mirror image — shrinks to 90% while fading out. */
const CARD_EXIT: import("nsh").MotionSpec = {
  duration: EXIT_OVERLAY.duration,
  easing: EXIT_OVERLAY.easing,
  keyframes: { opacity: [1, 0], scale: [1, 0.9] },
};

/** Props of the mounted dialog surface: the dialog's own plus the draft
 * signal (owned by DatePickerDialog — it survives the close/reopen cycle)
 * and the unmount report. `{...props}` keeps every prop a getter, so the
 * surface follows `open` reactively (jsx-and-components.md §Spreading
 * props). */
type DialogSurfaceProps = DatePickerDialogProps & {
  draft: Signal<string | undefined>;
  onExited: () => void;
};

/** The modal surface: scrim + card, each with its own motion. Mounted
 * fresh per open (DatePickerDialog's `<If>` re-creates it), so the `enter`
 * motions — which play when `createMotion` runs, i.e. when this body runs
 * — animate every opening. */
function DialogSurface(props: DialogSurfaceProps) {
  const tokens = useComponentTokens(DATE_PICKER_TOKENS);
  // The scrim: one opacity spring on the default-effects token (see
  // createSpringFade; NOT the enter/exit screen pairings, which snap an
  // opacity).
  const scrim = createSpringFade("defaultEffects");
  const card = createMotion({ enter: CARD_ENTER });

  // Exit bookkeeping (the R10 Dialog pattern): `exiting` marks an exit in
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

  const draft = props.draft;

  const draftText = () => {
    const d = draft();
    return d === undefined ? "No date selected" : formatLongISO(d);
  };

  // Only a concrete draft that the CURRENT constraints forbid is invalid;
  // `undefined` is the legitimate clear commit (header, CONFIRM POLICY).
  const draftValid = () =>
    draft() === undefined ||
    isSelectableISO(draft()!, props.min, props.max, props.disabledDates);

  const commit = () => {
    // Guard under the disabled button: a boundary update landing between a
    // render and a press can never commit a now-forbidden draft.
    if (!draftValid()) return;
    Keyboard.dismiss();
    props.onChange?.(draft());
    props.confirm?.onPress();
  };

  const dismiss = () => {
    Keyboard.dismiss();
    props.onDismiss?.();
  };

  return (
    <View
      /* The scrim: md.sys.color.scrim @ 32% — androidx ScrimDefaults
         (ScrimTokens.ContainerOpacity = 0.32f); neither date-picker set
         defines scrim rows (the md.comp.date-picker.scrim token). */
      testID={props.testID ? `${props.testID}-scrim` : undefined}
      accessibilityLabel={props.headline ?? "Select date"}
      role="alert"
      style={[
        {
          position: "absolute",
          left: 0,
          top: 0,
          right: 0,
          bottom: 0,
          zIndex: 50,
          justifyContent: "center",
          backgroundColor: tokens.scrim(),
        },
        scrim.style,
      ]}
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
            width: D.modal.width,
            height: D.modal.height,
            flexDirection: "column",
            justifyContent: "center",
            borderRadius: cornerRadius(D.modal.shape, D.modal.width),
            backgroundColor: tokens.container(),
            ...elevationStyle(D.container.elevation),
          },
          card.style,
          props.style,
        ]}
      >
        {/* The modal header (120dp): the headline prop as the SUPPORTING
            text (label-large), the draft as the HEADLINE display
            (headline-large) — the modal set's own slots; the insets are
            androidx DatePickerTitlePadding/HeadlinePadding (JSON
            modal.header.paddingsSource). */}
        <View style={{ height: D.modal.header.containerHeight, flexDirection: "column" }}>
          <View
            style={{
              paddingLeft: D.modal.header.titlePadding.start,
              paddingRight: D.modal.header.titlePadding.end,
              paddingTop: D.modal.header.titlePadding.top,
            }}
          >
            <Text
              testID={props.testID ? `${props.testID}-supporting` : undefined}
              style={[
                typeStyle(D.modal.header.supportingType),
                { color: tokens.modal.header.supporting() },
              ]}
            >
              {props.headline ?? "Select date"}
            </Text>
          </View>
          <View
            style={{
              paddingLeft: D.modal.header.headlinePadding.start,
              paddingRight: D.modal.header.headlinePadding.end,
              paddingBottom: D.modal.header.headlinePadding.bottom,
            }}
          >
            <Text
              testID={props.testID ? `${props.testID}-draft` : undefined}
              style={[
                typeStyle(D.modal.header.headlineType),
                { color: tokens.modal.header.headline() },
              ]}
            >
              {draftText()}
            </Text>
          </View>
        </View>
        <View
          style={{
            paddingLeft: D.container.horizontalPadding,
            paddingRight: D.container.horizontalPadding,
          }}
        >
          <PickerGrid
            mode="modal"
            value={draft()}
            onChange={(iso) => draft.set(iso)}
            min={props.min}
            max={props.max}
            disabledDates={props.disabledDates}
            startWeekday={props.startWeekday}
            testID={props.testID ? `${props.testID}-picker` : undefined}
          />
        </View>
        {/* The modal anatomy's divider above the actions (1dp,
            outline-variant per the md.comp.divider replacement — the R10
            Dialog ruling; only when a confirm action exists). */}
        {props.confirm != null ? (
          <View
            testID={props.testID ? `${props.testID}-divider` : undefined}
            style={{
              height: D.modal.actions.dividerHeight,
              marginLeft: D.container.horizontalPadding,
              marginRight: D.container.horizontalPadding,
              backgroundColor: tokens.modal.divider(),
            }}
          />
        ) : null}
        {props.confirm != null ? (
          <View
            style={{
              flexDirection: "row",
              justifyContent: "flex-end",
              paddingLeft: D.container.horizontalPadding,
              paddingRight: D.container.horizontalPadding,
              paddingTop: 8,
            }}
          >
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

/** Modal date picker on its spec surface (360×524 surface-container-high
 * card, corner-extra-large, level-3 shadow, over the 32% scrim — the R10
 * Dialog overlay pattern with the enter/exit pairing and the Escape
 * binding): the 120dp header (headline prop as the supporting text, the
 * draft as the headline-large display), the 40dp-cell grid with its
 * month/nav row, a divider and the confirm text button. Draft semantics
 * (unchanged, boundary-tested): day presses update the draft only; the
 * parent's `value`/`onChange` are untouched until `confirm` commits it.
 * Reopening re-seeds the draft from `value` (normalized — a garbage
 * `value` seeds no draft). Confirm validates the draft against the
 * CURRENT `min`/`max`/`disabledDates` and disables + refuses when the
 * constraints forbid it; an `undefined` draft stays committable — see the
 * CONFIRM POLICY in this file's header. */
export function DatePickerDialog(props: DatePickerDialogProps) {
  const draft = signal<string | undefined>(normalizeISO(props.value));

  // Re-seed the draft from the committed value every time the dialog opens.
  effect(() => {
    if (props.open) draft.set(normalizeISO(props.value));
  });

  // The overlay mounts when opened and STAYS mounted until its surface's
  // exit animation finishes (DialogSurface reports back via `onExited`):
  // the unmount decision lives with the motions, so a close always
  // animates out.
  const mounted = signal(false);
  effect(() => {
    if (props.open) mounted.set(true);
  });

  // Escape closes while open — the same path as the scrim tap (additive;
  // the R10 Dialog ruling: a keymap 'escape' binding with when:"always",
  // unbound by the effect's cleanup on close and on unmount).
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
      <DialogSurface {...props} draft={draft} onExited={() => mounted.set(false)} />
    </If>
  );
}

// ---------------------------------------------------------------------------
// DatePickerInputDialog (the modal date input — md.comp.date-input.modal)
// ---------------------------------------------------------------------------

/** Typed view over the transcribed md.comp.date-input.modal block (the
 * JSON's `modalInput` — applied 2026-10-30; these rows are the rendered
 * values). */
interface ModalInputData {
  container: {
    elevation: ElevationLevel;
    shape: CornerToken;
    width: number;
    height: number;
  };
  header: {
    height: number;
    headlineType: TypeRole;
    supportingType: TypeRole;
  };
}

const MI = (data as unknown as { modalInput: ModalInputData }).modalInput;

export interface DatePickerInputDialogProps {
  /** Whether the dialog shows. */
  open: boolean;
  /** Called when the scrim is tapped or Escape pressed (closing is the
   * caller's job). */
  onDismiss?: () => void;
  /** The committed date (local ISO `YYYY-MM-DD`); `undefined` = none. */
  value?: string;
  /** Called when `confirm` is pressed, with the visible draft (may be
   * `undefined` — confirming an emptied field commits a clear). Confirm
   * only runs while the visible input is a complete, constraint-valid
   * date or empty (see the DATE INPUT MODE header). */
  onChange?: (iso: string | undefined) => void;
  min?: string;
  max?: string;
  disabledDates?: string[];
  /** Dialog title (default "Select date") — rendered as the header's
   * supporting text above the draft display. */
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

/** Digits the en-US MM/DD/YYYY pattern accepts — the SEMANTIC reading of
 * any visible buffer (delimiters and every other character ignored, the
 * digit run capped at the pattern's 8; androidx DateInputTransformation
 * reverts non-digit / over-length changes). */
const dateBufferDigits = (raw: string): string => raw.replace(/\D+/g, "").slice(0, 8);

/** The CANONICAL display of a digit run: the pattern's "/" inserted after
 * the second and fourth digit (androidx DateOutputTransformation). The
 * only shape the field rests in — typed delimiters are noise and are
 * canonicalized away exactly like letters (androidx reverts non-digits;
 * the delimiters are the field's output, not the user's input). */
const displayDateDigits = (d: string): string => {
  let out = d.slice(0, 2);
  if (d.length > 2) out += `/${d.slice(2, 4)}`;
  if (d.length > 4) out += `/${d.slice(4, 8)}`;
  return out;
};

/** Eight digits → a strict ISO date through ./calendar (month range +
 * real-calendar check — "02292025" fails, "02292024" parses); anything
 * else is `undefined`. */
const isoFromDateDigits = (d: string): string | undefined => {
  if (d.length !== 8) return undefined;
  return normalizeISO(`${d.slice(4)}-${d.slice(0, 2)}-${d.slice(2, 4)}`);
};

/** A strict ISO date → the field's seed display (the open-time seed; the
 * year zero-pads so year 999 seeds "0999…" — a partial, honest for a
 * pattern that cannot show a 3-digit year). */
const seedDisplayFromISO = (iso: string | undefined): string => {
  const d = iso === undefined ? null : parseISODate(iso);
  if (d === null) return "";
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return displayDateDigits(`${m}${day}${String(d.getFullYear()).padStart(4, "0")}`);
};

/** The modal date input: the R10 Dialog overlay pattern (32% scrim,
 * enter/exit pairing, Escape `when:"always"`) around the md.comp.date-
 * input.modal card — 328×512 surface-container-high, corner-extra-large,
 * level-3 — holding the 120dp header (the `headline` prop as the
 * supporting text, the live draft as the headline-large display), the
 * outlined MM/DD/YYYY field (androidx DateInputContent), and the family
 * divider + confirm chrome pinned to the card's bottom. Draft semantics
 * are in the DATE INPUT MODE header: the field's visible digits ARE the
 * draft (complete+valid → the ISO, empty → a clear, partial/invalid → the
 * draft resets), confirm gates on the same validity, and reopening
 * re-seeds the field from `value` (normalized — a garbage `value` seeds an
 * empty field). */
export function DatePickerInputDialog(props: DatePickerInputDialogProps) {
  // The overlay mounts when opened and STAYS mounted until its surface's
  // exit animation finishes (the surface reports back via `onExited`):
  // the unmount decision lives with the motions, so a close always
  // animates out.
  const mounted = signal(false);
  effect(() => {
    if (props.open) mounted.set(true);
  });

  // Escape closes while open — the same path as the scrim tap (additive;
  // the R10 Dialog ruling: a keymap 'escape' binding with when:"always",
  // unbound by the effect's cleanup on close and on unmount).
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
      <InputDialogSurface {...props} onExited={() => mounted.set(false)} />
    </If>
  );
}

/** Props of the mounted input surface: the dialog's own plus the unmount
 * report. `{...props}` keeps every prop a getter (jsx-and-components.md
 * §Spreading props). */
type InputDialogSurfaceProps = DatePickerInputDialogProps & { onExited: () => void };

/** The input surface: scrim + card, each with its own motion. Mounted
 * fresh per open (DatePickerInputDialog's `<If>` re-creates it), so the
 * enter motions replay on every opening AND the digits seed from the
 * current `value` at mount — the re-seed-on-open rule. */
function InputDialogSurface(props: InputDialogSurfaceProps) {
  const tokens = useComponentTokens(DATE_PICKER_TOKENS);
  // The scrim: one opacity spring on the default-effects token (see
  // createSpringFade; NOT the enter/exit screen pairings, which snap an
  // opacity). The card rides the R10 Dialog's documented scale-in
  // approximation (no numeric spec in either source).
  const scrim = createSpringFade("defaultEffects");
  const card = createMotion({ enter: CARD_ENTER });

  // Exit bookkeeping (the R10 Dialog pattern): only the LATEST exit may
  // report the unmount, and only while still closed.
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
      if (s === seq.n && !props.open) props.onExited();
    })();
  });

  // The VISIBLE buffer — the exact text the input shows. Every change
  // lands here raw (below), so the signal and the engine's buffer can
  // never drift apart: a keystroke always produces a new signal value,
  // which is rendered back as the input's value prop while the buffer
  // already holds the same text (the core engine rule: Prop::Value
  // overwrites the buffer whenever it differs from it). The heal effect
  // then evicts what the pattern rejects — see its comment.
  const text = signal<string>(seedDisplayFromISO(normalizeISO(props.value)));

  // THE HEAL (canonicalization of the ACTUAL buffer): batch 1 renders the
  // raw keystroke (buffer = exactly what the user typed); this effect runs
  // after that flush and writes the canonical display of the buffer's
  // digits — stripping letters, symbols, typed delimiters and digits past
  // the 8th, and grouping the en-US delimiters in (androidx reverts
  // non-digit changes and renders its own delimiters via
  // DateOutputTransformation). Whenever the raw differs from canonical,
  // the follow-up write is a value prop that DIFFERS from the raw buffer,
  // and the engine applies it: Prop::Value overwrites the buffer whenever
  // it differs from it (core/mod.rs), and the input's edit count is
  // unchanged, so the platform's "drop if the user typed since" rule lets
  // it through (mount.rs InputValue). Rejected characters are therefore
  // REMOVED from the real input buffer, one render after landing; the
  // semantics below read only this healed signal. Idempotent: canonical
  // input writes nothing, so the effect rests.
  effect(() => {
    const t = text();
    const canonical = displayDateDigits(dateBufferDigits(t));
    if (canonical !== t) text.set(canonical);
  });

  const selectable = (iso: string) =>
    isSelectableISO(iso, props.min, props.max, props.disabledDates);

  /** The semantic digits of the VISIBLE buffer (delimiters ignored, capped
   * at the pattern's 8 — identical to what the user reads left-to-right). */
  const digits = () => dateBufferDigits(text());

  /** The visible buffer rests in its canonical shape (the heal settled).
   * The only non-canonical reads are the transient render between a noisy
   * keystroke and the heal flush — commit re-checks this live at press
   * time, so a non-canonical display can never be what a confirm commits. */
  const bufferCanonical = () => text() === displayDateDigits(dateBufferDigits(text()));

  /** The draft confirm would commit: `undefined` for the emptied buffer
   * (the legitimate clear), the parsed date when the visible text is
   * canonical AND its 8 digits parse and pass the constraints — anything
   * else (partial, non-canonical, invalid) is not committable, so the
   * headline display always shows exactly the commit value. */
  const draftISO = () => {
    if (text() === "") return undefined;
    if (!bufferCanonical()) return undefined;
    const iso = isoFromDateDigits(digits());
    return iso !== undefined && selectable(iso) ? iso : undefined;
  };

  /** Valid = confirmable: empty (the clear) or a complete, canonical,
   * constraint-valid date. Confirm hard-blocks otherwise — the visible
   * string and the committable date can never disagree. */
  const draftValid = () => text() === "" || draftISO() !== undefined;

  /** The error supporting text: a NON-CANONICAL buffer (the transient
   * between a noisy keystroke and the heal flush — never settles visible)
   * or a complete unparseable date (e.g. 13/45/2025) is the pattern
   * error; a parsed date that `min`/`max` forbid is the range error; a
   * `disabledDates` hit names the date. Empty and canonical partials show
   * nothing (androidx evaluates at full length; confirm's gate explains a
   * partial). */
  const errorText = (): string | undefined => {
    if (text() === "") return undefined;
    if (!bufferCanonical()) return "Enter a valid date: MM/DD/YYYY.";
    const d = digits();
    if (d.length < 8) return undefined;
    const iso = isoFromDateDigits(d);
    if (iso === undefined) return "Enter a valid date: MM/DD/YYYY.";
    if (!selectable(iso)) {
      const lo = normalizeISO(props.min);
      const hi = normalizeISO(props.max);
      if ((lo !== undefined && iso < lo) || (hi !== undefined && iso > hi)) {
        return "Date is outside the allowed range.";
      }
      return `${formatLongISO(iso)} is not allowed.`;
    }
    return undefined;
  };

  const commit = () => {
    // Hard block under the disabled button (the DatePickerDialog pattern),
    // reading the LIVE buffer: a display that is not committable can never
    // commit, even if a stale render left the button momentarily enabled.
    if (!draftValid()) return;
    Keyboard.dismiss();
    props.onChange?.(draftISO());
    props.confirm?.onPress();
  };

  const dismiss = () => {
    Keyboard.dismiss();
    props.onDismiss?.();
  };

  const draftText = () => {
    const d = draftISO();
    return d === undefined ? "No date selected" : formatLongISO(d);
  };

  return (
    <View
      /* The scrim: md.sys.color.scrim @ 32% — androidx ScrimDefaults
         (ScrimTokens.ContainerOpacity = 0.32f); the modal-input set
         defines no scrim rows (the md.comp.date-picker.scrim token — the
         R10 ruling). */
      testID={props.testID ? `${props.testID}-scrim` : undefined}
      accessibilityLabel={props.headline ?? "Select date"}
      role="alert"
      style={[
        {
          position: "absolute",
          left: 0,
          top: 0,
          right: 0,
          bottom: 0,
          zIndex: 50,
          justifyContent: "center",
          backgroundColor: tokens.scrim(),
        },
        scrim.style,
      ]}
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
            width: MI.container.width,
            height: MI.container.height,
            flexDirection: "column",
            borderRadius: cornerRadius(MI.container.shape, MI.container.width),
            backgroundColor: tokens.modalInput.container(),
            ...elevationStyle(MI.container.elevation),
          },
          card.style,
          props.style,
        ]}
      >
        {/* The 120dp header, the modal set's own slots and androidx
            paddings (the input header shares the modal anatomy — the
            modalInput set's header rows agree with the modal set's on
            every value; the paddings ride D.modal.header). */}
        <View style={{ height: MI.header.height, flexDirection: "column" }}>
          <View
            style={{
              paddingLeft: D.modal.header.titlePadding.start,
              paddingRight: D.modal.header.titlePadding.end,
              paddingTop: D.modal.header.titlePadding.top,
            }}
          >
            <Text
              testID={props.testID ? `${props.testID}-supporting` : undefined}
              style={[
                typeStyle(MI.header.supportingType),
                { color: tokens.modalInput.header.supporting() },
              ]}
            >
              {props.headline ?? "Select date"}
            </Text>
          </View>
          <View
            style={{
              paddingLeft: D.modal.header.headlinePadding.start,
              paddingRight: D.modal.header.headlinePadding.end,
              paddingBottom: D.modal.header.headlinePadding.bottom,
            }}
          >
            <Text
              testID={props.testID ? `${props.testID}-draft` : undefined}
              style={[
                typeStyle(MI.header.headlineType),
                { color: tokens.modalInput.header.headline() },
              ]}
            >
              {draftText()}
            </Text>
          </View>
        </View>
        {/* The outlined field: androidx DateInputContent's label ("Date"),
            pattern placeholder and insets (InputTextFieldPadding: start/
            end 24, top 10); the error state + supporting text ride the
            TextField's own machinery. */}
        <View
          style={{
            flex: 1,
            paddingLeft: 24,
            paddingRight: 24,
            paddingTop: 10,
          }}
        >
          <TextField
            variant="outlined"
            label="Date"
            accessibilityLabel="Date, MM/DD/YYYY"
            placeholder="MM/DD/YYYY"
            value={text()}
            onChange={(raw) => text.set(raw)}
            error={errorText() != null}
            supportingText={errorText()}
            testID={props.testID ? `${props.testID}-field` : undefined}
          />
        </View>
        {/* The family divider above the actions (1dp, outline-variant —
            the R10 Dialog ruling; only when a confirm action exists),
            inset to the field's 24 (the modal-input set publishes no
            divider inset rows; androidx's input field padding is the
            nearest published value). */}
        {props.confirm != null ? (
          <View
            testID={props.testID ? `${props.testID}-divider` : undefined}
            style={{
              height: D.modal.actions.dividerHeight,
              marginLeft: 24,
              marginRight: 24,
              backgroundColor: tokens.modal.divider(),
            }}
          />
        ) : null}
        {props.confirm != null ? (
          <View
            style={{
              flexDirection: "row",
              justifyContent: "flex-end",
              paddingLeft: 24,
              paddingRight: 24,
              paddingTop: 8,
              paddingBottom: 12,
            }}
          >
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
