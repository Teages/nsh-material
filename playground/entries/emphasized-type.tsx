/**
 * Emphasized type — catalog entry (`docs/catalog-rebuild.md` §6 "Styles").
 *
 * The library's token data (`src/md3/tokens/sys.json`) and `typeStyle()` do
 * support the emphasized set, so this page renders all 15 emphasized roles
 * from it. A toggle compares the same specimen with the baseline row, which
 * makes the higher weight and tighter tracking visible instead of claimed.
 */

import { signal, Text, View } from "nsh";

import { typeStyle, type TypeRole } from "../../src/md3/theme";
import type { Entry } from "../model";

const ROWS: { label: string; role: TypeRole; cls: string }[] = [
  { label: "Display Large", role: "displayLarge", cls: "text-md-display-lg" },
  { label: "Display Medium", role: "displayMedium", cls: "text-md-display-md" },
  { label: "Display Small", role: "displaySmall", cls: "text-md-display-sm" },
  { label: "Headline Large", role: "headlineLarge", cls: "text-md-headline-lg" },
  { label: "Headline Medium", role: "headlineMedium", cls: "text-md-headline-md" },
  { label: "Headline Small", role: "headlineSmall", cls: "text-md-headline-sm" },
  { label: "Title Large", role: "titleLarge", cls: "text-md-title-lg" },
  { label: "Title Medium", role: "titleMedium", cls: "text-md-title-md" },
  { label: "Title Small", role: "titleSmall", cls: "text-md-title-sm" },
  { label: "Body Large", role: "bodyLarge", cls: "text-md-body-lg" },
  { label: "Body Medium", role: "bodyMedium", cls: "text-md-body-md" },
  { label: "Body Small", role: "bodySmall", cls: "text-md-body-sm" },
  { label: "Label Large", role: "labelLarge", cls: "text-md-label-lg" },
  { label: "Label Medium", role: "labelMedium", cls: "text-md-label-md" },
  { label: "Label Small", role: "labelSmall", cls: "text-md-label-sm" },
];

function EmphasizedTypeDemo() {
  const emphasized = signal(true);
  const toggle = () => emphasized.update((value) => !value);
  return (
    <View class="w-full flex-col gap-4">
      <View class="flex-row flex-wrap items-center gap-3">
        <View
          role="button"
          testID="demo-emphasized-toggle"
          onPress={toggle}
          class={`rounded-md-full px-4 py-2 ${
            emphasized() ? "bg-md-primary" : "bg-md-surface-container-high"
          }`}
        >
          <Text
            class={`text-md-label-lg ${
              emphasized() ? "text-md-on-primary" : "text-md-on-surface"
            }`}
          >
            {emphasized() ? "Showing emphasized" : "Showing baseline"}
          </Text>
        </View>
        <Text class="flex-1 text-md-body-sm text-md-on-surface-variant">
          Press to compare the same specimens with the baseline scale.
        </Text>
      </View>
      <Each of={ROWS} key={(row) => row.role}>
        {(row) => (
          <View class="flex-col">
            <Text class="text-md-label-sm text-md-on-surface-variant">{row().label}</Text>
            <Text
              class={`${row().cls} text-md-on-surface`}
              style={typeStyle(row().role, emphasized() ? "emphasized" : "baseline")}
              numberOfLines={1}
            >
              Material you
            </Text>
          </View>
        )}
      </Each>
    </View>
  );
}

export const entry: Entry = {
  id: "emphasized-type",
  section: "styles",
  group: "Typography",
  title: "Emphasized type",
  description:
    "Emphasized type styles add weight and tighter spacing to highlight the moments that matter most.",
  spec: "styles/typography/overview",
  examples: [
    {
      id: "emphasized",
      title: "Emphasized type",
      description: "The 15 emphasized styles, meant to be used together with the baseline scale.",
      source: "spec",
      Demo: EmphasizedTypeDemo,
    },
  ],
};
