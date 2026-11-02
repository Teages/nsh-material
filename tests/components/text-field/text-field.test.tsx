/**
 * Targeted validation for the token-stack TextField rebuild (R7a): the
 * typing/floating/counter behavior on the REAL components, disabled
 * gating, the error toggle's reactive resolver probes, the full state
 * matrix (rest/hover/focus, error, error.focus, error.hover, disabled)
 * across BOTH variants — INCLUDING the hub-vs-androidx deltas (3dp focus
 * ring, filled-only hover layer, error-hover on-error-container, the
 * 0.04/0.38 disabled rows) — theme-switch reactivity, geometry data pins
 * and the platform branches.
 *
 * EVIDENCE BOUNDARY (coordinator ruling): the headless API reads TEXT
 * spans only — color assertions run through fixture probes bound to the
 * component's own `textFieldColors` RESOLVER and its component token tree
 * (./text-field/tokens.ts, bound with useCompTokens in the fixture;
 * checkbox.test.tsx precedent). They verify the resolver's values and
 * reactivity, NOT that the real nodes visually render those colors
 *.
 * Probes are queried as `id:<probeID> >> text:<probeID>` and carry every
 * resolved value as the probe text's COLOR; numeric resolver outputs (ring
 * width, indicator height) ride value probes whose text is `<id>: <n>`.
 * Structure and null-ness are pinned FIELD-WISE on the token DEFINITIONS
 * (pure data, no theme read) plus the JSON's non-color columns; behavior
 * runs on the real components. No ambient color-getter reads in test code.
 */

import { expect, open, test } from "nsh/test";

import { STATE_LAYER_OPACITY, hitSlopForTarget } from "../../../src/foundation/theme";
import {
  connectedCornerRadii,
  notchGeometry,
  textFieldColors,
} from "../../../src/components/text-field/index";
import {
  FILLED_TEXT_FIELD_TOKENS,
  FILLED_TEXT_FIELD_TOKEN_NAME,
  OUTLINED_TEXT_FIELD_TOKENS,
  OUTLINED_TEXT_FIELD_TOKEN_NAME,
} from "../../../src/components/text-field/tokens";
import { componentTokenTree } from "../../../src/foundation/component-tokens";
import type { ThemeOverrides, ThemeScopeNode } from "../../../src/foundation/theme-scope";
import data from "../../../src/components/text-field/tokens.json";

/** baseline data (src/foundation/tokens/color.json) light/dark values the assertions below pin to (spanStyle
 * reports `#rrggbbaa`; the baseline data stores 6-digit hex the engine
 * normalizes). */
const LIGHT = {
  primary: "#6750a4ff",
  onSurface: "#1d1b20ff",
  onSurfaceVariant: "#49454fff",
  outline: "#79747eff",
  surfaceContainerHighest: "#e6e0e9ff",
  onErrorContainer: "#410e0bff",
  error: "#b3261eff",
};
const DARK = {
  primary: "#d0bcffff",
  onSurface: "#e6e0e9ff",
  onSurfaceVariant: "#cac4d0ff",
  outline: "#938f99ff",
  surfaceContainerHighest: "#36343bff",
};

/** on-surface at the disabled opacities (withAlpha rounds the alpha
 * byte): 0.38 for content rows, 0.04 for the filled container, 0.12 for
 * the outlined border. */
const DISABLED_38 = `${LIGHT.onSurface.slice(0, 7)}61`;
const DISABLED_04 = `${LIGHT.onSurface.slice(0, 7)}0a`;
const DARK_DISABLED_38 = `${DARK.onSurface.slice(0, 7)}61`;
const DARK_DISABLED_04 = `${DARK.onSurface.slice(0, 7)}0a`;

const probe = (app: { spanStyle(id: string): { color?: string } }, id: string) =>
  app.spanStyle(`id:${id} >> text:${id}`).color;

test("typing: the field echoes the text and floats the label (populated = the hub's label-text.populated rows)", async () => {
  const app = await open("../../../playground/fixtures/text-field.tsx");
  expect(app.texts()).toContain("echo-basic: ");
  expect(app.texts()).toContain("floating: no");
  await app.type("id:tf-basic-input", "Ada");
  await app.waitFor("text:echo-basic: Ada");
  await app.waitFor("text:floating: yes");
});

