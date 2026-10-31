/**
 * Targeted validation for the token-stack tooltip rebuild (R11b,
 * md.comp.plain-tooltip + md.comp.rich-tooltip): the reveal paths on the
 * real components (long press everywhere; desktop hover for the plain and
 * the TRANSIENT rich tooltip), the transient timing (the hub/androidx
 * 1500ms default; explicit windows on the rich variant), the persistent
 * actionable matrix (no timer, wrapper taps ignored, action press and
 * Escape as the paths out, mid-show persistence flips), the resolvers'
 * hub palettes (plain inverse family; rich surface-container family — the
 * legacyDelta palette change), theme-switch reactivity, data pins and the
 * platform press-feedback branches (android ripple vs ink).
 *
 * EVIDENCE BOUNDARY (coordinator ruling): the headless API reads TEXT
 * spans only — the pills are Views — so ALL color assertions run through
 * fixture probes bound to the components' own `tooltipColors` /
 * `richTooltipColors` RESOLVERS (snackbar.test.tsx precedent). They
 * verify the resolvers' values and reactivity, NOT that the real nodes
 * visually render those colors (pending the showcase / CDP runtime
 * verification wave, docs/tokens.md). Probes are queried as
 * `id:<probeID> >> text:<probeID>` and carry every resolved value as the
 * probe text's COLOR — the headless engine does not populate span
 * backgroundColor. Structure and timing constants are pinned FIELD-WISE
 * on the JSON data (pure, no theme read); behavior runs on the real
 * components in ./playground/tooltip.tsx (surfaces root-hosted per the R7-h
 * ruling). Hover steps run on `platform: "web"` opens (the headless
 * hover is desktop/web-only and REJECTS on phone platforms). 24 tests.
 *
 * CARET + CONTROLLED (androidx surface — src/tooltip.tsx §CARET/§CONTROLLED):
 * the caret's geometry is pinned through the exported PURE resolvers
 * (tooltipCaretGeometry / tooltipPillPlacement), and its REACTIVE
 * resolution — placement flips and the rich pill's async anchor
 * measurement — is asserted on the real caret's laid-out frame via the
 * fixture's `caretOnLayout` captions (the icon-button
 * DynamicGeometryProbe precedent: the headless API has no view-frame
 * read, so a body-capture regression fails the later waits).
 */

import { expect, open, test } from "nsh/test";

import {
  TOOLTIP_CARET_HEIGHT,
  TOOLTIP_CARET_SQUARE,
  TOOLTIP_CARET_WIDTH,
  TOOLTIP_TRANSIENT_MS,
  tooltipCaretGeometry,
  tooltipPillPlacement,
} from "./index";
import { TOOLTIP_TOKENS } from "./tokens";
import { RICH_TOOLTIP_TOKENS } from "../rich-tooltip/tokens";
import type { BaseTheme, TokenNode } from "../../foundation/material-theme";
import data from "./tokens.json";
import richData from "../rich-tooltip/tokens.json";

/** The role PATH a REFERENCE-form token default resolves to, without a mounted
 * app: a reference returns the token NODE and never calls it, so a
 * BaseTheme-shaped stub whose `sys.color.<role>` leaves carry their path is
 * enough (role VALUES still go through the fixture probes). */
const referencedRole = (def: unknown): string => {
  const nodes = new Proxy(
    {},
    { get: (_target, key) => ({ path: `sys.color.${String(key)}` }) },
  );
  const stub = { sys: { color: nodes } } as unknown as BaseTheme;
  return (def as (md: BaseTheme) => TokenNode<string>)(stub).path;
};

