/**
 * Targeted validation for the token-stack SearchView rebuild (R7c): the
 * kept overlay contract (closed renders nothing, open the focused-search
 * surface), the embedded SearchBar header's live rows (typing, the default
 * clear affordance, submit-then-blur with the view staying open), the
 * close paths (back affordance, docked scrim, Escape) and their
 * reopen semantics, the hub's focused-search flow (an entry bar's focus
 * opens the view), the explicit trailing element, the docked and divided
 * layouts, the md.comp.search-view colors through fixture probes bound to
 * the component's bound token nodes, theme-switch reactivity,
 * the platform branches, and the field-wise token data pins (including
 * the rows consumed from search-bar.json by reference).
 *
 * EVIDENCE BOUNDARY (coordinator ruling; search-bar precedent): the view
 * hosts a REAL text input, so text-bearing behavior is driven directly
 * (type/submit/press) and pinned via captions and app.value — but the
 * headless engine exposes NO bounds reads (CONVENTIONS engine ruling 3),
 * so the container geometry, the stage margins and the shapes are pinned
 * through the token DEFINITIONS and the JSON's non-color columns (+ the
 * pure theme helpers) and ride the CDP runtime verification wave
 *. Color assertions run through fixture probes bound to
 * the component's own token tree
 * (./search-view/tokens.ts; playground/search-view.tsx): they verify the
 * resolver's values and reactivity, NOT the rendered visuals. Probes are
 * queried as `id:<probeID> >> text:<probeID>` (a bare top-level Text
 * testID registers no span range — only nested texts do). No ambiguous color getter in
 * test code; NO toBeCloseTo on this surface — epsilons are spelled out.
 */

import { expect, open, test } from "nsh/test";

import { DURATION, ENTER_OVERLAY, EXIT_OVERLAY } from "../../../src/foundation/motion";
import { SEARCH_VIEW_TOKENS } from "../../../src/components/search-view/tokens";
import { cornerRadius, withAlpha, typeStyle } from "../../../src/foundation/theme";
import data from "../../../src/components/search-view/tokens.json";

/** baseline data (src/foundation/tokens/color.json) light/dark values the assertions below pin to (spanStyle
 * reports `#rrggbbaa`; the baseline data stores 6-digit hex the engine
 * normalizes). */
const LIGHT = {
  surfaceContainerHigh: "#ece6f0ff",
  surfaceContainerLow: "#f7f2faff",
  onSurface: "#1d1b20ff",
  onSurfaceVariant: "#49454fff",
  outline: "#79747eff",
  scrim: "#000000",
};
const DARK = {
  surfaceContainerHigh: "#2b2930ff",
  surfaceContainerLow: "#1d1b20ff",
  onSurface: "#e6e0e9ff",
  onSurfaceVariant: "#cac4d0ff",
  outline: "#938f99ff",
  scrim: "#000000",
};

test("closed renders nothing; opening mounts the surface; typing echoes; the clear affordance appears, clears and disappears", async () => {
  const app = await open("../../../playground/fixtures/search-view.tsx");
  // The KEPT pre-rebuild contract: false renders nothing.
  expect(app.shows("id:fs")).toBe(false);
  expect(app.shows("id:fs-input")).toBe(false);
  await app.press("id:fs-open");
  await app.waitFor("id:fs");
  expect(app.shows("id:fs-input")).toBe(true);
  // Typing flows through the controlled query (the embedded bar's input).
  await app.type("id:fs-input", "ma");
  await app.waitFor("text:fs query:ma");
  expect(app.value("id:fs-input")).toBe("ma");
  // The default clear affordance (consumed from the bar machinery).
  expect(app.shows("id:fs-clear")).toBe(true);
  await app.press("id:fs-clear");
  await app.waitFor("text:fs query:");
  expect(app.value("id:fs-input")).toBe("");
  expect(app.shows("id:fs-clear")).toBe(false);
});