test("error toggle: the reactive resolver probes follow the REAL field's prop, and edits still work while in error", async () => {
  const app = await open("../../../playground/fixtures/text-field.tsx");
  expect(app.texts()).toContain("error: false");
  expect(probe(app, "probe-reactive-rest-label")).toBe(LIGHT.onSurfaceVariant);
  await app.press("id:toggle-error");
  await app.waitFor("text:error: true");
  // The label row flips to error through the live prop (the hub's
  // error.label-text.color), and the trailing icon with it.
  await app.waitUntil(() => probe(app, "probe-reactive-rest-label") === LIGHT.error);
  await app.waitUntil(() => probe(app, "probe-reactive-error-trailing") === LIGHT.error);
  // Error is visual only: the field still edits.
  await app.type("id:tf-error-input", "!");
  await app.waitFor("text:error: true");
});

test("disabled: the input is not enabled and edits are rejected", async () => {
  const app = await open("../../../playground/fixtures/text-field.tsx");
  expect(app.enabled("id:tf-disabled-input")).toBe(false);
  await expect(() => app.type("id:tf-disabled-input", "x")).rejects.toThrow();
  // The caption never moved.
  expect(app.texts()).toContain("echo-disabled: ");
});

test("counter: the character counter is display-only — input past maxChars is NOT capped, the counter reads 'n / max'", async () => {
  const app = await open("../../../playground/fixtures/text-field.tsx");
  expect(app.texts()).toContain("0 / 12");
  const twenty = "abcdefghijklmnopqrst";
  await app.type("id:tf-counter-input", twenty);
  await app.waitFor(`text:echo-counter: ${twenty}`);
  expect(app.texts()).toContain("20 / 12");
  // The counter shares the supporting-text region and its accessibility
  // label carries "character count" (the hub's a11y rule) — the visible
  // text above is the spec's 'n / max' composition.
});

test("prefix/suffix render beside the input (the hub's input-text.prefix/suffix rows)", async () => {
  const app = await open("../../../playground/fixtures/text-field.tsx");
  expect(app.texts()).toContain("$");
  expect(app.texts()).toContain(".00");
});

test("multiline: the growing configuration accepts text (the nsh Input primitive)", async () => {
  const app = await open("../../../playground/fixtures/text-field.tsx");
  await app.type("id:tf-multiline-input", "hello");
  await app.waitFor("text:echo-multiline: hello");
});

test("password field: the catalog demo types, echoes, and the toggle's accessibility label flips between the hub's function pair", async () => {
  // The real-component surface is the catalog entry (the fixtures are
  // outside this change's file surface): SecureTextField rides the Input
  // primitive's masked channel — engine-side bullets (crates/nsh-engine
  // components tests cover the masking itself; the headless API cannot
  // read the masked glyphs).
  const app = await open("../../../playground/App.tsx");
  await app.press("id:entry-text-fields");
  await app.waitFor("id:detail-page");
  // The example panel renders the demo — no "Not implemented" slot.
  expect(app.shows("id:example-text-fields-password")).toBe(true);
  expect(app.shows("id:not-implemented-text-fields-password")).toBe(false);
  // Hidden by default; the toggle's label names the FUNCTION (the hub
  // a11y page: "Show password" while hidden).
  expect(app.texts()).toContain("Masked · 0 characters");
  // Typing reaches the echo; the value is held by the caller either way.
  await app.type("id:demo-textfield-password-input", "s3cret");
  await app.waitFor("text:Masked · 6 characters");
  // The toggle reveals and hides through the a11y pair; the echo (and
  // the value) survive the flip.
  await app.press("label:Show password");
  await app.waitFor("text:Visible · 6 characters");
  await app.press("label:Hide password");
  await app.waitFor("text:Masked · 6 characters");
});

test("connected fields: the catalog demo types into both joined parts under the shared outline", async () => {
  const app = await open("../../../playground/App.tsx");
  await app.press("id:entry-text-fields");
  await app.waitFor("id:detail-page");
  expect(app.shows("id:example-text-fields-connected-fields")).toBe(true);
  expect(app.shows("id:not-implemented-text-fields-connected-fields")).toBe(false);
  expect(app.texts()).toContain("One outline · 0 USD");
  await app.type("id:demo-textfield-connected-amount-input", "42");
  await app.waitFor("text:One outline · 42 USD");
  await app.type("id:demo-textfield-connected-currency-input", "EUR");
  await app.waitFor("text:One outline · 42 EUR");
});

test("notch measurement: the onLayout advance width of a label text reports headlessly (the primitive that sizes the outlined notch)", async () => {
  const app = await open("../../../playground/fixtures/text-field.tsx");
  // The probe text 'Name' at body-small must measure to a non-zero width.
  expect(
    app.texts().some((t) => t.startsWith("probe-label-width: ") && !t.endsWith(": 0")),
  ).toBe(true);
});

