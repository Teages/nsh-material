/**
 * Targeted validation for the token-stack TopAppBar rebuild (R8a): the
 * leading-action positive control FIRST (false-pass guard), per-size
 * title/subtitle typography on the real bars (small title-large,
 * medium-flexible headline-medium + label-large, large-flexible
 * display-small + title-medium, small subtitle label-medium), the
 * caller-controlled collapse cycle (large bar springs to the small
 * phase's title-large and back, driven through the demo's AnimatedValue),
 * the center-aligned configuration, hub colors through the component's
 * own `topAppBarColors` resolver over the fixture's own
 * useCompTokens<TopAppBarTokenContract>("top-app-bar", TOP_APP_BAR_TOKENS) binding (light + dark), the
 * md.comp.top-app-bar.* token-shape pins (the color rows left the JSON), and
 * the top-app-bar.json data pins (heights, fonts, elevation, spacing,
 * thresholds, notExposed sets).
 *
 * EVIDENCE BOUNDARY + DEAD MECHANISM (coordinator ruling): headless color
 * probes bound to the resolver verify the RESOLVER and its reactivity,
 * not the real bar containers' rendered visuals — spanStyle reads TEXT
 * spans only and never populates span backgroundColor, so every probed
 * color is encoded as a probe Text COLOR and asserted via .color (zero
 * .backgroundColor reads here). The title/subtitle spans ARE real
 * component spans, so the typography assertions read the rendered
 * component; container pixels, the bar frames and the shadow/tint
 * interpolation remain pending the CDP runtime verification wave
 * (docs/tokens.md). Theme values asserted here come from /theme.json —
 * the test fails if either the data pipeline or theme.json drifts.
 */

import { expect, open, test } from "nsh/test";

import { tokenPath } from "../../foundation/material-theme";

import { componentTokenTree } from "../../foundation/component-tokens";
import { topAppBarColors } from "./index";
import { TOP_APP_BAR_TOKENS } from "./tokens";
import { typeStyle } from "../../foundation/theme";
import barData from "./tokens.json";

/** theme.json light/dark values the assertions below pin to (spanStyle
 * reports `#rrggbbaa`; theme.json stores 6-digit hex the engine
 * normalizes). */
const LIGHT = {
  surface: "#fef7ffff",
  surfaceContainer: "#f3edf7ff",
  onSurface: "#1d1b20ff",
  onSurfaceVariant: "#49454fff",
};
const DARK = {
  surfaceContainer: "#211f26ff",
  onSurface: "#e6e0e9ff",
  onSurfaceVariant: "#cac4d0ff",
};

test("positive control first: the leading action is enabled and reports presses", async () => {
  const app = await open("../../../playground/fixtures/top-app-bar.tsx");
  // The enabled control reports BEFORE any visual/state probing (the
  // checkbox inert-component false-pass precedent).
  expect(app.enabled("id:tab-back")).toBe(true);
  expect(app.texts()).toContain("Presses: 0");
  await app.press("id:tab-back");
  await app.waitFor("text:Presses: 1");
  // The demo-level menu control reports too.
  await app.press("id:tab-menu");
  await app.waitFor("text:Presses: 2");
});

test("sizes: per-size title typography renders on the real bars", async () => {
  const app = await open("../../../playground/fixtures/top-app-bar.tsx");
  // small → md.comp.app-bar.small: title-large (22/28).
  const small = app.spanStyle("text:Library");
  expect(small.fontSize).toBe(typeStyle("titleLarge").fontSize);
  expect(small.fontSize).toBe(22);
  expect(small.fontWeight).toBe(typeStyle("titleLarge").fontWeight);
  // medium → medium flexible: headline-medium (28/36).
  const medium = app.spanStyle("text:Collections");
  expect(medium.fontSize).toBe(typeStyle("headlineMedium").fontSize);
  expect(medium.fontSize).toBe(28);
  // large → large flexible: display-small (36/44) — the hub's replacement
  // for the deprecated baseline large (152dp headline-large legacy look).
  const large = app.spanStyle("text:Your trip");
  expect(large.fontSize).toBe(typeStyle("displaySmall").fontSize);
  expect(large.fontSize).toBe(36);
  expect(large.fontWeight).toBe(typeStyle("displaySmall").fontWeight);
});

