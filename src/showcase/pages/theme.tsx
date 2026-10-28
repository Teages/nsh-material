/**
 * ThemePage — the MD3 Expressive design tokens behind every demo:
 *
 * (a) Color roles — all 32 `md-*` theme tokens as 2-column swatch grids,
 *     grouped Primary / Secondary / Tertiary / Error / Surface / Outline +
 *     inverse. Each swatch shows the token name and its hex value read with
 *     `token()`, which returns the current appearance's value, so the labels
 *     stay truthful when the system flips light/dark. Pressing a swatch
 *     selects it and shows a large inspector swatch above the groups.
 * (b) Shape scale — the corner-radius tokens from 4 to 48 points plus the
 *     full pill. Pressing a corner previews it on a large morphing box.
 * (c) Type scale — all 15 baseline styles as specimens ("Material you")
 *     with the M3 size / line-height / tracking / weight applied.
 *
 * Page contract: root `<Scroll class="flex-1">`, inner column `p-4 pb-8 gap-8`.
 */

import { signal, token } from "nsh";
import { Scroll, Text, View } from "nsh";
import { TYPESCALE, typeStyle, type TypeRow } from "../../md3/typography";
import { DemoSection, Row } from "../ui";

/** Every color token the theme defines. */
type ColorToken =
  | "md-primary"
  | "md-on-primary"
  | "md-primary-container"
  | "md-on-primary-container"
  | "md-secondary"
  | "md-on-secondary"
  | "md-secondary-container"
  | "md-on-secondary-container"
  | "md-tertiary"
  | "md-on-tertiary"
  | "md-tertiary-container"
  | "md-on-tertiary-container"
  | "md-error"
  | "md-on-error"
  | "md-error-container"
  | "md-on-error-container"
  | "md-surface"
  | "md-on-surface"
  | "md-on-surface-variant"
  | "md-surface-container-lowest"
  | "md-surface-container-low"
  | "md-surface-container"
  | "md-surface-container-high"
  | "md-surface-container-highest"
  | "md-surface-dim"
  | "md-surface-bright"
  | "md-outline"
  | "md-outline-variant"
  | "md-inverse-surface"
  | "md-inverse-on-surface"
  | "md-inverse-primary"
  | "md-scrim";

/** The color roles, grouped the way the M3 baseline scheme documents them. */
const COLOR_GROUPS: { title: string; description: string; tokens: ColorToken[] }[] = [
  {
    title: "Primary",
    description: "The brand color and the colors drawn on it, for key actions and emphasis.",
    tokens: ["md-primary", "md-on-primary", "md-primary-container", "md-on-primary-container"],
  },
  {
    title: "Secondary",
    description: "A muted accent for less prominent, supporting moments.",
    tokens: ["md-secondary", "md-on-secondary", "md-secondary-container", "md-on-secondary-container"],
  },
  {
    title: "Tertiary",
    description: "A third accent for contrast against primary and secondary.",
    tokens: ["md-tertiary", "md-on-tertiary", "md-tertiary-container", "md-on-tertiary-container"],
  },
  {
    title: "Error",
    description: "Colors for mistakes and destructive actions.",
    tokens: ["md-error", "md-on-error", "md-error-container", "md-on-error-container"],
  },
  {
    title: "Surface",
    description: "Backgrounds and the text/icons on them; containers rise with elevation.",
    tokens: [
      "md-surface",
      "md-on-surface",
      "md-on-surface-variant",
      "md-surface-container-lowest",
      "md-surface-container-low",
      "md-surface-container",
      "md-surface-container-high",
      "md-surface-container-highest",
      "md-surface-dim",
      "md-surface-bright",
    ],
  },
  {
    title: "Outline, inverse & scrim",
    description: "Borders, the colors components invert against, and the dimming layer.",
    tokens: [
      "md-outline",
      "md-outline-variant",
      "md-inverse-surface",
      "md-inverse-on-surface",
      "md-inverse-primary",
      "md-scrim",
    ],
  },
];

/** The corner-radius tokens (label / points / class). */
const SHAPES: { label: string; value: number; cls: string }[] = [
  { label: "xs", value: 4, cls: "rounded-md-xs" },
  { label: "sm", value: 8, cls: "rounded-md-sm" },
  { label: "md", value: 12, cls: "rounded-md-md" },
  { label: "lg", value: 16, cls: "rounded-md-lg" },
  { label: "lg inc", value: 20, cls: "rounded-md-lg-inc" },
  { label: "xl", value: 28, cls: "rounded-md-xl" },
  { label: "xl inc", value: 32, cls: "rounded-md-xl-inc" },
  { label: "xxl", value: 48, cls: "rounded-md-xxl" },
];