test("notch geometry: the pure gap edges match the hub/androidx derivation (gapStart = contentPadding − 4dp, full gap = labelWidth + 2×4dp, sweep anchored leading, edges clamped to the field)", () => {
  // 16dp content padding, a 60pt label → gap 12..80 (label text at 16,
  // 4dp padding each side: 60 + 8 = 68 wide). Fully open at progress 1.
  expect(notchGeometry(16, 60, 1)).toEqual({ gapStart: 12, gapEnd: 80, gapWidth: 68 });
  // Closed at progress 0 (both edges meet → the complete border).
  expect(notchGeometry(16, 60, 0)).toEqual({ gapStart: 12, gapEnd: 12, gapWidth: 0 });
  // The sweep anchors at the leading edge (gapStart fixed, gapEnd moves).
  expect(notchGeometry(16, 60, 0.5).gapWidth).toBe(34);
  expect(notchGeometry(16, 60, 0.5).gapStart).toBe(12);
  // With a leading icon the content padding is 12 → the gap starts at 8
  // (the label text stays aligned with the input text at 12).
  expect(notchGeometry(12, 60, 1).gapStart).toBe(8);
  expect(notchGeometry(12, 60, 1).gapEnd).toBe(76);
  // Edges clamp to the field like androidx (coerceAtLeast(0) /
  // coerceAtMost(width)); progress clamps to 0..1.
  expect(notchGeometry(2, 60, 1, 50).gapStart).toBe(0);
  expect(notchGeometry(16, 600, 1, 50).gapEnd).toBe(50);
  expect(notchGeometry(16, 60, 2).gapWidth).toBe(68);
  expect(notchGeometry(16, 60, -1).gapWidth).toBe(0);
  // A zero-width label never opens the notch (androidx: labelWidth > 0).
  expect(notchGeometry(16, 0, 1).gapWidth).toBe(0);
});

test("connected corners: the per-position radii the joined fields draw (outer corners round at 4dp, seams stay square — the shared outline reads as one rounded rect)", () => {
  // Standalone: all four at the base radius.
  expect(connectedCornerRadii(undefined, 4)).toEqual({
    borderTopLeftRadius: 4,
    borderTopRightRadius: 4,
    borderBottomLeftRadius: 4,
    borderBottomRightRadius: 4,
  });
  // Start: the left pair rounds, the seam side squares.
  expect(connectedCornerRadii("start", 4)).toEqual({
    borderTopLeftRadius: 4,
    borderTopRightRadius: 0,
    borderBottomLeftRadius: 4,
    borderBottomRightRadius: 0,
  });
  // End: mirrored.
  expect(connectedCornerRadii("end", 4)).toEqual({
    borderTopLeftRadius: 0,
    borderTopRightRadius: 4,
    borderBottomLeftRadius: 0,
    borderBottomRightRadius: 4,
  });
  // Middle: both edges are seams — fully square.
  expect(connectedCornerRadii("middle", 4)).toEqual({
    borderTopLeftRadius: 0,
    borderTopRightRadius: 0,
    borderBottomLeftRadius: 0,
    borderBottomRightRadius: 0,
  });
});

test("resolver probes: the outlined rest set — transparent container, on-surface outline, on-surface-variant content, primary caret (evidence boundary: the RESOLVER, not the nodes)", async () => {
  const app = await open("../../../playground/fixtures/text-field.tsx");
  expect(probe(app, "probe-outlined-rest-outline")).toBe(LIGHT.outline);
  expect(probe(app, "probe-outlined-rest-label")).toBe(LIGHT.onSurfaceVariant);
  expect(probe(app, "probe-outlined-rest-input")).toBe(LIGHT.onSurface);
  expect(probe(app, "probe-outlined-rest-placeholder")).toBe(LIGHT.onSurfaceVariant);
  expect(probe(app, "probe-outlined-rest-prefix")).toBe(LIGHT.onSurfaceVariant);
  expect(probe(app, "probe-outlined-rest-suffix")).toBe(LIGHT.onSurfaceVariant);
  expect(probe(app, "probe-outlined-rest-leading-icon")).toBe(LIGHT.onSurfaceVariant);
  expect(probe(app, "probe-outlined-rest-trailing-icon")).toBe(LIGHT.onSurfaceVariant);
  expect(probe(app, "probe-outlined-rest-supporting")).toBe(LIGHT.onSurfaceVariant);
  expect(probe(app, "probe-outlined-rest-caret")).toBe(LIGHT.primary);
});

