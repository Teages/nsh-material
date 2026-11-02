/**
 * RichTooltip — behavior matrix, resolver probes and data pins.
 *
 * Split out of the Tooltip suite (which keeps the plain variant): the two
 * variants share one catalog screen, `playground/fixtures/tooltip.tsx`, but
 * they are separate components with separate token sets, so each family owns
 * its suite. This file drives that same fixture through the rich ids (`rt-*`)
 * and the rich probes (`p-rich-*`); the plain one (`tt-*`, `p-plain-*`) lives
 * in `../tooltip/tooltip.test.tsx`.
 */

import { expect, open, test } from "nsh/test";

import { RICH_TOOLTIP_TOKENS } from "../../../src/components/rich-tooltip/tokens";
import type { BaseTheme, TokenNode } from "../../../src/foundation/material-theme";
import { TOKEN_META, tokenPath } from "../../../src/foundation/material-theme";
import richData from "../../../src/components/rich-tooltip/tokens.json";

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

/** The DEFINITION tree read as its contract shape (see the plain suite's
 * helper): the exported defaults are typed `ComponentDefaults<…>`, so every
 * leaf may be a literal, a reference or a derive — the tests pin the SHAPE and
 * the values are read in a mounted scope (the fixture probes). */
interface RichTextDefaultRead {
  color: unknown;
  font: unknown;
  lineHeight: unknown;
  size: unknown;
  tracking: unknown;
  weight: unknown;
  type: unknown;
}
interface RichStateDefaultRead {
  labelText: { color: unknown };
  stateLayer: { color: unknown; opacity: unknown };
}
interface RichDefaultsRead {
  container: { color: unknown; elevation: unknown; shadowColor: unknown; shape: string };
  subhead: RichTextDefaultRead;
  supportingText: RichTextDefaultRead;
  action: {
    labelText: RichTextDefaultRead;
    hover: RichStateDefaultRead;
    focus: RichStateDefaultRead;
    pressed: RichStateDefaultRead;
  };
}
const RICH = RICH_TOOLTIP_TOKENS as unknown as RichDefaultsRead;

/** baseline data (src/foundation/tokens/color.json) light/dark values the assertions below pin to (spanStyle
 * reports `#rrggbbaa`; the baseline data stores 6-digit hex the engine normalizes). */
const LIGHT = {
  surfaceContainer: "#f3edf7ff",
  onSurfaceVariant: "#49454fff",
  primary: "#6750a4ff",
};
const DARK = {
  surfaceContainer: "#211f26ff",
  onSurfaceVariant: "#cac4d0ff",
  primary: "#d0bcffff",
};

/** Independent flat source-over composite (the resolver's state-layer blend
 * semantics: layer at `a` over the opaque container) — written out here so the
 * probes verify the VALUES, not the implementation. */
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

/** Reads a fixture caret caption (`<id>:x,y` — the caret's REAL laid-out origin
 * within the pill, written by `caretOnLayout`). */
const caretFrame = (app: { texts(): string[] }, id: string) => {
  const hit = app.texts().find((t) => t.startsWith(`${id}:`));
  if (hit == null) throw new Error(`caret caption ${id} is not on screen`);
  return hit.slice(id.length + 1);
};

test("positive control: the persistent rich tooltip's action fires exactly once and dismisses", async () => {
  const app = await open("../../../playground/fixtures/tooltip.tsx", { clock: {} });
  expect(app.texts()).toContain("persistent actions:0 dynamic actions:0");
  await app.longPress("id:rt-persistent");
  await app.waitFor("id:rt-persistent-action");
  await app.press("id:rt-persistent-action");
  await app.waitFor("id:rt-persistent-action", { state: "gone" });
  await app.waitFor("text:persistent actions:1 dynamic actions:0");
});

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

/** The path an ELEVATION reference default resolves to: the reference returns
 * the token NODE and never calls it, so a stub whose `sys.elevation.level2`
 * leaf carries its own path is enough. */
