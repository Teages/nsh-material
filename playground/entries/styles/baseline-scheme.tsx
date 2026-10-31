/**
 * Baseline scheme — catalog entry (`docs/catalog-rebuild.md` §6 "Styles").
 *
 * The baseline palette is the app's static `theme.json` role set rendered in
 * the active appearance. Every swatch and readout is read through
 * `useMaterialTheme().sys.color` (the nearest scope: the app theme, or a
 * surrounding provider), so the page never reaches around the token system
 * for a raw hex value.
 */

import { signal, Text, View } from "nsh";

import { useMaterialTheme, type RoleName } from "../../../src";
import type { Entry } from "../../model";

type Swatch = { role: RoleName; token: string };

/** The baseline palette: every color role `theme.json` defines. */
const PALETTE: Swatch[] = [
  { role: "primary", token: "md-primary" },
  { role: "onPrimary", token: "md-on-primary" },
  { role: "primaryContainer", token: "md-primary-container" },
  { role: "onPrimaryContainer", token: "md-on-primary-container" },
  { role: "secondary", token: "md-secondary" },
  { role: "onSecondary", token: "md-on-secondary" },
  { role: "secondaryContainer", token: "md-secondary-container" },
  { role: "onSecondaryContainer", token: "md-on-secondary-container" },
  { role: "tertiary", token: "md-tertiary" },
  { role: "onTertiary", token: "md-on-tertiary" },
  { role: "tertiaryContainer", token: "md-tertiary-container" },
  { role: "onTertiaryContainer", token: "md-on-tertiary-container" },
  { role: "error", token: "md-error" },
  { role: "onError", token: "md-on-error" },
  { role: "errorContainer", token: "md-error-container" },
  { role: "onErrorContainer", token: "md-on-error-container" },
  { role: "surface", token: "md-surface" },
  { role: "onSurface", token: "md-on-surface" },
  { role: "onSurfaceVariant", token: "md-on-surface-variant" },
  { role: "surfaceVariant", token: "md-surface-variant" },
  { role: "surfaceContainerLowest", token: "md-surface-container-lowest" },
  { role: "surfaceContainerLow", token: "md-surface-container-low" },
  { role: "surfaceContainer", token: "md-surface-container" },
  { role: "surfaceContainerHigh", token: "md-surface-container-high" },
  { role: "surfaceContainerHighest", token: "md-surface-container-highest" },
  { role: "surfaceDim", token: "md-surface-dim" },
  { role: "surfaceBright", token: "md-surface-bright" },
  { role: "surfaceTint", token: "md-surface-tint" },
  { role: "inverseSurface", token: "md-inverse-surface" },
  { role: "inverseOnSurface", token: "md-inverse-on-surface" },
  { role: "inversePrimary", token: "md-inverse-primary" },
  { role: "outline", token: "md-outline" },
  { role: "outlineVariant", token: "md-outline-variant" },
  { role: "scrim", token: "md-scrim" },
];

function PaletteDemo() {
  const md = useMaterialTheme();
  const selected = signal<Swatch | null>(null);
  return (
    <View class="w-full flex-col gap-4">
      <View class="flex-row flex-wrap gap-2">
        <Each of={PALETTE} key={(swatch) => swatch.token}>
          {(swatch) => (
            <View
              role="button"
              testID={`demo-palette-${swatch().token}`}
              onPress={() => selected.set(swatch())}
              class="w-16 flex-col gap-1"
            >
              <View
                class="h-10 w-full"
                style={{
                  borderRadius: md.sys.shape.corner.small(),
                  borderWidth: 1,
                  borderColor: md.sys.color.outlineVariant(),
                  backgroundColor: md.sys.color[swatch().role](),
                }}
              />
              <Text
                style={{ ...md.sys.type.labelSmall(), color: md.sys.color.onSurfaceVariant() }}
                numberOfLines={1}
              >
                {swatch().token.replace("md-", "")}
              </Text>
            </View>
          )}
        </Each>
      </View>
      <Text style={{ ...md.sys.type.bodySmall(), color: md.sys.color.onSurfaceVariant() }}>
        {selected() === null
          ? `${PALETTE.length} baseline color roles. Press one to read its live hex value.`
          : `Selected: ${selected()!.token}`}
      </Text>
      <If when={selected() !== null}>
        <Text style={{ ...md.sys.type.labelSmall(), color: md.sys.color.onSurfaceVariant() }}>
          {`Live value: ${md.sys.color[selected()!.role]()}`}
        </Text>
      </If>
    </View>
  );
}

export const entry: Entry = {
  id: "baseline-scheme",
  section: "styles",
  group: "Color",
  title: "Baseline scheme",
  description:
    "The baseline scheme is the default static palette Material uses when a product supplies no colors of its own.",
  spec: "styles/color/static/baseline",
  examples: [
    {
      id: "palette",
      title: "Palette",
      description:
        "Every baseline color role token in the active appearance, rendered as live swatches; Color roles shows the light and dark values side by side.",
      source: "spec",
      Demo: PaletteDemo,
    },
  ],
};