test("resolver probes: the outlined interaction + error + disabled rows — the hover retint (label AND outline to on-surface), the 3dp focus ring, the on-error-container hover group, the 0.12/0.38 disabled rows", async () => {
  const app = await open("../../../playground/fixtures/text-field.tsx");
  // Hover: outline + label darken to on-surface (genuine variant data —
  // the filled hover label stays on-surface-variant).
  expect(probe(app, "probe-outlined-hover-outline")).toBe(LIGHT.onSurface);
  expect(probe(app, "probe-outlined-hover-label")).toBe(LIGHT.onSurface);
  // Focus: primary outline + primary label.
  expect(probe(app, "probe-outlined-focus-outline")).toBe(LIGHT.primary);
  expect(probe(app, "probe-outlined-focus-label")).toBe(LIGHT.primary);
  // Error: error outline/label/trailing icon/supporting.
  expect(probe(app, "probe-outlined-error-outline")).toBe(LIGHT.error);
  expect(probe(app, "probe-outlined-error-label")).toBe(LIGHT.error);
  expect(probe(app, "probe-outlined-error-trailing-icon")).toBe(LIGHT.error);
  expect(probe(app, "probe-outlined-error-supporting")).toBe(LIGHT.error);
  // Error + focus: the ring stays error and the caret joins it.
  expect(probe(app, "probe-outlined-error-focus-outline")).toBe(LIGHT.error);
  expect(probe(app, "probe-outlined-error-focus-caret")).toBe(LIGHT.error);
  // Error + hover: the on-error-container group.
  expect(probe(app, "probe-outlined-error-hover-outline")).toBe(LIGHT.onErrorContainer);
  expect(probe(app, "probe-outlined-error-hover-label")).toBe(LIGHT.onErrorContainer);
  expect(probe(app, "probe-outlined-error-hover-trailing-icon")).toBe(LIGHT.onErrorContainer);
  // Disabled: on-surface @0.12 outline, @0.38 content.
  expect(probe(app, "probe-outlined-disabled-outline")).toBe(`${LIGHT.onSurface.slice(0, 7)}1f`);
  expect(probe(app, "probe-outlined-disabled-label")).toBe(DISABLED_38);
  expect(probe(app, "probe-outlined-disabled-input")).toBe(DISABLED_38);
  expect(probe(app, "probe-outlined-disabled-supporting")).toBe(DISABLED_38);
});

test("resolver probes: the outlined ring width rides the interaction rows (androidx thickness rule: focus-only thickening — the ring renders spec − 1 over the 1px container border)", async () => {
  const app = await open("../../../playground/fixtures/text-field.tsx");
  expect(app.texts()).toContain("probe-outlined-rest-ring: 0");
  expect(app.texts()).toContain("probe-outlined-focus-ring: 2");
  expect(app.texts()).toContain("probe-outlined-error-ring: 0");
  expect(app.texts()).toContain("probe-outlined-error-focus-ring: 2");
});

test("resolver probes: the filled set — surface-container-highest container, on-surface-variant indicator, the hub-only hover state layer, the error groups, the 0.04/0.38 disabled rows", async () => {
  const app = await open("../../../playground/fixtures/text-field.tsx");
  // Rest: the container fill + on-surface-variant indicator; the hub only
  // publishes state-layer rows for hover (and error.hover), so rest has none.
  expect(probe(app, "probe-filled-rest-container")).toBe(LIGHT.surfaceContainerHighest);
  expect(probe(app, "probe-filled-rest-indicator")).toBe(LIGHT.onSurfaceVariant);
  expect(probe(app, "probe-filled-rest-label")).toBe(LIGHT.onSurfaceVariant);
  expect(probe(app, "probe-filled-rest-state-layer")).toBe("#00000000");
  expect(probe(app, "probe-filled-rest-caret")).toBe(LIGHT.primary);
  // Hover: the indicator recolors to on-surface (1dp) and the hover
  // state-layer row becomes live.
  expect(probe(app, "probe-filled-hover-indicator")).toBe(LIGHT.onSurface);
  expect(probe(app, "probe-filled-hover-state-layer")).toBe(LIGHT.onSurface);
  // Focus: primary indicator + primary label.
  expect(probe(app, "probe-filled-focus-indicator")).toBe(LIGHT.primary);
  expect(probe(app, "probe-filled-focus-label")).toBe(LIGHT.primary);
  // Error: error indicator/label/trailing icon/supporting.
  expect(probe(app, "probe-filled-error-indicator")).toBe(LIGHT.error);
  expect(probe(app, "probe-filled-error-label")).toBe(LIGHT.error);
  expect(probe(app, "probe-filled-error-trailing-icon")).toBe(LIGHT.error);
  expect(probe(app, "probe-filled-error-supporting")).toBe(LIGHT.error);
  // Error + hover: on-error-container; error + focus: the error caret.
  expect(probe(app, "probe-filled-error-hover-indicator")).toBe(LIGHT.onErrorContainer);
  expect(probe(app, "probe-filled-error-hover-label")).toBe(LIGHT.onErrorContainer);
  expect(probe(app, "probe-filled-error-focus-caret")).toBe(LIGHT.error);
  // Disabled: on-surface @0.04 container, @0.38 indicator and content
  // (NOT the legacy sys-generic 12%).
  expect(probe(app, "probe-filled-disabled-container")).toBe(DISABLED_04);
  expect(probe(app, "probe-filled-disabled-indicator")).toBe(DISABLED_38);
  expect(probe(app, "probe-filled-disabled-label")).toBe(DISABLED_38);
  expect(probe(app, "probe-filled-disabled-input")).toBe(DISABLED_38);
});

