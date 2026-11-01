/**
 * Targeted validation for the responsive navigation suite: the pure
 * breakpoint resolver, the real chrome chosen at 390 / 700 / 900, presses
 * through each presentation, the explicit layout override, real selection
 * colors, and a live viewport resize that swaps the presentation.
 *
 * The suite composes the existing NavigationBar / NavigationRail /
 * NavigationDrawer, so the selection-color pins are those components'
 * own hub rows: bar/rail active label = secondary, drawer active label =
 * on-secondary-container (baseline data (src/foundation/tokens/color.json) values).
 */

import { expect, open, test } from "nsh/test";

import { navigationSuitePresentation } from "../../../src/components/navigation-suite/index";

const LIGHT = {
  secondary: "#625b71ff",
  onSecondaryContainer: "#1d192bff",
  onSurfaceVariant: "#49454fff",
};

test("resolver: the hub breakpoints select bar / rail / drawer", () => {
  expect(navigationSuitePresentation(390)).toBe("bar");
  expect(navigationSuitePresentation(599)).toBe("bar");
  expect(navigationSuitePresentation(600)).toBe("rail");
  expect(navigationSuitePresentation(839)).toBe("rail");
  expect(navigationSuitePresentation(840)).toBe("drawer");
  expect(navigationSuitePresentation(900)).toBe("drawer");
  // Explicit layouts override the width.
  expect(navigationSuitePresentation(900, "bar")).toBe("bar");
  expect(navigationSuitePresentation(390, "rail")).toBe("rail");
  expect(navigationSuitePresentation(390, "drawer")).toBe("drawer");
});

test("compact (390): the bottom bar is the only chrome and presses select", async () => {
  const app = await open("../../../playground/fixtures/navigation-suite.tsx", {
    width: 390,
    height: 800,
  });
  expect(app.texts()).toContain("Presentation: bar");
  expect(app.shows("id:demo-nav-suite-bar")).toBe(true);
  expect(app.shows("id:demo-nav-suite-rail")).toBe(false);
  expect(app.shows("id:demo-nav-suite-drawer")).toBe(false);

  // Positive control: the bar item is real and its press updates selection.
  await app.press("id:demo-nav-suite-bar-search");
  await app.waitFor("text:Selected: Search");
  expect(app.spanStyle("id:demo-nav-suite-bar-search >> text:Search").color).toBe(LIGHT.secondary);
  expect(app.spanStyle("id:demo-nav-suite-bar-home >> text:Home").color).toBe(
    LIGHT.onSurfaceVariant,
  );

  // The content echo's own destination row selects through the same state.
  await app.press("id:demo-nav-suite-saved");
  await app.waitFor("text:Selected: Saved");
  expect(app.spanStyle("id:demo-nav-suite-bar-saved >> text:Saved").color).toBe(LIGHT.secondary);
});

test("medium (700): the rail is the only chrome and presses select", async () => {
  const app = await open("../../../playground/fixtures/navigation-suite.tsx", {
    width: 700,
    height: 800,
  });
  expect(app.texts()).toContain("Presentation: rail");
  expect(app.shows("id:demo-nav-suite-rail")).toBe(true);
  expect(app.shows("id:demo-nav-suite-bar")).toBe(false);
  expect(app.shows("id:demo-nav-suite-drawer")).toBe(false);

  await app.press("id:demo-nav-suite-rail-settings");
  await app.waitFor("text:Selected: Settings");
  expect(app.spanStyle("id:demo-nav-suite-rail-settings >> text:Settings").color).toBe(
    LIGHT.secondary,
  );
  expect(app.spanStyle("id:demo-nav-suite-rail-home >> text:Home").color).toBe(
    LIGHT.onSurfaceVariant,
  );
});

test("expanded (900): the permanent drawer is the only chrome and presses select", async () => {
  const app = await open("../../../playground/fixtures/navigation-suite.tsx", {
    width: 900,
    height: 900,
  });
  expect(app.texts()).toContain("Presentation: drawer");
  expect(app.shows("id:demo-nav-suite-drawer")).toBe(true);
  expect(app.shows("id:demo-nav-suite-bar")).toBe(false);
  expect(app.shows("id:demo-nav-suite-rail")).toBe(false);

  await app.press("id:demo-nav-suite-drawer-item-saved");
  await app.waitFor("text:Selected: Saved");
  expect(
    app.spanStyle("id:demo-nav-suite-drawer-item-saved >> text:Saved").color,
  ).toBe(LIGHT.onSecondaryContainer);
  expect(app.spanStyle("id:demo-nav-suite-drawer-item-home >> text:Home").color).toBe(
    LIGHT.onSurfaceVariant,
  );
});

test("explicit layout override pins the bar even at an expanded width", async () => {
  const app = await open("../../../playground/fixtures/navigation-suite.tsx", {
    width: 900,
    height: 900,
  });
  expect(app.shows("id:demo-nav-suite-drawer")).toBe(true);

  await app.press("id:demo-nav-suite-pin");
  await app.waitFor("text:Presentation: bar (pinned)");
  expect(app.shows("id:demo-nav-suite-bar")).toBe(true);
  expect(app.shows("id:demo-nav-suite-drawer")).toBe(false);
  await app.press("id:demo-nav-suite-bar-home");
  await app.waitFor("text:Selected: Home");

  await app.press("id:demo-nav-suite-pin");
  await app.waitFor("text:Presentation: drawer");
  expect(app.shows("id:demo-nav-suite-drawer")).toBe(true);
  expect(app.shows("id:demo-nav-suite-bar")).toBe(false);
});

test("a real viewport resize swaps the presentation through all three breakpoints", async () => {
  const app = await open("../../../playground/fixtures/navigation-suite.tsx", {
    width: 390,
    height: 800,
  });
  expect(app.texts()).toContain("Presentation: bar");

  await app.setViewport(700, 800);
  await app.waitUntil(() => app.texts().includes("Presentation: rail"));
  expect(app.shows("id:demo-nav-suite-rail")).toBe(true);
  expect(app.shows("id:demo-nav-suite-bar")).toBe(false);

  await app.setViewport(900, 900);
  await app.waitUntil(() => app.texts().includes("Presentation: drawer"));
  expect(app.shows("id:demo-nav-suite-drawer")).toBe(true);
  expect(app.shows("id:demo-nav-suite-rail")).toBe(false);

  await app.setViewport(390, 800);
  await app.waitUntil(() => app.texts().includes("Presentation: bar"));
  expect(app.shows("id:demo-nav-suite-bar")).toBe(true);
  expect(app.shows("id:demo-nav-suite-drawer")).toBe(false);
});

test("token boundary: the suite owns no set and consumes the registered navBar override", async () => {
  // NavigationSuite is a composition, not a token set: its override surface
  // is the official NavigationBar/Rail/Drawer sets. The fixture mounts two
  // bar-forced suites, the second inside an app.Provider that registers
  // comp.navBar and moves the active/inactive label colors. The REAL bar
  // label spans must follow, proving the suite renders the registered set.
  const app = await open("../../../playground/fixtures/navigation-suite-override.tsx", {
    width: 390,
    height: 800,
  });
  expect(app.spanStyle("id:nso-default >> text:Home").color).toBe(LIGHT.secondary);
  expect(app.spanStyle("id:nso-default >> text:Search").color).toBe(LIGHT.onSurfaceVariant);
  expect(app.spanStyle("id:nso-override >> text:Home").color).toBe("#00aa00ff");
  expect(app.spanStyle("id:nso-override >> text:Search").color).toBe("#0000aaff");
});
