/**
 * MD3 date range picker for nsh: `DateRangePicker`, a docked month grid
 * for a start→end selection, per catalog §Date Picker (range config) and
 * the fast-follow noted in docs/expressive-matrix.md §5. It reuses the
 * strict date layer of ./date-picker (see that file's DATE SEMANTICS
 * header — it applies here verbatim): local ISO `"YYYY-MM-DD"` strings,
 * `undefined` = unset, garbage strings treated as unset, lexicographic
 * comparisons on normalized strings.
 *
 * ## RANGE STATE MACHINE (day presses)
 *
 * The selection is controlled — `start`/`end` in, `onChange({ start, end })`
 * out; navigating months never touches it. Presses walk this machine:
 *
 * - no `start`                  → press = new `start`
 *                                 (`{ start: iso, end: undefined }`)
 * - `start` set, no `end`       → earlier press = new `start` (restart);
 *                                 later press = `end` (complete:
 *                                 `{ start, end: iso }`); same day = clear
 *                                 (`{ start: undefined, end: undefined }`)
 * - complete (`start` + `end`)  → press = fresh `start`
 *
 * ## CONSTRAINTS & DECISIONS
 *
 * - `min`/`max` clamp the navigable months (prev/next IconButtons disable
 *   at the boundary months) AND disable out-of-range days — same rules as
 *   `DatePicker`. Days in `disabledDates` cannot be ENDPOINTS: their presses
 *   are swallowed (`disabled` + no `onPress`, like `DatePicker`).
 * - DECISION: a completed range MAY SPAN disabled (or out-of-range) days —
 *   the in-between band is purely geometric and does not re-validate the
 *   days it covers. (Endpoints are always validated at press time.) Note a
 *   committed endpoint stays an endpoint even if constraints change later;
 *   constraints gate new presses, not committed state.
 * - The grid is the same fixed 6-week layout as `DatePicker` (height never
 *   jumps); slots outside the shown month are blank, non-interactive views.
 * - a11y: each enabled day is a 40 pt `role="button"` labeled with the long
 *   local date plus its selection role ("start of selected range" / "in
 *   selected range" / "end of selected range"); endpoints report
 *   `accessibilityState.selected`.
 * - Press feedback is the MD3 state layer (audit FIX-1b): selected endpoint
 *   days carry an `md-on-primary` overlay (hover 8%, focus/pressed 12%,
 *   `duration-150` = DURATION.short3), enabled in-band days an
 *   `md-on-primary-container` overlay on their full-bleed band, and other
 *   enabled days tint with `md-on-surface` at the same rates. Android:
 *   native ripple via `android.ripple` (./tokens `rippleColor` — the day
 *   cell's content color at the 12% pressed state-layer alpha, on-primary
 *   endpoint / on-primary-container in-band / on-surface otherwise);
 *   non-Android platforms ignore the `android` bag and keep the state
 *   layers.
 *
 * ## HELPER REUSE
 *
 * The whole strict date layer (`parseISODate`, `isoOf`, `noonDate`,
 * `normalizeISO`, `daysInMonth`, `monthIndexOf`, `clampMonthIndex`,
 * `isSelectableISO`, `formatLongISO`, `todayISO`, the name tables) lives in
 * ./calendar and is IMPORTED from there — the DATE SEMANTICS header of
 * ./date-picker (mirrored in ./calendar's own) applies here verbatim. The
 * two grids share one implementation, so they cannot drift.
 *
 * v1 conventions (documented approximations): en-US month/weekday names and
 * the `"March 14, 2024"` long format; `startWeekday: 0` = Sunday-first
 * (default), `1` = Monday-first.
 */

import { effect, signal, Text, untracked, View } from "nsh";

import { IconButton } from "./button";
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
import { rippleColor } from "./tokens";
import { TYPESCALE, typeStyle } from "./typography";

// ---------------------------------------------------------------------------
// DateRangePicker (docked)
// ---------------------------------------------------------------------------

