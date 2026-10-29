/**
 * Corner radius scale — catalog entry (`docs/catalog-rebuild.md` §6 "Styles").
 *
 * Ported from `src/showcase/pages/theme.tsx` (the Shape section). The scale
 * is the `tailwind.radius` set declared in `nsh.json`, applied through the
 * `rounded-md-*` classes; the large preview morphs between tokens with the
 * library's transition classes. Shape is three entries here (§2.4/B.2), so
 * the library and the morph live on their own pages.
 */

import { signal, Text, View } from "nsh";

import type { Entry } from "../../model";

/** The corner-radius scale from `nsh.json` (`tailwind.radius`). */
const SHAPES: { label: string; pt: number; cls: string }[] = [
  { label: "xs", pt: 4, cls: "rounded-md-xs" },
  { label: "sm", pt: 8, cls: "rounded-md-sm" },
  { label: "md", pt: 12, cls: "rounded-md-md" },
  { label: "lg", pt: 16, cls: "rounded-md-lg" },
  { label: "lg inc", pt: 20, cls: "rounded-md-lg-inc" },
  { label: "xl", pt: 28, cls: "rounded-md-xl" },
  { label: "xl inc", pt: 32, cls: "rounded-md-xl-inc" },
  { label: "xxl", pt: 48, cls: "rounded-md-xxl" },
  { label: "full", pt: 0, cls: "rounded-md-full" },
];

function CornerRadiusScaleDemo() {
  const selected = signal(SHAPES[2]);
  return (
    <View class="w-full flex-col gap-5">
      <View class="flex-row flex-wrap items-end gap-3">
        <Each of={SHAPES} key={(shape) => shape.label}>
          {(shape, index) => (
            <View
              role="button"
              testID={`demo-corner-${index()}`}
              onPress={() => selected.set(shape())}
              class="flex-col items-center gap-1"
            >
              <View
                class={`h-14 w-14 border-2 bg-md-primary-container ${
                  selected().label === shape().label
                    ? "border-md-primary"
                    : "border-transparent"
                } ${shape().cls}`}
              />
              <Text
                class={`text-md-label-sm ${
                  selected().label === shape().label
                    ? "text-md-on-surface"
                    : "text-md-on-surface-variant"
                }`}
              >
                {shape().label}
              </Text>
            </View>
          )}
        </Each>
      </View>
      <View class="flex-row items-center gap-4">
        <View
          class={`h-24 w-24 items-center justify-center bg-md-primary-container transition-all duration-300 ${selected().cls}`}
        >
          <Text class="text-md-label-lg text-md-on-primary-container">
            {selected().label === "full" ? "full" : `${selected().pt}pt`}
          </Text>
        </View>
        <View class="flex-1 flex-col gap-1">
          <Text class="text-md-body-sm text-md-on-surface-variant">
            {selected().label === "full"
              ? "Fully rounded"
              : `Corner radius ${selected().pt} pt (${selected().label})`}
          </Text>
          <Text class="text-md-label-sm text-md-on-surface-variant">
            {selected().label === "full"
              ? "The full token clamps to half the container's smaller side, so the square becomes a pill."
              : `The rounded-md-${selected().label} token from nsh.json.`}
          </Text>
        </View>
      </View>
    </View>
  );
}

export const entry: Entry = {
  id: "corner-radius-scale",
  section: "styles",
  group: "Shape",
  title: "Corner radius scale",
  description:
    "Corner radius tokens run from extra small to fully rounded and set the shape of every Material component.",
  spec: "styles/shape/corner-radius-scale",
  examples: [
    {
      id: "radius-scale",
      title: "Corner radius scale",
      description:
        "Extra small, small, medium, large, large increased, extra large, extra large increased, extra extra large and fully rounded.",
      source: "spec",
      Demo: CornerRadiusScaleDemo,
    },
  ],
};
