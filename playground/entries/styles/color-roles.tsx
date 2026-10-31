/**
 * Color roles — catalog entry (`docs/catalog-rebuild.md` §6 "Styles").
 *
 * §6 requires the roles in the light AND dark scheme side by side, so the
 * demos do not read the live appearance at all: every swatch fill and hex
 * label comes from the literal `cssVars.light` / `cssVars.dark` values in
 * `/theme.json`, rendered in two labeled columns. The labels keep the
 * `role()` names from `src/foundation/theme.ts` so the mapping to the library is
 * still visible, and pressing a swatch reports the exact scheme value.
 */

import { signal, Text, View } from "nsh";

import theme from "../../../theme.json";
import { type RoleName } from "../../../src";
import type { Entry } from "../../model";

/** The scheme keys of `theme.json`'s `cssVars`. */
type Scheme = "light" | "dark";

/** A color token as `theme.json` spells it (`md-primary`, …). */
type ColorToken = keyof typeof theme.cssVars.light;

/** One rendered role: the `role()` name and the theme token it maps to. */
type Swatch = { role: RoleName; token: ColorToken };

/** The two schemes, always rendered together. */
const SCHEMES: { id: Scheme; label: string }[] = [
  { id: "light", label: "Light" },
  { id: "dark", label: "Dark" },
];

const PRIMARY: Swatch[] = [
  { role: "primary", token: "md-primary" },
  { role: "onPrimary", token: "md-on-primary" },
  { role: "primaryContainer", token: "md-primary-container" },
  { role: "onPrimaryContainer", token: "md-on-primary-container" },
];

const SECONDARY: Swatch[] = [
  { role: "secondary", token: "md-secondary" },
  { role: "onSecondary", token: "md-on-secondary" },
  { role: "secondaryContainer", token: "md-secondary-container" },
  { role: "onSecondaryContainer", token: "md-on-secondary-container" },
];

const TERTIARY: Swatch[] = [
  { role: "tertiary", token: "md-tertiary" },
  { role: "onTertiary", token: "md-on-tertiary" },
  { role: "tertiaryContainer", token: "md-tertiary-container" },
  { role: "onTertiaryContainer", token: "md-on-tertiary-container" },
];

const ERROR: Swatch[] = [
  { role: "error", token: "md-error" },
  { role: "onError", token: "md-on-error" },
  { role: "errorContainer", token: "md-error-container" },
  { role: "onErrorContainer", token: "md-on-error-container" },
];

const SURFACE_CONTAINERS: Swatch[] = [
  { role: "surface", token: "md-surface" },
  { role: "surfaceContainerLowest", token: "md-surface-container-lowest" },
  { role: "surfaceContainerLow", token: "md-surface-container-low" },
  { role: "surfaceContainer", token: "md-surface-container" },
  { role: "surfaceContainerHigh", token: "md-surface-container-high" },
  { role: "surfaceContainerHighest", token: "md-surface-container-highest" },
];

const INVERSE: Swatch[] = [
  { role: "inverseSurface", token: "md-inverse-surface" },
  { role: "inverseOnSurface", token: "md-inverse-on-surface" },
  { role: "inversePrimary", token: "md-inverse-primary" },
];

const OUTLINE: Swatch[] = [
  { role: "outline", token: "md-outline" },
  { role: "outlineVariant", token: "md-outline-variant" },
];

/** The literal scheme value for one token — never the live appearance. */
function schemeValue(scheme: Scheme, token: ColorToken): string {
  return theme.cssVars[scheme][token];
}