test("resolver probes: the filled indicator height follows the interaction rows (1dp rest/hover/error/disabled, 2dp focused — the androidx thickness rule)", async () => {
  const app = await open("../../../playground/fixtures/text-field.tsx");
  expect(app.texts()).toContain("probe-filled-rest-height: 1");
  expect(app.texts()).toContain("probe-filled-hover-height: 1");
  expect(app.texts()).toContain("probe-filled-focus-height: 2");
  expect(app.texts()).toContain("probe-filled-error-height: 1");
  expect(app.texts()).toContain("probe-filled-disabled-height: 1");
});

test("theme switching: the resolver (and its probes) are reactive to the system appearance", async () => {
  const app = await open("../../../playground/fixtures/text-field.tsx");
  expect(probe(app, "probe-outlined-rest-outline")).toBe(LIGHT.outline);
  expect(probe(app, "probe-filled-rest-container")).toBe(LIGHT.surfaceContainerHighest);
  expect(probe(app, "probe-filled-disabled-container")).toBe(DISABLED_04);
  await app.setColorScheme("dark");
  await app.waitUntil(() => probe(app, "probe-outlined-rest-outline") === DARK.outline);
  await app.waitUntil(
    () => probe(app, "probe-filled-rest-container") === DARK.surfaceContainerHighest,
  );
  await app.waitUntil(() => probe(app, "probe-filled-disabled-container") === DARK_DISABLED_04);
  await app.waitUntil(() => probe(app, "probe-outlined-disabled-label") === DARK_DISABLED_38);
  await app.setColorScheme("light");
});

test("platform branches: android and web open, type and hover without error", async () => {
  const android = await open("../../../playground/fixtures/text-field.tsx", { platform: "android" });
  await android.type("id:tf-basic-input", "ok");
  await android.waitFor("text:echo-basic: ok");

  const web = await open("../../../playground/fixtures/text-field.tsx", { platform: "web" });
  await web.type("id:tf-filled-input", "ok");
  await web.waitFor("text:echo-filled: ok");
  // The hover paths (the filled pre-blended state layer + the outlined
  // label/outline retint signals) must not throw.
  await web.hover("id:tf-basic-field");
  await web.hover("id:tf-filled-field");
});

/* ═══════════════════════════════════════════════════════════════════════
 * Data pins — structure and null-ness pinned FIELD-WISE on the JSON
 * (pure reads, no theme), per the checkbox.test.tsx discipline.
 * ═══════════════════════════════════════════════════════════════════════ */

test("data pins: only the non-token layout measurements remain in the JSON (paddings, gaps, float arithmetic) — token rows live in tokens.ts", () => {
  const geometry = data.geometry as unknown as {
    icons: { hPaddingNoIcons: number; hPaddingWithIcons: number; iconTextGap: number };
    vertical: {
      containerVerticalPadding: number;
      labelIdleShift: number;
      rowIdleShift: number;
    };
    supporting: { topPadding: number; counterGap: number; hPadding: number };
    outlinedPopulatedLabelHPadding: { value: number; status: string };
    labelFloatShift: { value: number; derivation: string };
    container?: unknown;
    outline?: unknown;
    activeIndicator?: unknown;
    typescale?: unknown;
  };
  // Icons: 16/12 horizontal paddings; 16dp icon-text gap (the 24dp SIZE is
  // the leading-icon.size / trailing-icon.size token rows).
  expect(geometry.icons.hPaddingNoIcons).toBe(16);
  expect(geometry.icons.hPaddingWithIcons).toBe(12);
  expect(geometry.icons.iconTextGap).toBe(16);
  // The floating-label arithmetic: 8 + token label line + token input line
  // + 8; the constants below are layout derivations, not spec rows.
  expect(geometry.vertical.containerVerticalPadding).toBe(8);
  expect(geometry.vertical.labelIdleShift).toBe(12);
  expect(geometry.vertical.rowIdleShift).toBe(8);
  // Supporting row: 4dp top padding, 16dp counter gap, 16dp h-padding.
  expect(geometry.supporting.topPadding).toBe(4);
  expect(geometry.supporting.counterGap).toBe(16);
  expect(geometry.supporting.hPadding).toBe(16);
  // The notch: the hub's 4dp populated-label padding is APPLIED (the
  // Canvas-drawn notch), and the floated label straddles the border.
  expect(geometry.outlinedPopulatedLabelHPadding.value).toBe(4);
  expect(geometry.outlinedPopulatedLabelHPadding.status).toContain("applied");
  expect(geometry.labelFloatShift.value).toBe(-16);
  // The 56dp container IS the 48dp target — no hitSlop needed.
  expect(hitSlopForTarget(56, 56)).toBe(undefined);
  expect(STATE_LAYER_OPACITY.hover).toBe(0.08);
  // MIGRATED rows are NOT duplicated in the JSON.
  expect(geometry.container).toBe(undefined);
  expect(geometry.outline).toBe(undefined);
  expect(geometry.activeIndicator).toBe(undefined);
  expect(geometry.typescale).toBe(undefined);
});

