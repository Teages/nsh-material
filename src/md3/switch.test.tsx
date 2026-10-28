/**
 * Targeted validation for the token-stack Switch rebuild (R4c): the
 * controlled toggle cycle (onChange true/false), disabled gating, the
 * icons contract, the state colors through the exported `switchColors`
 * resolver (fixture probes), theme-switch reactivity, the platform
 * press-feedback branches (android ripple vs ink), and the geometry /
 * color / motion / behavior data pins (field-wise).
 *
 * EVIDENCE BOUNDARY (coordinator ruling): the headless API reads TEXT
 * spans only and the switch renders none (its glyphs are Canvas icons),
 * so every color assertion runs through fixture probes bound to the
 * component's own `switchColors` RESOLVER (switch.demo.tsx) — they
 * verify the resolver's values and reactivity, NOT that the real nodes
 * visually update (pending the showcase / CDP runtime verification wave,
 * docs/tokens.md). Probes carry every resolved value as the probe text's
 * COLOR — the headless engine does not populate span
 * backgroundColor (coordinator-isolated). Probes are queried as
 * `id:<probeID> >> text:<probeID>` (a bare top-level Text testID
 * registers no span range — only nested texts do).
 */

import { expect, open, test } from "nsh/test";

import switchData from "./tokens/switch.json";
import { cornerRadius, hitSlopForTarget, withAlpha } from "./theme";

/** theme.json light/dark values the assertions below pin to (spanStyle
 * reports `#rrggbbaa`; theme.json stores 6-digit hex the engine
 * normalizes). */
const LIGHT = {
  primary: "#6750a4ff",
  onPrimary: "#ffffffff",
  primaryContainer: "#eaddffff",
  surfaceContainerHighest: "#e6e0e9ff",
  outline: "#79747eff",
  onSurface: "#1d1b20ff",
  onSurfaceVariant: "#49454fff",
  surface: "#fef7ffff",
};
const DARK = {
  primary: "#d0bcffff",
  surfaceContainerHighest: "#36343bff",
  outline: "#938f99ff",
};

/** on-surface / surface-container-highest at the disabled opacities
 * (withAlpha rounds the alpha byte): 0.12 → …1f, 0.38 → …61. */
const DISABLED = {
  onSurface: { a12: `${LIGHT.onSurface.slice(0, 7)}1f`, a38: `${LIGHT.onSurface.slice(0, 7)}61` },
  sch: {
    a12: `${LIGHT.surfaceContainerHighest.slice(0, 7)}1f`,
    a38: `${LIGHT.surfaceContainerHighest.slice(0, 7)}61`,
  },
};

const probeStyle = (app: { spanStyle(sel: string): { color: string } }, id: string) =>
  app.spanStyle(`id:${id} >> text:${id}`).color;

test("toggle cycle: presses report onChange(true) then onChange(false)", async () => {
  const app = await open("../../switch.demo.tsx");
  expect(app.texts()).toContain("plain: off");
  await app.press("id:sw-plain");
  await app.waitFor("text:plain: on");
  await app.press("id:sw-plain");
  await app.waitFor("text:plain: off");
  // A switch mounted checked toggles back and forth too.
  await app.press("id:sw-preset");
  await app.waitFor("text:preset: off");
  await app.press("id:sw-preset");
  await app.waitFor("text:preset: on");
});

test("icons contract: the icon configuration toggles like the plain one", async () => {
  const app = await open("../../switch.demo.tsx");
  await app.press("id:sw-icons");
  await app.waitFor("text:icons: on");
  await app.press("id:sw-icons");
  await app.waitFor("text:icons: off");
  // The glyph elements are Canvas (unreadable headlessly — no span
  // assertions); the 16dp sizes/colors are pinned through the JSON data
  // below (icon block) per the evidence boundary.
});

test("disabled: presses rejected, onChange never fires, resolver shows the disabled rows", async () => {
  const app = await open("../../switch.demo.tsx");
  await expect(() => app.press("id:sw-locked")).rejects.toThrow();
  expect(app.enabled("id:sw-locked")).toBe(false);
  expect(app.texts()).toContain("locked: on");
});