const referencedElevation = (def: unknown): string => {
  const leaf = {
    [TOKEN_META]: { path: "sys.elevation.level2", segments: ["sys", "elevation", "level2"] },
  };
  const stub = { sys: { elevation: { level2: leaf } } } as unknown as BaseTheme;
  return tokenPath((def as (md: BaseTheme) => TokenNode<string>)(stub));
};

/** The same, for a per-state `sys.state.<state>.stateLayerOpacity` leaf (the
 * stub reports WHICH state the default asked for, so a row that referenced the
 * wrong sys opacity would fail). */
const referencedStateOpacity = (def: unknown): string => {
  const state = new Proxy(
    {},
    {
      get: (_target, key) => {
        const path = `sys.state.${String(key)}.stateLayerOpacity`;
        return { stateLayerOpacity: { [TOKEN_META]: { path, segments: path.split(".") } } };
      },
    },
  );
  const stub = { sys: { state } } as unknown as BaseTheme;
  return tokenPath((def as (md: BaseTheme) => TokenNode<string>)(stub));
};

/** Every leaf path of a definition object, prefixed with its namespace. */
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

test("the rich set publishes 34 of the 35 hub rows as comp.richTooltip.* (surface-tint stays unpublished)", () => {
  const paths = leafPaths(RICH as unknown as Record<string, unknown>, ["comp", "richTooltip"]);
  // The four container rows.
  expect(paths).toContain("comp.richTooltip.container.color");
  expect(paths).toContain("comp.richTooltip.container.elevation");
  expect(paths).toContain("comp.richTooltip.container.shadowColor");
  expect(paths).toContain("comp.richTooltip.container.shape");
  // The three typography rows: five columns each + the derived aggregate.
  for (const row of ["subhead", "supportingText", "action.labelText"]) {
    expect(paths).toContain(`comp.richTooltip.${row}.color`);
    for (const column of ["font", "lineHeight", "size", "tracking", "weight"]) {
      expect(paths).toContain(`comp.richTooltip.${row}.${column}`);
    }
    expect(paths).toContain(`comp.richTooltip.${row}.type`);
    // `type` is the hub's aggregate of those columns — a DERIVATION.
    const group = row.split(".").reduce<Record<string, unknown>>(
      (node, segment) => node[segment] as Record<string, unknown>,
      RICH as unknown as unknown as Record<string, unknown>,
    );
    expect(typeof group.type).toBe("object");
    expect("derive" in (group.type as object)).toBe(true);
  }
  // The nine per-state action rows (three states × label color + layer
  // color + layer opacity).
  for (const state of ["hover", "focus", "pressed"]) {
    expect(paths).toContain(`comp.richTooltip.action.${state}.labelText.color`);
    expect(paths).toContain(`comp.richTooltip.action.${state}.stateLayer.color`);
    expect(paths).toContain(`comp.richTooltip.action.${state}.stateLayer.opacity`);
  }
  // 4 + 3 × 7 + 9 = 34 published rows (the 35th — the deprecated
  // surface-tint layer — is not a leaf at all).
  expect(paths.length).toBe(34);
  expect(paths.some((path) => path.toLowerCase().includes("surfacetint"))).toBe(false);
  // The deprecated row's record rides the JSON's notExposed, with the hub's
  // own wording.
  const notExposed = richData.notExposed as unknown as {
    surfaceTintLayer: { hubRow: string; reason: string };
  };
  expect(notExposed.surfaceTintLayer.hubRow).toBe(
    "md.comp.rich-tooltip.container.surface-tint-layer.color",
  );
  expect(notExposed.surfaceTintLayer.reason).toContain("Deprecated");
  expect(notExposed.surfaceTintLayer.reason).toContain(
    "please use the desired surface role directly as the container color",
  );
});

