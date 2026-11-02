/**
 * Targeted validation for the token-stack SearchBar rebuild (R7b): the
 * live input rows report FIRST (controlled typing, the default clear
 * affordance appearing/declining/clearing, submit + the focus report,
 * the explicit-trailing replacement of the auto-clear, the avatar,
 * divided and legacy-hint rows), the md.comp.search-bar colors through
 * fixture probes bound to the component's search-bar token nodes, theme-switch
 * reactivity, the platform branches, and the field-wise token data pins
 * (container / state layers / focus morph / slots / motion / typescale).
 *
 * EVIDENCE BOUNDARY (coordinator ruling; slider/progress precedent): the
 * bar hosts a REAL text input, so text-bearing behavior is driven
 * directly (type/submit/press) and pinned via captions and app.value —
 * but the headless engine exposes NO bounds reads (CONVENTIONS engine
 * ruling 3), so the container geometry, the margin morph 24↔12 and the
 * rendered state layers are pinned through the token DEFINITIONS and the
 * JSON's non-color columns (+ the pure theme helpers) and ride the CDP
 * runtime verification wave. Color assertions run through
 * fixture probes bound to the component's own search-bar token nodes
 * and token tree (./search-bar/tokens.ts; playground/search-bar.tsx):
 * they verify the bound leaves' values and reactivity, NOT the rendered
 * visuals. Probes are queried as `id:<probeID> >> text:<probeID>` (a bare
 * top-level Text testID registers no span range — only nested texts do).
 */

import { expect, open, test } from "nsh/test";

import {
  searchBarPlaceholderColor,
  SEARCH_BAR_TOKENS,
} from "../../../src/components/search-bar/tokens";
import { componentTokenTree } from "../../../src/foundation/component-tokens";
import type { ThemeOverrides, ThemeScopeNode } from "../../../src/foundation/theme-scope";
import { cornerRadius, hitSlopForTarget, spring, springTransition, typeStyle } from "../../../src/foundation/theme";
import data from "../../../src/components/search-bar/tokens.json";

/** baseline data (src/foundation/tokens/color.json) light/dark values the assertions below pin to (spanStyle
 * reports `#rrggbbaa`; the baseline data stores 6-digit hex the engine
 * normalizes). */
const LIGHT = {
  surfaceContainerHigh: "#ece6f0ff",
  onSurface: "#1d1b20ff",
  onSurfaceVariant: "#49454fff",
  secondary: "#625b71ff",
};
const DARK = {
  surfaceContainerHigh: "#2b2930ff",
  onSurface: "#e6e0e9ff",
  onSurfaceVariant: "#cac4d0ff",
  secondary: "#ccc2dcff",
};

/** The hovered container: the 8% on-surface hover layer pre-composited
 * into the surface-container-high fill (flat blend). Hand-derived from
 * the baseline data (src/foundation/tokens/color.json) values (onSurface 8% over containerHigh). */
const LIGHT_HOVER = "#dbd6dfff";
const DARK_HOVER = "#3a383fff";

test("controlled value FIRST: typing reports, the clear affordance appears, clears to \"\" and disappears", async () => {
  const app = await open("../../../playground/fixtures/search-bar.tsx");
  expect(app.texts()).toContain("query:");
  // Empty query: no clear affordance (the trailing icon default is the
  // legacy auto-clear, visible only while the query is non-empty).
  expect(app.shows("id:bar-clear")).toBe(false);
  // Typing flows through the controlled value (onChange per edit).
  await app.type("id:bar-input", "ping");
  await app.waitFor("text:query:ping");
  expect(app.value("id:bar-input")).toBe("ping");
  expect(app.shows("id:bar-clear")).toBe(true);
  // The clear affordance reports onChange("") and unmounts.
  await app.press("id:bar-clear");
  await app.waitFor("text:query:");
  expect(app.value("id:bar-input")).toBe("");
  expect(app.shows("id:bar-clear")).toBe(false);
  expect(app.texts()).toContain("clears:1");
});

