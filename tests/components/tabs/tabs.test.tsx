/**
 * Targeted validation for the token-stack Tabs rebuild (the
 * md.comp.primary-navigation-tab + md.comp.secondary-navigation-tab
 * sets): the real label spans (colors + title-small — BOTH variants,
 * correcting the legacy secondary label-large), the spec-forced
 * secondary active color (on-surface, not the legacy primary), selection
 * behavior with an ENABLED positive control before any disabled
 * assertion (false-pass guard), the resolver probes for the View/Canvas
 * colors (indicator, divider, container, icons — spanStyle cannot read
 * those), light/dark re-resolution, the swapped pressed pair, the
 * disabled projection, the component-token definition (./tokens.ts)
 * and the JSON geometry pins. Theme values asserted here come from
 * src/foundation/tokens/color.json — the test fails if either the data pipeline or the baseline color data
 * drifts.
 */

import { expect, open, test } from "nsh/test";

import { TABS_TOKENS } from "../../../src/components/tabs/tokens";
import { typeStyle } from "../../../src/foundation/theme";
import tabData from "../../../src/components/tabs/tokens.json";
import { primaryIndicatorLength, tabRowHeight } from "../../../src/components/tabs/index";

/** baseline data (src/foundation/tokens/color.json) values the assertions below pin to (spanStyle reports
 * `#rrggbbaa`; the baseline data stores 6-digit hex the engine normalizes). */
const LIGHT = {
  primary: "#6750a4ff",
  onSurface: "#1d1b20ff",
  onSurfaceVariant: "#49454fff",
  outlineVariant: "#cac4d0ff",
  // Flat hover/focus blends of the layer colors over the #fef7ff surface.
  hoverActive: "#f2eaf8ff",
  hoverInactive: "#ece5edff",
  focusActive: "#efe6f6ff",
  // The pressed layer (primary, BOTH states for primary tabs) @0.10.
  ripplePrimary: "#6750a41a",
  // The secondary set's on-surface layer @0.10.
  rippleOnSurface: "#1d1b201a",
};
const DARK = {
  primary: "#d0bcffff",
  onSurface: "#e6e0e9ff",
  onSurfaceVariant: "#cac4d0ff",
  hoverActive: "#23202aff",
  hoverInactive: "#252229ff",
  ripplePrimary: "#d0bcff1a",
};

test("selection: an ENABLED tab reports through onPress before any disabled test (false-pass guard)", async () => {
  const app = await open("../../../playground/fixtures/tabs.tsx");
  expect(app.texts()).toContain("icon: home");
  await app.press("id:tb-favorites");
  expect(app.texts()).toContain("icon: favorites");
  await app.press("id:tb-home");
  expect(app.texts()).toContain("icon: home");
});

test("labels: the real spans carry the primary-set colors at the title-small typescale", async () => {
  const app = await open("../../../playground/fixtures/tabs.tsx");
  // active label-text.color = md.sys.color.primary — #6750a4 light
  const active = app.spanStyle("id:tb >> text:Home");
  expect(active.color).toBe(LIGHT.primary);
  // inactive = on-surface-variant — #49454f light
  const inactive = app.spanStyle("id:tb >> text:Favorites").color;
  expect(inactive).toBe(LIGHT.onSurfaceVariant);
  // md.comp.primary-navigation-tab.with-label-text.label-text.type =
  // title-small (14/20, w500) on the REAL spans
  expect(active.fontSize).toBe(14);
  expect(active.fontWeight).toBe(500);
});

test("selection swaps the real label colors with the selection", async () => {
  const app = await open("../../../playground/fixtures/tabs.tsx");
  await app.press("id:tb-profile");
  expect(app.spanStyle("id:tb >> text:Profile").color).toBe(LIGHT.primary);
  expect(app.spanStyle("id:tb >> text:Home").color).toBe(LIGHT.onSurfaceVariant);
});

test("secondary labels: on-surface active / on-surface-variant inactive (the spec-forced change)", async () => {
  const app = await open("../../../playground/fixtures/tabs.tsx");
  // md.comp.secondary-navigation-tab.active.label-text.color =
  // md.sys.color.on-surface — the legacy build rendered primary here
  expect(app.spanStyle("id:ts >> text:Overview").color).toBe(LIGHT.onSurface);
  expect(app.spanStyle("id:ts >> text:Specs").color).toBe(LIGHT.onSurfaceVariant);
  // both variants share the title-small row (the legacy secondary
  // label-large is superseded — identical metrics today, semantic change)
  expect(app.spanStyle("id:ts >> text:Overview").fontSize).toBe(14);
  expect(app.spanStyle("id:ts >> text:Overview").fontWeight).toBe(500);
  // selection moves with the press
  await app.press("id:ts-specs");
  expect(app.spanStyle("id:ts >> text:Specs").color).toBe(LIGHT.onSurface);
  expect(app.spanStyle("id:ts >> text:Overview").color).toBe(LIGHT.onSurfaceVariant);
});

