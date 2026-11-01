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

import { SEARCH_BAR_TOKENS } from "../../../src/components/search-bar/tokens";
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

test("data pins: the container/state-layer/focus/slot rows are transcribed field-wise (geometry is data — the headless engine exposes no bounds reads)", () => {
  // Container: the Common-token NON-COLOR rows shared by both styles. The
  // color is a component token now (./search-bar/tokens.ts); the JSON keeps
  // only geometry.
  const container = data.container as unknown as {
    elevation: string;
    shape: "full";
    height: number;
  };
  expect(container.elevation).toBe("level3");
  expect(container.shape).toBe("full");
  expect(container.height).toBe(56);
  expect((container as { color?: string }).color).toBe(undefined);
  expect((data.container as { surfaceTintLayer?: unknown }).surfaceTintLayer).toBe(undefined);

  // The color rows are component tokens: reference leaves for the roles and
  // literal state-layer opacities (sys hover 0.08 / pressed 0.1).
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
  walk(SEARCH_BAR_TOKENS as unknown as Record<string, unknown>, ["comp", "search-bar"]);
  for (const path of [
    "comp.search-bar.container",
    "comp.search-bar.hover.stateLayer",
    "comp.search-bar.hover.opacity",
    "comp.search-bar.pressed.stateLayer",
    "comp.search-bar.pressed.opacity",
    "comp.search-bar.leadingIcon",
    "comp.search-bar.trailingIcon",
    "comp.search-bar.inputText",
    "comp.search-bar.supportingText",
    "comp.search-bar.focusIndicator",
  ]) {
    expect(paths).toContain(path);
  }
  expect(paths.length).toBe(10);
  expect(kinds["comp.search-bar.container"]).toBe("reference");
  expect(kinds["comp.search-bar.hover.stateLayer"]).toBe("reference");
  expect(kinds["comp.search-bar.hover.opacity"]).toBe("literal");
  expect(kinds["comp.search-bar.pressed.opacity"]).toBe("literal");
  expect(kinds["comp.search-bar.focusIndicator"]).toBe("reference");
  const def = SEARCH_BAR_TOKENS as unknown as {
    hover: { opacity: number };
    pressed: { opacity: number };
  };
  expect(def.hover.opacity).toBe(0.08);
  expect(def.pressed.opacity).toBe(0.1);

  // Focus: the secondary indicator is a token (transcribed, not applied) and
  // the Expressive margin morph stays geometry 24 → 12.
  const focus = data.focus as unknown as {
    indicatorStatus: string;
    marginMorph: { unfocused: number; focused: number };
  };
  expect(focus.indicatorStatus).toContain("not applied");
  expect(focus.marginMorph.unfocused).toBe(24);
  expect(focus.marginMorph.focused).toBe(12);

  // Slots.
  const leadingIcon = data.leadingIcon as unknown as { size: number };
  const trailingIcon = data.trailingIcon as unknown as { size: number };
  const avatar = data.avatar as unknown as { size: number; shape: string; targetSize: number };
  expect((leadingIcon as { color?: string }).color).toBe(undefined);
  expect(leadingIcon.size).toBe(24);
  expect((trailingIcon as { color?: string }).color).toBe(undefined);
  expect(trailingIcon.size).toBe(24);
  expect(avatar.size).toBe(30);
  expect(avatar.shape).toBe("full");
  expect(avatar.targetSize).toBe(48);

  // Text rows: input on-surface + placeholder on-surface-variant, both
  // body-large.
  const inputText = data.inputText as unknown as { typeRole: "bodyLarge" };
  const supportingText = data.supportingText as unknown as { typeRole: "bodyLarge" };
  expect((inputText as { color?: string }).color).toBe(undefined);
  expect((supportingText as { color?: string }).color).toBe(undefined);
  expect(inputText.typeRole).toBe("bodyLarge");
  expect(supportingText.typeRole).toBe("bodyLarge");

  // Baseline (divided) spacing: the flat 16dp rows.
  const baseline = data.baseline as unknown as {
    leadingSpace: number;
    trailingSpace: number;
    leadingIconLabelSpace: number;
    labelTrailingIconSpace: number;
  };
  expect(baseline.leadingSpace).toBe(16);
  expect(baseline.trailingSpace).toBe(16);
  expect(baseline.leadingIconLabelSpace).toBe(16);
  // The 48dp action target (the divided style's back affordance / the
  // default clear) — the sys a11y floor, consumed by embedded SearchViews.
  expect((data.baseline as unknown as { actionTarget: { size: number } }).actionTarget.size).toBe(48);
  expect(baseline.labelTrailingIconSpace).toBe(16);

  // Contained (expressive) geometry.
  const contained = data.contained as unknown as {
    leadingMargin: number;
    trailingMargin: number;
    leadingSpace: number;
    trailingSpace: number;
    noActionsLeadingSpace: number;
    noActionsTrailingSpace: number;
    iconLabelGap: number;
    avatarTargetSize: number;
    trailingActionsGap: number;
    trailingActionsLeadingSpace: number;
    trailingActionsTrailingSpace: number;
  };
  expect(contained.leadingMargin).toBe(24);
  expect(contained.trailingMargin).toBe(24);
  expect(contained.leadingSpace).toBe(4);
  expect(contained.trailingSpace).toBe(4);
  expect(contained.noActionsLeadingSpace).toBe(16);
  expect(contained.noActionsTrailingSpace).toBe(16);
  expect(contained.iconLabelGap).toBe(4);
  expect(contained.avatarTargetSize).toBe(48);
  expect(contained.trailingActionsGap).toBe(0);
  expect(contained.trailingActionsLeadingSpace).toBe(4);
  expect(contained.trailingActionsTrailingSpace).toBe(4);

  // Motion: fast spatial, projected onto ONE LayoutAnimation config.
  const motion = data.motion as unknown as {
    spring: "fastSpatial";
    springDamping: number;
    springDurationMs: number;
  };
  expect(motion.spring).toBe("fastSpatial");
  expect(motion.springDamping).toBe(0.6);
});

