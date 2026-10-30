/**
 * Dynamic color — catalog entry (`docs/catalog-rebuild.md` §6 "Styles").
 *
 * Both examples run the REAL library algorithm (src/color-scheme.tsx +
 * the vendored material-color-utilities under src/color/):
 *
 * - Content-based: a small deterministic pixel-art cover is BOTH rendered
 *   as the visible content and fed (as its own RGBA pixels) through the
 *   official Celebi quantization + Score ranking. The resulting source
 *   builds a `content` scheme; switching covers is switching content.
 * - User-generated: the person chooses a source color (preset swatches
 *   covering the hue circle), and the scheme regenerates at runtime.
 *
 * Wallpaper ingestion is DEFERRED: nsh exposes no system-wallpaper /
 * platform dynamic-color API (searched `.nsh/types/nsh/*` and
 * `source-code/crates/nsh-js/src`; no such symbol). The user-chosen
 * source is the real user-generated path this platform allows.
 *
 * Every component below is the real library Button/Text under a real
 * `ColorSchemeScope`; the swatches read `role()` from that same scheme.
 */

import { computed, signal, Text, View } from "nsh";

import { Button, ColorSchemeScope, createColorScheme, sourceColorFromPixels } from "../../../src/index";
import { role, type RoleName } from "../../../src/theme";
import type { Entry } from "../../model";

/** One opaque content pixel (no alpha: the cover is fully opaque). */
type Pixel = readonly [number, number, number];

type Cover = {
  id: string;
  name: string;
  rows: readonly (readonly Pixel[])[];
};

/**
 * Two deterministic covers. Colors are CONTENT data (the pixels of the
 * artwork), not theme values: the scheme is derived from them, never the
 * other way around.
 */
const COVERS: readonly Cover[] = [
  {
    id: "lagoon",
    name: "Lagoon",
    rows: [
      [
        [18, 58, 116],
        [18, 58, 116],
        [18, 58, 116],
        [52, 148, 176],
      ],
      [
        [18, 58, 116],
        [52, 148, 176],
        [52, 148, 176],
        [236, 96, 64],
      ],
      [
        [28, 92, 140],
        [52, 148, 176],
        [242, 194, 72],
        [242, 194, 72],
      ],
    ],
  },
  {
    id: "orchard",
    name: "Orchard",
    rows: [
      [
        [88, 148, 44],
        [88, 148, 44],
        [126, 172, 52],
        [236, 188, 60],
      ],
      [
        [52, 108, 40],
        [88, 148, 44],
        [236, 188, 60],
        [236, 188, 60],
      ],
      [
        [146, 78, 32],
        [52, 108, 40],
        [126, 172, 52],
        [88, 148, 44],
      ],
    ],
  },
];

/** The cover's own pixels as a flat RGBA buffer (alpha 255). */
function rgbaBuffer(cover: Cover): number[] {
  const out: number[] = [];
  for (const row of cover.rows) {
    for (const [r, g, b] of row) out.push(r, g, b, 255);
  }
  return out;
}

/** `#rrggbb` for a content pixel (rendering only — not a theme color). */
function pixelHex(pixel: Pixel): string {
  return `#${pixel
    .map((v) => Math.max(0, Math.min(255, v)).toString(16).padStart(2, "0"))
    .join("")}`;
}

/** The user-generated source choices: a hue circle of preset swatches. */
const USER_SOURCES = [
  { id: "violet", name: "Violet", source: "#6750a4" },
  { id: "teal", name: "Teal", source: "#00696e" },
  { id: "ember", name: "Ember", source: "#b3261e" },
  { id: "rose", name: "Rose", source: "#7d5260" },
  { id: "indigo", name: "Indigo", source: "#3f5f90" },
  { id: "amber", name: "Amber", source: "#8a5100" },
] as const;

/** Roles echoed as live swatches in both examples. */
const SWATCHES: readonly RoleName[] = [
  "primary",
  "onPrimary",
  "primaryContainer",
  "secondaryContainer",
  "tertiary",
  "surface",
];