test("submit reports and the view STAYS open; the post-submit blur does not close (the input text remains visible, but not in focus)", async () => {
  const app = await open("../../../playground/fixtures/search-view.tsx");
  await app.press("id:fs-open");
  await app.waitFor("id:fs");
  await app.type("id:fs-input", "Mars");
  await app.waitFor("text:fs focused:yes");
  // The platform-default submitBehavior (blur-and-submit) matches the
  // guideline: "When search results are queried, the input text should
  // remain visible, but not in focus."
  await app.submit("id:fs-input");
  await app.waitFor("text:fs submitted:Mars");
  await app.waitFor("text:fs focused:no");
  // The view did NOT close on the blur — focus loss is not a close
  // signal (the JSON's apiMapping.onFocusChange ruling).
  expect(app.shows("id:fs")).toBe(true);
  expect(app.value("id:fs-input")).toBe("Mars");
});

test("the back affordance closes (through Keyboard.dismiss) and a reopen keeps the caller-owned query", async () => {
  const app = await open("../../../playground/fixtures/search-view.tsx");
  await app.press("id:fs-open");
  await app.waitFor("id:fs");
  await app.type("id:fs-input", "Ma");
  await app.press("id:fs-back");
  await app.waitFor("id:fs", { state: "gone" });
  // The whole surface is gone — not just visually covered.
  expect(app.shows("id:fs-input")).toBe(false);
  await app.waitFor("text:fs open:no");
  // Reopen: the caller-owned query is still there.
  await app.press("id:fs-open");
  await app.waitFor("id:fs");
  expect(app.value("id:fs-input")).toBe("Ma");
});

test("escape closes while the input holds focus, and the binding re-binds per open", async () => {
  const app = await open("../../../playground/fixtures/search-view.tsx");
  await app.press("id:fs-open");
  await app.waitFor("id:fs");
  await app.type("id:fs-input", "Ma");
  await app.keyboard.press("escape");
  await app.waitFor("id:fs", { state: "gone" });
  await app.waitFor("text:fs open:no");
  // Reopen and close again: the binding re-binds per open.
  await app.press("id:fs-open");
  await app.waitFor("id:fs");
  await app.keyboard.press("escape");
  await app.waitFor("id:fs", { state: "gone" });
});

test("results items press (the app supplies the container's content)", async () => {
  const app = await open("../../../playground/fixtures/search-view.tsx");
  await app.press("id:fs-open");
  await app.waitFor("id:fs");
  await app.type("id:fs-input", "ma");
  await app.waitFor("text:fs query:ma");
  await app.press("id:fs-item-mars");
  await app.waitFor("text:fs picked:Mars");
});

test("the docked layout: the scrim press and the back affordance both close; popup results press", async () => {
  const app = await open("../../../playground/fixtures/search-view.tsx");
  expect(app.shows("id:dk")).toBe(false);
  await app.press("id:dk-open");
  await app.waitFor("id:dk");
  // The scrim (androidx onDismissRequest → collapsed) closes the popup.
  await app.press("id:dk-scrim");
  await app.waitFor("id:dk", { state: "gone" });
  await app.waitFor("text:dk open:no");
  // Reopen: typing + a result item press inside the popup, then back.
  await app.press("id:dk-open");
  await app.waitFor("id:dk");
  await app.type("id:dk-input", "v");
  await app.waitFor("text:dk query:v");
  await app.press("id:dk-item-venus");
  await app.waitFor("text:dk picked:Venus");
  await app.press("id:dk-back");
  await app.waitFor("id:dk", { state: "gone" });
});

test("the divided (baseline) style stays live: flat header rows, the clear affordance, back closes", async () => {
  const app = await open("../../../playground/fixtures/search-view.tsx");
  // The divided anatomy qualifies its IDs (dv-bar/dv-input/dv-back/
  // dv-clear — the header root is dv-bar, the analog of contained's bare
  // SearchBar testID); the pre-rebuild bare `id:dv` node no longer exists
  // (R7-h stale-pin re-point; the pin was never exercisable before — the
  // press-open mount aborted first).
  expect(app.shows("id:dv-bar")).toBe(false);
  await app.press("id:dv-open");
  await app.waitFor("id:dv-bar");
  await app.type("id:dv-input", "earth");
  await app.waitFor("text:dv query:earth");
  expect(app.shows("id:dv-clear")).toBe(true);
  await app.press("id:dv-clear");
  await app.waitFor("text:dv query:");
  await app.press("id:dv-back");
  await app.waitFor("id:dv-bar", { state: "gone" });
});

