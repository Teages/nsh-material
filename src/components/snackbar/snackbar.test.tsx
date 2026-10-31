/**
 * Targeted validation for the token-stack Snackbar + SnackbarHost rebuild
 * (R10c, md.comp.snackbar): the dismissal paths on the real components
 * (action press that must NOT auto-dismiss the standalone, numeric and
 * preset durations, Escape, the close affordance), the host's controlled
 * queue (first-entry visibility, action auto-completion ordering, the
 * close affordance's report, parent-driven clears, timer→onDismiss→
 * removal), the custom-content slot (`children` replacing the default
 * body — driven through the catalog's custom demo, since fixtures are
 * frozen for that change), the resolver's inverse-family colors INCLUDING the hub's
 * inverse-primary action state layers, theme-switch reactivity, data pins
 * and the platform press-feedback branches (android ripple vs ink).
 *
 * EVIDENCE BOUNDARY (coordinator ruling): the headless API reads TEXT
 * spans only — the pill is a View, the close icon a Canvas — so ALL color
 * assertions run through fixture probes bound to the component's own
 * `snackbarColors` RESOLVER (checkbox.test.tsx precedent). They verify the
 * resolver's values and reactivity, NOT that the real nodes visually
 * render those colors (pending the showcase / CDP runtime verification
 * wave, docs/tokens.md). Probes are queried as
 * `id:<probeID> >> text:<probeID>` and carry every resolved value as the
 * probe text's COLOR — the headless engine does not populate span
 * backgroundColor. Structure and durations are pinned FIELD-WISE on the
 * JSON data (pure, no theme read) — the COLOR rows are no longer in the JSON:
 * they are md.comp.snackbar.* definitions in ./snackbar-tokens.ts, pinned by
 * shape (paths + default form) and resolved through the fixture's own
 * useComponentTokens binding; behavior runs on the real components in
 * ./playground/snackbar.tsx (surfaces root-hosted per the R7-h ruling).
 */

import { expect, open, test } from "nsh/test";

import { tokenPath } from "../../foundation/material-theme";

import { componentTokenTree } from "../../foundation/component-tokens";
import { snackbarDurationMs } from "./index";
import { SNACKBAR_TOKENS } from "./tokens";
import data from "./tokens.json";

/** theme.json light/dark values the assertions below pin to (spanStyle
 * reports `#rrggbbaa`; theme.json stores 6-digit hex the engine
 * normalizes): the snackbar renders the INVERSE family exclusively. */
const LIGHT = {
  inverseSurface: "#322f35ff",
  inverseOnSurface: "#f5eff7ff",
  inversePrimary: "#d0bcffff",
};
const DARK = {
  inverseSurface: "#e6e0e9ff",
  inverseOnSurface: "#322f35ff",
  inversePrimary: "#6750a4ff",
};

/** Independent flat source-over composite (the resolver's state-layer
 * blend semantics: layer at `a` over the opaque container) — written out
 * here so the probes verify the VALUES, not the implementation. */
const mix = (container: string, layer: string, a: number) => {
  const px = (h: string, i: number) => parseInt(h.slice(i, i + 2), 16);
  const ch = (i: number) =>
    Math.round(px(layer, i) * a + px(container, i) * (1 - a))
      .toString(16)
      .padStart(2, "0");
  return `#${ch(1)}${ch(3)}${ch(5)}ff`;
};

/** Layer color at the pressed state-layer alpha (0.1 → `1a` on ff). */
const pressed = (layer: string) => `${layer.slice(0, 7)}1a`;

const probe = (app: { spanStyle(id: string): { color?: string } }, id: string) =>
  app.spanStyle(`id:${id} >> text:${id}`).color;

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

/* ─── positive controls FIRST (the checkbox unwired-onPress precedent) ─── */

