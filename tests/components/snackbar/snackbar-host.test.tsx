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