/** theme.json light/dark values the assertions below pin to (spanStyle
 * reports `#rrggbbaa`; theme.json stores 6-digit hex the engine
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

test("positive control: the persistent rich tooltip's action fires exactly once and dismisses", async () => {
  const app = await open("../../../playground/fixtures/tooltip.tsx", { clock: {} });
  expect(app.texts()).toContain("persistent actions:0 dynamic actions:0");
  await app.longPress("id:rt-persistent");
  await app.waitFor("id:rt-persistent-action");
  await app.press("id:rt-persistent-action");
  await app.waitFor("id:rt-persistent-action", { state: "gone" });
  await app.waitFor("text:persistent actions:1 dynamic actions:0");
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

test("a rich tooltip with an action stays open until dismissed (no timer, wrapper taps ignored)", async () => {
  const app = await open("../../../playground/fixtures/tooltip.tsx", { clock: {} });
  await app.longPress("id:rt-persistent");
  await app.waitFor("id:rt-persistent-action");
  // Persistence: ~1.7 s after the reveal — well past the 1500ms
  // transient — the tooltip must still be up. NO timer runs at all in
  // this state (androidx isPersistent = true with actionable content).
  await app.wait(1700);
  expect(app.shows("id:rt-persistent-tooltip")).toBe(true);
  // A wrapper tap must NOT dismiss an actionable tooltip (no accidental
  // dismissal mid-action-click); Escape and the action are its paths out.
  await app.press("id:rt-persistent");
  expect(app.shows("id:rt-persistent-tooltip")).toBe(true);
  // The action still fires exactly once and dismisses.
  await app.press("id:rt-persistent-action");
  await app.waitFor("id:rt-persistent-action", { state: "gone" });
  await app.waitFor("text:persistent actions:1 dynamic actions:0");
});

test("escape hides the persistent rich tooltip; the binding unbinds on hide", async () => {
  const app = await open("../../../playground/fixtures/tooltip.tsx", { clock: {} });
  await app.longPress("id:rt-persistent");
  await app.waitFor("id:rt-persistent-action");
  // Escape takes the dialog.tsx close path (Keyboard.dismiss() + hide);
  // the binding carries when:"always", so it would hear the key even with
  // an input focused (the tooltip itself holds none).
  await app.keyboard.press("escape");
  await app.waitFor("id:rt-persistent-action", { state: "gone" });
  // The binding unbound on hide: a second Escape is inert — the counter
  // stays at 0 (nothing re-fired), the tooltip stays gone.
  await app.keyboard.press("escape");
  expect(app.shows("id:rt-persistent-tooltip")).toBe(false);
  expect(app.texts()).toContain("persistent actions:0 dynamic actions:0");
});

test("an explicitly timed rich tooltip hides on a wrapper tap and auto-hides", async () => {
  const app = await open("../../../playground/fixtures/tooltip.tsx", { clock: {} });
  // Transient variant with an explicit 600ms window: the reveal survives
  // its own long-press release…
  await app.longPress("id:rt-timed");
  await app.waitFor("id:rt-timed-tooltip");
  // …and a wrapper tap hides it early (the no-action convenience).
  await app.press("id:rt-timed");
  await app.waitFor("id:rt-timed-tooltip", { state: "gone" });
  // Reveal again: this time the explicit timer runs out (600ms; the
  // wait's ceiling stands clear of it).
  await app.longPress("id:rt-timed");
  await app.waitFor("id:rt-timed-tooltip");
  // Manual clock: push past the explicit 600ms window.
  await app.clock.runFor(700);
  await app.waitFor("id:rt-timed-tooltip", { state: "gone", timeout: 3000 });
});

test("the transient rich tooltip reveals on hover and lingers (web)", async () => {
  const app = await open("../../../playground/fixtures/tooltip.tsx", { platform: "web", clock: {} });
  // Hover reveals a TRANSIENT rich tooltip (hub §Behavior)…
  await app.hover("id:rt-transient");
  await app.waitFor("id:rt-transient-tooltip");
  // …and leaving starts the 1.5s linger.
  await app.hover("id:tt-hover-away");
  // Manual clock: push past the 1.5s linger + the 200ms exit fade.
  await app.clock.runFor(1600);
  await app.waitFor("id:rt-transient-tooltip", { state: "gone", timeout: 3500 });
});

test("hover does NOT reveal a persistent actionable rich tooltip (hub ruling)", async () => {
  const app = await open("../../../playground/fixtures/tooltip.tsx", { platform: "web", clock: {} });
  // Hub §Persistent rich tooltips: "Hovering doesn't trigger the
  // tooltip" — only the long press (or the controlled open) reveals it.
  await app.hover("id:rt-persistent");
  await app.wait(400);
  expect(app.shows("id:rt-persistent-tooltip")).toBe(false);
  // The long-press path still works afterwards.
  await app.longPress("id:rt-persistent");
  await app.waitFor("id:rt-persistent-action");
  await app.keyboard.press("escape");
  await app.waitFor("id:rt-persistent-action", { state: "gone" });
});

/* ─── the mid-show persistence flips (fixture signals) ─── */