/** Every leaf path of one definition tree, prefixed with its namespace. */
function leafPaths(
  defaults: Record<string, unknown>,
  namespace: string[],
): { paths: string[]; kinds: Record<string, string> } {
  const paths: string[] = [];
  const kinds: Record<string, string> = {};
  const kind = (value: unknown): string =>
    typeof value === "function"
      ? "reference"
      : value !== null && typeof value === "object" && "derive" in value
        ? "derive"
        : "literal";
  const walk = (group: Record<string, unknown>, prefix: string[]) => {
    for (const key of Object.keys(group)) {
      const value = group[key];
      if (value !== null && typeof value === "object" && !("derive" in value)) {
        walk(value as Record<string, unknown>, [...prefix, key]);
      } else {
        const path = prefix.concat(key).join(".");
        paths.push(path);
        kinds[path] = kind(value);
      }
    }
  };
  walk(defaults, namespace);
  return { paths, kinds };
}

const FILLED = leafPaths(
  FILLED_TEXT_FIELD_TOKENS as unknown as Record<string, unknown>,
  ["comp", "filledTextField"],
);
const OUTLINED = leafPaths(
  OUTLINED_TEXT_FIELD_TOKENS as unknown as Record<string, unknown>,
  ["comp", "outlinedTextField"],
);

test("token definitions: both hub sets are independent namespaces and every dimension row is an addressable leaf", () => {
  const both = [...FILLED.paths, ...OUTLINED.paths];
  // No legacy single `comp.text-field` namespace survives.
  expect(both.some((p) => p.startsWith("comp.text-field."))).toBe(false);
  // Filled: container, typography, icons, indicator, supporting/input,
  // caret, every state group.
  for (const path of [
    "comp.filledTextField.container.color",
    "comp.filledTextField.container.height",
    "comp.filledTextField.container.shape",
    "comp.filledTextField.labelText.color",
    "comp.filledTextField.labelText.font",
    "comp.filledTextField.labelText.size",
    "comp.filledTextField.labelText.lineHeight",
    "comp.filledTextField.labelText.tracking",
    "comp.filledTextField.labelText.weight",
    "comp.filledTextField.labelText.type",
    "comp.filledTextField.labelText.populated.size",
    "comp.filledTextField.labelText.populated.lineHeight",
    "comp.filledTextField.leadingIcon.color",
    "comp.filledTextField.leadingIcon.size",
    "comp.filledTextField.trailingIcon.color",
    "comp.filledTextField.trailingIcon.size",
    "comp.filledTextField.activeIndicator.height",
    "comp.filledTextField.activeIndicator.color",
    "comp.filledTextField.supportingText.color",
    "comp.filledTextField.supportingText.type",
    "comp.filledTextField.inputText.color",
    "comp.filledTextField.inputText.type",
    "comp.filledTextField.inputText.prefix.color",
    "comp.filledTextField.inputText.suffix.color",
    "comp.filledTextField.inputText.placeholder.color",
    "comp.filledTextField.caret.color",
    "comp.filledTextField.disabled.container.color",
    "comp.filledTextField.disabled.container.opacity",
    "comp.filledTextField.disabled.labelText.opacity",
    "comp.filledTextField.disabled.activeIndicator.height",
    "comp.filledTextField.hover.stateLayer.color",
    "comp.filledTextField.hover.stateLayer.opacity",
    "comp.filledTextField.hover.activeIndicator.height",
    "comp.filledTextField.focus.activeIndicator.height",
    "comp.filledTextField.focus.activeIndicator.color",
    "comp.filledTextField.focus.activeIndicator.thickness",
    "comp.filledTextField.error.activeIndicator.color",
    "comp.filledTextField.error.focus.caret.color",
    "comp.filledTextField.error.hover.stateLayer.opacity",
  ]) {
    expect(FILLED.paths).toContain(path);
  }
  // Outlined: container/outline, typography, disabled outline opacity,
  // focus/error outline rows, caret; NO active indicator, no state layer,
  // no container color row.
  for (const path of [
    "comp.outlinedTextField.container.height",
    "comp.outlinedTextField.container.shape",
    "comp.outlinedTextField.outline.width",
    "comp.outlinedTextField.outline.color",
    "comp.outlinedTextField.labelText.type",
    "comp.outlinedTextField.labelText.populated.size",
    "comp.outlinedTextField.leadingIcon.size",
    "comp.outlinedTextField.trailingIcon.size",
    "comp.outlinedTextField.supportingText.type",
    "comp.outlinedTextField.inputText.type",
    "comp.outlinedTextField.inputText.prefix.color",
    "comp.outlinedTextField.caret.color",
    "comp.outlinedTextField.error.focus.caret.color",
    "comp.outlinedTextField.disabled.labelText.opacity",
    "comp.outlinedTextField.disabled.outline.width",
    "comp.outlinedTextField.disabled.outline.opacity",
    "comp.outlinedTextField.hover.outline.width",
    "comp.outlinedTextField.focus.outline.width",
    "comp.outlinedTextField.error.outline.color",
    "comp.outlinedTextField.error.focus.outline.color",
    "comp.outlinedTextField.error.hover.outline.color",
  ]) {
    expect(OUTLINED.paths).toContain(path);
  }
  expect(OUTLINED.paths.some((p) => p.includes("activeIndicator"))).toBe(false);
  expect(OUTLINED.paths.some((p) => p.includes("stateLayer"))).toBe(false);
  expect(OUTLINED.paths).not.toContain("comp.outlinedTextField.container.color");
});