test("positive control: the action press reports onAction and does NOT dismiss the standalone", async () => {
  const app = await open("../../../playground/fixtures/snackbar.tsx");
  expect(app.texts()).toContain("action:0 dismiss:0");
  await app.press("id:sb-open-basic");
  await app.waitFor("id:sb-basic");
  expect(app.texts()).toContain("Photo archived");
  // The action press fires onAction ONLY — the caller decides dismissal
  // (the pre-rebuild contract; the HOST auto-completes instead).
  await app.press("id:sb-basic-action");
  expect(app.texts()).toContain("action:1 dismiss:0");
  // Still on screen (duration "short" would need 4 s — the suite never
  // stands still that long here).
  expect(app.shows("id:sb-basic")).toBe(true);
  // A second press reports again (no one-shot latch on the standalone).
  await app.press("id:sb-basic-action");
  expect(app.texts()).toContain("action:2 dismiss:0");
});

test("a numeric duration auto-dismisses through onDismiss and reopens cleanly", async () => {
  const app = await open("../../../playground/fixtures/snackbar.tsx");
  await app.press("id:sb-open-timed");
  // The demo's 300 ms pill can complete its whole lifecycle (enter,
  // timer, exit) before the headless show-poll lands — wait for the
  // dismiss bump the timer path reports instead of the pill itself.
  await app.waitFor("text:action:0 dismiss:1");
  await app.waitFor("id:sb-timed", { state: "gone" });
  // And it opens again cleanly afterwards (fresh enter, fresh timer).
  await app.press("id:sb-open-timed");
  await app.waitFor("text:action:0 dismiss:2");
  await app.waitFor("id:sb-timed", { state: "gone" });
});

test("duration presets: an indefinite snackbar does not auto-dismiss while its action goes unpressed", async () => {
  const app = await open("../../../playground/fixtures/snackbar.tsx");
  await app.press("id:sb-open-indef");
  await app.waitFor("id:sb-indef");
  // A poll window that would expose any short-default regression mapped
  // to a sub-second timer (the 4000ms short is pinned at the resolver
  // level in the duration test below).
  await app.wait(700);
  expect(app.shows("id:sb-indef")).toBe(true);
  expect(app.texts()).toContain("action:0 dismiss:0");
  // The action still reports without dismissing (caller owns removal).
  await app.press("id:sb-indef-action");
  expect(app.texts()).toContain("action:1 dismiss:0");
  expect(app.shows("id:sb-indef")).toBe(true);
});

test("the close affordance (withDismissAction) dismisses once through onDismiss", async () => {
  const app = await open("../../../playground/fixtures/snackbar.tsx");
  await app.press("id:sb-open-dismiss");
  await app.waitFor("id:sb-dismiss");
  // The hub icon rows / androidx withDismissAction: the trailing close
  // button takes the dismiss path — NOT the action path.
  await app.press("id:sb-dismiss-dismiss");
  await app.waitFor("id:sb-dismiss", { state: "gone" });
  expect(app.texts()).toContain("action:0 dismiss:1");
});

test("Escape dismisses an open snackbar (hub keyboard table)", async () => {
  const app = await open("../../../playground/fixtures/snackbar.tsx");
  await app.press("id:sb-open-esc");
  await app.waitFor("id:sb-esc");
  await app.keyboard.press("escape");
  await app.waitFor("id:sb-esc", { state: "gone" });
  expect(app.texts()).toContain("action:0 dismiss:1");
});

/* ─── custom content (androidx's custom snackbar slot) ─── */

test("custom content (children): caller content replaces the default body inside the spec surface", async () => {
  // The children slot has no fixture probe (fixtures are frozen for this
  // change) — the catalog's custom demo drives the REAL component: it
  // opens on mount (indefinite), so the branch executes headlessly.
  const app = await open("../../../playground/App.tsx");
  await app.press("id:entry-snackbar");
  await app.waitFor("id:detail-page");
  await app.waitFor("id:demo-snackbar-custom");
  // The caller content renders inside the pill (androidx SnackbarHost's
  // snackbar slot — the default `{ Snackbar(it) }` is swapped out; the
  // surface rows stay component-owned).
  expect(app.texts()).toContain("Upload complete");
  // The custom affordance reports through the caller's own handler —
  // here the demo's onDismiss.
  await app.press("id:demo-snackbar-custom-undo");
  await app.waitFor("id:demo-snackbar-custom", { state: "gone" });
  // Re-opening remounts the pill with the same slot.
  await app.press("id:demo-snackbar-custom-open");
  await app.waitFor("id:demo-snackbar-custom");
  expect(app.texts()).toContain("Upload complete");
});

