/**
 * Targeted validation for the token-stack Tabs rebuild, now on the hub's TWO
 * sets — `md.comp.primaryNavigationTab.*` (48 rows) and
 * `md.comp.secondaryNavigationTab.*` (34 of the hub's 35 rows; the
 * `container.shadow-color` row is ruled out library-wide): the real label
 * spans (colors + title-small — BOTH variants, correcting the legacy secondary
 * label-large), the spec-forced secondary active color (on-surface, not the
 * legacy primary), the per-state label/icon rows, the state-layer opacities,
 * the focus-indicator rows, selection behavior with an ENABLED positive
 * control before any disabled assertion (false-pass guard), the resolver
 * probes for the View/Canvas colors (indicator, divider, container, icons —
 * spanStyle cannot read those), light/dark re-resolution, the swapped pressed
 * pair, the disabled projection, the component-token definitions
 * (./tokens.ts) and the JSON measurement pins. Theme values asserted here come
 * from src/foundation/tokens/color.json — the test fails if either the data
 * pipeline or the baseline color data drifts.
 */

import { expect, open, test } from "nsh/test";

import { componentTokenTree } from "../../../src/foundation/component-tokens";
import {
  PRIMARY_NAVIGATION_TAB_TOKENS,
  SECONDARY_NAVIGATION_TAB_TOKENS,
  TABS_TOKEN_NAMES,
  type PrimaryNavigationTabTokenContract,
  type SecondaryNavigationTabTokenContract,
} from "../../../src/components/tabs/tokens";
import {
  primaryIndicatorLength,
  tabRowHeight,
  tabsFocusIndicator,
  type TabsTokenTrees,
} from "../../../src/components/tabs/index";
import { typeStyle } from "../../../src/foundation/theme";
import tabData from "../../../src/components/tabs/tokens.json";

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
  // The primary hover layer (primary) at the sys hover opacity 0.08.
  hoverPrimary08: "#6750a414",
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

/** Token trees with NO scope: enough for literal leaves and the sys defaults
 * (the themed rows are probed through the mounted fixture instead). */
function bareTrees(): TabsTokenTrees {
  return {
    primary: componentTokenTree(
      PRIMARY_NAVIGATION_TAB_TOKENS,
      null,
      TABS_TOKEN_NAMES.primary,
    ) as TabsTokenTrees["primary"],
    secondary: componentTokenTree(
      SECONDARY_NAVIGATION_TAB_TOKENS,
      null,
      TABS_TOKEN_NAMES.secondary,
    ) as TabsTokenTrees["secondary"],
  };
}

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
  // with-label-text.active.label-text.color = md.sys.color.primary
  const active = app.spanStyle("id:tb >> text:Home");
  expect(active.color).toBe(LIGHT.primary);
  // with-label-text.inactive.label-text.color = on-surface-variant
  const inactive = app.spanStyle("id:tb >> text:Favorites").color;
  expect(inactive).toBe(LIGHT.onSurfaceVariant);
  // the derived label-text.type aggregate = title-small (14/20, w500) on the
  // REAL spans — the five columns over md.sys.typescale.titleSmall.
  const title = typeStyle("titleSmall");
  expect(active.fontSize).toBe(title.fontSize);
  expect(active.fontSize).toBe(14);
  expect(active.fontWeight).toBe(title.fontWeight);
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
  // comp.secondaryNavigationTab.active.label-text.color = on-surface — the
  // legacy build rendered primary here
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
  // active-indicator.color = primary (both sets); divider.color =
  // outline-variant (the hub's standalone-divider redirect)
  expect(at("probe-p-indicator")).toBe(LIGHT.primary);
  expect(at("probe-divider")).toBe(LIGHT.outlineVariant);
  // with-icon: active primary / inactive on-surface-variant
  expect(at("probe-p-active-icon")).toBe(LIGHT.primary);
  expect(at("probe-p-inactive-icon")).toBe(LIGHT.onSurfaceVariant);
  // state layers: active hover primary / inactive hover on-surface
  expect(at("probe-p-state-layer-active")).toBe(LIGHT.primary);
  expect(at("probe-p-state-layer-inactive")).toBe(LIGHT.onSurface);
  // …and their OPACITY tokens (sys hover 0.08 / pressed 0.10, encoded through
  // withAlpha — the same composite the blends and the ripple use).
  expect(at("probe-p-hover-opacity")).toBe(LIGHT.hoverPrimary08);
  expect(at("probe-p-pressed-opacity")).toBe(LIGHT.ripplePrimary);
  // the swapped pressed pair: pressed = PRIMARY in BOTH states
  expect(at("probe-p-pressed-layer")).toBe(LIGHT.primary);
  expect(at("probe-p-ripple-active")).toBe(LIGHT.ripplePrimary);
  expect(at("probe-p-ripple-inactive")).toBe(LIGHT.ripplePrimary);
  // hover/focus flat blends over the #fef7ff surface (8-digit, opaque)
  expect(at("probe-p-hover-background-active")).toBe(LIGHT.hoverActive);
  expect(at("probe-p-hover-background-inactive")).toBe(LIGHT.hoverInactive);
  expect(at("probe-p-focus-background-active")).toBe(LIGHT.focusActive);
  // the secondary set: on-surface active content, ONE on-surface layer set
  // covering both selection states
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
  // <inactive>.<hover|focus|pressed>.label-text.color = on-surface (androidx
  // Inactive{Hover,Focus,Pressed}LabelTextColor agrees on all three)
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
  // no hub rows exist — the projection applies the md.sys disabled content
  // opacity to the state's REST content colors (nav-bar disabled precedent)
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