test("the hub's focused-search flow: the entry bar's focus opens the view; the view's back closes it", async () => {
  const app = await open("../../../playground/fixtures/search-view.tsx");
  expect(app.shows("id:pair")).toBe(false);
  // Selecting the entry point (typing focuses its input) opens focused
  // search: "When a search entry point is selected, it opens focused
  // search."
  await app.type("id:pair-bar-input", "x");
  await app.waitFor("id:pair");
  await app.waitFor("text:pair open:yes");
  await app.waitFor("text:pair bar focused:yes");
  // The back affordance "releases focus, dismisses any suggestions or
  // results, and returns the search bar to its original state" — the
  // view closes (the entry bar's residual focus is the documented
  // search-bar autoFocus/inputRef gap, JSON notExposed).
  await app.press("id:pair-back");
  await app.waitFor("id:pair", { state: "gone" });
  await app.waitFor("text:pair open:no");
});

test("an explicit trailing element replaces the default clear affordance and owns its press", async () => {
  const app = await open("../../../playground/fixtures/search-view.tsx");
  await app.press("id:tx-open");
  await app.waitFor("id:tx");
  // The element fully replaces the auto-clear (no clear affordance).
  expect(app.shows("id:tx-clear")).toBe(false);
  await app.press("id:tx-mic");
  await app.waitFor("text:tx actions:1");
  await app.press("id:tx-mic");
  await app.waitFor("text:tx actions:2");
});

test("resolver probes: the md.comp.search-view color rows (container / background / divider / scrim / header text + icons)", async () => {
  const app = await open("../../../playground/fixtures/search-view.tsx");
  // container.color = surface-container-high (the bar stage / docked
  // panels); contained.background = surface-container-low (the
  // full-screen surface behind the bar, contained style).
  expect(app.spanStyle("id:probe-container >> text:probe-container").color).toBe(
    LIGHT.surfaceContainerHigh,
  );
  expect(app.spanStyle("id:probe-background >> text:probe-background").color).toBe(
    LIGHT.surfaceContainerLow,
  );
  // divider.color = outline; scrim = scrim @ 0.32 (withAlpha's 8-bit
  // rounding: 0.32 × 255 = 81.6 → 82 = 0x52).
  expect(app.spanStyle("id:probe-divider >> text:probe-divider").color).toBe(LIGHT.outline);
  expect(app.spanStyle("id:probe-scrim >> text:probe-scrim").color).toBe(
    withAlpha(LIGHT.scrim, 0.32),
  );
  // Header rows: input on-surface, supporting text on-surface-variant,
  // leading icon on-surface, trailing icon on-surface-variant.
  expect(app.spanStyle("id:probe-header-input >> text:probe-header-input").color).toBe(
    LIGHT.onSurface,
  );
  expect(app.spanStyle("id:probe-header-supporting >> text:probe-header-supporting").color).toBe(
    LIGHT.onSurfaceVariant,
  );
  expect(app.spanStyle("id:probe-header-leading >> text:probe-header-leading").color).toBe(
    LIGHT.onSurface,
  );
  expect(app.spanStyle("id:probe-header-trailing >> text:probe-header-trailing").color).toBe(
    LIGHT.onSurfaceVariant,
  );
});

test("theme switching: the resolver follows the system appearance (probes flip dark and back)", async () => {
  const app = await open("../../../playground/fixtures/search-view.tsx");
  await app.setColorScheme("dark");
  await app.waitUntil(
    () =>
      app.spanStyle("id:probe-container >> text:probe-container").color ===
      DARK.surfaceContainerHigh,
  );
  await app.waitUntil(
    () =>
      app.spanStyle("id:probe-background >> text:probe-background").color ===
      DARK.surfaceContainerLow,
  );
  await app.waitUntil(
    () => app.spanStyle("id:probe-divider >> text:probe-divider").color === DARK.outline,
  );
  await app.waitUntil(
    () => app.spanStyle("id:probe-header-input >> text:probe-header-input").color === DARK.onSurface,
  );
  await app.waitUntil(
    () =>
      app.spanStyle("id:probe-header-supporting >> text:probe-header-supporting").color ===
      DARK.onSurfaceVariant,
  );
  await app.waitUntil(
    () =>
      app.spanStyle("id:probe-header-leading >> text:probe-header-leading").color ===
      DARK.onSurface,
  );
  await app.waitUntil(
    () =>
      app.spanStyle("id:probe-header-trailing >> text:probe-header-trailing").color ===
      DARK.onSurfaceVariant,
  );
  await app.setColorScheme("light");
  await app.waitUntil(
    () =>
      app.spanStyle("id:probe-container >> text:probe-container").color ===
      LIGHT.surfaceContainerHigh,
  );
});

