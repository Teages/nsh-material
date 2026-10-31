/**
 * Elevation levels — catalog entry (`docs/catalog-rebuild.md` §6 "Styles").
 *
 * Both demos render the library's real elevation data from
 * `src/foundation/theme.ts`: the CSS box-shadow strings behind `elevationStyle`
 * for levels 0–5, and the surface-container tokens that raise a surface
 * tonally without a shadow (`Surface`, which §2.6 folds into this entry).
 */

import { signal, Text, token, type Tokens, View } from "nsh";

import { elevationStyle, type ElevationLevel } from "../../../src";
import type { Entry } from "../../model";

/** A theme color token (the generated token map also carries numbers — the
 * `md-space-*` scale — so only the string-valued tokens are colors). */
type ColorToken = {
  [K in keyof Tokens]: Tokens[K] extends string ? K : never;
}[keyof Tokens] &
  `md-${string}`;

const LEVELS: { level: ElevationLevel; n: number; dp: number }[] = [
  { level: "level0", n: 0, dp: 0 },
  { level: "level1", n: 1, dp: 1 },
  { level: "level2", n: 2, dp: 3 },
  { level: "level3", n: 3, dp: 6 },
  { level: "level4", n: 4, dp: 8 },
  { level: "level5", n: 5, dp: 12 },
];

const TONAL: { level: number; token: ColorToken }[] = [
  { level: 0, token: "md-surface" },
  { level: 1, token: "md-surface-container-lowest" },
  { level: 2, token: "md-surface-container-low" },
  { level: 3, token: "md-surface-container" },
  { level: 4, token: "md-surface-container-high" },
  { level: 5, token: "md-surface-container-highest" },
];

function LevelsDemo() {
  const selected = signal(LEVELS[2]);
  return (
    <View class="w-full flex-col gap-6">
      <View class="flex-row flex-wrap items-end gap-4">
        <Each of={LEVELS} key={(row) => row.level}>
          {(row) => (
            <View
              role="button"
              testID={`demo-elevation-level-${row().n}`}
              onPress={() => selected.set(row())}
              class="flex-col items-center gap-2"
            >
              <View
                class={`h-16 w-20 items-center justify-center rounded-md-md ${
                  selected().n === row().n ? "bg-md-primary-container" : "bg-md-surface-container"
                }`}
                style={elevationStyle(row().level)}
              >
                <Text class="text-md-title-sm text-md-on-surface">L{row().n}</Text>
              </View>
              <Text class="text-md-label-sm text-md-on-surface-variant">{row().dp} dp</Text>
            </View>
          )}
        </Each>
      </View>
      <Text class="text-md-body-sm text-md-on-surface-variant">
        {`Selected: level ${selected().n}`}
      </Text>
      <Text class="text-md-label-sm text-md-on-surface-variant">
        {selected().n === 0
          ? "0 dp · no shadow at rest"
          : `${selected().dp} dp · the box-shadow token from sys.elevation.levels`}
      </Text>
    </View>
  );
}

function SurfaceTonalDemo() {
  const selected = signal(TONAL[3]);
  return (
    <View class="w-full flex-col gap-4">
      <View class="flex-row flex-wrap gap-3">
        <Each of={TONAL} key={(row) => row.token}>
          {(row) => (
            <View
              role="button"
              testID={`demo-tonal-level-${row().level}`}
              onPress={() => selected.set(row())}
              class="w-20 flex-col gap-1"
            >
              <View
                class="h-16 w-full items-center justify-center rounded-md-md border border-md-outline-variant"
                style={{ backgroundColor: token(row().token) }}
              >
                <Text class="text-md-label-lg text-md-on-surface">L{row().level}</Text>
              </View>
              <Text class="text-md-label-sm text-md-on-surface-variant" numberOfLines={2}>
                {row().token.replace("md-", "")}
              </Text>
            </View>
          )}
        </Each>
      </View>
      <Text class="text-md-body-sm text-md-on-surface-variant">
        {`Selected tonal level ${selected().level}`}
      </Text>
      <Text class="text-md-label-sm text-md-on-surface-variant">
        {selected().token.replace("md-", "")}
      </Text>
    </View>
  );
}

export const entry: Entry = {
  id: "elevation-levels",
  section: "styles",
  group: "Elevation",
  title: "Elevation levels",
  description:
    "Elevation is the distance between two surfaces on the z-axis, expressed in levels 0 to 5.",
  spec: "styles/elevation/overview",
  examples: [
    {
      id: "levels",
      title: "Elevation levels",
      description: "Level 0 through level 5, from resting on the surface to raised above it.",
      source: "spec",
      Demo: LevelsDemo,
    },
    {
      id: "surface-tonal",
      title: "Surface tonal elevation",
      description: "Tonal surface colors that raise a surface without a shadow.",
      source: "catalog",
      Demo: SurfaceTonalDemo,
    },
  ],
};
