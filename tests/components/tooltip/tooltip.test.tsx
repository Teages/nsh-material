/**
 * Targeted validation for the token-stack tooltip rebuild (R11b,
 * md.comp.plain-tooltip): the plain reveal paths on the real component (long
 * press everywhere, desktop hover), the 1500ms transient timing, the
 * controlled open-alone path, the caret geometry/placement helpers and data
 * pins, and the platform press-feedback branches (android ripple vs ink).
 *
 * The RICH variant has its own suite next door
 * (`../rich-tooltip/rich-tooltip.test.tsx`): both drive the same catalog
 * screen, `playground/fixtures/tooltip.tsx`, but they are separate components
 * with separate token sets — this file only touches `tt-*` / `p-plain-*` ids
 * and `./tokens.json`.
 *
 * EVIDENCE BOUNDARY (coordinator ruling): the headless API reads TEXT spans
 * only — the pills are Views — so ALL color assertions run through fixture
 * probes bound to the component's own tooltip/rich-tooltip token nodes (the
 * snackbar.test.tsx precedent). They verify the bound leaves' values and
 * reactivity, NOT that the real nodes visually render those colors. Probes are
 * queried as `id:<probeID> >> text:<probeID>` and carry every resolved value
 * as the probe's color.
 */

import { expect, open, test } from "nsh/test";

import {
  TOOLTIP_CARET_HEIGHT,
  TOOLTIP_CARET_SQUARE,
  TOOLTIP_CARET_WIDTH,
  TOOLTIP_TRANSIENT_MS,
  tooltipCaretGeometry,
  tooltipPillPlacement,
} from "../../../src/components/tooltip/index";
import { TOOLTIP_TOKENS } from "../../../src/components/tooltip/tokens";
import type { BaseTheme, TokenNode } from "../../../src/foundation/material-theme";
import { TOKEN_META, tokenPath } from "../../../src/foundation/material-theme";
import data from "../../../src/components/tooltip/tokens.json";

/** The role PATH a REFERENCE-form token default resolves to, without a mounted
 * app: a reference returns the token NODE and never calls it, so a
 * BaseTheme-shaped stub whose `sys.color.<role>` leaves carry their path is
 * enough (role VALUES still go through the fixture probes). */
const referencedRole = (def: unknown): string => {
  const nodes = new Proxy(
    {},
    {
      get: (_target, key) => ({
        [TOKEN_META]: {
          path: `sys.color.${String(key)}`,
          segments: ["sys", "color", String(key)],
        },
      }),
    },
  );
  const stub = { sys: { color: nodes } } as unknown as BaseTheme;
  return tokenPath((def as (md: BaseTheme) => TokenNode<string>)(stub));
};

/** The DEFINITION tree read as its contract shape: the exported defaults are
 * typed `ComponentDefaults<…>` (every leaf may be a literal, a reference or a
 * derive), which cannot be indexed field by field — the tests pin the SHAPE,
 * and the values are read in a mounted scope (the fixture probes). */
interface PlainDefaultsRead {
  container: { color: unknown; shape: string };
  supportingText: {
    color: unknown;
    font: unknown;
    lineHeight: unknown;
    size: unknown;
    tracking: unknown;
    weight: unknown;
    type: unknown;
  };
}
const PLAIN = TOOLTIP_TOKENS as unknown as PlainDefaultsRead;

/** baseline data (src/foundation/tokens/color.json) light/dark values the assertions below pin to (spanStyle
 * reports `#rrggbbaa`; the baseline data stores 6-digit hex the engine
 * normalizes). */
const LIGHT = {
  inverseSurface: "#322f35ff",
  inverseOnSurface: "#f5eff7ff",
  surfaceContainer: "#f3edf7ff",
  onSurfaceVariant: "#49454fff",
  primary: "#6750a4ff",
};
const DARK = {
  inverseSurface: "#e6e0e9ff",
  inverseOnSurface: "#322f35ff",
  surfaceContainer: "#211f26ff",
  onSurfaceVariant: "#cac4d0ff",
  primary: "#d0bcffff",
};

