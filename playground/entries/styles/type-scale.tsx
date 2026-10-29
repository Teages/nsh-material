/**
 * Type scale — catalog entry (`docs/catalog-rebuild.md` §6 "Styles").
 *
 * Ported from `src/showcase/pages/theme.tsx` (the Type scale section).
 * Every one of the 15 baseline roles renders its specimen with the
 * `text-md-*` size/line-height class declared in `nsh.json`, plus the
 * role's weight and tracking from `typeStyle()` — the same resolver the
 * components use, so the page cannot drift from the token data.
 */

import { Text, View } from "nsh";

import { typeStyle, type TypeRole } from "../../../src/theme";
import type { Entry } from "../../model";

const ROWS: { label: string; role: TypeRole; cls: string }[] = [
  { label: "Display Large · 57/64", role: "displayLarge", cls: "text-md-display-lg" },
  { label: "Display Medium · 45/52", role: "displayMedium", cls: "text-md-display-md" },
  { label: "Display Small · 36/44", role: "displaySmall", cls: "text-md-display-sm" },
  { label: "Headline Large · 32/40", role: "headlineLarge", cls: "text-md-headline-lg" },
  { label: "Headline Medium · 28/36", role: "headlineMedium", cls: "text-md-headline-md" },
  { label: "Headline Small · 24/32", role: "headlineSmall", cls: "text-md-headline-sm" },
  { label: "Title Large · 22/28", role: "titleLarge", cls: "text-md-title-lg" },
  { label: "Title Medium · 16/24", role: "titleMedium", cls: "text-md-title-md" },
  { label: "Title Small · 14/20", role: "titleSmall", cls: "text-md-title-sm" },
  { label: "Body Large · 16/24", role: "bodyLarge", cls: "text-md-body-lg" },
  { label: "Body Medium · 14/20", role: "bodyMedium", cls: "text-md-body-md" },
  { label: "Body Small · 12/16", role: "bodySmall", cls: "text-md-body-sm" },
  { label: "Label Large · 14/20", role: "labelLarge", cls: "text-md-label-lg" },
  { label: "Label Medium · 12/16", role: "labelMedium", cls: "text-md-label-md" },
  { label: "Label Small · 11/16", role: "labelSmall", cls: "text-md-label-sm" },
];

function TypeScaleDemo() {
  return (
    <View class="w-full flex-col gap-4">
      <Each of={ROWS} key={(row) => row.role}>
        {(row) => (
          <View class="flex-col">
            <Text class="text-md-label-sm text-md-on-surface-variant">{row().label}</Text>
            <Text
              class={`${row().cls} text-md-on-surface`}
              style={typeStyle(row().role)}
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
  id: "type-scale",
  section: "styles",
  group: "Typography",
  title: "Type scale",
  description:
    "The type scale sets 15 baseline styles, from display large down to label small, that keep type consistent across a product.",
  spec: "styles/typography/type-scale-tokens",
  examples: [
    {
      id: "scale",
      title: "Type scale",
      description: "Display, headline, title, body and label roles, each in large, medium and small.",
      source: "spec",
      Demo: TypeScaleDemo,
    },
  ],
};