test("subtitles: per-size subtitle typography and the on-surface-variant color", async () => {
  const app = await open("../../../playground/fixtures/top-app-bar.tsx");
  // small subtitle: label-medium (12/16).
  const small = app.spanStyle("text:3 unread");
  expect(small.fontSize).toBe(typeStyle("labelMedium").fontSize);
  expect(small.fontSize).toBe(12);
  expect(small.color).toBe(LIGHT.onSurfaceVariant);
  // medium subtitle: label-large (14/20).
  const medium = app.spanStyle("text:Curated for you");
  expect(medium.fontSize).toBe(typeStyle("labelLarge").fontSize);
  expect(medium.fontSize).toBe(14);
  // large subtitle: title-medium (16/24).
  const large = app.spanStyle("text:Pack light");
  expect(large.fontSize).toBe(typeStyle("titleMedium").fontSize);
  expect(large.fontSize).toBe(16);
  expect(large.fontWeight).toBe(typeStyle("titleMedium").fontWeight);
  // Titles ride on-surface (real spans of the real bars).
  expect(app.spanStyle("text:Library").color).toBe(LIGHT.onSurface);
  expect(app.spanStyle("text:Your trip").color).toBe(LIGHT.onSurface);
});

test("center-aligned: the merged configuration renders (title present)", async () => {
  const app = await open("../../../playground/fixtures/top-app-bar.tsx");
  // The hub merged the center-aligned variant into the small bar's
  // centered-text configuration; spanStyle cannot read textAlign, so the
  // headless check is presence (the alignment projection is pinned in the
  // JSON + reviewed; visuals pending the CDP wave).
  expect(app.texts()).toContain("Expressive");
  // The name-slot contract renders the leading icon + the decorative
  // trailing icon in the same bar (Canvas — unreadable headlessly; the
  // icon path is covered by the bars rendering at all).
});

test("collapse on scroll: the large bar springs to the small phase and back", async () => {
  const app = await open("../../../playground/fixtures/top-app-bar.tsx");
  // Expanded: display-small (36).
  expect(app.spanStyle("text:Your trip").fontSize).toBe(36);
  // Scroll past the collapse threshold (152 − 64 = 88dp; the demo sets
  // 200): the poll flips the phase — the title re-renders at the SMALL
  // set's title-large (22) and the subtitle at label-medium (12).
  await app.press("id:tab-scroll-down");
  await app.waitUntil(() => app.spanStyle("text:Your trip").fontSize === 22);
  expect(app.spanStyle("text:Pack light").fontSize).toBe(12);
  // guidelines: the bar "should remain small until the page is scrolled
  // back to the top" — release only below the threshold (the demo sets 0).
  await app.press("id:tab-scroll-up");
  await app.waitUntil(() => app.spanStyle("text:Your trip").fontSize === 36);
  expect(app.spanStyle("text:Pack light").fontSize).toBe(16);
});

test("resolver probes: bar colors per the common set (light)", async () => {
  const app = await open("../../../playground/fixtures/top-app-bar.tsx");
  // EVIDENCE BOUNDARY + DEAD MECHANISM: these probes read the component's
  // own `topAppBarColors` resolver — the resolver + data, not the real
  // bar nodes (see the fixture header) — encoded as probe Text COLORS.
  // Container: surface at rest, surface-container on scroll.
  expect(app.spanStyle("id:probe-container >> text:probe-container").color).toBe(
    LIGHT.surface,
  );
  expect(app.spanStyle("id:probe-scrolled >> text:probe-scrolled").color).toBe(
    LIGHT.surfaceContainer,
  );
  // Content roles: title on-surface; subtitle/leading/trailing per the
  // common set (leading icon on-surface, trailing icons on-surface-variant).
  expect(app.spanStyle("id:probe-title >> text:probe-title").color).toBe(
    LIGHT.onSurface,
  );
  expect(app.spanStyle("id:probe-subtitle >> text:probe-subtitle").color).toBe(
    LIGHT.onSurfaceVariant,
  );
  expect(app.spanStyle("id:probe-leading >> text:probe-leading").color).toBe(
    LIGHT.onSurface,
  );
  expect(app.spanStyle("id:probe-trailing >> text:probe-trailing").color).toBe(
    LIGHT.onSurfaceVariant,
  );
});