test("the return key submits and releases focus; CLEAR keeps input focus (the ruling: blurred → clear → refocused)", async () => {
  const app = await open("../../../playground/fixtures/search-bar.tsx");
  // Typing takes the input focus (the fixture captions the report).
  await app.type("id:bar-input", "hello");
  await app.waitFor("text:focused:yes");
  // The default submitBehavior (blur-and-submit) matches the guideline:
  // "When search results are queried, the input text should remain
  // visible, but not in focus."
  await app.submit("id:bar-input");
  await app.waitFor("text:submitted:hello");
  await app.waitFor("text:focused:no");
  expect(app.value("id:bar-input")).toBe("hello");
  // Clear keeps input focus (Nonetokens.json behavior.
  // clearKeepsFocus, coordinator ruling 2026-10-31): from the BLURRED
  // state the affordance empties the query AND re-takes the focus, so
  // the user continues typing. The blurred start makes the assertion
  // discriminate (a focused clear could not distinguish keep from no-op).
  await app.press("id:bar-clear");
  await app.waitFor("text:query:");
  await app.waitFor("text:focused:yes");
  expect(app.value("id:bar-input")).toBe("");
});

test("an explicit trailing icon replaces the auto-clear and reports presses", async () => {
  const app = await open("../../../playground/fixtures/search-bar.tsx");
  expect(app.shows("id:bar-trailing-clear")).toBe(false);
  await app.type("id:bar-trailing-input", "q");
  await app.waitFor("text:trailing-query:q");
  // The named icon fully replaces the clear affordance (no clear button
  // even with a non-empty query — the caller composes their own set).
  expect(app.shows("id:bar-trailing-clear")).toBe(false);
  await app.press("id:bar-trailing-action");
  await app.waitFor("text:actions:1");
  await app.press("id:bar-trailing-action");
  await app.waitFor("text:actions:2");
});

test("avatar, divided and legacy-hint rows stay live; the avatar slot mounts its 48dp target", async () => {
  const app = await open("../../../playground/fixtures/search-bar.tsx");
  // The avatar wrapper (the 48dp target the component stages the 30dp
  // round element in) is present.
  expect(app.count("id:bar-avatar-avatar")).toBeGreaterThan(0);
  await app.type("id:bar-avatar-input", "ab");
  await app.waitFor("text:avatar-query:ab");
  // The divided baseline style and the legacy hint flag both keep the
  // live input (variant/hint change no behavior contract).
  await app.type("id:bar-divided-input", "xy");
  await app.waitFor("text:divided-query:xy");
  await app.type("id:bar-hint-input", "zz");
  await app.waitFor("text:hint-query:zz");
});

test("resolver probes: the md.comp.search-bar color rows (container / hover layer / icons / input / placeholder / focus indicator)", async () => {
  const app = await open("../../../playground/fixtures/search-bar.tsx");
  // container.color = surface-container-high; the hovered blend = the
  // on-surface hover state layer at 0.08 pre-composited into the fill.
  expect(app.spanStyle("id:probe-container >> text:probe-container").color).toBe(
    LIGHT.surfaceContainerHigh,
  );
  expect(app.spanStyle("id:probe-container-hover >> text:probe-container-hover").color).toBe(
    LIGHT_HOVER,
  );
  // leading-icon.color = ON-SURFACE (legacyDelta: the pre-rebuild build
  // drew on-surface-variant; hub + androidx pin on-surface).
  expect(app.spanStyle("id:probe-leading >> text:probe-leading").color).toBe(LIGHT.onSurface);
  // trailing-icon.color = on-surface-variant (the action state layers
  // ride this content color per the JSON's pressed.applied).
  expect(app.spanStyle("id:probe-trailing >> text:probe-trailing").color).toBe(
    LIGHT.onSurfaceVariant,
  );
  // input-text.color = on-surface; the placeholder carries the
  // supporting-text row (on-surface-variant).
  expect(app.spanStyle("id:probe-input >> text:probe-input").color).toBe(LIGHT.onSurface);
  expect(app.spanStyle("id:probe-placeholder >> text:probe-placeholder").color).toBe(
    LIGHT.onSurfaceVariant,
  );
  // The focus INDICATOR token (secondary) — transcribed, not applied to
  // the render (sys thickness/offset values unpublished; the JSON).
  expect(app.spanStyle("id:probe-focus-indicator >> text:probe-focus-indicator").color).toBe(
    LIGHT.secondary,
  );
});