test("data pins: the rich set (palette, geometry, action) is transcribed field-wise", () => {
  const container = richData.rich.container as unknown as {
    paddingH: number;
    paddingTop: number;
    paddingBottom: number;
    pillWidth: number;
  };
  const subhead = richData.rich.subhead as unknown as { gapBelow: number };
  const text = richData.rich.supportingText as unknown as {
    gapBelowWithAction: number;
  };
  const action = richData.rich.action as unknown as {
    minHeight: number;
    hostPaddingH: number;
  };
  // The CURRENT hub set (md.comp.rich-tooltip): surface-container +
  // on-surface-variant content + primary action — NOT the legacy inverse
  // palette (legacyDelta.richPalette). The four container rows are component
  // tokens now (./tokens.ts), asserted as live references here.
  expect(referencedRole(RICH.container.color)).toBe(
    "sys.color.surfaceContainer",
  );
  expect(referencedElevation(RICH.container.elevation)).toBe(
    "sys.elevation.level2",
  );
  // shadow-color = md.sys.color.shadow — absent from the baseline scheme, so
  // the leaf publishes the documented `scrim` substitute (recorded fallback)
  // and shadowWithColor re-tints the elevation from it.
  expect(referencedRole(RICH.container.shadowColor)).toBe("sys.color.shadow");
  // container.shape = md.sys.shape.corner.medium — moved into the token.
  expect(RICH.container.shape).toBe("medium");
  // …and the JSON keeps no second copy of the three spec rows.
  expect("elevation" in container).toBe(false);
  expect("shape" in container).toBe(false);
  // Hub rich measurements: top 12 / bottom 8 / sides 16, the 280 pill width.
  expect(container.paddingH).toBe(16);
  expect(container.paddingTop).toBe(12);
  expect(container.paddingBottom).toBe(8);
  expect(container.pillWidth).toBe(280);
  // Subhead: title-small, on-surface-variant, 4dp gap to the body.
  expect(referencedRole(RICH.subhead.color)).toBe(
    "sys.color.onSurfaceVariant",
  );
  expect(subhead.gapBelow).toBe(4);
  expect("typeRole" in (richData.rich.subhead as object)).toBe(false);
  // Supporting text: body-MEDIUM (the legacy body-small is retired),
  // on-surface-variant, 16dp gap above an action.
  expect(referencedRole(RICH.supportingText.color)).toBe(
    "sys.color.onSurfaceVariant",
  );
  expect(text.gapBelowWithAction).toBe(16);
  // Action: label-large primary, 36dp min height, primary layers — the four
  // label rows and the six state-layer rows are per-state leaves now.
  expect(referencedRole(RICH.action.labelText.color)).toBe(
    "sys.color.primary",
  );
  for (const state of ["hover", "focus", "pressed"] as const) {
    const row = RICH.action[state];
    expect(referencedRole(row.labelText.color)).toBe("sys.color.primary");
    expect(referencedRole(row.stateLayer.color)).toBe("sys.color.primary");
  }
  // The state-layer OPACITY rows are the sys rows, referenced (not baked).
  for (const state of ["hover", "focus", "pressed"] as const) {
    expect(referencedStateOpacity(RICH.action[state].stateLayer.opacity)).toBe(
      `sys.state.${state}.stateLayerOpacity`,
    );
  }
  expect(action.minHeight).toBe(36);
  expect(action.hostPaddingH).toBe(12);
});

test("the pill's own Texts render the three type aggregates (subhead / supporting text / action label)", async () => {
  const app = await open("../../../playground/fixtures/tooltip.tsx", { clock: {} });
  await app.longPress("id:rt-persistent");
  await app.waitFor("id:rt-persistent-action");
  // The REAL consumers: the mounted pill's spans, not probes. title-small is
  // 14/20/w500, body-medium 14/20/w400 and label-large 14/20/w500 — the sizes
  // coincide, the WEIGHTS tell the two rows apart.
  const subhead = app.spanStyle("text:Photo archived");
  expect(subhead.fontSize).toBe(14);
  expect(subhead.fontWeight).toBe(500);
  const body = app.spanStyle("text:Moved to your archive. Changed your mind?");
  expect(body.fontSize).toBe(14);
  expect(body.fontWeight).toBe(400);
  const action = app.spanStyle("id:rt-persistent-action >> text:Undo");
  expect(action.fontSize).toBe(14);
  expect(action.fontWeight).toBe(500);
  // The aggregates' line height / tracking (fields spanStyle cannot report)
  // ride the fixture's captions of the resolved token values.
  await app.waitUntil(() => app.texts().includes("subhead 14/20/500/0.1"));
  expect(app.texts()).toContain("body 14/20/400/0.2");
  expect(app.texts()).toContain("action 14/20/500/0.1");
});