/** Two labeled scheme columns plus the last swatch pressed. */
function RoleSwatches(props: { tokens: Swatch[]; testID: string }) {
  const selected = signal<{ scheme: Scheme; swatch: Swatch } | null>(null);
  return (
    <View class="w-full flex-col gap-4">
      <View class="flex-row items-start gap-4">
        <Each of={SCHEMES} key={(scheme) => scheme.id}>
          {(scheme) => (
            <View class="flex-1 flex-col gap-2">
              <View class="flex-col">
                <Text class="text-md-title-sm text-md-on-surface">{scheme().label}</Text>
                <Text class="text-md-label-sm text-md-on-surface-variant opacity-60">
                  {`${scheme().id} scheme`}
                </Text>
              </View>
              <Each of={props.tokens} key={(swatch) => swatch.token}>
                {(swatch) => {
                  const value = schemeValue(scheme().id, swatch().token);
                  const isSelected =
                    selected()?.scheme === scheme().id &&
                    selected()?.swatch.token === swatch().token;
                  return (
                    <View
                      role="button"
                      testID={`${props.testID}-${scheme().id}-${swatch().token}`}
                      onPress={() => selected.set({ scheme: scheme().id, swatch: swatch() })}
                      class={`flex-row items-center gap-2 rounded-md-sm p-1 ${
                        isSelected ? "bg-md-secondary-container" : ""
                      }`}
                    >
                      <View
                        class="h-8 w-8 shrink-0 rounded-md-sm border border-md-outline-variant"
                        style={{ backgroundColor: value }}
                      />
                      <View class="flex-1 flex-col">
                        <Text class="text-md-label-sm text-md-on-surface" numberOfLines={1}>
                          {swatch().token}
                        </Text>
                        <Text
                          class="text-md-label-sm text-md-on-surface-variant opacity-60"
                          numberOfLines={1}
                        >
                          {`role: ${swatch().role}`}
                        </Text>
                        <Text
                          class="text-md-label-sm text-md-on-surface-variant opacity-60"
                          numberOfLines={1}
                        >
                          {value}
                        </Text>
                      </View>
                    </View>
                  );
                }}
              </Each>
            </View>
          )}
        </Each>
      </View>
      <Text class="text-md-body-sm text-md-on-surface-variant">
        {selected() === null
          ? "Press a swatch to report its scheme value. Both columns come from theme.json's literal cssVars, so they stay fixed when the system appearance flips."
          : `Selected: ${selected()!.swatch.token} · ${selected()!.scheme} ${schemeValue(
              selected()!.scheme,
              selected()!.swatch.token,
            )}`}
      </Text>
    </View>
  );
}

function demo(tokens: Swatch[], testID: string) {
  return function RoleFamilyDemo() {
    return <RoleSwatches tokens={tokens} testID={testID} />;
  };
}

const PrimaryDemo = demo(PRIMARY, "demo-color-primary");
const SecondaryDemo = demo(SECONDARY, "demo-color-secondary");
const TertiaryDemo = demo(TERTIARY, "demo-color-tertiary");
const ErrorDemo = demo(ERROR, "demo-color-error");
const SurfaceContainersDemo = demo(SURFACE_CONTAINERS, "demo-color-surface");
const InverseDemo = demo(INVERSE, "demo-color-inverse");
const OutlineDemo = demo(OUTLINE, "demo-color-outline");

export const entry: Entry = {
  id: "color-roles",
  section: "styles",
  group: "Color",
  title: "Color roles",
  description:
    "Color roles map a scheme's named colors to surfaces, text and interactive elements, and every role has a light and a dark value.",
  spec: "styles/color/roles",
  examples: [
    {
      id: "primary",
      title: "Primary",
      description: "Primary, on primary, primary container and on primary container.",
      source: "spec",
      Demo: PrimaryDemo,
    },
    {
      id: "secondary",
      title: "Secondary",
      description: "Secondary, on secondary, secondary container and on secondary container.",
      source: "spec",
      Demo: SecondaryDemo,
    },
    {
      id: "tertiary",
      title: "Tertiary",
      description: "Tertiary, on tertiary, tertiary container and on tertiary container.",
      source: "spec",
      Demo: TertiaryDemo,
    },
    {
      id: "error",
      title: "Error",
      description: "Error, on error, error container and on error container.",
      source: "spec",
      Demo: ErrorDemo,
    },
    {
      id: "surface-containers",
      title: "Surface containers",
      description: "Surface and the five surface container levels, from lowest to highest.",
      source: "spec",
      Demo: SurfaceContainersDemo,
    },
    {
      id: "inverse",
      title: "Inverse",
      description: "Inverse surface, inverse on surface and inverse primary.",
      source: "spec",
      Demo: InverseDemo,
    },
    {
      id: "outline",
      title: "Outline",
      description: "Outline and outline variant.",
      source: "spec",
      Demo: OutlineDemo,
    },
  ],
};