test("resolver probes: the enabled rows resolve through the theme (light)", async () => {
  const app = await open("../../../playground/fixtures/tabs.tsx");
  const at = (id: string) => app.spanStyle(`id:${id} >> text:${id}`).color;
  // indicator = primary (both sets); divider = outline-variant (the hub's
  // standalone-divider redirect — see the JSON's divider.ruling)
  expect(at("probe-p-indicator")).toBe(LIGHT.primary);
  expect(at("probe-divider")).toBe(LIGHT.outlineVariant);
  // icons: active primary / inactive on-surface-variant
  expect(at("probe-p-active-icon")).toBe(LIGHT.primary);
  expect(at("probe-p-inactive-icon")).toBe(LIGHT.onSurfaceVariant);
  // state layers: active primary / inactive on-surface
  expect(at("probe-p-state-layer-active")).toBe(LIGHT.primary);
  expect(at("probe-p-state-layer-inactive")).toBe(LIGHT.onSurface);
  // the swapped pressed pair: pressed = PRIMARY in BOTH states
  expect(at("probe-p-pressed-layer")).toBe(LIGHT.primary);
  expect(at("probe-p-ripple-active")).toBe(LIGHT.ripplePrimary);
  expect(at("probe-p-ripple-inactive")).toBe(LIGHT.ripplePrimary);
  // hover/focus flat blends over the #fef7ff surface (8-digit, opaque)
  expect(at("probe-p-hover-background-active")).toBe(LIGHT.hoverActive);
  expect(at("probe-p-hover-background-inactive")).toBe(LIGHT.hoverInactive);
  expect(at("probe-p-focus-background-active")).toBe(LIGHT.focusActive);
  // the secondary set: ONE on-surface layer set for both states
  expect(at("probe-sec-active-label")).toBe(LIGHT.onSurface);
  expect(at("probe-sec-active-icon")).toBe(LIGHT.onSurface);
  expect(at("probe-sec-state-layer")).toBe(LIGHT.onSurface);
  expect(at("probe-sec-pressed-layer")).toBe(LIGHT.onSurface);
  expect(at("probe-sec-ripple")).toBe(LIGHT.rippleOnSurface);
  expect(at("probe-sec-hover-background")).toBe(LIGHT.hoverInactive);
});

test("interaction rows: the inactive tab darkens under any interaction, the active stays primary", async () => {
  const app = await open("../../../playground/fixtures/tabs.tsx");
  const at = (id: string) => app.spanStyle(`id:${id} >> text:${id}`).color;
  // with-label-text.inactive.(hover|focus|pressed).label-text.color =
  // on-surface (androidx agrees on all three)
  expect(at("probe-p-inactive-hover-label")).toBe(LIGHT.onSurface);
  expect(at("probe-p-inactive-focus-label")).toBe(LIGHT.onSurface);
  expect(at("probe-p-inactive-pressed-label")).toBe(LIGHT.onSurface);
  // the active rows keep primary in every state
  expect(at("probe-p-active-pressed-label")).toBe(LIGHT.primary);
  // the inactive hover LAYER is on-surface too (blend pins it)
  expect(at("probe-p-inactive-hover-background")).toBe(LIGHT.hoverInactive);
});

test("appearance: the probes re-resolve under the dark scheme", async () => {
  const app = await open("../../../playground/fixtures/tabs.tsx");
  await app.setColorScheme("dark");
  const at = (id: string) => app.spanStyle(`id:${id} >> text:${id}`).color;
  expect(at("probe-p-indicator")).toBe(DARK.primary);
  expect(at("probe-p-active-icon")).toBe(DARK.primary);
  expect(at("probe-p-inactive-icon")).toBe(DARK.onSurfaceVariant);
  expect(at("probe-p-ripple-active")).toBe(DARK.ripplePrimary);
  expect(at("probe-p-hover-background-active")).toBe(DARK.hoverActive);
  expect(at("probe-p-hover-background-inactive")).toBe(DARK.hoverInactive);
  // the real labels follow too
  expect(app.spanStyle("id:tb >> text:Home").color).toBe(DARK.primary);
  expect(app.spanStyle("id:ts >> text:Overview").color).toBe(DARK.onSurface);
});