test("theme switching: the resolver follows the system appearance", async () => {
  const app = await open("../../../playground/fixtures/top-app-bar.tsx");
  expect(app.spanStyle("id:probe-scrolled >> text:probe-scrolled").color).toBe(
    LIGHT.surfaceContainer,
  );
  expect(app.spanStyle("id:probe-title >> text:probe-title").color).toBe(
    LIGHT.onSurface,
  );
  await app.setColorScheme("dark");
  await app.waitUntil(
    () =>
      app.spanStyle("id:probe-scrolled >> text:probe-scrolled").color ===
      DARK.surfaceContainer,
  );
  await app.waitUntil(
    () => app.spanStyle("id:probe-title >> text:probe-title").color === DARK.onSurface,
  );
  // Subtitle stays on-surface-variant in dark too.
  expect(app.spanStyle("id:probe-subtitle >> text:probe-subtitle").color).toBe(
    DARK.onSurfaceVariant,
  );
  await app.setColorScheme("light");
  await app.waitUntil(
    () =>
      app.spanStyle("id:probe-scrolled >> text:probe-scrolled").color ===
      LIGHT.surfaceContainer,
  );
});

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

/** The number after a caption prefix in `app.texts()` ("enter frame: 40")
 * — the frame captions the fixture writes from real onLayout bounds. */
function captionNumber(texts: string[], prefix: string): number {
  const line = texts.find((t) => t.startsWith(prefix));
  if (line === undefined) throw new Error(`no caption "${prefix}" in ${texts.join(", ")}`);
  return Number(line.slice(prefix.length).trim());
}

test("flexible heights: the official 112/120/136/152 range and the collapse", async () => {
  const app = await open("../../../playground/fixtures/top-app-bar.tsx");
  // hub specs: medium-flexible 112 (136 with subtitle), large-flexible 120
  // (152 with subtitle); the frames are the wrappers' real onLayout bounds.
  await app.waitFor("text:large frame: 152");
  expect(app.shows("text:medium frame: 136")).toBe(true);
  expect(app.shows("text:medium plain frame: 112")).toBe(true);
  expect(app.shows("text:large plain frame: 120")).toBe(true);
  // The flexible bar collapses to the small height (the androidx
  // collapsedHeight 64) past expandedHeight − 64 and springs back at the top.
  await app.press("id:tab-scroll-down");
  await app.waitUntil(() => app.shows("text:large frame: 64"));
  await app.press("id:tab-scroll-up");
  await app.waitUntil(() => app.shows("text:large frame: 152"));
});

test("adaptive actions: narrow width moves actions into the overflow menu and back", async () => {
  const app = await open("../../../playground/fixtures/top-app-bar.tsx");
  // Wide: all eight actions fit, so no overflow indicator (AppBarRow shows
  // the indicator only when visible < total).
  await app.setViewport(1000, 800);
  await app.waitUntil(() => !app.shows("label:More options"));
  expect(app.shows("text:Settings")).toBe(false);
  // Narrow: the bar measures itself through onLayout, the reserved
  // indicator space drops the trailing actions into the Menu.
  await app.setViewport(320, 800);
  await app.waitFor("label:More options");
  await app.press("id:tab-adaptive-overflow");
  await app.waitFor("id:tab-adaptive-overflow-panel");
  // Every overflowed action is reachable and real: choosing Settings
  // reports its index through onActionPress.
  // The four that did not fit are the menu's rows (the first eight stayed
  // in the row), so the overflowed labels are present and the inline
  // ones are not duplicated into the menu.
  await app.waitFor("text:Mail");
  expect(app.shows("text:Phone")).toBe(true);
  expect(app.shows("text:Camera")).toBe(true);
  expect(app.shows("text:Photos")).toBe(true);
  expect(app.shows("text:Search")).toBe(false);
  await app.press("id:tab-adaptive-overflow-item-11");
  await app.waitFor("text:Overflow: 12");
  // "These actions become visible again at larger sizes" (guidelines):
  // widening removes the indicator (the menu closes with it).
  await app.setViewport(1000, 800);
  await app.waitUntil(() => !app.shows("label:More options"));
});