/** The 15 baseline type styles: the `text-md-*` size/line-height class plus
 * the role's weight/tracking row from the TYPESCALE table (./../../md3/
 * typography), so the specimens cannot drift from the token source. Rows
 * whose spec values are the engine defaults (weight 400 / tracking 0) omit
 * `type` — no style, exactly like the component applications. Captions
 * repeat the spec numbers for eyeballing only. */
const TYPE_SCALE: { label: string; cls: string; type?: TypeRow }[] = [
  { label: "Display Large · 57/64 · 400 · -0.25px", cls: "text-md-display-lg text-md-on-surface", type: { ...TYPESCALE.displayLg } },
  { label: "Display Medium · 45/52 · 400 · 0", cls: "text-md-display-md text-md-on-surface" },
  { label: "Display Small · 36/44 · 400 · 0", cls: "text-md-display-sm text-md-on-surface" },
  { label: "Headline Large · 32/40 · 400 · 0", cls: "text-md-headline-lg text-md-on-surface" },
  { label: "Headline Medium · 28/36 · 400 · 0", cls: "text-md-headline-md text-md-on-surface" },
  { label: "Headline Small · 24/32 · 400 · 0", cls: "text-md-headline-sm text-md-on-surface" },
  { label: "Title Large · 22/28 · 400 · 0", cls: "text-md-title-lg text-md-on-surface" },
  { label: "Title Medium · 16/24 · 500 · 0.15px", cls: "text-md-title-md text-md-on-surface", type: { ...TYPESCALE.titleMd } },
  { label: "Title Small · 14/20 · 500 · 0.1px", cls: "text-md-title-sm text-md-on-surface", type: { ...TYPESCALE.titleSm } },
  { label: "Body Large · 16/24 · 400 · 0.5px", cls: "text-md-body-lg text-md-on-surface", type: { ...TYPESCALE.bodyLg } },
  { label: "Body Medium · 14/20 · 400 · 0.25px", cls: "text-md-body-md text-md-on-surface", type: { ...TYPESCALE.bodyMd } },
  { label: "Body Small · 12/16 · 400 · 0.4px", cls: "text-md-body-sm text-md-on-surface", type: { ...TYPESCALE.bodySm } },
  { label: "Label Large · 14/20 · 500 · 0.1px", cls: "text-md-label-lg text-md-on-surface", type: { ...TYPESCALE.labelLg } },
  { label: "Label Medium · 12/16 · 500 · 0.5px", cls: "text-md-label-md text-md-on-surface", type: { ...TYPESCALE.labelMd } },
  { label: "Label Small · 11/16 · 500 · 0.5px", cls: "text-md-label-sm text-md-on-surface", type: { ...TYPESCALE.labelSm } },
];