test("data pins: the JSON keeps only non-token measurements and the disabled projection", () => {
  const m = tabData.measurement as unknown as Record<string, number>;
  expect(m.activeIndicatorInset).toBe(2);
  expect(m.activeIndicatorMinLength).toBe(24);
  expect(m.horizontalTextPadding).toBe(16);
  expect(m.stackedIconLabelSpace).toBe(4);
  expect(m.inlineIconLabelSpace).toBe(8);
  expect(m.scrollableMinTabWidth).toBe(90);
  expect(m.scrollableEdgePadding).toBe(52);
  expect(m.badgeInlineGap).toBe(4);
  expect(m.badgeStackedOverlap).toBe(6);
  expect(m.minTouchTarget).toBe(48);
  // The hub TOKEN rows (container color/shape/height/elevation, divider
  // color/height, indicator color/height/shape, icon size, label-text
  // columns) moved to ./tokens.ts — no duplicate numeric/color values here.
  const raw = tabData as unknown as Record<string, unknown>;
  expect("tab" in raw).toBe(false);
  expect("height" in (tabData.container as unknown as Record<string, unknown>)).toBe(false);
  expect("height" in (tabData.divider as unknown as Record<string, unknown>)).toBe(false);
  expect("height" in (tabData.indicator as unknown as Record<string, unknown>)).toBe(false);
  // The disabled projection: no hub/androidx row exists, so its opacity is
  // recorded behavior data, not a component-token row.
  expect((tabData.disabled as unknown as { contentOpacity: number }).contentOpacity).toBe(0.38);
  // Provenance pins.
  expect(tabData.source.hub).toContain("components/tabs/specs.md");
});