test("enterAlways: the offset collapses the bar and any scroll-up re-enters it", async () => {
  const app = await open("../../../playground/fixtures/top-app-bar.tsx");
  // Both bars start expanded above a REAL Scroll (onScroll → scrollOffset).
  expect(app.shows("text:pinned frame: 64")).toBe(true);
  expect(app.shows("text:enter frame: 64")).toBe(true);
  await app.scroll("id:scroll-pane", 160);
  const down = captionNumber(app.texts(), "offset:");
  expect(down).toBeGreaterThan(0);
  // pinned: the bar keeps its place/frame while the content scrolls under it.
  expect(app.shows("text:pinned frame: 64")).toBe(true);
  // enterAlways: offset-LINKED — the bar yields exactly the scrolled
  // amount (androidx heightOffset += delta), floored at 0.
  const hidden = captionNumber(app.texts(), "enter frame:");
  expect(hidden).toBe(Math.max(0, 64 - down));
  expect(hidden).toBeLessThan(64);
  // Scrolling back up re-enters IMMEDIATELY (no threshold, no snap): the
  // 40-point scrollback gives back 40 points of bar height.
  await app.scroll("id:scroll-pane", -40);
  const back = captionNumber(app.texts(), "enter frame:");
  expect(back).toBe(hidden + 40);
  // pinned never moved.
  expect(app.shows("text:pinned frame: 64")).toBe(true);
});

test("custom two rows: the chrome row plus the caller's chip row (measured)", async () => {
  const app = await open("../../../playground/fixtures/top-app-bar.tsx");
  await app.waitFor("text:two rows frame: 104");
  // The second row is part of the bar (its height is added: 64 + 40).
  expect(captionNumber(app.texts(), "two rows frame:")).toBeGreaterThan(64);
  expect(app.shows("text:Audio")).toBe(true);
  expect(app.shows("text:Video")).toBe(true);
  expect(app.shows("text:Docs")).toBe(true);
  // The chrome row keeps the small set's title style (androidx
  // TwoRowsTopAppBar's smallTitle).
  const title = app.spanStyle("id:tab-two-rows >> text:Downloads");
  expect(title.fontSize).toBe(typeStyle("titleLarge").fontSize);
});

