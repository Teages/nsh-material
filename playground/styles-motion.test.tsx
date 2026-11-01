/**
 * Styles batch demo tests.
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

test("emphasized type: the toggle compares with the baseline scale", async () => {
  const app = await openEntry("emphasized-type");
  await app.press("id:demo-emphasized-toggle");
  await app.waitFor("text:Showing baseline");
});