test("resolver probes: enabled rest colors follow the hub rows (evidence boundary: the RESOLVER, not the nodes)", async () => {
  const app = await open("../../switch.demo.tsx");
  // Selected: track primary, NO outline, handle on-primary, icon primary,
  // state layer primary (the layer = the track color — the set's own
  // no-op; the handle carries the selected feedback).
  expect(probeStyle(app, "probe-on-track")).toBe(LIGHT.primary);
  expect(probeStyle(app, "probe-on-handle")).toBe(LIGHT.onPrimary);
  expect(probeStyle(app, "probe-on-icon")).toBe(LIGHT.primary);
  expect(probeStyle(app, "probe-on-state-layer")).toBe(LIGHT.primary);
  // Unselected: track surface-container-highest, outline outline, handle
  // outline, icon surface-container-highest, state layer on-surface.
  expect(probeStyle(app, "probe-off-track")).toBe(LIGHT.surfaceContainerHighest);
  expect(probeStyle(app, "probe-off-outline")).toBe(LIGHT.outline);
  expect(probeStyle(app, "probe-off-handle")).toBe(LIGHT.outline);
  expect(probeStyle(app, "probe-off-icon")).toBe(LIGHT.surfaceContainerHighest);
  expect(probeStyle(app, "probe-off-state-layer")).toBe(LIGHT.onSurface);
});

test("resolver probes: disabled rows are per selected/unselected (selected handle surface @1, unselected on-surface @0.38)", async () => {
  const app = await open("../../switch.demo.tsx");
  // Selected disabled: track on-surface @0.12, handle
  // surface @1, icon on-surface @0.38 (no outline — pinned in the
  // color data-pins test below; the resolver's null carries no probe).
  expect(probeStyle(app, "probe-disabled-on-track")).toBe(DISABLED.onSurface.a12);
  expect(probeStyle(app, "probe-disabled-on-handle")).toBe(LIGHT.surface);
  expect(probeStyle(app, "probe-disabled-on-icon")).toBe(DISABLED.onSurface.a38);
  // Unselected disabled: track surface-container-highest @0.12, outline
  // on-surface @0.12 (androidx compositing), handle on-surface @0.38,
  // icon surface-container-highest @0.38.
  expect(probeStyle(app, "probe-disabled-off-track")).toBe(DISABLED.sch.a12);
  expect(probeStyle(app, "probe-disabled-off-outline")).toBe(DISABLED.onSurface.a12);
  expect(probeStyle(app, "probe-disabled-off-handle")).toBe(DISABLED.onSurface.a38);
  expect(probeStyle(app, "probe-disabled-off-icon")).toBe(DISABLED.sch.a38);
});

test("resolver probes: hover/focus/pressed handle colors per state; pressed state layers", async () => {
  const app = await open("../../switch.demo.tsx");
  // Selected interaction states swap the handle to primary-container.
  expect(probeStyle(app, "probe-hover-on-handle")).toBe(LIGHT.primaryContainer);
  expect(probeStyle(app, "probe-focus-on-handle")).toBe(LIGHT.primaryContainer);
  expect(probeStyle(app, "probe-pressed-on-handle")).toBe(LIGHT.primaryContainer);
  // Unselected interaction states swap the handle to on-surface-variant.
  expect(probeStyle(app, "probe-hover-off-handle")).toBe(LIGHT.onSurfaceVariant);
  expect(probeStyle(app, "probe-pressed-off-handle")).toBe(LIGHT.onSurfaceVariant);
  // The pressed state layers keep the enabled layer colors (the
  // selected one stays the track-color no-op the set defines).
  expect(probeStyle(app, "probe-pressed-on-state-layer")).toBe(LIGHT.primary);
  expect(probeStyle(app, "probe-pressed-off-state-layer")).toBe(LIGHT.onSurface);
});

test("theme switching: the resolver is reactive to the system appearance", async () => {
  const app = await open("../../switch.demo.tsx");
  expect(probeStyle(app, "probe-on-track")).toBe(LIGHT.primary);
  expect(probeStyle(app, "probe-off-outline")).toBe(LIGHT.outline);
  await app.setColorScheme("dark");
  await app.waitUntil(() => probeStyle(app, "probe-on-track") === DARK.primary);
  await app.waitUntil(() => probeStyle(app, "probe-off-track") === DARK.surfaceContainerHighest);
  await app.waitUntil(() => probeStyle(app, "probe-off-outline") === DARK.outline);
  await app.setColorScheme("light");
  await app.waitUntil(() => probeStyle(app, "probe-on-track") === LIGHT.primary);
});