test("data pins: the resolution math agrees with the theme helpers (radius, typescale, spring projection, a11y target)", () => {
  const container = data.container as unknown as { shape: "full"; height: number };
  // corner full at 56dp = the pinned 28pt pill radius.
  expect(cornerRadius(container.shape, container.height)).toBe(28);
  // body-large: 16/24, weight 400, tracking 0.5 (input + placeholder).
  const inputText = data.inputText as unknown as { typeRole: "bodyLarge" };
  expect(typeStyle(inputText.typeRole)).toEqual({
    fontSize: 16,
    lineHeight: 24,
    fontWeight: 400,
    letterSpacing: 0.5,
  });
  // The LayoutAnimation projection (springDamping + settle duration)
  // matches the fast-spatial spring's envelope: |projected − transition|
  // stays within one rounding step (no toBeCloseTo on this surface —
  // the epsilon is spelled out).
  const motion = data.motion as unknown as {
    spring: "fastSpatial";
    springDamping: number;
    springDurationMs: number;
  };
  const t = springTransition(spring(motion.spring));
  // The projection's field is the ViewStyle union (number | "240ms" |
  // "240s"); springTransition returns the NUMBER form at runtime — coerce
  // explicitly before the arithmetic (TS2362).
  expect(Math.abs(Number(t.transitionDuration) - motion.springDurationMs) <= 10).toBe(true);
  expect(motion.springDamping).toBeLessThanOrEqual(1);
  // The 48dp action target meets the a11y minimum: no hitSlop needed.
  const avatar = data.avatar as unknown as { targetSize: number };
  expect(hitSlopForTarget(avatar.targetSize, avatar.targetSize)).toBe(undefined);
});