test("theme switching: the resolver follows the system appearance (probes flip dark and back)", async () => {
  const app = await open("../../../playground/fixtures/search-bar.tsx");
  expect(app.spanStyle("id:probe-container >> text:probe-container").color).toBe(
    LIGHT.surfaceContainerHigh,
  );
  await app.setColorScheme("dark");
  await app.waitUntil(
    () => app.spanStyle("id:probe-container >> text:probe-container").color === DARK.surfaceContainerHigh,
  );
  await app.waitUntil(
    () => app.spanStyle("id:probe-container-hover >> text:probe-container-hover").color === DARK_HOVER,
  );
  await app.waitUntil(
    () => app.spanStyle("id:probe-leading >> text:probe-leading").color === DARK.onSurface,
  );
  await app.waitUntil(
    () => app.spanStyle("id:probe-trailing >> text:probe-trailing").color === DARK.onSurfaceVariant,
  );
  await app.waitUntil(
    () => app.spanStyle("id:probe-placeholder >> text:probe-placeholder").color === DARK.onSurfaceVariant,
  );
  await app.waitUntil(
    () => app.spanStyle("id:probe-focus-indicator >> text:probe-focus-indicator").color === DARK.secondary,
  );
  await app.setColorScheme("light");
  await app.waitUntil(
    () => app.spanStyle("id:probe-container >> text:probe-container").color === LIGHT.surfaceContainerHigh,
  );
});

test("platform branches: android and web type, clear and press without error (the bar renders no ripple of its own — the actions do)", async () => {
  const android = await open("../../../playground/fixtures/search-bar.tsx", { platform: "android" });
  await android.type("id:bar-input", "go");
  await android.waitFor("text:query:go");
  await android.press("id:bar-clear");
  await android.waitFor("text:query:");

  const web = await open("../../../playground/fixtures/search-bar.tsx", { platform: "web" });
  await web.type("id:bar-input", "go");
  await web.waitFor("text:query:go");
  // The hover state-layer path (bar + action) must not throw.
  await web.hover("id:bar");
  await web.press("id:bar-clear");
  await web.waitFor("text:query:");
});