test("adding an action mid-show makes the rich tooltip persistent", async () => {
  const app = await open("../../../playground/fixtures/tooltip.tsx", { clock: {} });
  // Start transient (no action, the 1500 default)…
  await app.longPress("id:rt-dynamic");
  await app.waitFor("id:rt-dynamic-tooltip");
  // …and give it an action within that window: the timer effect re-runs,
  // its cleanup kills the pending timer, the tooltip goes PERSISTENT.
  await app.press("id:tt-dynamic-give-action");
  await app.waitFor("id:rt-dynamic-action");
  // The frozen-policy bug would have hidden it at ~1500ms; persistent, it
  // must still be up well past that window.
  await app.wait(1200);
  expect(app.shows("id:rt-dynamic-tooltip")).toBe(true);
  // The action is pressable while shown: it fires exactly once and
  // dismisses the tooltip.
  await app.press("id:rt-dynamic-action");
  await app.waitFor("id:rt-dynamic-action", { state: "gone" });
  await app.waitFor("text:persistent actions:0 dynamic actions:1");
});

/* ─── resolver probes (evidence boundary — the RESOLVER, not the nodes) ─── */

test("resolver probes: the plain inverse family + the rich surface-container family (light)", async () => {
  const app = await open("../../../playground/fixtures/tooltip.tsx", { clock: {} });
  // NO direct resolver calls here: `role()` is unthemed in test scope even
  // with a fixture open (values ride probes only — the R2 ruling), and
  // richTooltipColors()'s withAlpha would throw on the undefined role. The
  // themed probes below carry EVERY resolver field (the shape is implied by
  // their coverage — the snackbar.test.tsx precedent).
  // md.comp.plain-tooltip.container.color = md.sys.color.inverse-surface.
  expect(probe(app, "p-plain-container")).toBe(LIGHT.inverseSurface);
  // supporting-text.color = md.sys.color.inverse-on-surface.
  expect(probe(app, "p-plain-text")).toBe(LIGHT.inverseOnSurface);
  // md.comp.rich-tooltip.container.color = md.sys.color.surface-container
  // (legacyDelta.richPalette — the pre-rebuild pill was inverse-surface).
  expect(probe(app, "p-rich-container")).toBe(LIGHT.surfaceContainer);
  // subhead.color = on-surface-variant.
  expect(probe(app, "p-rich-headline")).toBe(LIGHT.onSurfaceVariant);
  // supporting-text.color = on-surface-variant.
  expect(probe(app, "p-rich-body")).toBe(LIGHT.onSurfaceVariant);
  // action.label-text.color = primary (all states agree).
  expect(probe(app, "p-rich-action")).toBe(LIGHT.primary);
  // action.state-layer.color is ALSO primary — the hub's rows.
  expect(probe(app, "p-rich-layer")).toBe(LIGHT.primary);
  // The ink/ripple color: the layer at the pressed alpha (0.1 → 1a).
  expect(probe(app, "p-rich-ripple")).toBe(pressed(LIGHT.primary));
});

test("resolver probes: the rich action's hover/focus state-layer blends over the surface-container pill", async () => {
  const app = await open("../../../playground/fixtures/tooltip.tsx", { clock: {} });
  // action.hover @0.08 / action.focus @0.10 (sys.state opacities).
  expect(probe(app, "p-rich-hover")).toBe(
    mix(LIGHT.surfaceContainer, LIGHT.primary, 0.08),
  );
  expect(probe(app, "p-rich-focus")).toBe(
    mix(LIGHT.surfaceContainer, LIGHT.primary, 0.1),
  );
});

test("theme switching: the resolvers (and their probes) follow the system appearance", async () => {
  const app = await open("../../../playground/fixtures/tooltip.tsx", { clock: {} });
  expect(probe(app, "p-plain-container")).toBe(LIGHT.inverseSurface);
  expect(probe(app, "p-rich-container")).toBe(LIGHT.surfaceContainer);
  expect(probe(app, "p-rich-action")).toBe(LIGHT.primary);
  await app.setColorScheme("dark");
  await app.waitUntil(() => probe(app, "p-plain-container") === DARK.inverseSurface);
  await app.waitUntil(() => probe(app, "p-plain-text") === DARK.inverseOnSurface);
  await app.waitUntil(() => probe(app, "p-rich-container") === DARK.surfaceContainer);
  await app.waitUntil(() => probe(app, "p-rich-headline") === DARK.onSurfaceVariant);
  await app.waitUntil(() => probe(app, "p-rich-body") === DARK.onSurfaceVariant);
  await app.waitUntil(() => probe(app, "p-rich-action") === DARK.primary);
  await app.waitUntil(() => probe(app, "p-rich-layer") === DARK.primary);
  await app.setColorScheme("light");
});