/* ─── duration resolver (pure — no UI) ─── */

test("duration resolver: presets, explicit numbers and the androidx default rule", () => {
  // androidx SnackbarDuration.toMillis (SnackbarHost.kt:298-306).
  expect(snackbarDurationMs("short", false)).toBe(4000);
  expect(snackbarDurationMs("long", true)).toBe(10000);
  expect(snackbarDurationMs("indefinite", false)).toBe(null);
  // Explicit numbers always win (the pre-rebuild contract).
  expect(snackbarDurationMs(300, true)).toBe(300);
  expect(snackbarDurationMs(250, false)).toBe(250);
  // The showSnackbar default rule: actionless → Short, actioned →
  // Indefinite (SnackbarHost.kt:104-105; the pre-rebuild defaulted BOTH
  // to 4000 — spec-forced change, JSON apiMapping).
  expect(snackbarDurationMs(undefined, false)).toBe(4000);
  expect(snackbarDurationMs(undefined, true)).toBe(null);
});

/* ─── the host's controlled queue ─── */

test("host: the first entry shows, the action auto-completes it, then the second appears", async () => {
  const app = await open("../../../playground/fixtures/snackbar.tsx");
  expect(app.texts()).toContain("A:0 D:0 last:none");
  await app.press("id:sh-two");
  await app.waitFor("text:First host toast");
  // maxVisible default 1 (the hub's one-at-a-time): only the FIRST entry.
  expect(app.shows("text:Second host toast")).toBe(false);
  // The action press reports onAction(id) then onDismiss(id) — exactly
  // once, for the pressed entry (the id-capture guarantee).
  await app.press("id:sh-host-item-a-action");
  expect(app.texts()).toContain("A:1 D:1 last:a");
  // The entry exits (slide down + fade) before its row unmounts…
  await app.waitFor("text:First host toast", { state: "gone" });
  // …and the parent's removal surfaces the second entry in turn.
  await app.waitFor("text:Second host toast");
});

test("host: the close affordance reports onDismiss alone; a clearable entry times out through onDismiss", async () => {
  const app = await open("../../../playground/fixtures/snackbar.tsx");
  await app.press("id:sh-action");
  await app.waitFor("text:Host uploaded");
  // The entry's close affordance (withDismissAction): onDismiss(id) once,
  // onAction never (androidx dismiss() → Dismissed).
  await app.press("id:sh-host-item-act-dismiss");
  expect(app.texts()).toContain("A:0 D:1 last:act");
  await app.waitFor("text:Host uploaded", { state: "gone" });
  // Then a 1200 ms entry (fixture parity): its timer starts when it
  // becomes VISIBLE and reports onDismiss → the parent removes it → the
  // row exits.
  await app.press("id:sh-clearable");
  await app.waitFor("text:Clearable toast");
  await app.waitFor("text:Clearable toast", { state: "gone", timeout: 8000 });
  expect(app.texts()).toContain("A:0 D:2 last:clr");
});

test("host: clearing the queue while visible produces no late report (smoke)", async () => {
  const app = await open("../../../playground/fixtures/snackbar.tsx");
  await app.press("id:sh-clearable");
  await app.waitFor("text:Clearable toast");
  // Parent clears while the 1200 ms timer runs: the row unmounts and its
  // timer must never report.
  await app.press("id:sh-clear");
  await app.waitFor("text:Clearable toast", { state: "gone" });
  // Poll window past the entry's full duration (1200 ms): flat counts.
  await app.wait(1600);
  expect(app.texts()).toContain("A:0 D:0 last:none");
});

/* ─── resolver probes (evidence boundary — the RESOLVER, not the nodes) ─── */