test("data: top-app-bar.json pins the hub sets (sizes, elevation, motion, notExposed)", () => {
  const common = barData.common as unknown as {
    containerColor?: unknown;
    onScrollContainerColor?: unknown;
    containerElevation: string;
    onScrollContainerElevation: string;
    titleColor?: unknown;
    subtitleColor?: unknown;
    leadingIconColor?: unknown;
    trailingIconColor?: unknown;
    leadingSpace: number;
    trailingSpace: number;
    iconButtonSpace: number;
    iconSize: number;
  };
  // The color columns moved to ./top-app-bar-tokens (md.comp.top-app-bar.*)
  // — the JSON no longer carries them; the elevation ladder and the
  // geometry rows stay.
  expect(common.containerColor).toBe(undefined);
  expect(common.onScrollContainerColor).toBe(undefined);
  expect(common.titleColor).toBe(undefined);
  expect(common.subtitleColor).toBe(undefined);
  expect(common.leadingIconColor).toBe(undefined);
  expect(common.trailingIconColor).toBe(undefined);
  expect(common.containerElevation).toBe("level0");
  expect(common.onScrollContainerElevation).toBe("level2");
  expect(common.leadingSpace).toBe(4);
  expect(common.trailingSpace).toBe(4);
  expect(common.iconButtonSpace).toBe(0);
  expect(common.iconSize).toBe(24);

  const sizes = barData.size as unknown as Record<
    string,
    {
      height: number;
      withSubtitleHeight: number | null;
      titleFont: string;
      subtitleFont: string;
      titleBottomPadding?: number;
    }
  >;
  // small: 64dp / title-large / label-medium (no with-subtitle row).
  expect(sizes.small.height).toBe(64);
  expect(sizes.small.withSubtitleHeight).toBeNull();
  expect(sizes.small.titleFont).toBe("titleLarge");
  expect(sizes.small.subtitleFont).toBe("labelMedium");
  // medium flexible: 112 (136 with subtitle) / headline-medium /
  // label-large / androidx title bottom padding 24.
  expect(sizes.medium.height).toBe(112);
  expect(sizes.medium.withSubtitleHeight).toBe(136);
  expect(sizes.medium.titleFont).toBe("headlineMedium");
  expect(sizes.medium.subtitleFont).toBe("labelLarge");
  expect(sizes.medium.titleBottomPadding).toBe(24);
  // large flexible: 120 (152 with subtitle) / display-small / title-medium
  // / 28 — the legacy 152/headline-large baseline is superseded.
  expect(sizes.large.height).toBe(120);
  expect(sizes.large.withSubtitleHeight).toBe(152);
  expect(sizes.large.titleFont).toBe("displaySmall");
  expect(sizes.large.subtitleFont).toBe("titleMedium");
  expect(sizes.large.titleBottomPadding).toBe(28);

  // Layout: androidx-derived row geometry (4dp title padding, 12dp inset
  // with no leading icon, 0dp action gap, 64dp chrome row).
  const layout = barData.layout as unknown as {
    titleHorizontalPadding: number;
    titleInset: number;
    actionsGap: number;
    smallRowHeight: number;
  };
  expect(layout.titleHorizontalPadding).toBe(4);
  expect(layout.titleInset).toBe(12);
  expect(layout.actionsGap).toBe(0);
  expect(layout.smallRowHeight).toBe(64);

  // Scroll: the 8dp elevate threshold is the recorded engineering constant.
  const scroll = barData.scroll as unknown as { elevateThreshold: number };
  expect(scroll.elevateThreshold).toBe(8);

  // The API mapping records the spec-forced large-height legacyDelta.
  const apiMapping = barData.apiMapping as unknown as Record<string, string>;
  expect(apiMapping["size.large"]).toContain("120");
  expect(apiMapping["size.large"]).toContain("152");

  // notExposed sets are transcribed, not wired: the search app bar, the
  // avatar, the androidx scroll behaviors, the baseline medium/large sets
  // and the 72 deprecated top-app-bar rows.
  const notExposed = barData.notExposed as unknown as Record<string, unknown>;
  expect("searchAppBar" in notExposed).toBe(true);
  expect("avatar" in notExposed).toBe(true);
  expect("scrollBehavior" in notExposed).toBe(true);
  expect("baselineSets" in notExposed).toBe(true);
  expect("deprecatedSets" in notExposed).toBe(true);

  // Provenance pins.
  expect(barData.source.hub).toContain("app-bars/");
  expect(barData.source.androidx).toContain("AppBar.kt");
});

test("data: the adaptive/scroll/two-row projections are recorded", () => {
  const adaptive = barData.adaptive as unknown as {
    overflowIndicatorWidth: number;
    actionWidthEstimate: number;
    source: string;
    menuActionContract: string;
  };
  // The reserve-before-measure policy is androidx; the 48dp numbers are
  // the recorded engineering projection (hub a11y 48dp target).
  expect(adaptive.overflowIndicatorWidth).toBe(48);
  expect(adaptive.actionWidthEstimate).toBe(48);
  expect(adaptive.source).toContain("Resizing");
  expect(adaptive.source).toContain("AppBarRow.kt");
  expect(adaptive.menuActionContract).toContain("onActionPress");

  const behaviors = barData.scrollBehaviors as unknown as {
    source: string;
    pinned: string;
    enterAlways: string;
    offsetContract: string;
    snapNotExposed: string;
  };
  // androidx behaviors + the nsh scroll channel (onScroll/scrollValue) and
  // the snap that nsh cannot express.
  expect(behaviors.source).toContain("PinnedScrollBehavior");
  expect(behaviors.source).toContain("EnterAlwaysScrollBehavior");
  expect(behaviors.enterAlways).toContain("delta");
  expect(behaviors.offsetContract).toContain("onScroll");
  expect(behaviors.snapNotExposed).toContain("notExposed");

  const rows = barData.customRows as unknown as { source: string; columnNotExposed: string };
  expect(rows.source).toContain("row of chips");
  expect(rows.source).toContain("TwoRowsTopAppBar");
  expect(rows.columnNotExposed).toContain("notExposed");
});