/* ─── data pins (pure JSON, no theme read — field-wise toBe) ─── */

test("data pins: the plain set (container + supporting text) is transcribed field-wise", () => {
  const container = data.plain.container as unknown as {
    shape: string;
    minHeight: number;
    minWidth: number;
    paddingH: number;
    paddingV: number;
    maxWidth: number;
  };
  const text = data.plain.supportingText as unknown as { typeRole: string };
  // The COLOR rows are component tokens now (not JSON):
  // md.comp.plain-tooltip.container.color = md.sys.color.inverse-surface and
  // supporting-text.color = md.sys.color.inverse-on-surface, as live
  // references (the resolved values ride the fixture probes below).
  expect(referencedRole(TOOLTIP_TOKENS.def.container)).toBe("sys.color.inverseSurface");
  expect(referencedRole(TOOLTIP_TOKENS.def.supportingText)).toBe(
    "sys.color.inverseOnSurface",
  );
  // container.shape = md.sys.shape.corner.extra-small.
  expect(container.shape).toBe("extraSmall");
  // Measurements: height 24dp (8 + 16 + 8), androidx min-width 40.
  expect(container.minHeight).toBe(24);
  expect(container.minWidth).toBe(40);
  // PlainTooltipContentPadding 8h/4v (androidx; the hub table's 8).
  expect(container.paddingH).toBe(8);
  expect(container.paddingV).toBe(4);
  // plainTooltipMaxWidth 200 — recorded, NOT applied (notApplied).
  expect(container.maxWidth).toBe(200);
  expect(text.typeRole).toBe("bodySm");
});

test("data pins: the rich set (palette change, geometry, action) is transcribed field-wise", () => {
  const container = richData.rich.container as unknown as {
    elevation: string;
    shape: string;
    paddingH: number;
    paddingTop: number;
    paddingBottom: number;
  };
  const subhead = richData.rich.subhead as unknown as {
    typeRole: string;
    gapBelow: number;
  };
  const text = richData.rich.supportingText as unknown as {
    typeRole: string;
    gapBelowWithAction: number;
  };
  const action = richData.rich.action as unknown as {
    typeRole: string;
    minHeight: number;
    hostPaddingH: number;
  };
  // The CURRENT hub set (md.comp.rich-tooltip): surface-container +
  // on-surface-variant content + primary action — NOT the legacy inverse
  // palette (legacyDelta.richPalette). The COLOR rows are component tokens
  // now (./rich-tokens.ts), asserted as live role references here.
  expect(referencedRole(RICH_TOOLTIP_TOKENS.def.container)).toBe(
    "sys.color.surfaceContainer",
  );
  expect(container.elevation).toBe("level2");
  expect(container.shape).toBe("medium");
  // Hub rich measurements: top 12 / bottom 8 / sides 16.
  expect(container.paddingH).toBe(16);
  expect(container.paddingTop).toBe(12);
  expect(container.paddingBottom).toBe(8);
  // Subhead: title-small, on-surface-variant, 4dp gap to the body.
  expect(referencedRole(RICH_TOOLTIP_TOKENS.def.subhead)).toBe(
    "sys.color.onSurfaceVariant",
  );
  expect(subhead.typeRole).toBe("titleSm");
  expect(subhead.gapBelow).toBe(4);
  // Supporting text: body-MEDIUM (the legacy body-small is retired),
  // on-surface-variant, 16dp gap above an action.
  expect(referencedRole(RICH_TOOLTIP_TOKENS.def.supportingText)).toBe(
    "sys.color.onSurfaceVariant",
  );
  expect(text.typeRole).toBe("bodyMd");
  expect(text.gapBelowWithAction).toBe(16);
  // Action: label-large primary, 36dp min height, primary layers (the four
  // label rows and the six state-layer rows collapse into one leaf each).
  expect(referencedRole(RICH_TOOLTIP_TOKENS.def.action.labelText)).toBe(
    "sys.color.primary",
  );
  expect(referencedRole(RICH_TOOLTIP_TOKENS.def.action.stateLayer)).toBe(
    "sys.color.primary",
  );
  expect(action.typeRole).toBe("labelLg");
  expect(action.minHeight).toBe(36);
  expect(action.hostPaddingH).toBe(12);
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

test("platform branches: android (native ripple) and web (ink + hover) open, act and dismiss without error", async () => {
  const android = await open("../../../playground/fixtures/tooltip.tsx", { platform: "android", clock: {} });
  await android.longPress("id:rt-persistent");
  await android.waitFor("id:rt-persistent-action");
  await android.press("id:rt-persistent-action");
  await android.waitFor("text:persistent actions:1 dynamic actions:0");

  const web = await open("../../../playground/fixtures/tooltip.tsx", { platform: "web", clock: {} });
  // The hover reveal + the ink's hover-origin tracking must not throw.
  await web.hover("id:rt-timed");
  await web.waitFor("id:rt-timed-tooltip");
  await web.press("id:rt-timed");
  await web.waitFor("id:rt-timed-tooltip", { state: "gone" });
  await web.longPress("id:rt-persistent");
  await web.waitFor("id:rt-persistent-action");
  await web.press("id:rt-persistent-action");
  await web.waitFor("text:persistent actions:1 dynamic actions:0");
});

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
  // The rich tooltip's caret too (the catalog's rich-with-caret surface).
  await app.longPress("id:rt-caret");
  await app.waitFor("id:rt-caret-caret");
  await app.press("id:rt-caret");
  await app.waitFor("id:rt-caret-caret", { state: "gone" });
});