/** Layer color at the pressed state-layer alpha (0.1 → `1a` on ff). */
const pressed = (layer: string) => `${layer.slice(0, 7)}1a`;

const probe = (app: { spanStyle(id: string): { color?: string } }, id: string) =>
  app.spanStyle(`id:${id} >> text:${id}`).color;

/* ─── positive controls FIRST (the checkbox unwired-onPress precedent) ─── */

test("positive control: a long press reveals the plain tooltip and a wrapper press hides it", async () => {
  const app = await open("../../../playground/fixtures/tooltip.tsx", { clock: {} });
  expect(app.shows("id:tt-plain-tooltip")).toBe(false);
  // The touch reveal (hub §Behavior "tap and hold the element on mobile").
  await app.longPress("id:tt-plain");
  await app.waitFor("id:tt-plain-tooltip");
  expect(app.texts()).toContain("Copy settings");
  // The wrapper-tap hide (the pill itself takes no touches — the press
  // reaches the wrapper and flips it off).
  await app.press("id:tt-plain");
  await app.waitFor("id:tt-plain-tooltip", { state: "gone" });
  // Reveal again cleanly (fresh enter, fresh timer).
  await app.longPress("id:tt-plain");
  await app.waitFor("id:tt-plain-tooltip");
  await app.press("id:tt-plain");
  await app.waitFor("id:tt-plain-tooltip", { state: "gone" });
});

/* ─── the plain tooltip: hover reveal + transient timing ─── */

test("the plain tooltip reveals on hover and lingers 1.5s after the pointer leaves (web)", async () => {
  const app = await open("../../../playground/fixtures/tooltip.tsx", { platform: "web", clock: {} });
  expect(app.shows("id:tt-plain-tooltip")).toBe(false);
  // Hub §Behavior: "hover on the parent element on desktop".
  await app.hover("id:tt-plain");
  await app.waitFor("id:tt-plain-tooltip");
  // While the pointer RESTS on the wrapper the tooltip stays (the timer
  // suspends — hub desktop placement: "remain visible while moving within
  // the target region").
  await app.wait(600);
  expect(app.shows("id:tt-plain-tooltip")).toBe(true);
  // Leaving the wrapper starts the 1.5s linger (hub: tooltips "disappear
  // 1.5 seconds after navigating away from the target region" — androidx
  // dismisses on Exit immediately; the hub wins).
  await app.hover("id:tt-hover-away");
  // Manual clock: the linger timer only runs as the clock moves it —
  // push past the 1.5s linger + the 200ms exit fade.
  await app.clock.runFor(1600);
  await app.waitFor("id:tt-plain-tooltip", { state: "gone", timeout: 3500 });
});

test("the plain tooltip auto-hides after the 1500ms transient duration (touch)", async () => {
  const app = await open("../../../playground/fixtures/tooltip.tsx", { clock: {} });
  await app.longPress("id:tt-plain");
  await app.waitFor("id:tt-plain-tooltip");
  // No hover on a phone platform: the transient timer runs from the
  // reveal (1500ms) + the 200ms exit fade.
  await app.wait(300);
  expect(app.shows("id:tt-plain-tooltip")).toBe(true);
  // Manual clock: push from reveal+300ms past the 1500ms transient + fade.
  await app.clock.runFor(1400);
  await app.waitFor("id:tt-plain-tooltip", { state: "gone", timeout: 3500 });
});

/* ─── the rich tooltip: persistence matrix ─── */

/* ─── the mid-show persistence flips (fixture signals) ─── */

/* ─── resolver probes (evidence boundary — the bound token nodes) ─── */

