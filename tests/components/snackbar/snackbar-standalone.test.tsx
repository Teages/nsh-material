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
 * render those colors. Probes are queried as
 * `id:<probeID> >> text:<probeID>` and carry every resolved value as the
 * probe text's COLOR — the headless engine does not populate span
 * backgroundColor. Structure and durations are pinned FIELD-WISE on the
 * JSON data (pure, no theme read) — the COLOR rows are no longer in the JSON:
 * they are md.comp.snackbar.* definitions in ./tokens.ts, pinned by
 * shape (paths + default form) and resolved through the fixture's own
 * useCompTokens binding; behavior runs on the real components in
 * ./playground/fixtures/snackbar.tsx (surfaces root-hosted per the R7-h ruling).
 */

import { expect, open, test } from "nsh/test";

import { tokenPath } from "../../../src/foundation/material-theme";

import { componentTokenTree } from "../../../src/foundation/component-tokens";
import { snackbarDurationMs } from "../../../src/components/snackbar/index";
import { SNACKBAR_TOKENS } from "../../../src/components/snackbar/tokens";
import data from "../../../src/components/snackbar/tokens.json";

/** baseline data (src/foundation/tokens/color.json) light/dark values the assertions below pin to (spanStyle
 * reports `#rrggbbaa`; the baseline data stores 6-digit hex the engine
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

test("theme override: the snackbar per-state action label row paints the REAL action on hover", async () => {
  const app = await open("../../../playground/fixtures/snackbar.tsx", { platform: "macos" });
  await app.press("id:sb-open-override");
  await app.waitFor("id:sb-override");
  const actionColor = () => app.spanStyle("id:sb-override-action >> text:Override").color;
  // The resting action keeps inverse-primary.
  expect(actionColor()).not.toBe("#ff0000ff");
  await app.hover("id:sb-override-action");
  await app.wait(100);
  // The real Text takes action.hover.labelText.color from the provider.
  expect(actionColor()).toBe("#ff0000ff");
  // The pressed/focused/icon rows resolve through the same tree the pill
  // binds (the label's focus moment needs an unbounded Tab walk here).
  for (const [id, color] of [
    ["p-ov-action-focus", "#00ff00ff"],
    ["p-ov-action-pressed", "#0000ffff"],
    ["p-ov-icon-focus", "#00ffffff"],
  ] as const) {
    expect(app.spanStyle(`id:${id} >> text:${id}`).color).toBe(color);
  }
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