export interface DateRangePickerProps {
  /** Range start as a local ISO `"YYYY-MM-DD"` string; `undefined` = unset. */
  start?: string;
  /** Range end (inclusive) as a local ISO string; `undefined` = unset. */
  end?: string;
  /** Called with the next range state on every accepted day press (the
   * state machine in this file's header defines the transitions). */
  onChange?: (range: { start?: string; end?: string }) => void;
  /** Earliest selectable date (inclusive); clamps navigation too. */
  min?: string;
  /** Latest selectable date (inclusive); clamps navigation too. */
  max?: string;
  /** Dates that cannot be picked as endpoints (a range may still span
   * them — DECISION in this file's header). */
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

/** Docked month grid for a start→end range. Visuals: endpoints are
 * `md-primary` filled circles with `md-on-primary` text; in-between days
 * carry a full-bleed `md-primary-container` band with
 * `md-on-primary-container` text (no rounding — the band runs edge to
 * edge, per the documented approximation). */
export function DateRangePicker(props: DateRangePickerProps) {
  const startWd = () => props.startWeekday ?? 0;
  const today = todayISO(); // local date when the picker mounted
  const startDate = () => normalizeISO(props.start);
  const endDate = () => normalizeISO(props.end);

  // Shown month, anchored on the range (end when complete, else start,
  // else today) and clamped into [min, max]. Kept as a separate signal:
  // navigating never touches the selection.
  const initialIndex = clampMonthIndex(
    monthIndexOf(endDate() ?? startDate() ?? todayISO()),
    normalizeISO(props.min),
    normalizeISO(props.max),
  );
  const shown = signal({ y: Math.floor(initialIndex / 12), m: ((initialIndex % 12) + 12) % 12 });

  // Follow external changes to `start` OR `end` OR the boundaries (e.g. a
  // caller resetting the range): jump to the anchor's month, clamped as
  // above. Day presses only ever target the shown month, so this sync is
  // a no-op during normal selection; `untracked` keeps this effect's deps
  // to the three props (reactivity.md).
  effect(() => {
    const anchor = endDate() ?? startDate() ?? todayISO();
    const d = parseISODate(anchor);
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
    const offset = (firstWeekday - startWd() + 7) % 7;
    const total = daysInMonth(y, m);
    const out: DaySlot[] = [];
    for (let i = 0; i < 42; i++) {
      const day = i - offset + 1;
      out.push(day >= 1 && day <= total ? { iso: isoOf(noonDate(y, m, day)), day } : null);
    }
    return out;
  };

  /** The RANGE STATE MACHINE from the header, one press at a time. */
  const pressDay = (iso: string) => {
    const s = startDate();
    if (s === undefined) {
      props.onChange?.({ start: iso, end: undefined });
    } else if (endDate() === undefined) {
      if (iso < s) props.onChange?.({ start: iso, end: undefined }); // earlier → restart
      else if (iso > s) props.onChange?.({ start: s, end: iso }); // later → complete
      else props.onChange?.({ start: undefined, end: undefined }); // same → clear
    } else {
      props.onChange?.({ start: iso, end: undefined }); // complete → fresh start
    }
  };

  const isStart = (iso: string) => iso === startDate();
  const isEnd = (iso: string) => iso === endDate();
  /** Purely geometric in-between test (lexicographic works on normalized
   * ISO strings); deliberately ignores disabledDates — DECISION above. */
  const inBand = (iso: string) => {
    const s = startDate();
    const e = endDate();
    return s !== undefined && e !== undefined && iso > s && iso < e;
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
              accessibilityLabel={WEEKDAY_NAMES[(i + startWd()) % 7]}
              class="h-10 w-10 items-center justify-center"
            >
              <Text class="text-md-label-md text-md-on-surface" style={typeStyle(TYPESCALE.labelMd)}>
                {WEEKDAY_LETTERS[(i + startWd()) % 7]}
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
            <View role="row" class="flex-row">
              {week.map((slot) =>
                slot === null ? (
                  <View role="none" class="h-10 w-10" />
                ) : (
                  (() => {
                    const startHit = isStart(slot.iso);
                    const endHit = isEnd(slot.iso);
                    const band = !startHit && !endHit && inBand(slot.iso);
                    const enabled = isEnabled(slot.iso);
                    const isToday = slot.iso === today;
                    const selected = startHit || endHit;
                    // a11y: long date + selection role hint ("March 14,
                    // 2024, start of selected range").
                    const roleHint = startHit
                      ? endHit
                        ? "selected range start and end"
                        : "start of selected range"
                      : endHit
                        ? "end of selected range"
                        : band
                          ? "in selected range"
                          : undefined;
                    const label =
                      roleHint === undefined
                        ? formatLongISO(slot.iso)
                        : `${formatLongISO(slot.iso)}, ${roleHint}`;
                    return (
                      <View
                        role="button"
                        disabled={!enabled}
                        onPress={enabled ? () => pressDay(slot.iso) : undefined}
                        accessibilityLabel={label}
                        accessibilityState={{ selected, disabled: !enabled }}
                        testID={props.testID ? `${props.testID}-day-${slot.iso}` : undefined}
                        class={
                          "group relative h-10 w-10 items-center justify-center " +
                          (selected
                            ? "rounded-md-full bg-md-primary"
                            : band
                              ? // Full-bleed band: no rounding, edge to edge.
                                "bg-md-primary-container"
                              : enabled
                                ? "rounded-md-full" +
                                  (isToday ? " border border-md-outline" : "") +
                                  " hover:bg-md-on-surface/8 focus:bg-md-on-surface/12 active:bg-md-on-surface/12"
                                : "rounded-md-full")
                        }
                        android={{
                          ripple: {
                            // The cell's content color per state (state-layer
                            // parity): on-primary endpoints, on-primary-container
                            // in-band cells, on-surface otherwise.
                            color: rippleColor(
                              selected ? "md-on-primary" : band ? "md-on-primary-container" : "md-on-surface",
                            ),
                            foreground: true,
                          },
                        }}
                      >
                        {selected ? (
                          <View
                            pointerEvents="none"
                            class="absolute inset-0 rounded-md-full bg-md-on-primary/0 transition-colors duration-150 group-hover:bg-md-on-primary/8 group-focus:bg-md-on-primary/12 group-active:bg-md-on-primary/12"
                          />
                        ) : band && enabled ? (
                          <View
                            pointerEvents="none"
                            class="absolute inset-0 bg-md-on-primary-container/0 transition-colors duration-150 group-hover:bg-md-on-primary-container/8 group-focus:bg-md-on-primary-container/12 group-active:bg-md-on-primary-container/12"
                          />
                        ) : null}
                        <Text
                          class={
                            "text-md-body-md " +
                            (selected
                              ? "text-md-on-primary"
                              : band
                                ? enabled
                                  ? "text-md-on-primary-container"
                                  : "text-md-on-primary-container opacity-38"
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