test("data pins: every hub row is an addressable token leaf; the JSON keeps only non-token rows", () => {
  // The md.comp.search-bar set (49 rows) is published contract-first: the
  // multi-word hub ids camelCased, one leaf per spec row. Walk the
  // DEFINITION tree so a dropped row fails here.
  const paths: string[] = [];
  const kinds: Record<string, string> = {};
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
        kinds[path] = kind(value);
      }
    }
  };
  walk(SEARCH_BAR_TOKENS as unknown as Record<string, unknown>, ["comp", "searchBar"]);
  for (const path of [
    "comp.searchBar.container.color",
    "comp.searchBar.container.elevation",
    "comp.searchBar.container.height",
    "comp.searchBar.container.shape",
    "comp.searchBar.hover.stateLayer.color",
    "comp.searchBar.hover.stateLayer.opacity",
    "comp.searchBar.hover.supportingText.color",
    "comp.searchBar.pressed.stateLayer.color",
    "comp.searchBar.pressed.stateLayer.opacity",
    "comp.searchBar.pressed.supportingText.color",
    "comp.searchBar.focus.indicator.color",
    "comp.searchBar.focus.indicator.thickness",
    "comp.searchBar.focus.indicator.outline.offset",
    "comp.searchBar.leadingIcon.color",
    "comp.searchBar.leadingIcon.leadingIconLabelSpace",
    "comp.searchBar.trailingIcon.color",
    "comp.searchBar.trailingIcon.labelTrailingIconSpace",
    "comp.searchBar.icon.size",
    "comp.searchBar.avatar.size",
    "comp.searchBar.avatar.shape",
    "comp.searchBar.supportingText.color",
    "comp.searchBar.inputText.color",
    "comp.searchBar.leadingSpace",
    "comp.searchBar.trailingSpace",
    "comp.searchBar.contained.leadingMargin",
    "comp.searchBar.contained.trailingMargin",
    "comp.searchBar.contained.leadingSpace",
    "comp.searchBar.contained.trailingSpace",
    "comp.searchBar.contained.noActions.leadingSpace",
    "comp.searchBar.contained.noActions.trailingSpace",
    "comp.searchBar.contained.iconLabel.gap",
    "comp.searchBar.contained.avatar.targetSize",
    "comp.searchBar.contained.trailingActions.gap",
    "comp.searchBar.contained.trailingActions.leadingSpace",
    "comp.searchBar.contained.trailingActions.trailingSpace",
    "comp.searchBar.contained.motion.spring",
  ]) {
    expect(paths).toContain(path);
  }
  // The two TYPOGRAPHY rows: five columns + the derived aggregate.
  for (const row of ["supportingText", "inputText"]) {
    for (const column of ["font", "size", "lineHeight", "tracking", "weight", "type"]) {
      expect(paths).toContain(`comp.searchBar.${row}.${column}`);
    }
  }
  // Leaf kinds: sys references for colors/elevation/spring, literal rates
  // and lengths, a literal corner NAME, derived type aggregates.
  expect(kinds["comp.searchBar.container.color"]).toBe("reference");
  expect(kinds["comp.searchBar.container.elevation"]).toBe("reference");
  expect(kinds["comp.searchBar.container.shape"]).toBe("literal");
  expect(kinds["comp.searchBar.container.height"]).toBe("literal");
  expect(kinds["comp.searchBar.hover.stateLayer.color"]).toBe("reference");
  expect(kinds["comp.searchBar.hover.stateLayer.opacity"]).toBe("reference");
  expect(kinds["comp.searchBar.pressed.stateLayer.opacity"]).toBe("reference");
  expect(kinds["comp.searchBar.focus.indicator.color"]).toBe("reference");
  expect(kinds["comp.searchBar.focus.indicator.thickness"]).toBe("reference");
  expect(kinds["comp.searchBar.inputText.color"]).toBe("reference");
  expect(kinds["comp.searchBar.inputText.type"]).toBe("derive");
  expect(kinds["comp.searchBar.supportingText.type"]).toBe("derive");
  expect(kinds["comp.searchBar.contained.motion.spring"]).toBe("reference");

  const def = SEARCH_BAR_TOKENS as unknown as {
    container: { shape: string; height: number };
    avatar: { size: number; shape: string };
    icon: { size: number };
    leadingSpace: number;
    trailingSpace: number;
    leadingIcon: { leadingIconLabelSpace: number };
    trailingIcon: { labelTrailingIconSpace: number };
    contained: {
      leadingMargin: number;
      trailingMargin: number;
      leadingSpace: number;
      trailingSpace: number;
      noActions: { leadingSpace: number; trailingSpace: number };
      iconLabel: { gap: number };
      avatar: { targetSize: number };
      trailingActions: { gap: number; leadingSpace: number; trailingSpace: number };
    };
  };
  expect(def.container.shape).toBe("full");
  expect(def.container.height).toBe(56);
  expect(def.icon.size).toBe(24);
  expect(def.avatar.size).toBe(30);
  expect(def.avatar.shape).toBe("full");
  expect(def.leadingSpace).toBe(16);
  expect(def.trailingSpace).toBe(16);
  expect(def.leadingIcon.leadingIconLabelSpace).toBe(16);
  expect(def.trailingIcon.labelTrailingIconSpace).toBe(16);
  expect(def.contained.leadingMargin).toBe(24);
  expect(def.contained.trailingMargin).toBe(24);
  expect(def.contained.leadingSpace).toBe(4);
  expect(def.contained.trailingSpace).toBe(4);
  expect(def.contained.noActions.leadingSpace).toBe(16);
  expect(def.contained.noActions.trailingSpace).toBe(16);
  expect(def.contained.iconLabel.gap).toBe(4);
  expect(def.contained.avatar.targetSize).toBe(48);
  expect(def.contained.trailingActions.gap).toBe(0);
  expect(def.contained.trailingActions.leadingSpace).toBe(4);
  expect(def.contained.trailingActions.trailingSpace).toBe(4);

  // The deprecated surface-tint row is transcribed with its reason, never a
  // token, and the migrated rows are gone from the JSON.
  const deprecated = data.deprecated as unknown as {
    containerSurfaceTint: { row: string; status: string };
  };
  expect(deprecated.containerSurfaceTint.row).toContain("surface-tint-layer");
  expect(deprecated.containerSurfaceTint.status).toContain("DEPRECATED");
  expect((data as { container?: unknown }).container).toBe(undefined);
  expect((data as { leadingIcon?: unknown }).leadingIcon).toBe(undefined);
  expect((data as { avatar?: unknown }).avatar).toBe(undefined);
  expect((data as { contained?: unknown }).contained).toBe(undefined);

  // The JSON keeps the NON-token rows: the guidelines' margin pair (the
  // focused number is owned by the search-view set) and the a11y target.
  const focus = data.focus as unknown as {
    marginMorph: { unfocused: number; focused: number };
  };
  expect(focus.marginMorph.unfocused).toBe(24);
  expect(focus.marginMorph.focused).toBe(12);
  expect(
    (data.baseline as unknown as { actionTarget: { size: number } }).actionTarget.size,
  ).toBe(48);

  // Published-but-unconsumed rows are recorded, not silently dropped — and a
  // row that GAINS a consumer leaves that list (the hover supporting-text row
  // did; its pressed sibling cannot, the bar root takes no press).
  const notExposed = data.notExposed as unknown as Record<string, { status: string; hoverSibling?: string }>;
  expect(notExposed.pressedSupportingText.status).toContain("unconsumed");
  expect(notExposed.pressedSupportingText.hoverSibling).toContain("consumed");
  expect(Object.keys(notExposed)).not.toContain("stateSupportingText");
  expect(notExposed.supportingTextType.status).toContain("unconsumed");
});