test("token definitions: the hub's 48 + 34 rows are the override keys", () => {
  // The definitions are pure data — walkable without a mounted app (the
  // component-tokens.test.tsx pattern). Values are probed in the fixture.
  const walk = (
    defaults: Record<string, unknown>,
    prefix: string[],
    leafKinds: Record<string, string>,
  ): string[] => {
    const paths: string[] = [];
    const kind = (value: unknown): string =>
      typeof value === "function"
        ? "reference"
        : value !== null && typeof value === "object" && "derive" in value
          ? "derive"
          : "literal";
    const rec = (group: Record<string, unknown>, at: string[]) => {
      for (const key of Object.keys(group)) {
        const value = group[key];
        if (value !== null && typeof value === "object" && !("derive" in value)) {
          rec(value as Record<string, unknown>, [...at, key]);
        } else {
          const path = at.concat(key).join(".");
          paths.push(path);
          leafKinds[path] = kind(value);
        }
      }
    };
    rec(defaults, prefix);
    return paths;
  };
  const kinds: Record<string, string> = {};
  const primary = walk(
    PRIMARY_NAVIGATION_TAB_TOKENS as unknown as Record<string, unknown>,
    ["comp", TABS_TOKEN_NAMES.primary],
    kinds,
  );
  const secondary = walk(
    SECONDARY_NAVIGATION_TAB_TOKENS as unknown as Record<string, unknown>,
    ["comp", TABS_TOKEN_NAMES.secondary],
    kinds,
  );
  const p = (path: string) => `comp.${TABS_TOKEN_NAMES.primary}.${path}`;
  const s = (path: string) => `comp.${TABS_TOKEN_NAMES.secondary}.${path}`;

  // The hub's 48-row primary set, complete.
  expect(primary.length).toBe(48);
  // The secondary set transcribes 34 of 35 rows — `container.shadow-color` is
  // ruled out library-wide (the md.sys shadow role is not modelled).
  expect(secondary.length).toBe(34);
  expect(secondary).not.toContain(s("container.shadowColor"));

  // Primary container / icon / divider / indicator / typography rows.
  for (const path of [
    p("container.color"),
    p("container.shape"),
    p("container.height"),
    p("container.elevation"),
    p("withIconAndLabelText.container.height"),
    p("withIcon.icon.size"),
    p("divider.color"),
    p("divider.height"),
    p("activeIndicator.color"),
    p("activeIndicator.height"),
    p("activeIndicator.shape"),
    p("focus.indicator.color"),
    p("focus.indicator.thickness"),
    p("focus.indicator.outline.offset"),
  ]) {
    expect(primary).toContain(path);
  }
  // The five label-text columns AND the derived aggregate.
  for (const field of ["font", "size", "lineHeight", "tracking", "weight", "type"]) {
    expect(primary).toContain(p(`withLabelText.labelText.${field}`));
    expect(secondary).toContain(s(`labelText.${field}`));
  }
  // The per-state rows keep their own leaves (each independently overridable).
  for (const state of ["active", "inactive"]) {
    for (const path of [
      `withLabelText.${state}.labelText.color`,
      `withIcon.${state}.icon.color`,
    ]) {
      expect(primary).toContain(p(path));
    }
    for (const kind of ["hover", "focus", "pressed"]) {
      expect(primary).toContain(p(`withLabelText.${state}.${kind}.labelText.color`));
      expect(primary).toContain(p(`withIcon.${state}.${kind}.icon.color`));
      expect(primary).toContain(p(`${state}.${kind}.stateLayer.color`));
      expect(primary).toContain(p(`${state}.${kind}.stateLayer.opacity`));
    }
  }
  // The secondary set: no with-label-text/with-icon prefix on the selection
  // rows, one interaction set for both selection states, no indicator shape.
  for (const path of [
    s("active.labelText.color"),
    s("inactive.labelText.color"),
    s("withIcon.icon.size"),
    s("withIcon.active.icon.color"),
    s("withIcon.inactive.icon.color"),
    s("divider.color"),
    s("divider.height"),
    s("activeIndicator.color"),
    s("activeIndicator.height"),
    s("focus.indicator.color"),
    s("focus.indicator.thickness"),
    s("focus.indicator.outline.offset"),
  ]) {
    expect(secondary).toContain(path);
  }
  for (const state of ["hover", "focus", "pressed"]) {
    expect(secondary).toContain(s(`${state}.labelText.color`));
    expect(secondary).toContain(s(`${state}.stateLayer.color`));
    expect(secondary).toContain(s(`${state}.stateLayer.opacity`));
    expect(secondary).toContain(s(`withIcon.${state}.icon.color`));
  }
  expect(secondary).not.toContain(s("activeIndicator.shape"));

  // Leaf kinds: lengths are literals, sys rows are references, the type
  // aggregate is a derivation.
  expect(kinds[p("container.height")]).toBe("literal");
  expect(kinds[p("withIconAndLabelText.container.height")]).toBe("literal");
  expect(kinds[p("container.shape")]).toBe("reference");
  expect(kinds[p("container.elevation")]).toBe("reference");
  expect(kinds[p("activeIndicator.shape")]).toBe("literal");
  expect(kinds[p("withLabelText.labelText.type")]).toBe("derive");
  expect(kinds[p("withLabelText.labelText.size")]).toBe("reference");
  expect(kinds[p("active.hover.stateLayer.opacity")]).toBe("reference");
  expect(kinds[p("focus.indicator.thickness")]).toBe("reference");
  expect(kinds[p("divider.color")]).toBe("reference");
  expect(kinds[s("labelText.type")]).toBe("derive");
  expect(kinds[s("activeIndicator.height")]).toBe("literal");

  // Values (literals only — role references resolve inside a mounted app).
  const def = PRIMARY_NAVIGATION_TAB_TOKENS as unknown as Record<string, any>;
  const sec = SECONDARY_NAVIGATION_TAB_TOKENS as unknown as Record<string, any>;
  expect(def.container.height).toBe(48);
  expect(def.withIconAndLabelText.container.height).toBe(64);
  expect(def.withIcon.icon.size).toBe(24);
  expect(def.divider.height).toBe(1);
  expect(def.activeIndicator.height).toBe(3);
  expect(def.activeIndicator.shape).toBe(3);
  expect(sec.container.height).toBe(48);
  expect(sec.withIcon.icon.size).toBe(24);
  expect(sec.divider.height).toBe(1);
  expect(sec.activeIndicator.height).toBe(2);
  // The legacy flat rows (the old comp.tabs.* shape) are gone.
  for (const legacy of [
    p("primary"),
    p("secondary"),
    p("disabled"),
    p("indicator"),
    p("stateLayer"),
    p("interactedInactiveLabel"),
    p("pressedLayer"),
  ]) {
    expect(primary).not.toContain(legacy);
  }
});

