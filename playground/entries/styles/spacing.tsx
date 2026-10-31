/**
 * Spacing — catalog entry (`docs/catalog-rebuild.md` §6 "Styles").
 *
 * The system spacing scale `md.sys.measurement.space*` is REAL design data
 * in this library: ./src/tokens/spacing.json (the official table, cited) →
 * /theme.json `cssVars.theme` (`md-space-<suffix>`, a number of points) →
 * `spacing()` and the `(--md-space-*)` class form. Nothing here invents a
 * size: every bar width, padding, gap and swatch below reads a token.
 *
 * Three parts:
 * 1. the scale — one row per official token, its bar exactly as wide as the
 *    token (the space0 row is honestly 0 points wide; its label is the
 *    value);
 * 2. a measured echo — `onLayout` widths of token-sized views, so two
 *    numbers are read back from the engine's layout rather than restated
 *    from the same data the bars drew (the headless suite asserts these);
 * 3. an applied layout — a card whose padding (space200), internal gap
 *    (space100) and section gap (space600) are the tokens the hub's own
 *    example uses for component spacing.
 */

import type { Bounds } from "nsh";
import { signal, Text, View } from "nsh";

import {
  spacing,
  SPACING_TOKENS,
  useMaterialTheme,
  type RoleName,
  type SpacingToken,
} from "../../../src";
import type { Entry } from "../../model";

/** The tokens whose laid-out width the demo echoes back (part 2). */
const MEASURED: SpacingToken[] = ["md-space-400", "md-space-600"];

/** `md-space-400` → `space400`, the suffix the token's short name uses. */
const short = (name: string) => name.replace("md-", "").replace("-", "");

/** One row of a "card" in the applied example. */
function Row(props: { avatar: RoleName; title: string; supporting: string }) {
  const md = useMaterialTheme();
  return (
    <View class="flex-row items-center" style={{ gap: spacing("md-space-100") }}>
      <View
        class="rounded-md-full"
        style={{
          height: spacing("md-space-200"),
          width: spacing("md-space-200"),
          backgroundColor: md.sys.color[props.avatar](),
        }}
      />
      <View class="flex-col" style={{ gap: spacing("md-space-50") }}>
        <Text style={{ ...md.sys.type.bodyMedium(), color: md.sys.color.onSurface() }}>
          {props.title}
        </Text>
        <Text style={{ ...md.sys.type.bodySmall(), color: md.sys.color.onSurfaceVariant() }}>
          {props.supporting}
        </Text>
      </View>
    </View>
  );
}

function SpacingDemo() {
  const md = useMaterialTheme();
  // The measured frames (onLayout → caption). One record keeps the demo to a
  // single signal; each row writes only its own entry.
  const widths = signal<Record<string, number>>({});
  const measure = (name: string) => (bounds: Bounds) =>
    widths.update((seen) => ({ ...seen, [name]: Math.round(bounds.size.width) }));

  return (
    <View
      class="w-full flex-col"
      style={{ gap: spacing("md-space-300") }}
      testID="demo-spacing-tokens"
    >
      {/* 1 — the official scale, one bar per token (width = the token). */}
      <View class="flex-col" style={{ gap: spacing("md-space-100") }}>
        <Each of={SPACING_TOKENS} key={(row) => row.name}>
          {(row) => (
            <View
              testID={`demo-spacing-token-${short(row().name)}`}
              class="flex-row items-center"
              style={{ gap: spacing("md-space-100") }}
            >
              <Text
                class="w-(--md-space-800)"
                style={{ ...md.sys.type.labelMedium(), color: md.sys.color.onSurfaceVariant() }}
              >
                {short(row().name)}
              </Text>
              <View
                class="h-(--md-space-100)"
                style={{
                  width: spacing(row().name),
                  borderRadius: md.sys.shape.corner.extraSmall(),
                  backgroundColor: md.sys.color.primary(),
                }}
                onLayout={measure(row().name)}
              />
              <Text style={{ ...md.sys.type.labelSmall(), color: md.sys.color.onSurfaceVariant() }}>
                {`${spacing(row().name)} pt`}
              </Text>
            </View>
          )}
        </Each>
      </View>

      {/* 2 — the measured echo: the frames the engine laid out above. */}
      <View
        class="flex-row flex-wrap"
        style={{ gap: spacing("md-space-100") }}
        testID="demo-spacing-measured"
      >
        <Each of={MEASURED} key={(name) => name}>
          {(name) => (
            <Text
              testID={`demo-spacing-measured-${short(name())}`}
              style={{ ...md.sys.type.labelSmall(), color: md.sys.color.onSurfaceVariant() }}
            >
              {`${short(name())} ${widths()[name()] ?? 0} pt`}
            </Text>
          )}
        </Each>
      </View>

      {/* 3 — applied: space200 padding, space100 gap, space600 sections. */}
      <View
        testID="demo-spacing-applied"
        class="w-full flex-col"
        style={{
          gap: spacing("md-space-100"),
          padding: spacing("md-space-200"),
          borderRadius: md.sys.shape.corner.medium(),
          backgroundColor: md.sys.color.surfaceContainerHigh(),
        }}
      >
        <View class="flex-col" style={{ gap: spacing("md-space-50") }}>
          <Text style={{ ...md.sys.type.titleMedium(), color: md.sys.color.onSurface() }}>
            Today
          </Text>
          <Text style={{ ...md.sys.type.bodySmall(), color: md.sys.color.onSurfaceVariant() }}>
            space200 padding · space100 gap
          </Text>
        </View>

        {/* The two groups are space600 apart; the rows inside each group use
            the card's space100 gap. */}
        <View class="flex-col" style={{ gap: spacing("md-space-600") }}>
          <View class="flex-col" style={{ gap: spacing("md-space-100") }}>
            <Row
              avatar="primaryContainer"
              title="Design review"
              supporting="10:00 · 30 min"
            />
            <Row
              avatar="secondaryContainer"
              title="Handoff"
              supporting="14:00 · 45 min"
            />
          </View>
          <View class="flex-col" style={{ gap: spacing("md-space-100") }}>
            <Row
              avatar="tertiaryContainer"
              title="Retro"
              supporting="16:30 · 60 min"
            />
          </View>
        </View>

        <Text style={{ ...md.sys.type.labelSmall(), color: md.sys.color.onSurfaceVariant() }}>
          space600 between the groups
        </Text>
      </View>
    </View>
  );
}

export const entry: Entry = {
  id: "spacing",
  section: "styles",
  group: "Spacing",
  title: "Spacing",
  description:
    "Spacing is the distance around and between elements, measured on a scale built from an 8dp base unit.",
  spec: "styles/spacing/overview",
  examples: [
    {
      id: "tokens",
      title: "Spacing tokens",
      description:
        "The system spacing scale: the 8dp base (space100) with its 1x–9x multiples and the nested 0.25x, 0.5x, 0.75x and 1.25x units, applied as padding, gaps and sections.",
      source: "spec",
      Demo: SpacingDemo,
    },
  ],
};