test("themed COLUMN overrides reach all three rich type rows, and the aggregates follow", async () => {
  const app = await open("../../../playground/fixtures/tooltip.tsx", { clock: {} });
  // rt-cols renders under a provider overriding every type COLUMN leaf
  // (subhead 22/w600, body 18/w700, action label 17/w700).
  await app.longPress("id:rt-cols");
  await app.waitFor("id:rt-cols-action");
  const subhead = app.spanStyle("text:Columns rich");
  expect(subhead.fontSize).toBe(22);
  expect(subhead.fontWeight).toBe(600);
  const body = app.spanStyle("text:Column body");
  expect(body.fontSize).toBe(18);
  expect(body.fontWeight).toBe(700);
  const action = app.spanStyle("id:rt-cols-action >> text:Cols");
  expect(action.fontSize).toBe(17);
  expect(action.fontWeight).toBe(700);
});

test("the action label reads the per-STATE color rows, not just the enabled one", async () => {
  const app = await open("../../../playground/fixtures/tooltip.tsx", {
    platform: "web",
    clock: {},
  });
  // rt-cols' provider paints hover red / focus green / pressed blue (all three
  // are `md.sys.color.primary` in the hub's values, so only an override makes
  // the reached ROW observable).
  await app.longPress("id:rt-cols");
  await app.waitFor("id:rt-cols-action");
  // At rest the label is the enabled row (primary) — the state rows did NOT
  // leak into the resting label.
  expect(app.spanStyle("id:rt-cols-action >> text:Cols").color).toBe(LIGHT.primary);
  // Hovering the action switches the label to action.hover.label-text.color.
  await app.hover("id:rt-cols-action");
  await app.waitUntil(
    () => app.spanStyle("id:rt-cols-action >> text:Cols").color === "#ff0000ff",
  );
});

test("the per-state action probes read their own leaves (all primary in the hub's values)", async () => {
  const app = await open("../../../playground/fixtures/tooltip.tsx", { clock: {} });
  // label rows
  expect(probe(app, "p-rich-label-hover")).toBe(LIGHT.primary);
  expect(probe(app, "p-rich-label-focus")).toBe(LIGHT.primary);
  expect(probe(app, "p-rich-label-pressed")).toBe(LIGHT.primary);
  // state-layer color rows (full alpha; the composites ride the probes above)
  expect(probe(app, "p-rich-layer")).toBe(LIGHT.primary);
  expect(probe(app, "p-rich-layer-focus")).toBe(LIGHT.primary);
  expect(probe(app, "p-rich-layer-pressed")).toBe(LIGHT.primary);
});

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

