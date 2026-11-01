/**
 * Badge — visibility rules, the resolver contract and its design-data pins.
 *
 * Badges render on the Chip catalog screen (`playground/fixtures/chip.tsx`,
 * the same fixture the chip suite drives) because that is where the catalog
 * shows them; this suite owns the component's own assertions and reads only
 * `./tokens.json` / `./tokens.ts` (the rows used to sit inside chip.json).
 *
 * EVIDENCE BOUNDARY (card.test.tsx precedent): the dot and pill containers are
 * View-drawn, so their colors ride fixture probes bound to the badge token nodes; the
 * count text IS a real span and is asserted through `spanStyle`.
 */

import { expect, open, test } from "nsh/test";

import { BADGE_TOKENS } from "../../../src/components/badge/tokens";
import { cornerRadius, typeStyle } from "../../../src/foundation/theme";
import badgeData from "../../../src/components/badge/tokens.json";

/** baseline data (src/foundation/tokens/color.json) values the assertions below pin to (spanStyle reports
 * `#rrggbbaa`; the baseline data stores 6-digit hex the engine normalizes). */
const LIGHT = {
  error: "#b3261eff",
  onError: "#ffffffff",
};

const probe = (app: { spanStyle(id: string): { color?: string } }, id: string) =>
  app.spanStyle(`id:${id} >> text:${id}`).color;

/** Every leaf path of a component-token definition (the override keys). */
const tokenPaths = (def: Record<string, unknown>, prefix: string[]): string[] => {
  const paths: string[] = [];
  for (const key of Object.keys(def)) {
    const value = def[key];
    if (value !== null && typeof value === "object" && !("derive" in value)) {
      paths.push(...tokenPaths(value as Record<string, unknown>, [...prefix, key]));
    } else {
      paths.push([...prefix, key].join("."));
    }
  }
  return paths;
};


test("badge: visibility rules (dot default, zero hides, showZero, forced dot, 99+ cap, wrapped toggle)", async () => {
  const app = await open("../../../playground/fixtures/chip.tsx");
  // Pill and cap render their counts as real text…
  expect(app.texts()).toContain("7");
  expect(app.texts()).toContain("99+");
  // …showZero's 0-pill renders; the hidden zero badge renders nothing.
  expect(app.texts()).toContain("0");
  // The wrapped badge carries the anchor's count…
  expect(app.texts()).toContain("bell: count 3");
  expect(app.texts()).toContain("3");
  // …and the anchor press clears it (the "3" span disappears — no other
  // span in the fixture is a bare "3").
  await app.press("id:badge-anchor");
  await app.waitFor("text:bell: count 0");
  expect(app.texts()).not.toContain("3");
  await app.press("id:badge-anchor");
  await app.waitFor("text:bell: count 3");
});

test("badge colors + typescale: the pill's text is a real on-error label-small span; the dot color rides the token probes", async () => {
  const app = await open("../../../playground/fixtures/chip.tsx");
  const pill = app.spanStyle("id:badge-pill >> text:7");
  expect(pill.color).toBe(LIGHT.onError);
  // label-small: 11pt / weight 500 (sys.json type.baseline).
  expect(pill.fontSize).toBe(typeStyle("labelSmall").fontSize);
  expect(pill.fontSize).toBe(11);
  expect(pill.fontWeight).toBe(500);
  // The dot/pill CONTAINER color is View-drawn — resolver probes only
  // (evidence boundary).
  expect(probe(app, "probe-badge-container")).toBe(LIGHT.error);
  expect(probe(app, "probe-badge-content")).toBe(LIGHT.onError);
});