test("token shapes: colors are live references, typography aggregates derive from their columns, disabled opacities are separate leaves, lengths/shapes are literals", () => {
  expect(FILLED.kinds["comp.filledTextField.container.color"]).toBe("reference");
  expect(FILLED.kinds["comp.filledTextField.container.height"]).toBe("literal");
  expect(FILLED.kinds["comp.filledTextField.container.shape"]).toBe("literal");
  expect(FILLED.kinds["comp.filledTextField.labelText.font"]).toBe("reference");
  expect(FILLED.kinds["comp.filledTextField.labelText.type"]).toBe("derive");
  expect(FILLED.kinds["comp.filledTextField.inputText.type"]).toBe("derive");
  expect(FILLED.kinds["comp.filledTextField.supportingText.type"]).toBe("derive");
  expect(FILLED.kinds["comp.filledTextField.labelText.populated.size"]).toBe("reference");
  expect(FILLED.kinds["comp.filledTextField.disabled.container.color"]).toBe("reference");
  expect(FILLED.kinds["comp.filledTextField.disabled.container.opacity"]).toBe("literal");
  expect(FILLED.kinds["comp.filledTextField.disabled.activeIndicator.opacity"]).toBe("literal");
  expect(FILLED.kinds["comp.filledTextField.hover.stateLayer.opacity"]).toBe("reference");
  expect(FILLED.kinds["comp.filledTextField.error.focus.caret.color"]).toBe("reference");
  expect(OUTLINED.kinds["comp.outlinedTextField.outline.color"]).toBe("reference");
  expect(OUTLINED.kinds["comp.outlinedTextField.outline.width"]).toBe("literal");
  expect(OUTLINED.kinds["comp.outlinedTextField.disabled.outline.opacity"]).toBe("literal");
  expect(OUTLINED.kinds["comp.outlinedTextField.error.hover.outline.color"]).toBe("reference");
});

