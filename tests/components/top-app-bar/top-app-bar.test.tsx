/**
 * Targeted validation for the token-stack TopAppBar rebuild (R8a): the
 * leading-action positive control FIRST (false-pass guard), per-size
 * title/subtitle typography on the real bars (small title-large,
 * medium-flexible headline-medium + label-large, large-flexible
 * display-small + title-medium, small subtitle label-medium), the
 * caller-controlled collapse cycle (large bar springs to the small
 * phase's title-large and back, driven through the demo's AnimatedValue),
 * the center-aligned configuration, hub colors through fixture probes bound
 * to the component's own
 * useCompTokens<TopAppBarTokenContract>(TOP_APP_BAR_TOKEN_NAME, TOP_APP_BAR_TOKENS)
 * binding (light + dark), the complete `comp.appBar.*` token row map (every
 * hub row of the common + three size sets), the theme-override proof that a
 * title COLUMN reaches the real title span and a size row the real frame, and
 * the top-app-bar.json provenance/measurement pins (thresholds, notExposed and
 * deprecated rows).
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
 *. Theme values asserted here come from src/foundation/tokens/color.json —
 * the test fails if either the data pipeline or the baseline color data drifts.
 */

import { expect, open, test } from "nsh/test";

import { tokenPath } from "../../../src/foundation/material-theme";

import { componentTokenTree } from "../../../src/foundation/component-tokens";
import { TOP_APP_BAR_TOKENS } from "../../../src/components/top-app-bar/tokens";
import { typeStyle } from "../../../src/foundation/theme";
import barData from "../../../src/components/top-app-bar/tokens.json";