test("platform branches: android (native ripple) and web (ink) press and hover without error", async () => {
  const android = await open("../../switch.demo.tsx", { platform: "android" });
  await android.press("id:sw-plain");
  await android.waitFor("text:plain: on");
  const web = await open("../../switch.demo.tsx", { platform: "web" });
  await web.press("id:sw-plain");
  await web.waitFor("text:plain: on");
  // The hover signal path (child handle colors) must not throw.
  await web.hover("id:sw-plain");
});

test("data pins: the geometry block (track 52×32/2dp/full, handle 16/24/28, icon 16, state layer 40, target 48) is transcribed field-wise", () => {
  const d = switchData as unknown as {
    track: { width: number; height: number; outlineWidth: number; shape: "full" };
    handle: {
      unselected: number;
      selected: number;
      withIcon: number;
      pressed: number;
      checkedOffsetFromStart: number;
    };
    icon: { size: number };
    stateLayer: { size: number; shape: "full" };
    behavior: { minTouchTarget: number };
  };
  // md.comp.switch.track.*
  expect(d.track.width).toBe(52);
  expect(d.track.height).toBe(32);
  expect(d.track.outlineWidth).toBe(2);
  expect(d.track.shape).toBe("full");
  expect(cornerRadius(d.track.shape, d.track.height)).toBe(16);
  // md.comp.switch.(unselected|selected|with-icon|pressed).handle.*
  expect(d.handle.unselected).toBe(16);
  expect(d.handle.selected).toBe(24);
  expect(d.handle.withIcon).toBe(24);
  expect(d.handle.pressed).toBe(28);
  // androidx ThumbNode offsets (rest inset 8/4, checked offset 24 →
  // travel 16 plain / 20 with-icon).
  expect(d.handle.checkedOffsetFromStart).toBe(24);
  expect(d.handle.checkedOffsetFromStart - (d.track.height - d.handle.unselected) / 2).toBe(16);
  expect(d.handle.checkedOffsetFromStart - (d.track.height - d.handle.withIcon) / 2).toBe(20);
  // md.comp.switch.(selected|unselected).icon.size + state-layer + target.
  expect(d.icon.size).toBe(16);
  expect(d.stateLayer.size).toBe(40);
  expect(d.stateLayer.shape).toBe("full");
  expect(d.behavior.minTouchTarget).toBe(48);
  // The 52×32 track lifts to the 48dp target with hitSlop 8 all around.
  expect(hitSlopForTarget(d.track.width, d.track.height)).toBe(8);
});

