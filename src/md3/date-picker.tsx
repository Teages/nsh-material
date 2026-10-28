/**
 * MD3 date pickers for nsh: `DatePicker` (docked month grid) and
 * `DatePickerDialog` (modal draft + confirm), per catalog §Date Picker
 * (docked + modal configurations; range selection is a fast-follow) and the
 * official Compose trio `DatePicker` / `DatePickerDialog` /
 * `rememberDatePickerState` (docs/expressive-matrix.md §5).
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
 * Interaction details:
 * - The grid always shows 6 weeks (42 slots) so its height never jumps;
 *   slots outside the shown month render as blank, non-interactive views.
 * - `min`/`max` clamp the navigable months (prev/next IconButtons disable
 *   at the boundary months) AND disable out-of-range days; days listed in
 *   `disabledDates` are likewise inert.
 * - The selection is controlled: `value` in, `onChange` out; navigating
 *   months never touches it, so selecting then navigating preserves it.
 * - a11y: the days surface is a `role="grid"` of `row`/`cell` views with
 *   `columnheader` weekday labels; each enabled day is a 40pt
 *   `role="button"` target labeled with the full local date
 *   (`"March 14, 2024"`) and reports `accessibilityState.selected`.
 * - Press feedback is the MD3 state layer (audit FIX-1b): the selected day
 *   carries an `md-on-primary` overlay (hover 8%, focus/pressed 12%,
 *   `duration-150` = DURATION.short3); other enabled days tint with
 *   `md-on-surface` at the same rates (today keeps its outline ring).
 *   Android: native ripple via `android.ripple` (./tokens `rippleColor` —
 *   the day cell's content color at the 12% pressed state-layer alpha,
 *   on-primary selected / on-surface otherwise); non-Android platforms
 *   ignore the `android` bag and keep the state layers.
 *
 * `DatePickerDialog` wraps the grid in our Dialog surface (scrim +
 * `rounded-md-xl` `md-surface-container-high` card resting at M3 Level 3 —
 * the dual key+ambient `ELEVATION.L3` shadow, ./tokens; mapping table
 * §276, L3 row "date pickers") around a **local
 * draft**: pressing a day updates the draft only; `value`/`onChange` see
 * nothing until `confirm` is pressed (which commits the draft via
 * `onChange` — committing with no selection passes `undefined`, i.e.
 * clears). Every close path (scrim tap, confirm) calls `Keyboard.dismiss()`
 * first, like ./dialog.
 */

import { effect, Keyboard, signal, Text, untracked, View } from "nsh";

import { Button, IconButton } from "./button";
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
} from "./calendar";
import { Icon } from "./icon";
import { ELEVATION, rippleColor } from "./tokens";
import { TYPESCALE, typeStyle } from "./typography";

// Public date-math surface, re-exported so the barrel keeps exposing these
// through ./date-picker exactly as before. The implementations live in
// ./calendar, shared with ./date-range-picker (see that module's header).
export {
  daysInMonth,
  formatLongISO,
  isLeapYear,
  isoOf,
  parseISODate,
  todayISO,
} from "./calendar";

// ---------------------------------------------------------------------------
// DatePicker (docked)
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

/** A 40pt day cell payload; `null` = blank slot outside the shown month. */
type DaySlot = { iso: string; day: number } | null;

/** Docked month grid: header with month label + prev/next navigation, a
 * weekday header row, and a fixed 6-week grid for the shown month. */