test("data pins: the resolution math agrees with the theme helpers (radius, typescale, spring projection, a11y target)", () => {
  const def = SEARCH_BAR_TOKENS as unknown as {
    container: { shape: "full"; height: number };
  };
  // corner full at 56dp = the pinned 28pt pill radius.
  expect(cornerRadius(def.container.shape, def.container.height)).toBe(28);
  // body-large: 16/24, weight 400, tracking 0.5 (input + placeholder)
  // through the token columns' sys typescale source.
  expect(typeStyle("bodyLarge")).toEqual({
    fontSize: 16,
    lineHeight: 24,
    fontWeight: 400,
    letterSpacing: 0.5,
  });
  // The motion row is the sys fast-spatial spring; its LayoutAnimation
  // projection (damping fraction + ±2% settle) matches the recorded 240 ms.
  const springRow = spring(SEARCH_BAR_SPRING);
  const t = springTransition(springRow);
  expect(Math.abs(Number(t.transitionDuration) - 240) <= 10).toBe(true);
  expect(springRow.damping).toBeLessThanOrEqual(1);
  // The 48dp action target meets the a11y minimum: no hitSlop needed.
  const actionTarget = (data.baseline as unknown as { actionTarget: { size: number } }).actionTarget;
  expect(hitSlopForTarget(actionTarget.size, actionTarget.size)).toBe(undefined);
});

/** The sys spring row the bar's `contained.motion.spring` token references
 * (`md.sys.motion.spring.fast.spatial`). */
const SEARCH_BAR_SPRING = "fastSpatial" as const;

test("override: a container-height override reaches the REAL bar's layout under the exported namespace", async () => {
  const app = await open("../../../playground/fixtures/search-bar-override.tsx", { clock: {} });
  await app.clock.runFor(300);
  // The wrapper's onLayout frame around each REAL bar: the container row is
  // the bar View's height (56 default / 72 overridden).
  const frame = (prefix: string) =>
    app
      .texts()
      .find((t) => t.startsWith(prefix))!
      .split(" ")[1]
      .split("x")
      .map(Number);
  const [, defaultHeight] = frame("default ");
  const [overrideWidth, overrideHeight] = frame("override ");
  expect(defaultHeight).toBe(56);
  expect(overrideHeight).toBe(72);
  // The width is unchanged (only the height row was overridden).
  expect(overrideWidth).toBe(320);
  // The probe reads the same tree in the overriding scope, documenting that
  // `comp.searchBar` (SEARCH_BAR_TOKEN_NAME) is the registration key — a
  // legacy `"search-bar"` string would leave this at 56.
  expect(app.texts()).toContain("72");
});

/* ─── the hint's hover row (searchBarPlaceholderColor) ─── */

/* The hint IS the platform input's placeholder (a native slot no headless read
 * can see), so the renderer's part — WHICH row the current pointer state picks
 * — is pinned as a pure read: the same function the renderer calls, over a
 * scope that overrides both rows to different colors. */
test("the placeholder follows hover.supportingText.color while hovered, and supportingText.color at rest", () => {
  const scope = (overrides: ThemeOverrides): ThemeScopeNode => ({
    scheme: () => null,
    overrides: () => overrides,
    reset: () => false,
    parent: null,
  });
  const tree = componentTokenTree(
    SEARCH_BAR_TOKENS,
    scope({
      comp: {
        searchBar: {
          supportingText: { color: "#654321" },
          hover: { supportingText: { color: "#123456" } },
        },
      },
    }),
    "searchBar",
  );
  // Rest → the enabled supporting-text row; hover → the hover row. Same values
  // in the set (on-surface-variant), so only an override can tell them apart —
  // which is exactly what this pins.
  expect(searchBarPlaceholderColor(tree, false)).toBe("#654321");
  expect(searchBarPlaceholderColor(tree, true)).toBe("#123456");
  // The un-overridden baseline resolves both rows to the same role, so the
  // default render is unchanged by the wiring.
  const baseline = componentTokenTree(SEARCH_BAR_TOKENS, null, "searchBar");
  expect(searchBarPlaceholderColor(baseline, true)).toBe(
    searchBarPlaceholderColor(baseline, false),
  );
  expect(searchBarPlaceholderColor(baseline, false)).toBe(LIGHT.onSurfaceVariant.replace("ff", ""));
});