test("data pins: the color sets (selected/unselected/disabled, per-state handles) are transcribed field-wise", () => {
  const color = (switchData as unknown as {
    color: {
      selected: {
        track: string;
        trackOutline: string | null;
        handle: { rest: string; hover: string; focus: string; pressed: string };
        icon: { enabled: string };
        stateLayer: string;
      };
      unselected: {
        track: string;
        trackOutline: string;
        handle: { rest: string; hover: string; focus: string; pressed: string };
        icon: { enabled: string };
        stateLayer: string;
      };
      disabled: {
        trackOpacity: number;
        selected: {
          track: { color: string; opacity: number };
          trackOutline: null;
          handle: { color: string; opacity: number };
          icon: { color: string; opacity: number };
        };
        unselected: {
          track: { color: string; opacity: number };
          trackOutline: { color: string; opacity: number };
          handle: { color: string; opacity: number };
          icon: { color: string; opacity: number };
        };
      };
    };
  }).color;
  // Selected set: primary track, no outline, on-primary handle swapping
  // to primary-container on hover/focus/pressed, primary icon+layer.
  expect(color.selected.track).toBe("primary");
  expect(color.selected.trackOutline).toBe(null);
  expect(color.selected.handle.rest).toBe("onPrimary");
  expect(color.selected.handle.hover).toBe("primaryContainer");
  expect(color.selected.handle.focus).toBe("primaryContainer");
  expect(color.selected.handle.pressed).toBe("primaryContainer");
  expect(color.selected.icon.enabled).toBe("primary");
  expect(color.selected.stateLayer).toBe("primary");
  // Unselected set: surface-container-highest + outline track, outline
  // handle swapping to on-surface-variant, sch icon, on-surface layer.
  expect(color.unselected.track).toBe("surfaceContainerHighest");
  expect(color.unselected.trackOutline).toBe("outline");
  expect(color.unselected.handle.rest).toBe("outline");
  expect(color.unselected.handle.hover).toBe("onSurfaceVariant");
  expect(color.unselected.handle.pressed).toBe("onSurfaceVariant");
  expect(color.unselected.icon.enabled).toBe("surfaceContainerHighest");
  expect(color.unselected.stateLayer).toBe("onSurface");
  // Disabled rows (per selected/unselected, per the set) — FIELD-WISE
  // (the JSON rows carry source/androidxDelta annotations a whole-object
  // toEqual would trip over — the R2 field-wise ruling).
  expect(color.disabled.trackOpacity).toBe(0.12);
  expect(color.disabled.selected.trackOutline).toBe(null);
  expect(color.disabled.selected.track.color).toBe("onSurface");
  expect(color.disabled.selected.track.opacity).toBe(0.12);
  expect(color.disabled.selected.handle.color).toBe("surface");
  expect(color.disabled.selected.handle.opacity).toBe(1);
  expect(color.disabled.selected.icon.color).toBe("onSurface");
  expect(color.disabled.selected.icon.opacity).toBe(0.38);
  expect(color.disabled.unselected.track.color).toBe("surfaceContainerHighest");
  expect(color.disabled.unselected.track.opacity).toBe(0.12);
  expect(color.disabled.unselected.trackOutline.color).toBe("onSurface");
  expect(color.disabled.unselected.trackOutline.opacity).toBe(0.12);
  expect(color.disabled.unselected.handle.color).toBe("onSurface");
  expect(color.disabled.unselected.handle.opacity).toBe(0.38);
  expect(color.disabled.unselected.icon.color).toBe("surfaceContainerHighest");
  expect(color.disabled.unselected.icon.opacity).toBe(0.38);
  // The disabled hex values the probes assert derive from these rows.
  expect(withAlpha("#1d1b20", 0.12)).toBe(DISABLED.onSurface.a12);
  expect(withAlpha("#e6e0e9", 0.38)).toBe(DISABLED.sch.a38);
});

test("data pins: motion (androidx fastSpatial toggle, SnapSpec press, fastEffects crossfade), state-layer rendering and the deprecated/not-exposed records", () => {
  const d = switchData as unknown as {
    motion: {
      toggle: { translateSpring: string; sizeSpring: string; source: string };
      press: { source: string; applied: string };
      iconCrossfade: { applied: string };
    };
    stateLayer: { size: number; opacityMapping: string; applied: string };
    legacy: Record<string, string>;
    notExposed: {
      deprecatedPriorDesign: { handle: string; handleElevation: string; whyNotExposed: string };
      focusIndicator: { status: string };
    };
  };
  // androidx evidence: FastSpatial toggles, SnapSpec while pressed.
  expect(d.motion.toggle.translateSpring).toBe("fastSpatial");
  expect(d.motion.toggle.sizeSpring).toBe("fastSpatial");
  expect(d.motion.toggle.source).toContain("FastSpatial");
  expect(d.motion.press.source).toContain("SnapSpec");
  expect(d.motion.press.applied).toContain("1.75");
  expect(d.motion.iconCrossfade.applied).toContain("SPRING_FAST_EFFECTS");
  // The state-layer opacities resolve through sys.json, never duplicated;
  // the 40dp circle renders host-frame-clipped (recorded deviation).
  expect(d.stateLayer.opacityMapping).toContain("STATE_LAYER_OPACITY");
  expect(d.stateLayer.applied).toContain("ripple");
  expect(d.stateLayer.applied).toContain("UNBOUNDED");
  // The legacy corrections are recorded (icons 12px close → 16dp, the
  // overlay state layer → the single ripple strategy, geometry).
  expect(d.legacy.icons).toContain("12px");
  expect(d.legacy.stateLayer).toContain("overlay");
  expect(d.legacy.geometry).toContain("travel 12");
  // The old-design rows live in notExposed, not applied.
  expect(d.notExposed.deprecatedPriorDesign.handle).toContain("20dp");
  expect(d.notExposed.deprecatedPriorDesign.handleElevation).toContain("level1");
  expect(d.notExposed.deprecatedPriorDesign.whyNotExposed).toContain("two generations");
  expect(d.notExposed.focusIndicator.status).toContain("notExposed");
});
