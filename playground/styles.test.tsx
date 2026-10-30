/**
 * Styles batch demo tests (`docs/catalog-rebuild.md` B.12 honesty check).
 *
 * Driven by the REAL entry modules: every example of the 15 Styles entries
 * must render its section, and its example-level placeholder must exist
 * exactly when the entry attaches no `Demo` (never the other way around).
 * The page-level placeholder is likewise asserted from the registry data,
 * so an entry with one real demo can never show it.
 *
 * The default headless viewport is compact, so the test opens at 700 pt
 * (medium) where the Styles destination is the rail item `rail-styles`;
 * each interaction test then pushes its entry from the Styles index.
 */

import { describe, expect, open, test } from "nsh/test";

import theme from "../theme.json";
import { entry as baselineScheme } from "./entries/styles/baseline-scheme";
import { entry as colorRoles } from "./entries/styles/color-roles";
import { entry as cornerRadiusScale } from "./entries/styles/corner-radius-scale";
import { entry as customBrandColor } from "./entries/styles/custom-brand-color";
import { entry as dynamicColor } from "./entries/styles/dynamic-color";
import { entry as elevationLevels } from "./entries/styles/elevation-levels";
import { entry as emphasizedType } from "./entries/styles/emphasized-type";
import { entry as icons } from "./entries/styles/icons";
import { entry as motionEasing } from "./entries/styles/motion-easing";
import { entry as motionOverview } from "./entries/styles/motion-overview";
import { entry as motionTransitions } from "./entries/styles/motion-transitions";
import { entry as shapeLibrary } from "./entries/styles/shape-library";
import { entry as shapeMorph } from "./entries/styles/shape-morph";
import { entry as spacing } from "./entries/styles/spacing";
import { entry as typeScale } from "./entries/styles/type-scale";
import type { Entry } from "./model";

const ENTRIES: Entry[] = [
  colorRoles,
  baselineScheme,
  dynamicColor,
  customBrandColor,
  elevationLevels,
  icons,
  motionOverview,
  motionEasing,
  motionTransitions,
  cornerRadiusScale,
  shapeLibrary,
  shapeMorph,
  spacing,
  typeScale,
  emphasizedType,
];

/** Opens one Styles entry's detail page in the medium (rail) layout. */
async function openEntry(id: string) {
  const app = await open("./App.tsx", { width: 700, height: 900 });
  await app.press("id:rail-styles");
  await app.press(`id:entry-${id}`);
  await app.waitFor("id:detail-page");
  return app;
}