test("resolver probes: the inverse-family rows light — container, message, action, icon and the ink colors", async () => {
  const app = await open("../../../playground/fixtures/snackbar.tsx");
  // md.comp.snackbar.container.color = md.sys.color.inverse-surface.
  expect(probe(app, "p-container")).toBe(LIGHT.inverseSurface);
  // supporting-text.color = md.sys.color.inverse-on-surface.
  expect(probe(app, "p-message")).toBe(LIGHT.inverseOnSurface);
  // action.label-text.color = md.sys.color.inverse-primary (all states).
  expect(probe(app, "p-action")).toBe(LIGHT.inversePrimary);
  // action.state-layer.color is ALSO inverse-primary — the hub's row the
  // pre-rebuild build got wrong (it layered inverse-on-surface).
  expect(probe(app, "p-action-layer")).toBe(LIGHT.inversePrimary);
  // icon.color and icon.state-layer.color = inverse-on-surface.
  expect(probe(app, "p-icon")).toBe(LIGHT.inverseOnSurface);
  expect(probe(app, "p-icon-layer")).toBe(LIGHT.inverseOnSurface);
  // The ink/ripple colors: the layers at the pressed alpha (0.1 → 1a).
  expect(probe(app, "p-action-ripple")).toBe(pressed(LIGHT.inversePrimary));
  expect(probe(app, "p-icon-ripple")).toBe(pressed(LIGHT.inverseOnSurface));
});

test("resolver probes: the hover/focus state-layer blends over the inverse-surface pill", async () => {
  const app = await open("../../../playground/fixtures/snackbar.tsx");
  // action.hover @0.08 / action.focus @0.10 (sys.state opacities).
  expect(probe(app, "p-action-hover")).toBe(
    mix(LIGHT.inverseSurface, LIGHT.inversePrimary, 0.08),
  );
  expect(probe(app, "p-action-focus")).toBe(
    mix(LIGHT.inverseSurface, LIGHT.inversePrimary, 0.1),
  );
  // icon.hover/focus blend inverse-on-surface over the same container.
  expect(probe(app, "p-icon-hover")).toBe(
    mix(LIGHT.inverseSurface, LIGHT.inverseOnSurface, 0.08),
  );
  expect(probe(app, "p-icon-focus")).toBe(
    mix(LIGHT.inverseSurface, LIGHT.inverseOnSurface, 0.1),
  );
});

test("theme switching: the resolver (and its probes) follow the system appearance", async () => {
  const app = await open("../../../playground/fixtures/snackbar.tsx");
  expect(probe(app, "p-container")).toBe(LIGHT.inverseSurface);
  expect(probe(app, "p-action")).toBe(LIGHT.inversePrimary);
  await app.setColorScheme("dark");
  await app.waitUntil(() => probe(app, "p-container") === DARK.inverseSurface);
  await app.waitUntil(() => probe(app, "p-message") === DARK.inverseOnSurface);
  await app.waitUntil(() => probe(app, "p-action") === DARK.inversePrimary);
  await app.waitUntil(() => probe(app, "p-action-layer") === DARK.inversePrimary);
  await app.setColorScheme("light");
});

/* ─── data pins (pure JSON, no theme read — field-wise toBe) ─── */

test("data pins: the container rows (elevation, shape, heights, padding) are transcribed field-wise", () => {
  const container = data.container as unknown as {
    color?: unknown;
    elevation: string;
    shape: string;
    height: { singleLine: number; twoLine: number };
    padding: { horizontal: number; vertical: number };
    contentGap: number;
  };
  // The color column moved to ./snackbar-tokens (md.comp.snackbar.container
  // .color) — the JSON no longer carries it.
  expect(container.color).toBe(undefined);
  expect(container.elevation).toBe("level3");
  expect(container.shape).toBe("extraSmall");
  // md.comp.snackbar.with-(single|two)-lines.container.height = 48/68dp.
  expect(container.height.singleLine).toBe(48);
  expect(container.height.twoLine).toBe(68);
  // The height-row padding derivation (48 − 20 = 28 → 14; 68 − 40 = 28).
  expect(container.padding.horizontal).toBe(16);
  expect(container.padding.vertical).toBe(14);
  expect(container.contentGap).toBe(8);
});