test("data pins: badge rows (6dp dot / 16dp pill / 4dp padding / offsets / cap) are transcribed field-wise", () => {
  const badge = badgeData.badge as unknown as {
    color: { container: string; content: string };
    type: { role: string };
    geometry: {
      dot: { size: number; shape: string; cornerResolved: number };
      large: {
        size: number;
        shape: string;
        cornerResolved: number;
        horizontalPadding: number;
        oneDigitMinWidth: number;
        maxCount: { width: number; height: number };
      };
      offset: { dot: { top: number; right: number }; large: { top: number; right: number } };
    };
  };
  // md.comp.badge: the color rows are token references (their resolved
  // values are asserted through the fixture probes above).
  const badgeTokens = BADGE_TOKENS as unknown as Record<string, unknown>;
  // All 13 hub rows are addressable, named exactly as the spec spells them.
  expect(tokenPaths(badgeTokens, ["comp", "badge"])).toEqual([
    "comp.badge.color",
    "comp.badge.shape",
    "comp.badge.size",
    "comp.badge.large.color",
    "comp.badge.large.shape",
    "comp.badge.large.size",
    "comp.badge.large.labelText.color",
    "comp.badge.large.labelText.font",
    "comp.badge.large.labelText.lineHeight",
    "comp.badge.large.labelText.size",
    "comp.badge.large.labelText.tracking",
    "comp.badge.large.labelText.weight",
    "comp.badge.large.labelText.type",
  ]);
  expect(badge.type.role).toBe("labelSmall");
  // Small badge: 6dp corner-full (= the measurements' 3dp radius).
  expect(badge.geometry.dot.size).toBe(6);
  expect(badge.geometry.dot.shape).toBe("full");
  expect(cornerRadius(badge.geometry.dot.shape as "full", badge.geometry.dot.size)).toBe(3);
  expect(badge.geometry.dot.cornerResolved).toBe(3);
  // Large badge: 16dp corner-full (= 8dp radius), 4dp text padding,
  // 16dp one-digit min, the recorded 16x34 max-count anatomy.
  expect(badge.geometry.large.size).toBe(16);
  expect(badge.geometry.large.shape).toBe("full");
  expect(cornerRadius(badge.geometry.large.shape as "full", badge.geometry.large.size)).toBe(8);
  expect(badge.geometry.large.cornerResolved).toBe(8);
  expect(badge.geometry.large.horizontalPadding).toBe(4);
  expect(badge.geometry.large.oneDigitMinWidth).toBe(16);
  expect(badge.geometry.large.maxCount.width).toBe(34);
  expect(badge.geometry.large.maxCount.height).toBe(16);
  // Offsets derived from the 6x6 / 14x12 measurements: the dot lands
  // exactly on the anchor corner; the 16dp pill at -2/-4.
  expect(badge.geometry.offset.dot).toEqual({ top: 0, right: 0 });
  expect(badge.geometry.offset.large).toEqual({ top: -2, right: -4 });
});

test("typography columns: a column override reaches the rendered count span AND the type aggregate; an aggregate override wins", async () => {
  const app = await open("../../../playground/fixtures/token-columns.tsx", { clock: {} });
  // Baseline: label-small 11/16/w500/tracking 0.5 — the real Text span.
  const base = app.spanStyle("id:tc-badge-base >> text:7");
  expect(base.fontSize).toBe(11);
  expect(base.fontWeight).toBe(500);
  expect(app.texts()).toContain("badge 11/16/500/0.5");
  // The five COLUMN leaves overridden on the provider: the span carries the
  // size/weight, and the aggregate the Text receives carries line-height and
  // tracking too (spanStyle cannot report those two channels).
  const ov = app.spanStyle("id:tc-badge-ov >> text:7");
  expect(ov.fontSize).toBe(19);
  expect(ov.fontWeight).toBe(700);
  expect(app.texts()).toContain("badge 19/24/700/1.5");
  // An explicit assignment at `large.labelText.type` replaces the derived
  // aggregate leaf and wins over the (default) columns.
  const agg = app.spanStyle("id:tc-badge-agg >> text:7");
  expect(agg.fontSize).toBe(13);
  expect(agg.fontWeight).toBe(300);
  expect(app.texts()).toContain("badge 13/14/300/0");
});