function ContentBasedDemo() {
  const index = signal(0);
  const cover = computed(() => COVERS[index()]);
  const source = computed(() => sourceColorFromPixels(rgbaBuffer(cover())) ?? "#000000");
  const scheme = computed(() => createColorScheme(source(), { variant: "content" }));

  return (
    <View class="w-full flex-col gap-4">
      <Text class="text-md-body-sm text-md-on-surface-variant">
        The cover below is the content: its own RGBA pixels are quantized (Celebi) and
        ranked (Score) into a source color, which builds a content scheme.
      </Text>

      <View class="flex-row items-center gap-3">
        <View testID="demo-dynamic-color-cover" class="w-24 flex-col">
          <Each of={cover().rows} key="index">
            {(row) => (
              <View class="flex-row">
                <Each of={row()} key="index">
                  {(pixel) => (
                    <View
                      style={{
                        width: 24,
                        height: 24,
                        backgroundColor: pixelHex(pixel()),
                      }}
                    />
                  )}
                </Each>
              </View>
            )}
          </Each>
        </View>
        <View class="flex-col gap-1">
          <Text testID="demo-dynamic-color-source" class="text-md-title-sm text-md-on-surface">
            {`Cover ${cover().name} · source ${source()}`}
          </Text>
          <Text class="text-md-body-sm text-md-on-surface-variant">
            Quantized from {cover().rows.length * cover().rows[0].length} opaque pixels
          </Text>
          <Button
            testID="demo-dynamic-color-next"
            variant="tonal"
            size="sm"
            label="Next cover"
            onPress={() => index.update((i) => (i + 1) % COVERS.length)}
          />
        </View>
      </View>

      <ColorSchemeScope scheme={scheme()}>
        <View testID="demo-dynamic-color-preview" class="flex-col gap-3">
          <View class="flex-row flex-wrap gap-2">
            <Button testID="demo-dynamic-color-button" variant="filled" label="Primary action" />
            <Button variant="tonal" label="Tonal" />
            <Button variant="outlined" label="Outlined" />
          </View>
          <View class="flex-row flex-wrap gap-2">
            <Each of={SWATCHES} key={(name) => name}>
              {(name) => (
                <View class="w-24 flex-col gap-1">
                  <View
                    style={{
                      height: 40,
                      borderRadius: 8,
                      backgroundColor: role(name()),
                    }}
                  />
                  <Text testID={`demo-dynamic-color-value-${name()}`} class="text-md-label-sm text-md-on-surface-variant">
                    {`${name()} ${role(name())}`}
                  </Text>
                </View>
              )}
            </Each>
          </View>
        </View>
      </ColorSchemeScope>
    </View>
  );
}

function UserGeneratedDemo() {
  const selected = signal<string>(USER_SOURCES[0].source);
  const source = computed(() => selected());
  const scheme = computed(() => createColorScheme(source(), { variant: "tonalSpot" }));

  return (
    <View class="w-full flex-col gap-4">
      <Text class="text-md-body-sm text-md-on-surface-variant">
        Choose a source color; the light and dark role maps regenerate at runtime. (System
        wallpaper sources are deferred on nsh — no platform wallpaper API exists today.)
      </Text>

      <View class="flex-row flex-wrap gap-2">
        <Each of={USER_SOURCES} key={(option) => option.id}>
          {(option) => (
            <View class="flex-col items-center gap-1">
              <View
                role="button"
                testID={`demo-dynamic-color-user-${option().id}`}
                onPress={() => selected.set(option().source)}
                style={{
                  width: 44,
                  height: 44,
                  borderRadius: 22,
                  backgroundColor: option().source,
                  borderWidth: 2,
                  borderColor: source() === option().source ? role("onSurface") : "transparent",
                }}
              />
              <Text class="text-md-label-sm text-md-on-surface-variant">{option().name}</Text>
            </View>
          )}
        </Each>
      </View>

      <Text testID="demo-dynamic-color-user-source" class="text-md-title-sm text-md-on-surface">
        {`Source ${source()}`}
      </Text>

      <ColorSchemeScope scheme={scheme()}>
        <View testID="demo-dynamic-color-user-preview" class="flex-col gap-3">
          <View class="flex-row flex-wrap gap-2">
            <Button testID="demo-dynamic-color-user-button" variant="filled" label="Apply" />
            <Button variant="tonal" label="Save" />
          </View>
          <View class="flex-row flex-wrap gap-2">
            <Each of={SWATCHES} key={(name) => name}>
              {(name) => (
                <View class="w-24 flex-col gap-1">
                  <View
                    style={{ height: 32, borderRadius: 8, backgroundColor: role(name()) }}
                  />
                  <Text testID={`demo-dynamic-color-user-value-${name()}`} class="text-md-label-sm text-md-on-surface-variant">
                    {`${name()} ${role(name())}`}
                  </Text>
                </View>
              )}
            </Each>
          </View>
        </View>
      </ColorSchemeScope>
    </View>
  );
}

export const entry: Entry = {
  id: "dynamic-color",
  section: "styles",
  group: "Color",
  title: "Dynamic color",
  description:
    "Dynamic color derives a scheme from a source color, such as a user's wallpaper or the content of an app.",
  spec: "styles/color/dynamic/choosing-a-source",
  examples: [
    {
      id: "content-based",
      title: "Content-based",
      description:
        "A scheme generated from the dominant color of real in-product content pixels (Celebi + Score).",
      source: "spec",
      Demo: ContentBasedDemo,
    },
    {
      id: "user-generated",
      title: "User-generated",
      description:
        "A scheme generated from a source color the person chooses; wallpaper sources are deferred on nsh.",
      source: "spec",
      Demo: UserGeneratedDemo,
    },
  ],
};