test("disabled: the positive control reports first, the disabled tab rejects presses", async () => {
  const app = await open("../../../playground/fixtures/tabs.tsx");
  // positive control: an enabled tab of the SAME row reports
  await app.press("id:tg-enabled-tab");
  expect(app.texts()).toContain("gate: enabled-tab");
  // the disabled tab is inert
  expect(app.enabled("id:tg-locked")).toBe(false);
  await expect(() => app.press("id:tg-locked")).rejects.toThrow();
  expect(app.texts()).toContain("gate: enabled-tab");
});

test("disabled: the projection dims content to 0.38, the indicator stays undimmed", async () => {
  const app = await open("../../../playground/fixtures/tabs.tsx");
  const at = (id: string) => app.spanStyle(`id:${id} >> text:${id}`).color;
  // no hub rows exist — the projection applies md.sys 0.38 to the state's
  // REST content colors (nav-bar disabled precedent)
  expect(at("probe-disabled-label")).toBe("#49454f61");
  expect(at("probe-disabled-active-label")).toBe("#6750a461");
  expect(at("probe-disabled-sec-label")).toBe("#1d1b2061");
  // the indicator keeps its undimmed color on a selected disabled tab
  expect(at("probe-disabled-indicator")).toBe(LIGHT.primary);
});

test("scrollable: every tab renders and selection reports through the Scroll", async () => {
  const app = await open("../../../playground/fixtures/tabs.tsx");
  expect(app.texts()).toContain("Chocolate");
  expect(app.texts()).toContain("Pistachio");
  expect(app.texts()).toContain("scroll: chocolate");
  await app.press("id:tsc-vanilla");
  expect(app.texts()).toContain("scroll: vanilla");
});

test("leading composition and badge slots render and stay pressable", async () => {
  const app = await open("../../../playground/fixtures/tabs.tsx");
  // the LeadingIconTab rows press and report like stacked ones
  expect(app.texts()).toContain("leading: map");
  await app.press("id:tl-list");
  expect(app.texts()).toContain("leading: list");
  // the badges are caller elements: their counts are real spans
  expect(app.texts()).toContain("3");
  expect(app.texts()).toContain("2");
  await app.press("id:tb2-alerts");
  expect(app.texts()).toContain("badge: alerts");
});

test("data pins: the container/divider/indicator geometry is field-exact", () => {
  const container = tabData.container as unknown as {
    color?: string;
    height: number;
    heightWithIconAndLabel: number;
    elevation: string;
  };
  // The color column moved to the component tokens (./tokens.ts).
  expect(container.color).toBe(undefined);
  expect(container.height).toBe(48);
  expect(container.heightWithIconAndLabel).toBe(64);
  expect(container.elevation).toBe("level0");
  const divider = tabData.divider as unknown as { color?: string; height: number };
  expect(divider.color).toBe(undefined);
  expect(divider.height).toBe(1);
  const indicator = tabData.indicator as unknown as {
    primary: {
      color?: string;
      height: number;
      topCorner: number;
      inset: number;
      minLength: number;
    };
    secondary: { color?: string; height: number };
  };
  expect(indicator.primary.color).toBe(undefined);
  expect(indicator.primary.height).toBe(3);
  expect(indicator.primary.topCorner).toBe(3);
  expect(indicator.primary.inset).toBe(2);
  expect(indicator.primary.minLength).toBe(24);
  expect(indicator.secondary.color).toBe(undefined);
  expect(indicator.secondary.height).toBe(2);
});

test("data pins: the tab metrics and scrollable constants are field-exact", () => {
  const tab = tabData.tab as unknown as Record<string, number | string>;
  expect(tab.iconSize).toBe(24);
  expect(tab.typeRole).toBe("titleSmall");
  expect(tab.horizontalTextPadding).toBe(16);
  expect(tab.stackedIconLabelSpace).toBe(4);
  expect(tab.inlineIconLabelSpace).toBe(8);
  expect(tab.scrollableMinTabWidth).toBe(90);
  expect(tab.scrollableEdgePadding).toBe(52);
  expect(tab.badgeInlineGap).toBe(4);
  expect(tab.badgeStackedOverlap).toBe(6);
});