describe("styles demos", () => {
  test("every Styles example matches its demo/placeholder reality", async () => {
    const app = await open("./App.tsx", { width: 700, height: 900 });
    await app.press("id:rail-styles");
    for (const entry of ENTRIES) {
      await app.press(`id:entry-${entry.id}`);
      await app.waitFor("id:detail-page");

      // The page placeholder is shown only when NO example has a demo.
      const allMissing = entry.examples.every((example) => example.Demo === undefined);
      expect(app.shows("id:not-implemented-page")).toBe(allMissing);

      for (const example of entry.examples) {
        expect(app.shows(`id:example-${entry.id}-${example.id}`)).toBe(true);
        expect(app.shows(`id:not-implemented-${entry.id}-${example.id}`)).toBe(
          example.Demo === undefined,
        );
      }

      await app.press("id:back");
      await app.waitFor("id:index-page");
    }
  });

  test("color roles: light and dark columns render distinct theme.json values", async () => {
    const app = await openEntry("color-roles");

    // The values the demo must render, taken from theme.json's two schemes.
    const light = theme.cssVars.light["md-primary"];
    const dark = theme.cssVars.dark["md-primary"];
    expect(light).not.toBe(dark);

    // Both scheme rows exist — a current-appearance-only demo has neither.
    expect(app.shows("id:demo-color-primary-light-md-primary")).toBe(true);
    expect(app.shows("id:demo-color-primary-dark-md-primary")).toBe(true);

    // Both literal values are on screen at the same time.
    const texts = app.texts();
    expect(texts).toContain(light);
    expect(texts).toContain(dark);

    // Each column reports its own scheme's literal value.
    await app.press("id:demo-color-primary-light-md-primary");
    await app.waitFor(`text:Selected: md-primary · light ${light}`);
    await app.press("id:demo-color-primary-dark-md-primary");
    await app.waitFor(`text:Selected: md-primary · dark ${dark}`);
  });

  test("baseline scheme: pressing a palette chip reports the token", async () => {
    const app = await openEntry("baseline-scheme");
    await app.press("id:demo-palette-md-primary");
    await app.waitFor("text:Selected: md-primary");
  });

  test("elevation levels: selecting a level updates the readout", async () => {
    const app = await openEntry("elevation-levels");
    await app.press("id:demo-elevation-level-4");
    await app.waitFor("text:Selected: level 4");
  });

  test("icons: pressing an icon names it", async () => {
    const app = await openEntry("icons");
    await app.press("id:demo-icon-check");
    await app.waitFor("text:Selected icon: check");
  });

  test("motion overview: the scheme comparison runs both springs", async () => {
    const app = await openEntry("motion-overview");
    await app.press("id:demo-motion-scheme");
    await app.waitFor("text:Scheme runs: 1");
  });

  test("motion easing: the emphasized track runs a timing", async () => {
    const app = await openEntry("motion-easing");
    await app.press("id:demo-easing-emphasized");
    await app.waitFor("text:Emphasized runs: 1");
  });

  test("motion transitions: the fade through settles on the last requested page", async () => {
    const app = await openEntry("motion-transitions");
    // Two quick presses in one cycle: library → settings → search. The
    // second request must win even while the first exit is still running.
    const first = app.press("id:demo-fade-through-trigger");
    const second = app.press("id:demo-fade-through-trigger");
    await Promise.all([first, second]);

    await app.waitFor("text:Showing: search · Requested: search");
    // One pane, showing the last requested page — no stuck exit/doubled swap.
    expect(app.count("id:demo-fade-through-pane")).toBe(1);
    expect(app.shows("id:demo-fade-through-pane")).toBe(true);
  });

  test("corner radius scale: pressing a corner previews its token", async () => {
    const app = await openEntry("corner-radius-scale");
    await app.press("id:demo-corner-4");
    await app.waitFor("text:Corner radius 20 pt (lg inc)");
  });

  test("shape library: pressing a shape names it", async () => {
    const app = await openEntry("shape-library");
    // The complete library: all 35 vendored androidx shapes. The first seven
    // indices stay the official loading-indicator cycle; ids 0-27 kept their
    // old mapping, and the seven formerly smoothing-blocked shapes are 28-34.
    for (let index = 0; index < 35; index++) {
      expect(app.shows(`id:demo-shape-library-${index}`)).toBe(true);
    }
    expect(app.shows("id:demo-shape-library-35")).toBe(false);
    await app.press("id:demo-shape-library-0");
    await app.waitFor("text:Selected: Soft burst");
    // A late-index library shape (index 27 = Heart) names correctly too.
    await app.press("id:demo-shape-library-27");
    await app.waitFor("text:Selected: Heart");
    // Formerly blocked smoothing shapes now render at the appended ids.
    await app.press("id:demo-shape-library-28");
    await app.waitFor("text:Selected: Slanted");
    await app.press("id:demo-shape-library-34");
    await app.waitFor("text:Selected: Soft boom");
  });

  test("shape morph: changing the target redraws the morph", async () => {
    const app = await openEntry("shape-morph");
    await app.press("id:demo-morph-target-4");
    await app.waitFor("text:Morphing Soft burst → Sunny");
  });

  test("emphasized type: the toggle compares with the baseline scale", async () => {
    const app = await openEntry("emphasized-type");
    await app.press("id:demo-emphasized-toggle");
    await app.waitFor("text:Showing baseline");
  });
});