test("data pins: the deprecated focus-indicator set is transcribed-NOT-applied, and the not-exposed rows are recorded", () => {
  const deprecated = data.deprecatedBaselineSets as unknown as {
    outlinedFocusIndicator: { source: string; whyNotApplied: string };
  };
  // The hub's 'Deprecating - instead use focus outline tokens' rows.
  expect(deprecated.outlinedFocusIndicator.source).toContain("md.sys.color.secondary");
  expect(deprecated.outlinedFocusIndicator.source).toContain("focus.indicator.outline.thickness");
  expect(deprecated.outlinedFocusIndicator.whyNotApplied).toContain("superseded");

  const notExposed = data.notExposed as unknown as Record<string, Record<string, string>>;
  // Dense: no rows exist in either source; the text area's fixed-height
  // form was removed from the token table; the border notch IS implemented
  // (Canvas-drawn segmented outline); the error alert announcement is a
  // framework gap.
  expect(notExposed.dense.whyNotExposed).toContain("no dense data exists");
  expect(notExposed.textareaFixedHeight.whyNotExposed).toContain("no fixed-height geometry rows");
  expect(notExposed.borderNotch.status).toContain("implemented");
  expect(notExposed.borderNotch.status).toContain("CANVAS-DRAWN segmented path");
  expect(notExposed.borderNotch.status).toContain("onLayout");
  expect(notExposed.borderNotch.residualDelta).toContain("leading-edge");
  expect(notExposed.errorLiveAnnouncement.whyNotExposed).toContain("RECORDED GAP");

  const behavior = data.behavior as unknown as Record<string, string>;
  // The counter is display-only: Input.maxLength is deliberately not set.
  expect(behavior.counterNotBlocking).toContain("NOT set");
  // The field interacts by focus — no pressed rows, no ripple.
  expect(behavior.target).toContain("Target size 56dp");
  const motion = data.motion as unknown as Record<string, string>;
  expect(motion.pressedFeedback).toContain("no role=");
});

test("override: label and supporting typography/color rows reach the REAL Text spans of both namespaces", async () => {
  const app = await open("../../../playground/fixtures/text-field-override.tsx", { clock: {} });
  await app.clock.runFor(300);
  // The filled label Text: the floated label renderer consumes the POPULATED
  // size row (over `labelText.type().fontSize`) plus the label color.
  const filledLabel = app.spanStyle("id:tfo-filled >> text:Filled label");
  expect(filledLabel.fontSize).toBe(19);
  expect(filledLabel.color).toBe("#00ff00ff");
  expect(filledLabel.fontWeight).toBe(400);
  // The filled supporting Text consumes its own type aggregate and color.
  const filledSupport = app.spanStyle("id:tfo-filled >> text:Filled support");
  expect(filledSupport.fontSize).toBe(13);
  expect(filledSupport.color).toBe("#0000ffff");
  // The outlined label Text reads its OWN namespace, proving the two sets are
  // independent override addresses (not one shared `textField` tree).
  const outlinedLabel = app.spanStyle("id:tfo-outlined >> text:Outlined label");
  expect(outlinedLabel.fontSize).toBe(21);
  expect(outlinedLabel.color).toBe("#ff00ffff");
  // The probes read both trees in the overriding scope.
  expect(app.texts()).toContain("19");
  expect(app.texts()).toContain("21");
});

/* ─── the focused indicator thickness (focus.activeIndicator.thickness) ─── */

/* The row references `md.sys.state.focusIndicator.thickness`, which is `null`
 * in both pinned snapshots: the 2dp `focus.activeIndicator.height` row is what
 * the field draws, and NO number is invented. That default must not be
 * mistaken for "the override path is dead": an explicit theme assignment wins,
 * because the renderer reads the row and only falls back when it is null. */
test("the focused indicator thickness: an explicit theme assignment wins over the 2dp height row", () => {
  const scope = (overrides: ThemeOverrides): ThemeScopeNode => ({
    scheme: () => null,
    overrides: () => overrides,
    reset: () => false,
    parent: null,
  });
  const tokens = (overrides: ThemeOverrides | null) => ({
    filled: componentTokenTree(
      FILLED_TEXT_FIELD_TOKENS,
      overrides === null ? null : scope(overrides),
      FILLED_TEXT_FIELD_TOKEN_NAME,
    ),
    outlined: componentTokenTree(
      OUTLINED_TEXT_FIELD_TOKENS,
      overrides === null ? null : scope(overrides),
      OUTLINED_TEXT_FIELD_TOKEN_NAME,
    ),
  });
  const rest = tokens(null);
  // Baseline: null sys thickness → the hub's explicit 2dp focus height.
  expect(rest.filled.focus.activeIndicator.thickness()).toBe(null);
  expect(textFieldColors("filled", { focused: true }, rest).indicatorHeight).toBe(2);
  // An assigned sys row (the value a design-driven theme may publish) reaches
  // the focused indicator…
  const assigned = tokens({ sys: { state: { focusIndicator: { thickness: 4 } } } });
  expect(textFieldColors("filled", { focused: true }, assigned).indicatorHeight).toBe(4);
  // …and the component leaf itself is overridable the same way.
  const leaf = tokens({
    comp: { filledTextField: { focus: { activeIndicator: { thickness: 3 } } } },
  });
  expect(textFieldColors("filled", { focused: true }, leaf).indicatorHeight).toBe(3);
  // The non-focused rows never take it (rest/hover stay the height row).
  expect(textFieldColors("filled", {}, assigned).indicatorHeight).toBe(1);
  expect(textFieldColors("filled", { hovered: true }, assigned).indicatorHeight).toBe(1);
});