test("token definitions: the per-state color rows are component tokens whose paths are the override keys", () => {
  // The definition is pure data — walkable without a mounted app (the
  // component-tokens.test.tsx pattern). Values are probed in the fixture
  // (a role reference is only themed inside the app's own JSX).
  const paths: string[] = [];
  const leafKinds: Record<string, string> = {};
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
        leafKinds[path] = kind(value);
      }
    }
  };
  walk(TABS_TOKENS as Record<string, unknown>, ["comp", "tabs"]);
  // container/divider/indicator: the rows that used to be JSON color columns.
  expect(paths).toContain("comp.tabs.container");
  expect(paths).toContain("comp.tabs.divider");
  expect(paths).toContain("comp.tabs.indicator.primary");
  expect(paths).toContain("comp.tabs.indicator.secondary");
  expect(leafKinds["comp.tabs.container"]).toBe("reference");
  expect(leafKinds["comp.tabs.divider"]).toBe("reference");
  // The per-state groups stay explicit so each row is independently
  // overridable: 9 primary rows, 8 secondary rows, one disabled literal.
  expect(paths).toContain("comp.tabs.primary.activeLabel");
  expect(paths).toContain("comp.tabs.primary.pressedLayer");
  expect(paths).toContain("comp.tabs.secondary.interactedLabel");
  expect(paths).toContain("comp.tabs.secondary.pressedLayer");
  expect(paths).toContain("comp.tabs.disabled.contentOpacity");
  expect(leafKinds["comp.tabs.disabled.contentOpacity"]).toBe("literal");
  expect(paths.length).toBe(1 + 1 + 2 + 9 + 8 + 1);
  const def = TABS_TOKENS as unknown as {
    primary: Record<string, unknown>;
    secondary: Record<string, unknown>;
    disabled: { contentOpacity: number };
  };
  expect(Object.keys(def.primary)).toEqual([
    "activeLabel",
    "activeIcon",
    "inactiveLabel",
    "inactiveIcon",
    "interactedInactiveLabel",
    "interactedInactiveIcon",
    "stateLayerActive",
    "stateLayerInactive",
    "pressedLayer",
  ]);
  expect(Object.keys(def.secondary)).toEqual([
    "activeLabel",
    "activeIcon",
    "inactiveLabel",
    "inactiveIcon",
    "interactedLabel",
    "interactedIcon",
    "stateLayer",
    "pressedLayer",
  ]);
  // The disabled projection's opacity is a token literal (0.38), not a JSON
  // duplicate of sys.json's state rate.
  expect(def.disabled.contentOpacity).toBe(0.38);
  // The color rows are gone from the JSON.
  expect((tabData as unknown as { colors?: unknown }).colors).toBe(undefined);
  expect((tabData as unknown as { disabled?: unknown }).disabled).toBe(undefined);
});

test("helpers: the row height and indicator length follow the hub rules", () => {
  const stacked = [{ id: "a", label: "A", icon: "home" as const }];
  const leading = [{ id: "a", label: "A", icon: "home" as const, iconPosition: "leading" as const }];
  const plain = [{ id: "a", label: "A" }];
  // primary: 64dp with a stacked icon+label tab, 48dp otherwise
  expect(tabRowHeight("primary", stacked)).toBe(64);
  expect(tabRowHeight("primary", plain)).toBe(48);
  expect(tabRowHeight("primary", leading)).toBe(48);
  // secondary stays 48 (its set defines no icon-and-label height row)
  expect(tabRowHeight("secondary", stacked)).toBe(48);
  expect(tabRowHeight("secondary", plain)).toBe(48);
  // primary indicator: tab width minus the 2dp inset per side, min 24
  expect(primaryIndicatorLength(90)).toBe(86);
  expect(primaryIndicatorLength(30)).toBe(26);
  expect(primaryIndicatorLength(24)).toBe(24);
  expect(primaryIndicatorLength(20)).toBe(24);
  // the title-small row the JSON names (both variants share it)
  const t = typeStyle("titleSmall");
  expect(t.fontSize).toBe(14);
  expect(t.lineHeight).toBe(20);
  expect(t.fontWeight).toBe(500);
});

test("custom indicator: the slot replaces the default bar and follows the selection", async () => {
  // Driven through the catalog app (the fixtures sit outside this task's
  // file budget; playground/navigation.test.tsx is the pattern). Headless
  // engines lay out (onLayout fires — the inline fallback never mounts
  // here), so the DEFAULT rows show the sliding bar while the slot's
  // measured branch is what runs.
  const app = await open("../../../playground/App.tsx");
  await app.press("id:entry-tabs");
  await app.waitFor("id:detail-page");
  // A default row mounts its sliding bar…
  expect(app.shows("id:demo-tabs-primary-text-default-indicator")).toBe(true);
  // …the custom slot suppresses it and mounts the caller's MEASURED pill
  // (tabPositions populated — the pre-layout fallback branch stays off).
  expect(app.shows("id:demo-tabs-custom-default-indicator")).toBe(false);
  expect(app.shows("id:demo-tabs-custom-indicator")).toBe(true);
  expect(app.shows("id:demo-tabs-custom-indicator-fallback")).toBe(false);
  // The slot's state tracks the selection: pressing the custom row's tab
  // updates the demo caption through the same onChange contract.
  await app.press("id:demo-tabs-custom-favorites");
  await app.waitFor("text:Selected: Favorites");
  // The pill is still the caller's element after the selection moved.
  expect(app.shows("id:demo-tabs-custom-indicator")).toBe(true);
});