test("data pins: the content rows (action, icon, message) and durations are transcribed field-wise", () => {
  const action = data.action as unknown as {
    color?: unknown;
    type: string;
    stateLayer: { color?: unknown };
  };
  const icon = data.icon as unknown as {
    color?: unknown;
    size: number;
    stateLayer: { color?: unknown };
  };
  const message = data.message as unknown as { color?: unknown; type: string };
  const duration = data.behavior.duration as unknown as {
    short: number | null;
    long: number | null;
    indefinite: number | null;
  };
  // The action set: label-large type (the color columns — label + layers —
  // moved to ./snackbar-tokens as md.comp.snackbar.action.* definitions).
  expect(action.color).toBe(undefined);
  expect(action.type).toBe("labelLarge");
  expect(action.stateLayer.color).toBe(undefined);
  // The icon (close-affordance) set: 24dp (its color rows moved too).
  expect(icon.color).toBe(undefined);
  expect(icon.size).toBe(24);
  expect(icon.stateLayer.color).toBe(undefined);
  // The message (supporting text) set: body-medium type.
  expect(message.color).toBe(undefined);
  expect(message.type).toBe("bodyMedium");
  // androidx toMillis: Short 4000 / Long 10000 / Indefinite (no timer).
  expect(duration.short).toBe(4000);
  expect(duration.long).toBe(10000);
  expect(duration.indefinite).toBe(null);
});

test("token pins: the snackbar color rows are md.comp.snackbar.* references; the JSON keeps the non-color columns", () => {
  const def = SNACKBAR_TOKENS.def as unknown as Record<string, any>;
  expect(SNACKBAR_TOKENS.name).toBe("snackbar");
  // Every row the resolver reads is a token, under the hub's own paths.
  const paths = tokenPaths(def, ["comp", "snackbar"]);
  expect(paths.sort()).toEqual([
    "comp.snackbar.action.focus.stateLayer.color",
    "comp.snackbar.action.hover.stateLayer.color",
    "comp.snackbar.action.labelText.color",
    "comp.snackbar.action.pressed.stateLayer.color",
    "comp.snackbar.container.color",
    "comp.snackbar.icon.color",
    "comp.snackbar.icon.focus.stateLayer.color",
    "comp.snackbar.icon.hover.stateLayer.color",
    "comp.snackbar.icon.pressed.stateLayer.color",
    "comp.snackbar.supportingText.color",
  ]);
  // Each leaf is a REFERENCE — a function returning the token NODE (a live
  // reference resolved in the reading scope), never a baked value. The VALUES
  // are asserted through the fixture probes above (a token has no value at
  // module scope).
  const leaves = [
    def.container.color,
    def.supportingText.color,
    def.action.labelText.color,
    def.action.hover.stateLayer.color,
    def.action.focus.stateLayer.color,
    def.action.pressed.stateLayer.color,
    def.icon.color,
    def.icon.hover.stateLayer.color,
    def.icon.focus.stateLayer.color,
    def.icon.pressed.stateLayer.color,
  ];
  for (const leaf of leaves) expect(typeof leaf).toBe("function");
  // The token tree exposes the same paths the component reads.
  const tree = componentTokenTree(SNACKBAR_TOKENS, null);
  expect(tokenPath(tree.container.color)).toBe("comp.snackbar.container.color");
  expect(tokenPath(tree.action.pressed.stateLayer.color)).toBe(
    "comp.snackbar.action.pressed.stateLayer.color",
  );
  expect(tokenPath(tree.icon.color)).toBe("comp.snackbar.icon.color");
});

/* ─── platform branches (checkbox precedent) ─── */

test("platform branches: android (native ripple) and web (ink) open, act and dismiss without error", async () => {
  const android = await open("../../../playground/fixtures/snackbar.tsx", { platform: "android" });
  await android.press("id:sb-open-basic");
  await android.waitFor("id:sb-basic");
  await android.press("id:sb-basic-action");
  await android.waitFor("text:action:1 dismiss:0");

  const web = await open("../../../playground/fixtures/snackbar.tsx", { platform: "web" });
  await web.press("id:sb-open-dismiss");
  await web.waitFor("id:sb-dismiss");
  // The hover path (state layers + ink origin tracking) must not throw.
  await web.hover("id:sb-dismiss-dismiss");
  await web.press("id:sb-dismiss-dismiss");
  await web.waitFor("id:sb-dismiss", { state: "gone" });
  await web.waitFor("text:action:0 dismiss:1");
});