test("the pill's own Text renders the supporting-text type aggregate (bodySmall 12/16/400/0.4)", async () => {
  const app = await open("../../../playground/fixtures/tooltip.tsx", { clock: {} });
  await app.longPress("id:tt-plain");
  await app.waitFor("id:tt-plain-tooltip");
  // The REAL consumer: the label span of the mounted pill, not a probe — the
  // aggregate TextStyle is what the Text was styled with (a `type` row that
  // never reached the Text would leave the headless default).
  const label = app.spanStyle("text:Copy settings");
  expect(label.fontSize).toBe(12);
  expect(label.fontWeight).toBe(400);
  // The aggregate's line height / tracking (fields spanStyle does not report)
  // ride the fixture's caption of the resolved token value.
  await app.waitUntil(() => app.texts().includes("plain 12/16/400/0.4"));
});

test("a themed COLUMN override reaches the pill's Text, and the type aggregate follows", async () => {
  const app = await open("../../../playground/fixtures/tooltip.tsx", { clock: {} });
  // The tt-cols tile renders under a provider overriding the five COLUMN
  // leaves (size 20 / weight 700 / lineHeight 28 / tracking 2).
  await app.longPress("id:tt-cols");
  await app.waitFor("id:tt-cols-tooltip");
  const label = app.spanStyle("text:Columns plain");
  expect(label.fontSize).toBe(20);
  expect(label.fontWeight).toBe(700);
});

test("a themed AGGREGATE override replaces the derived type row and wins over the columns", async () => {
  const app = await open("../../../playground/fixtures/tooltip.tsx", { clock: {} });
  // tt-agg assigns `supportingText.type` directly (13/14/w300) with NO column
  // override — an assignment at the aggregate path replaces the derived leaf.
  await app.longPress("id:tt-agg");
  await app.waitFor("id:tt-agg-tooltip");
  const label = app.spanStyle("text:Aggregate plain");
  expect(label.fontSize).toBe(13);
  expect(label.fontWeight).toBe(300);
});

test("resolver probes: the plain inverse family (light)", async () => {
  const app = await open("../../../playground/fixtures/tooltip.tsx", { clock: {} });
  // NO direct resolver calls here: the retired `role()` getter is gone; the scoped tree is unthemed in test scope even
  // with a fixture open (values ride probes only — the R2 ruling), and
  // withAlpha on the undefined role would throw. The
  // themed probes below carry EVERY resolver field (the shape is implied by
  // their coverage — the snackbar.test.tsx precedent).
  // md.comp.plain-tooltip.container.color = md.sys.color.inverse-surface.
  expect(probe(app, "p-plain-container")).toBe(LIGHT.inverseSurface);
  // supporting-text.color = md.sys.color.inverse-on-surface.
  expect(probe(app, "p-plain-text")).toBe(LIGHT.inverseOnSurface);
});

test("theme switching: the plain resolvers follow the system appearance", async () => {
  const app = await open("../../../playground/fixtures/tooltip.tsx", { clock: {} });
  expect(probe(app, "p-plain-container")).toBe(LIGHT.inverseSurface);
  await app.setColorScheme("dark");
  await app.waitUntil(() => probe(app, "p-plain-container") === DARK.inverseSurface);
  await app.waitUntil(() => probe(app, "p-plain-text") === DARK.inverseOnSurface);
  await app.setColorScheme("light");
});

/* ─── token pins (the 9 spec rows) + data pins (the measured geometry) ─── */

/** Every leaf path of a definition object, prefixed with its namespace (the
 * token-naming guard's helper — repeated here because src/ owns no test
 * imports). */
const leafPaths = (defaults: Record<string, unknown>, namespace: string[]) => {
  const paths: string[] = [];
  const walk = (group: Record<string, unknown>, prefix: string[]) => {
    for (const key of Object.keys(group)) {
      const value = group[key];
      if (value !== null && typeof value === "object" && !("derive" in value)) {
        walk(value as Record<string, unknown>, [...prefix, key]);
      } else {
        paths.push(prefix.concat(key).join("."));
      }
    }
  };
  walk(defaults, namespace);
  return paths;
};