test("resolver probes: the rich surface-container family (light)", async () => {
  const app = await open("../../../playground/fixtures/tooltip.tsx", { clock: {} });
  // NO direct resolver calls here: the retired `role()` getter is gone; the scoped tree is unthemed in test scope even
  // with a fixture open (values ride probes only — the R2 ruling). The
  // themed probes below carry EVERY resolver field (the snackbar.test.tsx
  // precedent).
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

test("theme switching: the rich resolvers follow the system appearance", async () => {
  const app = await open("../../../playground/fixtures/tooltip.tsx", { clock: {} });
  expect(probe(app, "p-rich-container")).toBe(LIGHT.surfaceContainer);
  expect(probe(app, "p-rich-action")).toBe(LIGHT.primary);
  await app.setColorScheme("dark");
  await app.waitUntil(() => probe(app, "p-rich-container") === DARK.surfaceContainer);
  await app.waitUntil(() => probe(app, "p-rich-headline") === DARK.onSurfaceVariant);
  await app.waitUntil(() => probe(app, "p-rich-body") === DARK.onSurfaceVariant);
  await app.waitUntil(() => probe(app, "p-rich-action") === DARK.primary);
  await app.waitUntil(() => probe(app, "p-rich-layer") === DARK.primary);
  await app.setColorScheme("light");
});

test("the rich caret mounts per placement and clears on the next press", async () => {
  const app = await open("../../../playground/fixtures/tooltip.tsx", { clock: {} });
  // The catalog's rich-with-caret surface.
  await app.longPress("id:rt-caret");
  await app.waitFor("id:rt-caret-caret");
  await app.press("id:rt-caret");
  await app.waitFor("id:rt-caret-caret", { state: "gone" });
});

/* ─── keyboard focus reveal (tokens.json behavior.reveal.keyboardFocusRich) ─── */

/* androidx BasicTooltip's keyboardBehavior is shared by the plain and rich
 * boxes, so the rich wrapper — a Tab stop because it takes presses —
 * reveals on focus. The persistence matrix still governs the while-shown
 * timing (androidx's show(PreventUserInput) is neither persistent nor
 * UserInput): a transient one takes the 1500ms timeout, a persistent one
 * stays up until the blur. The dedicated fixture keeps the wrappers and
 * their following Inputs as the only stops (one Tab per row). */
test("the keyboard focus reveals the transient rich tooltip and its 1500ms transient runs", async () => {
  const app = await open("../../../playground/fixtures/tooltip-keyboard.tsx", { platform: "macos", clock: {} });
  // Row order: plain wrapper → plain input → rich wrapper.
  await app.keyboard.press("tab");
  await app.keyboard.press("tab");
  await app.keyboard.press("tab");
  await app.waitFor("id:kb-rich-tooltip");
  expect(app.texts()).toContain("Keyboard rich");
  await app.clock.runFor(1200);
  expect(app.shows("id:kb-rich-tooltip")).toBe(true);
  await app.clock.runFor(500);
  await app.waitFor("id:kb-rich-tooltip", { state: "gone", timeout: 3000 });
});

test("focus-within: Tab moves from the persistent wrapper to its action, which activates; the next blur dismisses", async () => {
  const app = await open("../../../playground/fixtures/tooltip-keyboard.tsx", { platform: "macos", clock: {} });
  // plain wrapper → plain input → rich wrapper → rich input → persistent wrapper.
  for (let i = 0; i < 5; i++) await app.keyboard.press("tab");
  await app.waitFor("id:kb-rich-pin-tooltip");
  // The hub's focus order moves top to bottom between the tooltip's
  // interactive elements: the next Tab reaches the action, and the wrapper's
  // blur must NOT unmount it first (the focus-within deferral).
  await app.keyboard.press("tab");
  expect(app.shows("id:kb-rich-pin-tooltip")).toBe(true);
  await app.keyboard.press("return");
  await app.waitFor("text:actions:1");
  await app.waitFor("id:kb-rich-pin-tooltip", { state: "gone", timeout: 3000 });
});

test("the keyboard focus reveals a PERSISTENT rich tooltip, which outlives the timer and the blur dismisses", async () => {
  const app = await open("../../../playground/fixtures/tooltip-keyboard.tsx", { platform: "macos", clock: {} });
  // plain wrapper → plain input → rich wrapper → rich input → persistent wrapper.
  for (let i = 0; i < 5; i++) await app.keyboard.press("tab");
  await app.waitFor("id:kb-rich-pin-tooltip");
  expect(app.texts()).toContain("Keyboard persistent rich");
  // PERSISTENT: no auto-hide timer at all — pushed well past the 1500ms
  // transient it is still up (a timer regression hides it under the clock).
  await app.clock.runFor(3000);
  expect(app.shows("id:kb-rich-pin-tooltip")).toBe(true);
  // The blur dismisses it (androidx: receivedKeyboardFocus && isVisible &&
  // !isFocused → dismiss) — but only once focus leaves the tooltip PAIR. Tab
  // first moves to the action (focus-within keeps the pill up), then to the
  // input after it, which is the blur that closes it.
  await app.keyboard.press("tab");
  expect(app.shows("id:kb-rich-pin-tooltip")).toBe(true);
  await app.keyboard.press("tab");
  await app.waitFor("id:kb-rich-pin-tooltip", { state: "gone", timeout: 3000 });
});