test("platform branches: android and web open, type and close without error (the actions ripple, the surface does not)", async () => {
  const android = await open("../../../playground/fixtures/search-view.tsx", { platform: "android" });
  await android.press("id:fs-open");
  await android.waitFor("id:fs");
  await android.type("id:fs-input", "go");
  await android.waitFor("text:fs query:go");
  await android.press("id:fs-back");
  await android.waitFor("id:fs", { state: "gone" });

  const web = await open("../../../playground/fixtures/search-view.tsx", { platform: "web" });
  await web.press("id:fs-open");
  await web.waitFor("id:fs");
  await web.type("id:fs-input", "go");
  await web.waitFor("text:fs query:go");
  // The hover state-layer path (the header's action targets) must not throw.
  await web.hover("id:fs-back");
  await web.press("id:fs-back");
  await web.waitFor("id:fs", { state: "gone" });
});

test("data pins: every hub row is an addressable token leaf; the JSON keeps only non-token rows", () => {
  // The md.comp.search-view set (36 rows) is published contract-first (the
  // multi-word hub ids camelCased). Walk the DEFINITION tree so a dropped
  // row fails here.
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
  walk(SEARCH_VIEW_TOKENS as unknown as Record<string, unknown>, ["comp", "searchView"]);
  for (const path of [
    "comp.searchView.container.color",
    "comp.searchView.container.elevation",
    "comp.searchView.divider.color",
    "comp.searchView.header.inputText.color",
    "comp.searchView.header.supportingText.color",
    "comp.searchView.header.leadingIcon.color",
    "comp.searchView.header.trailingIcon.color",
    "comp.searchView.leadingSpace",
    "comp.searchView.trailingSpace",
    "comp.searchView.leadingIcon.leadingIconLabelSpace",
    "comp.searchView.trailingIcon.labelTrailingIconSpace",
    "comp.searchView.fullScreen.container.shape",
    "comp.searchView.fullScreen.header.container.height",
    "comp.searchView.docked.container.shape",
    "comp.searchView.docked.header.container.height",
    "comp.searchView.contained.background.color",
    "comp.searchView.contained.leadingMargin",
    "comp.searchView.contained.trailingMargin",
    "comp.searchView.contained.iconLabel.gap",
    "comp.searchView.contained.docked.barResults.gap",
    "comp.searchView.contained.docked.results.shape",
    "comp.searchView.contained.docked.bar.shape",
    "comp.searchView.contained.fullScreen.bar.container.height",
    "comp.searchView.scrim.color",
    "comp.searchView.scrim.opacity",
  ]) {
    expect(paths).toContain(path);
  }
  // The two header TYPOGRAPHY rows: five columns + the derived aggregate.
  for (const row of ["inputText", "supportingText"]) {
    for (const column of ["font", "size", "lineHeight", "tracking", "weight", "type"]) {
      expect(paths).toContain(`comp.searchView.header.${row}.${column}`);
    }
  }
  // Leaf kinds: sys references for colors/elevation, literal corner NAMES
  // and lengths, derived type aggregates, the androidx scrim's literal 0.32.
  expect(kinds["comp.searchView.container.color"]).toBe("reference");
  expect(kinds["comp.searchView.container.elevation"]).toBe("reference");
  expect(kinds["comp.searchView.contained.background.color"]).toBe("reference");
  expect(kinds["comp.searchView.divider.color"]).toBe("reference");
  expect(kinds["comp.searchView.fullScreen.container.shape"]).toBe("literal");
  expect(kinds["comp.searchView.docked.container.shape"]).toBe("literal");
  expect(kinds["comp.searchView.contained.docked.results.shape"]).toBe("literal");
  expect(kinds["comp.searchView.contained.docked.bar.shape"]).toBe("literal");
  expect(kinds["comp.searchView.header.inputText.type"]).toBe("derive");
  expect(kinds["comp.searchView.header.supportingText.type"]).toBe("derive");
  expect(kinds["comp.searchView.scrim.color"]).toBe("reference");
  expect(kinds["comp.searchView.scrim.opacity"]).toBe("literal");

  const def = SEARCH_VIEW_TOKENS as unknown as {
    fullScreen: {
      container: { shape: string };
      header: { container: { height: number } };
    };
    docked: {
      container: { shape: string };
      header: { container: { height: number } };
    };
    contained: {
      leadingMargin: number;
      trailingMargin: number;
      iconLabel: { gap: number };
      docked: {
        barResults: { gap: number };
        results: { shape: string };
        bar: { shape: string };
      };
      fullScreen: { bar: { container: { height: number } } };
    };
    leadingSpace: number;
    trailingSpace: number;
    leadingIcon: { leadingIconLabelSpace: number };
    trailingIcon: { labelTrailingIconSpace: number };
    scrim: { opacity: number };
  };
  expect(def.fullScreen.container.shape).toBe("none");
  expect(def.fullScreen.header.container.height).toBe(72);
  expect(def.docked.container.shape).toBe("extraLarge");
  expect(def.docked.header.container.height).toBe(56);
  expect(def.contained.leadingMargin).toBe(12);
  expect(def.contained.trailingMargin).toBe(12);
  expect(def.contained.iconLabel.gap).toBe(4);
  expect(def.contained.docked.barResults.gap).toBe(2);
  expect(def.contained.docked.results.shape).toBe("medium");
  expect(def.contained.docked.bar.shape).toBe("full");
  expect(def.contained.fullScreen.bar.container.height).toBe(56);
  expect(def.leadingSpace).toBe(16);
  expect(def.trailingSpace).toBe(16);
  expect(def.leadingIcon.leadingIconLabelSpace).toBe(16);
  expect(def.trailingIcon.labelTrailingIconSpace).toBe(16);
  expect(def.scrim.opacity).toBe(0.32);

  // The deprecated surface-tint row is transcribed with its reason, never a
  // token, and the migrated rows are gone from the JSON.
  const deprecated = data.deprecated as unknown as {
    containerSurfaceTint: { row: string; status: string };
  };
  expect(deprecated.containerSurfaceTint.row).toContain("surface-tint-layer");
  expect(deprecated.containerSurfaceTint.status).toContain("DEPRECATED");
  expect((data as { container?: unknown }).container).toBe(undefined);
  expect((data as { background?: unknown }).background).toBe(undefined);
  expect((data as { header?: unknown }).header).toBe(undefined);
  expect((data as { heights?: unknown }).heights).toBe(undefined);
  expect((data as { fullScreen?: unknown }).fullScreen).toBe(undefined);
  expect((data.docked as unknown as { widthMin: number }).widthMin).toBe(360);

  // The JSON keeps the NON-token rows: the docked size budget, the borrowed
  // divider thickness, the overlay motion projection and the a11y target.
  const docked = data.docked as unknown as {
    widthMin: number;
    widthMax: number;
    heightMin: number;
    heightMaxFraction: number;
  };
  expect(docked.widthMin).toBe(360);
  expect(docked.widthMax).toBe(720);
  expect(docked.heightMin).toBe(240);
  expect(docked.heightMaxFraction).toBe(0.6667);
  expect((data.divider as unknown as { thickness: number }).thickness).toBe(1);
  expect((data.divider as { color?: string }).color).toBe(undefined);
  // The scrim rows are tokens now; the JSON records only the requirement.
  expect((data.scrim as { color?: string }).color).toBe(undefined);
  expect((data.scrim as { opacity?: number }).opacity).toBe(undefined);
  expect((data.scrim as unknown as { status: string }).status).toContain("docked");

  // Behavior pins: the submit/blur ruling and the kept contract.
  const apiMapping = data.apiMapping as unknown as Record<string, string>;
  expect(apiMapping["open/onOpenChange"]).toContain("FALSE RENDERS NOTHING");
  expect(apiMapping.onSubmit).toContain("not in focus");
  expect(apiMapping.onFocusChange).toContain("NEVER closes");

  // Consumed-by-reference citations (no duplicated data).
  const consumed = data.consumed as unknown as Record<string, string>;
  expect(consumed.iconSize).toContain("icon.size");
  expect(consumed.actionTarget).toContain("48");
  expect(consumed.focusMarginMorph).toContain("12");

  // Published-but-unconsumed rows are recorded, not silently dropped.
  const notExposed = data.notExposed as unknown as Record<string, { status: string }>;
  expect(notExposed.headerSupportingTextType.status).toContain("unconsumed");
});