/** The theme page: color roles, shape scale and type scale. */
export function ThemePage() {
  const selected = signal<ColorToken | null>(null);
  const shapeIndex = signal(3);

  /** One token's swatch row: chip, name, hex in the current appearance. */
  function Swatch(props: { name: ColorToken }) {
    const isSelected = () => selected() === props.name;
    return (
      <View
        role="button"
        testID={`swatch-${props.name}`}
        onPress={() => selected.set(selected() === props.name ? null : props.name)}
        class="flex-row items-center gap-3"
      >
        <View
          class={`h-10 w-10 rounded-md-lg border-2 ${
            isSelected() ? "border-md-primary" : "border-md-outline-variant"
          }`}
          style={{ backgroundColor: token(props.name) }}
        />
        <View class="flex-1 flex-col">
          <Text class="text-md-label-md text-md-on-surface-variant" numberOfLines={1}>
            {props.name}
          </Text>
          <Text class="text-md-label-sm text-md-on-surface-variant opacity-60" numberOfLines={1}>
            {token(props.name)}
          </Text>
        </View>
      </View>
    );
  }

  /** A group's 2-column swatch rows: the tokens chunked into pairs, one
   * flex row per pair with a `flex-1` cell per swatch — the flex equivalent
   * of the CSS `grid grid-cols-2 gap-3` (which nsh's flex layout engine
   * does not render). */
  function SwatchGrid(props: { tokens: ColorToken[] }) {
    const rows: ColorToken[][] = [];
    for (let i = 0; i < props.tokens.length; i += 2) {
      rows.push(props.tokens.slice(i, i + 2));
    }
    return (
      <View class="flex-col gap-3">
        <Each of={rows} key={(row) => row[0]}>
          {(row) => (
            <View class="flex-row gap-3">
              <Each of={row()} key={(name) => name}>
                {(name) => (
                  <View class="flex-1">
                    <Swatch name={name()} />
                  </View>
                )}
              </Each>
            </View>
          )}
        </Each>
      </View>
    );
  }

  return (
    <Scroll class="flex-1">
      <View class="flex-col gap-8 p-4 pb-8">
        <DemoSection
          title="Color roles"
          description="All 32 color tokens of the M3 baseline scheme. Values follow the system's light/dark appearance automatically — the hex under each name is read live, so it is always what is on screen. Press a swatch to inspect it."
        >
          <If
            when={selected()}
            else={
              <Text class="text-md-body-sm text-md-on-surface-variant">
                No color selected — press any swatch below to inspect it here.
              </Text>
            }
          >
            {(name) => (
              <View class="flex-row items-center gap-4 rounded-md-md border border-md-outline-variant bg-md-surface p-4">
                <View
                  class="h-16 w-16 rounded-md-lg border border-md-outline-variant"
                  style={{ backgroundColor: token(name()) }}
                />
                <View class="flex-col gap-1">
                  <Text class="text-md-title-sm text-md-on-surface">{name()}</Text>
                  <Text class="text-md-body-sm text-md-on-surface-variant">
                    {token(name())} in the current appearance
                  </Text>
                  <Text class="text-md-label-sm text-md-on-surface-variant opacity-60">
                    Press the swatch again to dismiss
                  </Text>
                </View>
              </View>
            )}
          </If>
        </DemoSection>

        <Each of={COLOR_GROUPS} key={(group) => group.title}>
          {(group) => (
            <DemoSection title={group().title} description={group().description}>
              <SwatchGrid tokens={group().tokens} />
            </DemoSection>
          )}
        </Each>

        <DemoSection
          title="Shape scale"
          description="The corner-radius tokens, from 4 to 48 points, plus the full pill. Press a corner to preview it — the large box morphs with a short transition."
        >
          <Row>
            <Each of={SHAPES} key={(shape) => shape.cls}>
              {(shape, index) => (
                <View
                  role="button"
                  testID={`demo-shape-${index()}`}
                  onPress={() => shapeIndex.set(index())}
                  class="flex-col items-center gap-1"
                >
                  <View
                    class={`h-14 w-14 border-2 bg-md-primary-container ${
                      shapeIndex() === index() ? "border-md-primary" : "border-transparent"
                    } ${shape().cls}`}
                  />
                  <Text
                    class={`text-md-label-sm ${
                      shapeIndex() === index() ? "text-md-on-surface" : "text-md-on-surface-variant"
                    }`}
                  >
                    {shape().label}
                  </Text>
                </View>
              )}
            </Each>
            <View class="flex-col items-center gap-1">
              <View class="h-7 w-14 rounded-md-full bg-md-primary-container" />
              <Text class="text-md-label-sm text-md-on-surface-variant">full</Text>
            </View>
          </Row>
          <View class="flex-row items-center gap-4">
            <View
              class={`h-24 w-24 items-center justify-center bg-md-primary-container transition-all duration-300 ${
                SHAPES[shapeIndex()].cls
              }`}
            >
              <Text class="text-md-label-lg text-md-on-primary-container">
                {SHAPES[shapeIndex()].value}pt
              </Text>
            </View>
            <Text class="flex-1 text-md-body-sm text-md-on-surface-variant">
              Corner radius {SHAPES[shapeIndex()].value} points ({SHAPES[shapeIndex()].label}) —
              press any corner above to try another.
            </Text>
          </View>
        </DemoSection>

        <DemoSection
          title="Type scale"
          description="All 15 baseline type styles, shown as specimens of the same sample text. Captions give the M3 size / line height, weight and letter-spacing each style carries."
        >
          <View class="flex-col gap-4">
            <Each of={TYPE_SCALE} key={(style) => style.label}>
              {(style) => (
                <View class="flex-col">
                  <Text class="text-md-label-sm text-md-on-surface-variant">{style().label}</Text>
                  <Text class={style().cls} style={typeStyle(style().type)} numberOfLines={1}>
                    Material you
                  </Text>
                </View>
              )}
            </Each>
          </View>
        </DemoSection>
      </View>
    </Scroll>
  );
}