test("helpers: the row height and indicator length follow the hub rules", () => {
  const trees = bareTrees();
  const stacked = [{ id: "a", label: "A", icon: "home" as const }];
  const leading = [{ id: "a", label: "A", icon: "home" as const, iconPosition: "leading" as const }];
  const plain = [{ id: "a", label: "A" }];
  // primary: 64dp with a stacked icon+label tab, 48dp otherwise
  expect(tabRowHeight("primary", stacked, trees)).toBe(64);
  expect(tabRowHeight("primary", plain, trees)).toBe(48);
  expect(tabRowHeight("primary", leading, trees)).toBe(48);
  // secondary stays 48 (its set defines no icon-and-label height row)
  expect(tabRowHeight("secondary", stacked, trees)).toBe(48);
  expect(tabRowHeight("secondary", plain, trees)).toBe(48);
  // primary indicator: tab width minus the 2dp inset per side, min 24
  expect(primaryIndicatorLength(90)).toBe(86);
  expect(primaryIndicatorLength(30)).toBe(26);
  expect(primaryIndicatorLength(24)).toBe(24);
  expect(primaryIndicatorLength(20)).toBe(24);
  // the title-small row the token columns reference (both variants share it)
  const t = typeStyle("titleSmall");
  expect(t.fontSize).toBe(14);
  expect(t.lineHeight).toBe(20);
  expect(t.fontWeight).toBe(500);
});

test("focus indicator: the sys thickness/offset rows are null, so no ring is invented", () => {
  const trees = bareTrees();
  // Both sets resolve the same three rows; the pinned snapshots publish no
  // numeric thickness/offset, so the native outline channel stays empty.
  expect(trees.primary.focus.indicator.thickness()).toBeNull();
  expect(trees.primary.focus.indicator.outline.offset()).toBeNull();
  expect(trees.secondary.focus.indicator.thickness()).toBeNull();
  expect(trees.secondary.focus.indicator.outline.offset()).toBeNull();
  expect(tabsFocusIndicator("primary", trees)).toEqual({});
  expect(tabsFocusIndicator("secondary", trees)).toEqual({});
  // The color row is still transcribed: a role REFERENCE, not a literal
  // (colours only resolve inside a mounted app).
  expect(typeof (PRIMARY_NAVIGATION_TAB_TOKENS as unknown as Record<string, any>).focus
    .indicator.color).toBe("function");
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
