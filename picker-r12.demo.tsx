/**
 * R12 probe fixture for the rebuilt picker family — the two states the
 * showcase inputs page cannot host (coordinator authorization, R12
 * integration step 3): a docked DatePicker with a disabledDates knob (the
 * CDP disabled positive control — the disabled cell refuses a real press
 * while an enabled one fires) and an EXTERNAL controlled-value update
 * (the parent sets the value from outside; the shown month re-anchors and
 * the selection moves). Lives at the repo root like the other *.demo.tsx
 * fixtures; it is opened only by tools/probe-r12-style.mjs against its
 * own packaged web build (`nsh package picker-r12.demo.tsx --target
 * web`), never by the app or the headless suite. Captions are
 * View-wrapped (a bare Text testID registers no DOM hook on web — the
 * probe-inputs-style ruling).
 */

import { Scroll, Text, View, mount, signal } from "nsh";

import { Button } from "./src/md3/button";
import { DatePicker, isoOf, todayISO } from "./src/md3/date-picker";

/** Today + 2 (local noon): a real, in-month, in-range day the knob
 * forbids as a selection — today is the 29th, so +2 stays in the month. */
const disabledDay = (() => {
  const d = new Date();
  d.setDate(d.getDate() + 2);
  return isoOf(new Date(d.getFullYear(), d.getMonth(), d.getDate(), 12));
})();

function PickerProbeApp() {
  const value = signal<string | undefined>(undefined);

  return (
    <Scroll class="flex-1 bg-md-surface">
      <View class="flex-col items-center gap-4 p-4">
        <DatePicker
          value={value()}
          onChange={(iso) => value.set(iso)}
          disabledDates={[disabledDay]}
          testID="pd"
        />
        <View testID="pd-caption">
          <Text class="text-md-body-sm text-md-on-surface">
            {`Value: ${value() ?? "none"} · Disabled day: ${disabledDay}`}
          </Text>
        </View>
        <View class="flex-row gap-2">
          {/* The external controlled-value update: a PAST month, so the
              re-anchor (and the selection move) is visible in the grid. */}
          <Button
            variant="outlined"
            label="Set 2026-03-10"
            onPress={() => value.set("2026-03-10")}
            testID="pd-set"
          />
          <Button
            variant="outlined"
            label="Clear"
            onPress={() => value.set(undefined)}
            testID="pd-clear"
          />
        </View>
        <Text class="text-md-body-sm text-md-on-surface-variant">{todayISO()}</Text>
      </View>
    </Scroll>
  );
}

mount(PickerProbeApp);