test("the plain set publishes ALL 9 md.comp.plain-tooltip rows as comp.plainTooltip.*", () => {
  // The hub's own row names, camelCased: the container's two rows (color AND
  // shape) and the seven supporting-text rows (color + the five columns + the
  // composite `type`).
  expect(leafPaths(PLAIN as unknown as Record<string, unknown>, ["comp", "plainTooltip"])).toEqual([
    "comp.plainTooltip.container.color",
    "comp.plainTooltip.container.shape",
    "comp.plainTooltip.supportingText.color",
    "comp.plainTooltip.supportingText.font",
    "comp.plainTooltip.supportingText.lineHeight",
    "comp.plainTooltip.supportingText.size",
    "comp.plainTooltip.supportingText.tracking",
    "comp.plainTooltip.supportingText.weight",
    "comp.plainTooltip.supportingText.type",
  ]);
  // The two COLOR rows are live role references (values ride the probes).
  expect(referencedRole(PLAIN.container.color)).toBe("sys.color.inverseSurface");
  expect(referencedRole(PLAIN.supportingText.color)).toBe(
    "sys.color.inverseOnSurface",
  );
  // container.shape = md.sys.shape.corner.extra-small — the spec row, moved
  // out of tokens.json into the definition.
  expect(PLAIN.container.shape).toBe("extraSmall");
  // The five type COLUMNS stay independently addressable leaves.
  const row = PLAIN.supportingText as unknown as Record<string, unknown>;
  for (const column of ["font", "lineHeight", "size", "tracking", "weight"]) {
    expect(column in row).toBe(true);
  }
  // …and the hub's TYPOGRAPHY row is a DERIVATION over them (a plain sys
  // reference here would leave a column override dead).
  expect(typeof row.type).toBe("object");
  expect("derive" in (row.type as object)).toBe(true);
});

test("data pins: the plain measurements neither source publishes as tokens stay JSON", () => {
  const container = data.plain.container as unknown as {
    minHeight: number;
    minWidth: number;
    paddingH: number;
    paddingV: number;
    maxWidth: number;
  };
  // The spec rows moved into ./tokens.ts — the JSON must not keep a second
  // copy of them (single source of truth).
  expect("shape" in container).toBe(false);
  expect("typeRole" in (data.plain.supportingText as object)).toBe(false);
  // Measurements: height 24dp (8 + 16 + 8), androidx min-width 40.
  expect(container.minHeight).toBe(24);
  expect(container.minWidth).toBe(40);
  // PlainTooltipContentPadding 8h/4v (androidx; the hub table's 8).
  expect(container.paddingH).toBe(8);
  expect(container.paddingV).toBe(4);
  // plainTooltipMaxWidth 200 — recorded, NOT applied (notApplied).
  expect(container.maxWidth).toBe(200);
});

test("data pins: the transient duration is the hub/androidx 1500ms", () => {
  const transient = data.behavior.transient as unknown as { durationMs: number };
  // androidx BasicTooltipDefaults.TooltipDuration = 1500L + the hub's
  // "disappear 1.5 seconds after navigating away".
  expect(transient.durationMs).toBe(1500);
  // The shared export rides the same row.
  expect(TOOLTIP_TRANSIENT_MS).toBe(1500);
});

/* ─── platform branches (snackbar precedent) ─── */

/* ─── the caret (androidx surface — pure resolvers + real-frame probes) ─── */

/** Reads a fixture caret caption (`<id>:x,y` — the caret's REAL laid-out
 * origin within the pill, written by `caretOnLayout`; the icon-button
 * DynamicGeometryProbe precedent). */
const caretFrame = (app: { texts(): string[] }, id: string) => {
  const hit = app.texts().find((t) => t.startsWith(`${id}:`));
  if (hit == null) throw new Error(`caret caption ${id} is not on screen`);
  return hit.slice(id.length + 1);
};