test("data pins: the resolution math agrees with the theme helpers and the consumed bar rows", () => {
  const def = SEARCH_VIEW_TOKENS as unknown as {
    fullScreen: { container: { shape: "none" } };
    docked: { container: { shape: "extraLarge" } };
    contained: { docked: { results: { shape: "medium" } } };
    header: { inputText: { type: "bodyLarge" } };
  };
  // Shapes through the theme's corner resolver (sys.json corner rows):
  // none → 0 (the full-screen surface), extraLarge → 28 (the baseline
  // docked panel), medium → 12 (the contained docked dropdown), and the
  // consumed bar pill: corner full at 56dp = 28.
  expect(cornerRadius(def.fullScreen.container.shape, 1)).toBe(0);
  expect(cornerRadius(def.docked.container.shape, 1)).toBe(28);
  expect(cornerRadius(def.contained.docked.results.shape, 1)).toBe(12);
  expect(cornerRadius("full", 56)).toBe(28);

  // Header text: body-large (16/24, weight 400, tracking 0.5) through the
  // header.inputText type columns' sys typescale source.
  expect(typeStyle("bodyLarge")).toEqual({
    fontSize: 16,
    lineHeight: 24,
    fontWeight: 400,
    letterSpacing: 0.5,
  });

  // Motion: the applied projection is the overlay pairing (the routed fix
  // — springs recorded, not applied); the settle is the recorded rise.
  const motion = data.motion as unknown as {
    enter: { projection: string; springs: string; rise: number };
  };
  expect(motion.enter.projection).toContain("medium4");
  expect(motion.enter.springs).toContain("not applied");
  expect(motion.enter.rise).toBe(-8);
  // The applied durations are the overlay pairings (motion.ts tokens).
  expect(ENTER_OVERLAY.duration).toBe(DURATION.medium4);
  expect(EXIT_OVERLAY.duration).toBe(DURATION.short4);
  expect(ENTER_OVERLAY.duration).toBe(400);
  expect(EXIT_OVERLAY.duration).toBe(200);
  expect(motionRise()).toBe(-8);

  // The bar rows this component reads by reference (icon size 24, the
  // 48dp action target, the bar's container height) are pinned in the
  // owner's suite: ../search-bar/search-bar.test.tsx.
  // The scrim's applied alpha: 0.32 × 255 = 81.6 → rounds to 0x52.
  expect(withAlpha("#000000", 0.32)).toBe("#00000052");
});

/** The JSON's recorded rise (the exit mirrors it) — read through the same
 * cast the component uses. */
function motionRise(): number {
  const motion = data.motion as unknown as { enter: { rise: number } };
  return motion.enter.rise;
}

test("override: a header-height override reaches the REAL divided view's results viewport", async () => {
  const app = await open("../../../playground/fixtures/search-view-override.tsx", { clock: {} });
  await app.clock.runFor(1000);
  // The 100%-height results child reports the viewport left below the REAL
  // header + divider at the same fixed 600pt surface height: the header row
  // 72 → 120 shrinks it by exactly 48 (527 → 479).
  const height = (testID: string) => {
    const caption = app.texts().find((t) => t.startsWith(`${testID} `))!;
    return Number(caption.split(" ")[1].split("x")[1]);
  };
  const defaultViewport = height("sv-default");
  const overrideViewport = height("sv-override");
  expect(defaultViewport).toBe(527);
  expect(overrideViewport).toBe(479);
  expect(defaultViewport - overrideViewport).toBe(48);
});