test("resolver surface: exported colors shape matches the fixture probes", () => {
  // Pure data, no app/theme: the tree is built against the root scope, so the
  // shape check only surfaces the resolver's keys (the VALUES ride the probe
  // assertions above, which resolve inside a mounted app).
  const tokens = componentTokenTree(TOP_APP_BAR_TOKENS, null, "top-app-bar");
  const colors = topAppBarColors({ scrolled: true }, tokens);
  expect(Object.keys(colors).sort()).toEqual([
    "container",
    "leadingIcon",
    "subtitle",
    "title",
    "trailingIcon",
  ]);
});

test("token pins: the app-bar color rows are md.comp.top-app-bar.* references; the JSON keeps the non-color columns", () => {
  const def = TOP_APP_BAR_TOKENS as unknown as Record<string, any>;
  // Every row the resolver reads is a token, under the hub's own rows (the
  // common set + its on-scroll fill); the size variants carry no color rows.
  expect(tokenPaths(def, ["comp", "top-app-bar"]).sort()).toEqual([
    "comp.top-app-bar.container.color",
    "comp.top-app-bar.leadingIcon.color",
    "comp.top-app-bar.onScroll.container.color",
    "comp.top-app-bar.subtitle.color",
    "comp.top-app-bar.title.color",
    "comp.top-app-bar.trailingIcon.color",
  ]);
  // Each leaf is a REFERENCE — a function returning the token NODE, resolved
  // in the reading scope. androidx AppBarTokens v14 agrees on every one.
  for (const leaf of [
    def.container.color,
    def.onScroll.container.color,
    def.title.color,
    def.subtitle.color,
    def.leadingIcon.color,
    def.trailingIcon.color,
  ]) {
    expect(typeof leaf).toBe("function");
  }
  // The tree exposes the same override keys the resolver reads.
  const tree = componentTokenTree(TOP_APP_BAR_TOKENS, null, "top-app-bar");
  expect(tokenPath(tree.container.color)).toBe("comp.top-app-bar.container.color");
  expect(tokenPath(tree.onScroll.container.color)).toBe(
    "comp.top-app-bar.onScroll.container.color",
  );
  // The deprecated top-app-bar sets' rows stay absent: the surface-tint layer
  // and the hub-recorded buggy on-scroll shadow-color are not applied.
  expect(def.container.surfaceTint).toBe(undefined);
  expect(def.onScroll.container.shadowColor).toBe(undefined);
});

test("platforms: android (native ripple inside the slot buttons) and web (ink) render and press", async () => {
  const android = await open("../../../playground/fixtures/top-app-bar.tsx", { platform: "android" });
  await android.press("id:tab-back");
  await android.waitFor("text:Presses: 1");

  const web = await open("../../../playground/fixtures/top-app-bar.tsx", { platform: "web" });
  await web.press("id:tab-small-menu");
  await web.waitFor("text:Presses: 1");
  // The hover path (port ink origin tracking) must not throw on a bar.
  await web.hover("id:tab-small");
});

test("catalog demos: the six Wave 6Q rows render real bars and respond", async () => {
  const app = await open("../../../playground/App.tsx");
  await app.press("id:entry-app-bars");
  await app.waitFor("id:detail-page");
  // Every app-bars example now has a Demo (the six Wave 6Q rows included).
  for (const id of [
    "adaptive-actions",
    "pinned-on-scroll",
    "enter-always",
    "medium-flexible",
    "large-flexible",
    "custom-two-rows",
  ]) {
    expect(app.shows(`id:not-implemented-app-bars-${id}`)).toBe(false);
  }
  // Adaptive actions: the demo's 240-wide panel runs out of room, so the
  // overflow indicator is real and its menu reports the chosen action.
  await app.press("id:demo-appbar-adaptive-overflow");
  await app.waitFor("id:demo-appbar-adaptive-overflow-panel");
  await app.press("id:demo-appbar-adaptive-overflow-item-8");
  await app.waitFor("text:Overflow choice: Camera");
  // Enter-always: a real drag over the demo's scroll moves the caller offset.
  await app.scroll("id:demo-appbar-enter-scroll", 80);
  await app.waitFor("text:/Scrolled [1-9][0-9]* pt/");
  // Custom two rows: the chip row shares the bar and selects.
  await app.press("id:demo-appbar-two-rows-video");
  await app.waitFor("text:Showing Video");
});