test("the rich caret points at the anchor's center once measured, and follows a runtime anchor resize", async () => {
  const app = await open("../../../playground/fixtures/tooltip.tsx", { clock: {} });
  await app.longPress("id:rt-probe");
  await app.waitFor("id:rt-probe-caret");
  // The anchor (48dp tile) measured BEFORE the reveal: the caret's laid
  // out x = anchorMid 24 − square half 5.66 → 18. The body-capture
  // regression (or a missing measurement) freezes it at the pill's
  // midpoint fallback: left 50% of the 280 pill = 140.
  await app.waitUntil(() => caretFrame(app, "c-rt-caret").startsWith("18,"));
  // The anchor RESIZES at runtime (48 → 96 tile): anchor mid 48, caret
  // x = 48 − 5.66 → 42 — the caret follows the async re-measurement.
  await app.press("id:rt-probe-wide");
  await app.waitUntil(() => caretFrame(app, "c-rt-caret").startsWith("42,"));
  await app.press("id:rt-probe-wide");
  await app.waitUntil(() => caretFrame(app, "c-rt-caret").startsWith("18,"));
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

test("the controlled rich tooltip shows from open alone, acts, and dismisses by request (Escape/action)", async () => {
  const app = await open("../../../playground/fixtures/tooltip.tsx", { clock: {} });
  // open=false → no pill at all (the pill mounts from `shown()`, which in
  // controlled mode IS the caller's `open`).
  expect(app.shows("id:rt-manual-tooltip")).toBe(false);
  expect(app.texts()).toContain("rich manual actions:0 dismissals:0");
  // The caller's toggle is the only reveal channel: no long press, no
  // hover wiring runs in controlled mode (the wrapper carries neither).
  await app.press("id:rt-manual-toggle");
  await app.waitFor("id:rt-manual-tooltip");
  expect(app.texts()).toContain("Controlled rich");
  expect(app.texts()).toContain("The caller owns this visibility");
  // The action row is a live press target while shown.
  expect(app.enabled("id:rt-manual-action")).toBe(true);
  // Action press: runs the caller's handler once AND is a hide REQUEST —
  // onDismiss reports, and the caller closes (the fixture's canonical
  // controlled wiring). No timer is involved.
  await app.press("id:rt-manual-action");
  await app.waitFor("id:rt-manual-tooltip", { state: "gone" });
  await app.waitFor("text:rich manual actions:1 dismissals:1");
  // Reopen, then Escape: the keymap binding exists only while shown and
  // routes through the same onDismiss → the caller closes.
  await app.press("id:rt-manual-toggle");
  await app.waitFor("id:rt-manual-tooltip");
  await app.keyboard.press("escape");
  await app.waitFor("id:rt-manual-tooltip", { state: "gone" });
  await app.waitFor("text:rich manual actions:1 dismissals:2");
  // A second Escape is inert (the binding unbound on hide): no extra
  // dismissal, no re-show.
  await app.keyboard.press("escape");
  expect(app.texts()).toContain("rich manual actions:1 dismissals:2");
  // The caller's own toggle closes directly — a visibility change, not a
  // hide request, so onDismiss does NOT fire (controlled semantics).
  await app.press("id:rt-manual-toggle");
  await app.waitFor("id:rt-manual-tooltip");
  await app.press("id:rt-manual-toggle");
  await app.waitFor("id:rt-manual-tooltip", { state: "gone" });
  expect(app.texts()).toContain("rich manual actions:1 dismissals:2");
});