test("caret geometry: the four placements pin the androidx 16×8 caret on the anchor-facing edge (pure resolvers)", () => {
  // androidx TooltipDefaults.caretSize = DpSize(16.dp, 8.dp); the rotated
  // square's diagonal is the 16 base, its half-diagonal the 8 protrusion.
  expect(TOOLTIP_CARET_WIDTH).toBe(16);
  expect(TOOLTIP_CARET_HEIGHT).toBe(8);
  expect(Math.abs(TOOLTIP_CARET_SQUARE - 16 / Math.SQRT2)).toBeLessThan(1e-9);
  const half = TOOLTIP_CARET_SQUARE / 2;

  // Above: caret on the pill's bottom edge, midpoint, apex down.
  const above = tooltipCaretGeometry("above");
  expect(above.edge).toBe("bottom");
  expect(above.inset).toEqual({ left: "50%", bottom: -half });
  expect(above.translate).toEqual({ x: -half, y: 0 });

  // Below: mirrored to the top edge (the protruding top half).
  const below = tooltipCaretGeometry("below");
  expect(below.edge).toBe("top");
  expect(below.inset).toEqual({ left: "50%", top: -half });
  expect(below.translate).toEqual({ x: -half, y: 0 });

  // Start: pill left of the anchor — caret on the TRAILING (right) edge,
  // vertically centered.
  const start = tooltipCaretGeometry("start");
  expect(start.edge).toBe("trailing");
  expect(start.inset).toEqual({ top: "50%", right: -half });
  expect(start.translate).toEqual({ x: 0, y: -half });

  // End: caret on the LEADING (left) edge.
  const end = tooltipCaretGeometry("end");
  expect(end.edge).toBe("leading");
  expect(end.inset).toEqual({ top: "50%", left: -half });
  expect(end.translate).toEqual({ x: 0, y: -half });

  for (const g of [above, below, start, end]) {
    expect(g.base).toBe(16);
    expect(g.protrusion).toBe(8);
    expect(g.squareSide).toBe(TOOLTIP_CARET_SQUARE);
    expect(g.rotationDeg).toBe(45);
  }

  // An absolute along-edge offset (the rich pill's anchor mid) moves the
  // caret center there — the box's left/top inset shifts back by half so
  // its CENTER lands on the offset, and the translate correction drops.
  const anchored = tooltipCaretGeometry("above", 24);
  expect(anchored.inset).toEqual({ left: 24 - half, bottom: -half });
  expect(anchored.translate).toEqual({ x: 0, y: 0 });
});

test("caret placement: the pill frame follows the placement (pure resolvers)", () => {
  // The 4dp anchor gap rides the FACING side on every placement (androidx
  // SpacingBetweenTooltipAndAnchor), and the side placements vertically
  // center via top 50% + the pill's half height (12 = the plain 24dp
  // frame's half).
  expect(tooltipPillPlacement(undefined)).toEqual({
    class: "absolute bottom-full z-50 self-center",
    style: { marginBottom: 4 },
  });
  expect(tooltipPillPlacement("above")).toEqual(tooltipPillPlacement(undefined));
  expect(tooltipPillPlacement("below")).toEqual({
    class: "absolute top-full z-50 self-center",
    style: { marginTop: 4 },
  });
  expect(tooltipPillPlacement("start", { halfHeight: 12 })).toEqual({
    class: "absolute right-full z-50",
    style: { top: "50%", transform: [{ translateY: -12 }], marginRight: 4 },
  });
  expect(tooltipPillPlacement("end", { halfHeight: 12 })).toEqual({
    class: "absolute left-full z-50",
    style: { top: "50%", transform: [{ translateY: -12 }], marginLeft: 4 },
  });
  // The rich pill keeps its leading alignment above/below (androidx
  // rememberRichTooltipPositionProvider anchors x at the anchor's left).
  expect(tooltipPillPlacement("above", { align: "leading" }).class).toBe(
    "absolute bottom-full z-50 left-0",
  );
  expect(tooltipPillPlacement("below", { align: "leading" }).class).toBe(
    "absolute top-full z-50 left-0",
  );
});

