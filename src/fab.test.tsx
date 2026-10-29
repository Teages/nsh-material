/**
 * Targeted validation for the token-stack FAB rebuild (beyond the legacy
 * classes): colorway content colors read through the theme roles,
 * per-size geometry pinned against fab.json + the theme helpers the
 * component resolves through, the extended form (label text + typescale),
 * disabled gating/colors, the icon-name contract and presses. Theme
 * values asserted here come from /theme.json — the test fails if either
 * the data pipeline or theme.json drifts.
 */

import { expect, open, test } from "nsh/test";

import fabData from "./tokens/fab.json";
import {
  cornerRadius,
  hitSlopForTarget,
  type CornerToken,
  typeStyle,
} from "./theme";

/** theme.json light values the assertions below pin to (spanStyle reports
 * `#rrggbbaa`; theme.json stores 6-digit hex the engine normalizes). */
const LIGHT = {
  onPrimaryContainer: "#21005dff",
  onSecondaryContainer: "#1d192bff",
  onTertiaryContainer: "#31111dff",
  primary: "#6750a4ff",
  onSurface: "#1d1b20",
};

test("colorways: extended label colors follow the colorway content tokens", async () => {
  const app = await open("../playground/fixtures/fab.tsx");
  // label-text.color = icon.color = state-layer color in every FAB set,
  // so the span pins the whole color row per colorway.
  const cases: Array<[id: string, label: string, color: string]> = [
    ["primary", "Create", LIGHT.onPrimaryContainer],
    ["secondary", "Share", LIGHT.onSecondaryContainer],
    ["tertiary", "Edit", LIGHT.onTertiaryContainer],
    ["surface", "Compose", LIGHT.primary],
  ];
  for (const [id, label, color] of cases) {
    expect(app.spanStyle(`id:f-${id} >> text:${label}`).color).toBe(color);
  }
});

test("sizes: fab.json pins the hub height/width/icon/shape tokens per form", () => {
  const size = fabData.size as unknown as Record<
    string,
    { height: number; width?: number; iconSize: number; shape: CornerToken }
  >;
  // small (deprecated set) / medium = the hub REGULAR 56dp FAB / large
  expect(size.small.height).toBe(40);
  expect(size.small.width).toBe(40);
  expect(size.small.iconSize).toBe(24);
  expect(size.medium.height).toBe(56);
  expect(size.medium.iconSize).toBe(24);
  expect(size.large.height).toBe(96);
  expect(size.large.width).toBe(96);
  expect(size.large.iconSize).toBe(36);
  expect(size.large.shape).toBe("extraLarge");
  // extended forms: 56dp (extended-fab.small) and the large labeled form
  expect(size.extended.height).toBe(56);
  expect(size.extendedLarge.height).toBe(96);
  // corner radii resolve through the shape scale: 12 / 16 / 28
  expect(cornerRadius(size.small.shape, size.small.height)).toBe(12);
  expect(cornerRadius(size.medium.shape, size.medium.height)).toBe(16);
  expect(cornerRadius(size.large.shape, size.large.height)).toBe(28);
  expect(cornerRadius(size.extended.shape, size.extended.height)).toBe(16);
  expect(cornerRadius(size.extendedLarge.shape, size.extendedLarge.height)).toBe(28);
});

test("extended form: label shows, at the hub typescale (title-medium; headline-small on large)", async () => {
  const app = await open("../playground/fixtures/fab.tsx");
  expect(app.texts()).toContain("Create");
  expect(app.texts()).toContain("Get started");
  // md.comp.extended-fab.small.label-text = title-medium (16/24, w500)
  const label = app.spanStyle("id:f-size-extended >> text:Create");
  expect(label.fontSize).toBe(typeStyle("titleMedium").fontSize);
  expect(label.fontSize).toBe(16);
  expect(label.fontWeight).toBe(500);
  // md.comp.extended-fab.large.label-text = headline-small (24/32, w400)
  const largeLabel = app.spanStyle("id:f-size-large-labeled >> text:Get started");
  expect(largeLabel.fontSize).toBe(24);
  expect(largeLabel.fontWeight).toBe(400);
});

test("icon contract: a named icon renders and the FAB stays pressable", async () => {
  const app = await open("../playground/fixtures/fab.tsx");
  await app.press("id:f-icon-name");
  expect(app.texts()).toContain("1");
});

test("presses: each size reports through onPress", async () => {
  const app = await open("../playground/fixtures/fab.tsx");
  await app.press("id:f-size-small");
  await app.press("id:f-size-medium");
  await app.press("id:f-size-large");
  await app.press("id:f-size-extended");
  // each Counter increments only its own count — four "1"s means every
  // size's press landed on its own FAB
  expect(app.texts().filter((t) => t === "1").length).toBe(4);
});

test("disabled: presses are rejected and the label shows the disabled token", async () => {
  const app = await open("../playground/fixtures/fab.tsx");
  await expect(() => app.press("id:f-disabled")).rejects.toThrow();
  expect(app.enabled("id:f-disabled")).toBe(false);
  // on-surface (#1d1b20) at 0.38 alpha → #1d1b2061 (md.sys.state defaults;
  // the hub FAB sets define no disabled rows)
  expect(app.spanStyle("id:f-disabled >> text:Create").color).toBe(`${LIGHT.onSurface}61`);
});

test("touch targets: the 40dp small FAB lifts to the 48dp minimum via hitSlop", () => {
  expect(hitSlopForTarget(40, 40)).toBe(4);
  expect(hitSlopForTarget(56, 56)).toBe(undefined);
  expect(hitSlopForTarget(96, 96)).toBe(undefined);
});

test("colorway data: every colorway rests at level 3 and hovers at level 4", () => {
  const variants = fabData.variant as unknown as Record<
    string,
    {
      elevation: { rest: string; focus: string; pressed: string };
      hoverElevation: { level: string };
      container: string;
      content: string;
      stateLayer: string;
    }
  >;
  for (const name of ["primary", "secondary", "tertiary", "surface"]) {
    const v = variants[name];
    expect(v.elevation.rest).toBe("level3");
    expect(v.elevation.focus).toBe("level3");
    expect(v.elevation.pressed).toBe("level3");
    expect(v.hoverElevation.level).toBe("level4");
    // the state layer rides the content color (hub FAB states rule)
    expect(v.stateLayer).toBe(v.content);
  }
  // the API colorways map to the hub's *-container color styles (+ surface)
  expect(variants.primary.container).toBe("primaryContainer");
  expect(variants.secondary.container).toBe("secondaryContainer");
  expect(variants.tertiary.container).toBe("tertiaryContainer");
  expect(variants.surface.container).toBe("surfaceContainerHigh");
});