/** baseline data (src/foundation/tokens/color.json) light/dark values the assertions below pin to (spanStyle
 * reports `#rrggbbaa`; the baseline data stores 6-digit hex the engine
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
  // own token nodes (see the fixture header) — encoded as probe Text COLORS.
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

test("data: top-app-bar.json keeps provenance/measurements, not row values", () => {
  const raw = barData as unknown as Record<string, unknown>;
  // Every hub row is a token in ./tokens.ts now — no row-value groups
  // (common/size) survive in the JSON.
  expect("common" in raw).toBe(false);
  expect("size" in raw).toBe(false);
  expect("colors" in raw).toBe(false);

  const provenance = barData.provenance as unknown as Record<string, string>;
  expect(provenance.container).toContain("md.comp.app-bar.container");
  expect(provenance.typography).toContain("medium-flexible");
  expect(provenance.searchRows).toContain("notExposed.searchAppBar");
  expect(provenance.baseline).toContain("deprecated.baseline");

  // The androidx-derived NON-token geometry stays here (every value cited);
  // the hub spacing rows are tokens now, so their JSON duplicates are gone.
  const layout = barData.layout as unknown as {
    titleHorizontalPadding: number;
    titleInset: number;
    titleBottomPadding: { medium: number; large: number };
  };
  expect(layout.titleHorizontalPadding).toBe(4);
  expect(layout.titleInset).toBe(12);
  expect(layout.titleBottomPadding.medium).toBe(24);
  expect(layout.titleBottomPadding.large).toBe(28);
  expect("actionsGap" in layout).toBe(false);
  expect("smallRowHeight" in layout).toBe(false);

  // Scroll: the 8dp elevate threshold is the recorded engineering constant.
  const scroll = barData.scroll as unknown as { elevateThreshold: number };
  expect(scroll.elevateThreshold).toBe(8);

  // The API mapping records the spec-forced large-height legacyDelta.
  const apiMapping = barData.apiMapping as unknown as Record<string, string>;
  expect(apiMapping["size.large"]).toContain("120");
  expect(apiMapping["size.large"]).toContain("152");

  // notExposed rows are transcribed, not wired: the search app bar rows of
  // the active sets, the avatar row, the androidx scroll behaviors and the
  // title alignment escape hatch.
  const notExposed = barData.notExposed as unknown as Record<string, unknown>;
  expect("searchAppBar" in notExposed).toBe(true);
  expect("avatar" in notExposed).toBe(true);
  expect("scrollBehavior" in notExposed).toBe(true);
  expect("titleHorizontalAlignment" in notExposed).toBe(true);

  // The BASELINE medium/large sets stay transcribed-not-applied.
  const deprecated = barData.deprecated as unknown as {
    baseline: {
      medium: Record<string, string>;
      large: Record<string, string>;
    };
    deprecatedSets: unknown;
  };
  expect(deprecated.baseline.medium["container.height"]).toBe("112dp");
  expect(deprecated.baseline.medium["title.font"]).toContain("headline-small");
  expect(deprecated.baseline.large["container.height"]).toBe("152dp");
  expect(deprecated.baseline.large["title.font"]).toContain("headline-medium");
  expect("deprecatedSets" in deprecated).toBe(true);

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

test("token pins: every app-bar hub row is addressable under comp.appBar.*", () => {
  const def = TOP_APP_BAR_TOKENS as unknown as Record<string, unknown>;
  // The complete row map: every hub row of the common + three size sets is a
  // token under its own name, and no legacy/extra row exists.
  expect(tokenPaths(def, ["comp", "appBar"]).sort()).toEqual([
    "comp.appBar.container.color",
    "comp.appBar.container.elevation",
    "comp.appBar.container.shape",
    "comp.appBar.icon.size",
    "comp.appBar.iconButtonSpace",
    "comp.appBar.largeFlexible.container.height",
    "comp.appBar.largeFlexible.subtitle.font",
    "comp.appBar.largeFlexible.subtitle.lineHeight",
    "comp.appBar.largeFlexible.subtitle.size",
    "comp.appBar.largeFlexible.subtitle.tracking",
    "comp.appBar.largeFlexible.subtitle.type",
    "comp.appBar.largeFlexible.subtitle.weight",
    "comp.appBar.largeFlexible.title.font",
    "comp.appBar.largeFlexible.title.lineHeight",
    "comp.appBar.largeFlexible.title.size",
    "comp.appBar.largeFlexible.title.tracking",
    "comp.appBar.largeFlexible.title.type",
    "comp.appBar.largeFlexible.title.weight",
    "comp.appBar.largeFlexible.withSubtitle.container.height",
    "comp.appBar.leadingIcon.color",
    "comp.appBar.leadingSpace",
    "comp.appBar.mediumFlexible.container.height",
    "comp.appBar.mediumFlexible.subtitle.font",
    "comp.appBar.mediumFlexible.subtitle.lineHeight",
    "comp.appBar.mediumFlexible.subtitle.size",
    "comp.appBar.mediumFlexible.subtitle.tracking",
    "comp.appBar.mediumFlexible.subtitle.type",
    "comp.appBar.mediumFlexible.subtitle.weight",
    "comp.appBar.mediumFlexible.title.font",
    "comp.appBar.mediumFlexible.title.lineHeight",
    "comp.appBar.mediumFlexible.title.size",
    "comp.appBar.mediumFlexible.title.tracking",
    "comp.appBar.mediumFlexible.title.type",
    "comp.appBar.mediumFlexible.title.weight",
    "comp.appBar.mediumFlexible.withSubtitle.container.height",
    "comp.appBar.onScroll.container.color",
    "comp.appBar.onScroll.container.elevation",
    "comp.appBar.small.container.height",
    "comp.appBar.small.icon.size",
    "comp.appBar.small.subtitle.font",
    "comp.appBar.small.subtitle.lineHeight",
    "comp.appBar.small.subtitle.size",
    "comp.appBar.small.subtitle.tracking",
    "comp.appBar.small.subtitle.type",
    "comp.appBar.small.subtitle.weight",
    "comp.appBar.small.title.font",
    "comp.appBar.small.title.lineHeight",
    "comp.appBar.small.title.size",
    "comp.appBar.small.title.tracking",
    "comp.appBar.small.title.type",
    "comp.appBar.small.title.weight",
    "comp.appBar.subtitle.color",
    "comp.appBar.title.color",
    "comp.appBar.trailingIcon.color",
    "comp.appBar.trailingSpace",
  ]);

  const t = componentTokenTree(TOP_APP_BAR_TOKENS, null, "appBar");
  // Representative paths (the resolver's override keys).
  expect(tokenPath(t.container.color)).toBe("comp.appBar.container.color");
  expect(tokenPath(t.container.elevation)).toBe("comp.appBar.container.elevation");
  expect(tokenPath(t.onScroll.container.elevation)).toBe(
    "comp.appBar.onScroll.container.elevation",
  );
  expect(tokenPath(t.small.container.height)).toBe("comp.appBar.small.container.height");
  expect(tokenPath(t.small.icon.size)).toBe("comp.appBar.small.icon.size");
  expect(tokenPath(t.mediumFlexible.withSubtitle.container.height)).toBe(
    "comp.appBar.mediumFlexible.withSubtitle.container.height",
  );
  expect(tokenPath(t.mediumFlexible.title.type)).toBe(
    "comp.appBar.mediumFlexible.title.type",
  );
  expect(tokenPath(t.largeFlexible.subtitle.size)).toBe(
    "comp.appBar.largeFlexible.subtitle.size",
  );

  // The common geometry/elevation rows.
  expect(t.container.elevation().dp).toBe(0);
  expect(t.onScroll.container.elevation().dp).toBe(3);
  expect(t.container.shape()).toBe("none");
  expect(t.leadingSpace()).toBe(4);
  expect(t.trailingSpace()).toBe(4);
  expect(t.iconButtonSpace()).toBe(0);
  expect(t.icon.size()).toBe(24);
  // The small set's repeated icon row derives from the common 24dp row.
  expect(t.small.icon.size()).toBe(24);

  // The size rows of the three sets.
  expect(t.small.container.height()).toBe(64);
  expect(t.mediumFlexible.container.height()).toBe(112);
  expect(t.mediumFlexible.withSubtitle.container.height()).toBe(136);
  expect(t.largeFlexible.container.height()).toBe(120);
  expect(t.largeFlexible.withSubtitle.container.height()).toBe(152);

  // The TYPOGRAPHY rows resolve to the sys typescale roles: small
  // title-large / label-medium, medium headline-medium / label-large,
  // large display-small / title-medium.
  expect(t.small.title.type().fontSize).toBe(22);
  expect(t.small.title.type().lineHeight).toBe(28);
  expect(t.small.subtitle.type().fontSize).toBe(12);
  expect(t.mediumFlexible.title.type().fontSize).toBe(28);
  expect(t.mediumFlexible.title.type().lineHeight).toBe(36);
  expect(t.mediumFlexible.subtitle.type().fontSize).toBe(14);
  expect(t.largeFlexible.title.type().fontSize).toBe(36);
  expect(t.largeFlexible.title.type().lineHeight).toBe(44);
  expect(t.largeFlexible.subtitle.type().fontSize).toBe(16);

  // Every `type` row is a DERIVED aggregate over its five column rows, so a
  // column override reaches the exact TextStyle the renderer consumes.
  for (const row of [
    (def.small as Record<string, unknown>).title,
    (def.small as Record<string, unknown>).subtitle,
    (def.mediumFlexible as Record<string, unknown>).title,
    (def.mediumFlexible as Record<string, unknown>).subtitle,
    (def.largeFlexible as Record<string, unknown>).title,
    (def.largeFlexible as Record<string, unknown>).subtitle,
  ]) {
    const type = (row as { type: Record<string, unknown> }).type;
    expect(typeof type).toBe("object");
    expect("derive" in type).toBe(true);
  }
});

test("theme override: a title column reaches the real title span and a size row the real frame", async () => {
  const app = await open("../../../playground/fixtures/top-app-bar-override.tsx");
  // The derived aggregates see the overridden rows in the provider scope …
  expect(app.texts()).toContain("31");
  expect(app.texts()).toContain("72");
  // … and the REAL medium-flexible title span carries the column override
  // while the untouched weight column stays at headline-medium's w400 (the
  // aggregate is composed from both columns).
  const span = app.spanStyle("id:tbo-medium >> text:Override");
  expect(span.fontSize).toBe(31);
  expect(span.fontWeight).toBe(typeStyle("headlineMedium").fontWeight);
  expect(span.fontWeight).toBe(400);
  // The overridden small container.height reaches the real bar frame.
  await app.waitFor("text:small frame: 72");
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
