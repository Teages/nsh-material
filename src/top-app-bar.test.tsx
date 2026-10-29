/**
 * Targeted validation for the token-stack TopAppBar rebuild (R8a): the
 * leading-action positive control FIRST (false-pass guard), per-size
 * title/subtitle typography on the real bars (small title-large,
 * medium-flexible headline-medium + label-large, large-flexible
 * display-small + title-medium, small subtitle label-medium), the
 * caller-controlled collapse cycle (large bar springs to the small
 * phase's title-large and back, driven through the demo's AnimatedValue),
 * the center-aligned configuration, hub colors through the component's
 * own `topAppBarColors` resolver (probe fixtures, light + dark), and the
 * top-app-bar.json data pins (heights, fonts, on-scroll rows, elevation,
 * spacing, thresholds, notExposed sets).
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

import { topAppBarColors } from "./top-app-bar";
import { typeStyle } from "./theme";
import barData from "./tokens/top-app-bar.json";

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
  const app = await open("../playground/fixtures/top-app-bar.tsx");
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
  const app = await open("../playground/fixtures/top-app-bar.tsx");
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
  const app = await open("../playground/fixtures/top-app-bar.tsx");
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
  const app = await open("../playground/fixtures/top-app-bar.tsx");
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
  const app = await open("../playground/fixtures/top-app-bar.tsx");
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
  const app = await open("../playground/fixtures/top-app-bar.tsx");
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
  const app = await open("../playground/fixtures/top-app-bar.tsx");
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

test("data: top-app-bar.json pins the hub sets (sizes, colors, elevation, motion, notExposed)", () => {
  const common = barData.common as unknown as {
    containerColor: string;
    onScrollContainerColor: string;
    containerElevation: string;
    onScrollContainerElevation: string;
    titleColor: string;
    subtitleColor: string;
    leadingIconColor: string;
    trailingIconColor: string;
    leadingSpace: number;
    trailingSpace: number;
    iconButtonSpace: number;
    iconSize: number;
  };
  // md.comp.app-bar common: surface container that tints to
  // surface-container on scroll; level0 → level2; on-surface title +
  // leading icon, on-surface-variant subtitle + trailing icons; 4/4/0
  // spacing; 24dp icons.
  expect(common.containerColor).toBe("surface");
  expect(common.onScrollContainerColor).toBe("surfaceContainer");
  expect(common.containerElevation).toBe("level0");
  expect(common.onScrollContainerElevation).toBe("level2");
  expect(common.titleColor).toBe("onSurface");
  expect(common.subtitleColor).toBe("onSurfaceVariant");
  expect(common.leadingIconColor).toBe("onSurface");
  expect(common.trailingIconColor).toBe("onSurfaceVariant");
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

test("resolver surface: exported colors shape matches the fixture probes", () => {
  // Pure data, no app/theme: the shape check only surfaces role() results
  // (token() is undefined unthemed — values ride the probes above).
  const colors = topAppBarColors({ scrolled: true });
  expect(Object.keys(colors).sort()).toEqual([
    "container",
    "leadingIcon",
    "subtitle",
    "title",
    "trailingIcon",
  ]);
});

test("platforms: android (native ripple inside the slot buttons) and web (ink) render and press", async () => {
  const android = await open("../playground/fixtures/top-app-bar.tsx", { platform: "android" });
  await android.press("id:tab-back");
  await android.waitFor("text:Presses: 1");

  const web = await open("../playground/fixtures/top-app-bar.tsx", { platform: "web" });
  await web.press("id:tab-small-menu");
  await web.waitFor("text:Presses: 1");
  // The hover path (port ink origin tracking) must not throw on a bar.
  await web.hover("id:tab-small");
});