test("data pins: the caret rows are transcribed field-wise (androidx caretSize)", () => {
  const caret = data.behavior.caret as unknown as {
    size: { width: number; height: number };
    placements: string[];
  };
  // androidx TooltipDefaults.caretSize = DpSize(16.dp, 8.dp).
  expect(caret.size.width).toBe(16);
  expect(caret.size.height).toBe(8);
  // The placements the androidx caret samples exercise.
  expect(caret.placements).toContain("above");
  expect(caret.placements).toContain("below");
  expect(caret.placements).toContain("start");
  expect(caret.placements).toContain("end");
});

test("the controlled plain tooltip shows and hides from open alone — no timer, no hover wiring", async () => {
  const app = await open("../../../playground/fixtures/tooltip.tsx", { platform: "web", clock: {} });
  expect(app.shows("id:tt-manual-tooltip")).toBe(false);
  await app.press("id:tt-manual-toggle");
  await app.waitFor("id:tt-manual-tooltip");
  // No `caret` prop → caret-less (androidx's null default).
  expect(app.shows("id:tt-manual-caret")).toBe(false);
  // Controlled mode runs NO transient timer: pushed well past the 1500
  // default, the tooltip is still up (a timer regression hides it under
  // the clock).
  await app.wait(600);
  await app.clock.runFor(1400);
  expect(app.shows("id:tt-manual-tooltip")).toBe(true);
  await app.press("id:tt-manual-toggle");
  await app.waitFor("id:tt-manual-tooltip", { state: "gone" });
  // And no hover wiring while closed (controlled wrappers carry no
  // hover/long-press handlers — the caller owns visibility).
  await app.hover("id:tt-manual");
  await app.wait(200);
  expect(app.shows("id:tt-manual-tooltip")).toBe(false);
});

test("the caret mounts per placement and the default stays caret-less", async () => {
  const app = await open("../../../playground/fixtures/tooltip.tsx", { clock: {} });
  // The pre-existing plain tooltip has no `caret` prop: pill without a
  // caret (androidx caretShape default null — backward compatible).
  await app.longPress("id:tt-plain");
  await app.waitFor("id:tt-plain-tooltip");
  expect(app.shows("id:tt-plain-caret")).toBe(false);
  await app.press("id:tt-plain");
  await app.waitFor("id:tt-plain-tooltip", { state: "gone" });
  // One caret per placement, mounting and hiding with its pill.
  for (const p of ["above", "below", "start", "end"]) {
    await app.longPress(`id:tt-caret-${p}`);
    await app.waitFor(`id:tt-caret-${p}-caret`);
    await app.press(`id:tt-caret-${p}`);
    await app.waitFor(`id:tt-caret-${p}-caret`, { state: "gone" });
  }
});

test("ONE plain tooltip instance follows every caret placement flip after mount", async () => {
  const app = await open("../../../playground/fixtures/tooltip.tsx", { clock: {} });
  await app.longPress("id:tt-caret-cycle-tip");
  await app.waitFor("id:tt-caret-cycle-tip-caret");
  // above: caret at the pill's bottom edge — y = 24 (the fixed plain
  // pill height) − square half 5.66 → 18.
  expect(caretFrame(app, "c-plain-caret").endsWith(",18")).toBe(true);
  // below → the caret jumps to the TOP edge: y = −5.66 → −6. A body
  // capture of the mount-time geometry would keep y at 18 here.
  await app.press("id:tt-caret-cycle");
  await app.waitUntil(() => caretFrame(app, "c-plain-caret").endsWith(",-6"));
  // start → the TRAILING edge, vertically centered: y = 12, x at the
  // pill's right (positive, past the label's width midpoint).
  await app.press("id:tt-caret-cycle");
  await app.waitUntil(() => caretFrame(app, "c-plain-caret").endsWith(",12"));
  const startFrame = caretFrame(app, "c-plain-caret");
  expect(Number(startFrame.split(",")[0])).toBeGreaterThan(0);
  // end → the LEADING edge: x flips negative, y stays centered.
  await app.press("id:tt-caret-cycle");
  await app.waitUntil(() => {
    const f = caretFrame(app, "c-plain-caret");
    return f.endsWith(",12") && Number(f.split(",")[0]) < 0;
  });
});