export function DatePicker(props: DatePickerProps) {
  const start = () => props.startWeekday ?? 0;
  const today = todayISO(); // local date when the picker mounted
  const selected = () => normalizeISO(props.value);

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

  /** 42 slots for the shown month; leading/trailing blanks pad the weeks. */
  const slots = (): DaySlot[] => {
    const { y, m } = shown();
    const firstWeekday = noonDate(y, m, 1).getDay();
    const offset = (firstWeekday - start() + 7) % 7;
    const total = daysInMonth(y, m);
    const out: DaySlot[] = [];
    for (let i = 0; i < 42; i++) {
      const day = i - offset + 1;
      out.push(day >= 1 && day <= total ? { iso: isoOf(noonDate(y, m, day)), day } : null);
    }
    return out;
  };

  const chevron = (dir: "back" | "forward") => (
    <Icon name={dir === "back" ? "arrow-back" : "arrow-forward"} size={20} />
  );

  return (
    <View testID={props.testID} class={`w-[280px] flex-col ${props.class ?? ""}`} style={props.style}>
      <View class="flex-row items-center gap-1 pb-1">
        <Text class="flex-1 text-md-title-md text-md-on-surface" style={typeStyle(TYPESCALE.titleMd)}>
          {monthLabel()}
        </Text>
        <IconButton
          variant="standard"
          icon={chevron("back")}
          accessibilityLabel="Previous month"
          disabled={atStart()}
          onPress={() => stepMonth(-1)}
          testID={props.testID ? `${props.testID}-prev` : undefined}
        />
        <IconButton
          variant="standard"
          icon={chevron("forward")}
          accessibilityLabel="Next month"
          disabled={atEnd()}
          onPress={() => stepMonth(1)}
          testID={props.testID ? `${props.testID}-next` : undefined}
        />
      </View>
      <View role="grid" testID={props.testID ? `${props.testID}-grid` : undefined}>
        {/* flex-row is what lays the 7 weekday headers side by side (the
            week rows below declare it too); a bare role="row" has no
            default direction and would stack them vertically. GEOMETRY
            BOUNDARY: the headless harness cannot assert layout, so this is
            verified visually (CDP screenshot), not in components.test. */}
        <View role="row" class="flex-row">
          {WEEKDAY_LETTERS.map((_, i) => (
            <View
              role="columnheader"
              accessibilityLabel={WEEKDAY_NAMES[(i + start()) % 7]}
              class="h-10 w-10 items-center justify-center"
            >
              <Text class="text-md-label-md text-md-on-surface" style={typeStyle(TYPESCALE.labelMd)}>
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
          .map((week, w) => (
            <View role="row" class="flex-row">
              {week.map((slot, d) =>
                slot === null ? (
                  <View role="none" class="h-10 w-10" />
                ) : (
                  (() => {
                    const isSelected = selected() === slot.iso;
                    const enabled = isEnabled(slot.iso);
                    const isToday = slot.iso === today;
                    return (
                      <View
                        role="button"
                        disabled={!enabled}
                        onPress={enabled ? () => props.onChange?.(slot.iso) : undefined}
                        accessibilityLabel={formatLongISO(slot.iso)}
                        accessibilityState={{ selected: isSelected, disabled: !enabled }}
                        testID={props.testID ? `${props.testID}-day-${slot.iso}` : undefined}
                        class={
                          "group relative h-10 w-10 items-center justify-center rounded-md-full " +
                          (isSelected
                            ? "bg-md-primary"
                            : enabled
                              ? "hover:bg-md-on-surface/8 focus:bg-md-on-surface/12 active:bg-md-on-surface/12" +
                                (isToday ? " border border-md-outline" : "")
                              : "")
                        }
                        android={{
                          ripple: {
                            color: rippleColor(isSelected ? "md-on-primary" : "md-on-surface"),
                            foreground: true,
                          },
                        }}
                      >
                        {isSelected ? (
                          <View
                            pointerEvents="none"
                            class="absolute inset-0 rounded-md-full bg-md-on-primary/0 transition-colors duration-150 group-hover:bg-md-on-primary/8 group-focus:bg-md-on-primary/12 group-active:bg-md-on-primary/12"
                          />
                        ) : null}
                        <Text
                          class={
                            "text-md-body-md " +
                            (isSelected
                              ? "text-md-on-primary"
                              : !enabled
                                ? "text-md-on-surface opacity-38"
                                : "text-md-on-surface")
                          }
                          style={typeStyle(TYPESCALE.bodyMd)}
                        >
                          {slot.day}
                        </Text>
                      </View>
                    );
                  })()
                ),
              )}
            </View>
          ))}
      </View>
    </View>
  );
}

// ---------------------------------------------------------------------------
// DatePickerDialog (modal draft + confirm)
// ---------------------------------------------------------------------------

export interface DatePickerDialogProps {
  /** Whether the dialog shows. */
  open: boolean;
  /** Called when the scrim is tapped (closing is the caller's job). */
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
  /** Dialog title (default "Select date"). */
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

/** Modal date picker: the Dialog surface (scrim + surface-container-high
 * card) holding a headline, the draft's long-form date, a docked grid bound
 * to the draft, and the confirm action. Draft semantics: day presses update
 * the draft only; the parent's `value`/`onChange` are untouched until
 * `confirm` commits it. Reopening re-seeds the draft from `value`
 * (normalized — a garbage `value` seeds no draft). Confirm validates the
 * draft against the CURRENT `min`/`max`/`disabledDates`: an out-of-range or
 * disabled draft (possible when `value` or a boundary changes while open)
 * disables the confirm button and is refused in `commit` as well — see the
 * CONFIRM POLICY in this file's header. An `undefined` draft stays
 * committable: confirming it commits a clear. */
export function DatePickerDialog(props: DatePickerDialogProps) {
  const draft = signal<string | undefined>(normalizeISO(props.value));

  // Re-seed the draft from the committed value every time the dialog opens.
  effect(() => {
    if (props.open) draft.set(normalizeISO(props.value));
  });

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
    <If when={props.open}>
      <View
        /* M3 scrim: black @ 32% opacity — androidx material3 ScrimTokens.ContainerOpacity = 0.32f (Scrim.kt ScrimDefaults.color). */
        class="absolute inset-0 z-50 justify-center bg-md-scrim/32"
        onPress={dismiss}
        testID={props.testID ? `${props.testID}-scrim` : undefined}
        accessibilityLabel={props.headline ?? "Select date"}
        role="alert"
      >
        <View
          testID={props.testID}
          onPress={() => {}}
          focusable={false}
          class={`w-[328px] flex-col gap-4 self-center rounded-md-xl bg-md-surface-container-high p-6 ${props.class ?? ""}`}
          // Elevation (mapping table §276, L3 row "date pickers"): rest =
          // M3 Level 3 (ELEVATION.L3, ./tokens — dual key+ambient shadow).
          style={[{ boxShadow: ELEVATION.L3 }, props.style]}
        >
          <Text class="text-md-headline-sm text-md-on-surface">
            {props.headline ?? "Select date"}
          </Text>
          <Text
            class="text-md-body-md text-md-on-surface-variant"
            style={typeStyle(TYPESCALE.bodyMd)}
            testID={props.testID ? `${props.testID}-draft` : undefined}
          >
            {draftText()}
          </Text>
          <DatePicker
            value={draft()}
            onChange={(iso) => draft.set(iso)}
            min={props.min}
            max={props.max}
            disabledDates={props.disabledDates}
            startWeekday={props.startWeekday}
            testID={props.testID ? `${props.testID}-picker` : undefined}
          />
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
