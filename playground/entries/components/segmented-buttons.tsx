/**
 * Segmented buttons — catalog entry (`docs/catalog-rebuild.md` §6 "Actions").
 *
 * Single-select and multi-select demos, ported from the legacy showcase.
 * The `note` is the m3 mirror's own deprecation notice: Expressive replaced
 * this component with the connected button group.
 */

import { computed, signal, Text, View } from "nsh";

import { SegmentedButton, type SegmentedButtonOption } from "../../../src";

import type { Entry } from "../../model";

const DAY_OPTIONS: SegmentedButtonOption[] = [
  { id: "Mon", label: "Mon" },
  { id: "Tue", label: "Tue" },
  { id: "Wed", label: "Wed" },
];

const EXTRA_OPTIONS: SegmentedButtonOption[] = [
  { id: "Icon", label: "Icon" },
  { id: "Label", label: "Label" },
];

function SingleSelectDemo() {
  const day = signal<string[]>(["Mon"]);
  const selected = computed(() => day()[0] ?? "none");
  return (
    <View class="flex-col gap-3">
      <SegmentedButton
        options={DAY_OPTIONS}
        value={day()}
        onChange={(next) => day.set(next)}
        testID="demo-segmented-single"
      />
      <Text class="text-md-body-sm text-md-on-surface-variant">Selected day: {selected()}</Text>
    </View>
  );
}

function MultiSelectDemo() {
  const extras = signal<string[]>(["Icon"]);
  const selected = computed(() => (extras().length > 0 ? extras().join(" + ") : "none"));
  return (
    <View class="flex-col gap-3">
      <SegmentedButton
        options={EXTRA_OPTIONS}
        value={extras()}
        multiple
        onChange={(next) => extras.set(next)}
        testID="demo-segmented-multi"
      />
      <Text class="text-md-body-sm text-md-on-surface-variant">Extras: {selected()}</Text>
    </View>
  );
}

export const entry: Entry = {
  id: "segmented-buttons",
  section: "components",
  group: "Actions",
  title: "Segmented buttons",
  description: "Segmented buttons help people select options, switch views, or sort elements.",
  spec: "components/segmented-buttons",
  note: "Segmented buttons are no longer recommended in the Material 3 expressive update. Use the connected button group instead, which has mostly the same functionality with an updated visual design.",
  examples: [
    { id: "single-select", title: "Single-select", source: "catalog", Demo: SingleSelectDemo },
    { id: "multi-select", title: "Multi-select", source: "catalog", Demo: MultiSelectDemo },
  ],
};