/* ─── keyboard focus reveal (behavior.reveal.keyboardFocus) ─── */

/* The wrapper takes presses, so it is a Tab stop on macOS/web and the
 * framework delivers onFocus/onBlur to it (elements.md §Keyboard focus) —
 * androidx BasicTooltip's keyboardBehavior channel. The dedicated fixture
 * (`playground/fixtures/tooltip-keyboard.tsx`) keeps the wrappers and the
 * Inputs after them as the ONLY stops, so one Tab is one row. */
test("the keyboard focus reveals the plain tooltip and the 1500ms transient still runs (macos)", async () => {
  const app = await open("../../../playground/fixtures/tooltip-keyboard.tsx", { platform: "macos", clock: {} });
  expect(app.shows("id:kb-plain-tooltip")).toBe(false);
  // Tab reaches the WRAPPER (the row's first stop) and its focus reveals.
  await app.keyboard.press("tab");
  await app.waitFor("id:kb-plain-tooltip");
  expect(app.texts()).toContain("Copy settings");
  // androidx's show(PreventUserInput) is neither persistent nor UserInput:
  // it still goes through withTimeout(TooltipDuration) — the focus reveal
  // keeps the 1.5s transient (only a resting pointer suspends it).
  await app.clock.runFor(1200);
  expect(app.shows("id:kb-plain-tooltip")).toBe(true);
  await app.clock.runFor(500);
  await app.waitFor("id:kb-plain-tooltip", { state: "gone", timeout: 3000 });
  // The focus never left the wrapper: a REVEAL needs a fresh focus edge,
  // not a re-render (androidx's receivedKeyboardFocus is edge-triggered).
  expect(app.shows("id:kb-plain-tooltip")).toBe(false);
});

test("tabbing off the wrapper dismisses the focus reveal, and tabbing back is a fresh edge", async () => {
  const app = await open("../../../playground/fixtures/tooltip-keyboard.tsx", { platform: "macos", clock: {} });
  // Row order: wrapper → its Input → … (the fixture keeps them adjacent, so
  // the next Tab is the blur the reveal must dismiss on: androidx's
  // `onFocusChanged` runs `state.dismiss()` when the focus that showed the
  // tooltip leaves).
  await app.keyboard.press("tab");
  await app.waitFor("id:kb-plain-tooltip");
  await app.keyboard.press("tab");
  await app.waitFor("id:kb-plain-tooltip", { state: "gone", timeout: 3000 });
  // Shift+Tab returns to the wrapper: a NEW focus edge reveals again (the
  // reveal is edge-triggered, and the dismissal reset `focusRevealed`).
  await app.keyboard.press("shift+tab");
  await app.waitFor("id:kb-plain-tooltip");
  expect(app.texts()).toContain("Copy settings");
});

test("the blur dismisses a focus reveal even while a resting pointer suspends the timer", async () => {
  const app = await open("../../../playground/fixtures/tooltip-keyboard.tsx", { platform: "macos", clock: {} });
  // A resting pointer holds the pill up INDEFINITELY (the timer suspends —
  // behavior.reveal.desktop), so if the blur path were missing the pill
  // would still be up when this test asserts it gone.
  await app.hover("id:kb-plain");
  await app.waitFor("id:kb-plain-tooltip");
  await app.keyboard.press("tab");
  await app.wait(300);
  expect(app.shows("id:kb-plain-tooltip")).toBe(true);
  await app.keyboard.press("tab");
  await app.waitFor("id:kb-plain-tooltip", { state: "gone", timeout: 3000 });
});
