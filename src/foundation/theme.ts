/**
 * MD3 theme resolution layer (L2): turns the design-token DATA in
 * ./tokens/*.json (plus the color values in /theme.json) into reactive,
 * structured nsh styles. Components never read tokens or hex values
 * directly — they call these helpers, so the data stays migratable (JSON)
 * and every component visuals decision flows through one place.
 *
 * Reactivity: `token()` (hence `role()`) tracks the theme and the
 * appearance, but nsh re-evaluates JSX EXPRESSIONS, not component bodies
 * (a body runs once per mount). Call role()/withAlpha/blend inside a JSX
 * expression, or behind a `computed()` the expression calls — a read
 * assigned to a top-level const in a component body freezes at mount.
 *
 * Style-first policy: everything below produces `style` values
 * (ViewStyle/TextStyle fragments), not Tailwind class names. Known
 * deviations from the token data are documented at each helper; the
 * deviation LIST lives in docs/tokens.md.
 */

import type { TextStyle, ViewStyle } from "nsh";
import { colorScheme, token } from "nsh";

import { BASELINE_REF } from "../color/baseline";
import type { RefKey } from "../color/ref";
import sys from "./tokens/sys.json";
import { pathValue, themeScope } from "./theme-scope";
import type { ColorPair, ThemeScopeNode } from "./theme-scope";

/** A theme token name accepted by [[token]] (from the generated Tokens map). */
type ThemeToken = Parameters<typeof token>[0];

/**
 * Color role names (camelCase, as the JSON data spells them) → the cssVars
 * token in /theme.json. Values live ONLY in theme.json (light + dark);
 * this map is the typed bridge for role() lookups.
 */
const ROLE_TOKEN = {
  primary: "md-primary",
  onPrimary: "md-on-primary",
  primaryContainer: "md-primary-container",
  onPrimaryContainer: "md-on-primary-container",
  secondary: "md-secondary",
  onSecondary: "md-on-secondary",
  secondaryContainer: "md-secondary-container",
  onSecondaryContainer: "md-on-secondary-container",
  tertiary: "md-tertiary",
  onTertiary: "md-on-tertiary",
  tertiaryContainer: "md-tertiary-container",
  onTertiaryContainer: "md-on-tertiary-container",
  error: "md-error",
  onError: "md-on-error",
  errorContainer: "md-error-container",
  onErrorContainer: "md-on-error-container",
  surface: "md-surface",
  onSurface: "md-on-surface",
  onSurfaceVariant: "md-on-surface-variant",
  surfaceVariant: "md-surface-variant",
  surfaceContainerLowest: "md-surface-container-lowest",
  surfaceContainerLow: "md-surface-container-low",
  surfaceContainer: "md-surface-container",
  surfaceContainerHigh: "md-surface-container-high",
  surfaceContainerHighest: "md-surface-container-highest",
  surfaceDim: "md-surface-dim",
  surfaceBright: "md-surface-bright",
  surfaceTint: "md-surface-tint",
  inverseSurface: "md-inverse-surface",
  inverseOnSurface: "md-inverse-on-surface",
  inversePrimary: "md-inverse-primary",
  outline: "md-outline",
  outlineVariant: "md-outline-variant",
  scrim: "md-scrim",
} as const satisfies Record<string, ThemeToken>;

/** A system color role (`"primary"`, `"onSecondaryContainer"`, …). */
export type RoleName = keyof typeof ROLE_TOKEN;

/** Every system color role, in ROLE_TOKEN order. */
export const ROLE_NAMES = Object.keys(ROLE_TOKEN) as RoleName[];

/**
 * The current value of a color role (reactive: follows theme + appearance).
 *
 * Resolution walks the scope chain (./theme-scope) once per read, nearest
 * first, and each scope may answer in either of two ways:
 * 1. an explicit `sys.color.<role>` assignment (a literal string, which is
 *    appearance-agnostic, or a `{ light, dark }` pair) — most specific;
 * 2. its scheme, which assigns all 34 roles at once.
 * Above every scope this is exactly `token()` — byte-identical to the
 * pre-dynamic-color library. `role()` and `useMaterialTheme().sys.color`
 * (./material-theme) both come through here, so their values cannot drift.
 */
export function role(name: RoleName): string {
  return roleIn(themeScope(), name);
}

/** [[role]] bound to one scope (what the accessor tree needs). */
export function roleIn(node: ThemeScopeNode | null, name: RoleName): string {
  for (let scope = node; scope !== null; scope = scope.parent) {
    const value = roleAtScope(scope, name);
    if (value !== undefined) return value;
    if (scope.reset()) break;
  }
  return token(ROLE_TOKEN[name]);
}

/**
 * What ONE scope provides for a color role: its explicit `sys.color.<role>`
 * assignment (a literal or a light/dark pair) or, failing that, its scheme
 * (a bulk assignment of all 34 roles). `undefined` = this scope says nothing.
 *
 * This is the per-scope half of [[roleIn]], shared with the token resolver
 * (./material-theme's `sys` scope hook), so a nearer `scheme` and a nearer
 * per-token assignment are ordered identically everywhere.
 */
export function roleAtScope(scope: ThemeScopeNode, name: RoleName): string | undefined {
  const assigned = pathValue(scope.overrides(), ["sys", "color", name]);
  if (assigned !== undefined) return asColor(assigned);
  const scheme = scope.scheme();
  if (scheme !== null) return scheme[colorScheme() === "dark" ? "dark" : "light"][name];
  return undefined;
}

/** A `sys.color.*` assignment (a literal or a light/dark pair) as one value. */
export function asColor(value: unknown): string {
  if (typeof value === "string") return value;
  const pair = value as ColorPair;
  return colorScheme() === "dark" ? pair.dark : pair.light;
}

/**
 * The value of a reference tone (`md.ref.palette.primary40`) in the nearest
 * scope: an explicit `ref.palette.*` assignment, else the scope's scheme
 * ladder, else the published baseline ladder (./color/baseline).
 */
export function refValue(key: RefKey): string {
  return refIn(themeScope(), key);
}

/** [[refValue]] bound to one scope. */
export function refIn(node: ThemeScopeNode | null, key: RefKey): string {
  for (let scope = node; scope !== null; scope = scope.parent) {
    const value = refAtScope(scope, key);
    if (value !== undefined) return value;
    if (scope.reset()) break;
  }
  return BASELINE_REF[key];
}

/** What ONE scope provides for a reference tone (explicit assignment, else its
 * scheme's ladder); the per-scope half of [[refIn]]. */
export function refAtScope(scope: ThemeScopeNode, key: RefKey): string | undefined {
  const assigned = pathValue(scope.overrides(), ["ref", "palette", key]);
  if (assigned !== undefined) return asColor(assigned);
  const scheme = scope.scheme();
  if (scheme !== null) return scheme.ref[key];
  return undefined;
}

/** Parses `#rgb`, `#rrggbb` or `#rrggbbaa` to [r, g, b, a]; null if not hex. */
function parseHex(color: string): [number, number, number, number] | null {
  const m = /^#([0-9a-f]{3,8})$/i.exec(color.trim());
  if (!m) return null;
  let h = m[1];
  if (h.length === 3 || h.length === 4) {
    h = h
      .split("")
      .map((c) => c + c)
      .join("");
  }
  if (h.length !== 6 && h.length !== 8) return null;
  const r = parseInt(h.slice(0, 2), 16);
  const g = parseInt(h.slice(2, 4), 16);
  const b = parseInt(h.slice(4, 6), 16);
  const a = h.length === 8 ? parseInt(h.slice(6, 8), 16) / 255 : 1;
  return [r, g, b, a];
}

const hex2 = (n: number) =>
  Math.max(0, Math.min(255, Math.round(n)))
    .toString(16)
    .padStart(2, "0");

/**
 * `color` at `opacity` (0..1), as an 8-digit hex string (the engine and the
 * test spanStyle both speak `#rrggbbaa`). The result's alpha is the
 * color's own alpha MULTIPLIED by `opacity` (md.sys opacity semantics:
 * a component token's opacity scales its color) — never a source-over
 * composite of the same color, which would force full opacity. Non-hex
 * colors (already-rgba strings from elsewhere) pass through unchanged.
 */
export function withAlpha(color: string, opacity: number): string {
  const p = parseHex(color);
  if (!p) return color;
  const a = Math.max(0, Math.min(1, opacity));
  return `#${hex2(p[0])}${hex2(p[1])}${hex2(p[2])}${hex2(p[3] * a * 255)}`;
}

/**
 * Flat source-over composite of `overlay` at `overlayAlpha` over an
 * OPAQUE `container`, as `#rrggbb`. For opaque containers this equals the
 * spec's "state layer sandwich" (container → on-* layer → content)
 * pixel-for-pixel under standard alpha compositing; semi-transparent
 * containers must use the overlay approach instead (see
 * stateLayerBackground). Runtime pixel-equality is recorded as a
 * verification TODO in docs/tokens.md, not as an established fact.
 */
export function blend(container: string, overlay: string, overlayAlpha: number): string {
  const c = parseHex(container);
  const o = parseHex(overlay);
  if (!c || !o) return container;
  const a = o[3] * Math.max(0, Math.min(1, overlayAlpha));
  return `#${hex2(o[0] * a + c[0] * (1 - a))}${hex2(o[1] * a + c[1] * (1 - a))}${hex2(
    o[2] * a + c[2] * (1 - a),
  )}`;
}

/** Shape corner tokens (sys.json shape.corner keys). */
export type CornerToken = keyof typeof sys.shape.corner;

/**
 * A corner radius in pt. `"full"` resolves to half the container's smaller
 * side (pass the known height for fixed-height containers); the renderer
 * clamps anything larger to the same value, but an exact number keeps
 * CSS transitions interpolating through visible steps (9999 jumps).
 */
export function cornerRadius(corner: CornerToken | "full", containerMinSide: number): number {
  if (corner === "full") return containerMinSide / 2;
  return sys.shape.corner[corner];
}

/** [[cornerRadius]]'s fixed corner honouring `sys.shape.corner.*` assignments
 * in the nearest scope. */
export function cornerIn(node: ThemeScopeNode | null, corner: CornerToken): number {
  for (let scope = node; scope !== null; scope = scope.parent) {
    const value = cornerAtScope(scope, corner);
    if (value !== undefined) return value;
    if (scope.reset()) break;
  }
  return sys.shape.corner[corner];
}

/** What ONE scope assigns to a fixed corner radius (`undefined` = nothing). */
export function cornerAtScope(scope: ThemeScopeNode, corner: CornerToken): number | undefined {
  return pathValue(scope.overrides(), ["sys", "shape", "corner", corner]) as number | undefined;
}

/** Elevation level names (sys.json elevation.levels keys). */
export type ElevationLevel = keyof typeof sys.elevation.levels;

/** The style fragment for an elevation level (empty for level 0). */
export function elevationStyle(level: ElevationLevel): ViewStyle {
  const shadow = sys.elevation.levels[level].boxShadow;
  return shadow ? { boxShadow: shadow } : {};
}

/** Typescale role names (sys.json type.baseline keys). */
export type TypeRole = keyof typeof sys.type.baseline;

/** The two type-style sets of the M3 scale. */
export type TypeSet = "baseline" | "emphasized";

/** The full text style of a typescale role (size, line height, weight, tracking). */
export function typeStyle(r: TypeRole, set: TypeSet = "baseline"): TextStyle {
  const row = sys.type[set][r];
  return {
    fontSize: row.size,
    lineHeight: row.lineHeight,
    fontWeight: row.weight,
    letterSpacing: row.tracking,
  };
}

/** [[typeStyle]] honouring `sys.type.<role>` assignments in the nearest scope.
 * A type style is ONE token, but the token resolver merges its fields: an
 * assignment of `{ fontWeight }` keeps the baseline size/leading/tracking,
 * while a whole `TextStyle` replaces every field it names. */
export function typeIn(
  node: ThemeScopeNode | null,
  r: TypeRole,
  set: TypeSet = "baseline",
): TextStyle {
  for (let scope = node; scope !== null; scope = scope.parent) {
    const value = typeAtScope(scope, r);
    if (value !== undefined) return value;
    if (scope.reset()) break;
  }
  return typeStyle(r, set);
}

/** What ONE scope assigns to a typescale role (`undefined` = nothing). A type
 * style is ONE token, but its fields may be overridden individually — the
 * token resolver merges the fragment field by field. */
export function typeAtScope(scope: ThemeScopeNode, r: TypeRole): TextStyle | undefined {
  return pathValue(scope.overrides(), ["sys", "type", r]) as TextStyle | undefined;
}

/** A spring from the motion physics system (mass normalized to 1). */
export interface SpringSpec {
  stiffness: number;
  damping: number;
}

/** Spring token names shared by both motion schemes. */
export type SpringToken = keyof typeof sys.motion.spring.expressive;

/** The spring parameters of a motion token ("fastSpatial", …), in the
 * expressive (GM3 default) or standard scheme. NOTE: `damping` is the
 * androidx damping FRACTION (dampingRatio ζ, 0..1 — MotionTokens.kt's
 * values), NOT the damping coefficient nsh's `Animated.spring` takes —
 * pass the spec through `springConfig()` for Animated springs. For the
 * CSS-transition projection see `springTransition`. */
export function spring(name: SpringToken, scheme: "expressive" | "standard" = "expressive"): SpringSpec {
  return sys.motion.spring[scheme][name];
}

/** A motion token as an nsh spring config (spread it over a `toValue`):
 * converts the token's damping FRACTION ζ into the damping COEFFICIENT
 * c = ζ·2·√(k·m) that `Animated.spring` integrates (its defaults 170/26
 * follow the same convention). Spreading the raw `spring()` token turns
 * ζ 0.9 into c 0.9 ≈ ζ 0.012 — a near-undamped wobble that visibly rings
 * for seconds (the split-button chevron bug this fixed). Mass defaults to
 * 1: androidx normalizes it out of the tokens. */
export function springConfig(
  name: SpringToken,
  scheme: "expressive" | "standard" = "expressive",
  mass = 1,
): { stiffness: number; damping: number; mass: number } {
  const s = spring(name, scheme);
  return {
    stiffness: s.stiffness,
    damping: s.damping * 2 * Math.sqrt(s.stiffness * mass),
    mass,
  };
}

/** Easing token names (sys.json motion.easing keys). */
export type EasingToken = keyof typeof sys.motion.easing;

/** The style-engine type of a CSS timing function. */
type TimingFunction = NonNullable<ViewStyle["transitionTimingFunction"]>;

/** An easing token as a CSS `cubic-bezier()` string. */
export function bezier(name: EasingToken): TimingFunction {
  const [x1, y1, x2, y2] = sys.motion.easing[name];
  return `cubic-bezier(${x1}, ${y1}, ${x2}, ${y2})` as TimingFunction;
}

/** Duration token names (sys.json motion.duration keys). */
export type DurationToken = keyof typeof sys.motion.duration;

/** A duration token in milliseconds. */
export function duration(name: DurationToken): number {
  return sys.motion.duration[name];
}

/**
 * Approximates a spring with a CSS transition, for properties nsh
 * transitions can animate but AnimatedValue cannot bind (borderRadius,
 * backgrounds). The token data keeps the TRUE spring; this projection is
 * a documented deviation, NOT the spring itself:
 * - duration = time for the envelope to enter the ±2% band:
 *   underdamped t = −ln(0.02·√(1−ζ²)) / (ζ·ω), else 5.8/ω (ζ ≥ 1);
 *   ω = √stiffness, ζ = damping.
 * - overshoot m = e^(−ζπ/√(1−ζ²)) is folded into the first control
 *   point's y (easeOutBack-style: y1 = 1 + m·5.6, ≈1.56 at m = 0.10);
 *   ζ ≥ 1 has no overshoot and uses the hub's own fallback (standard).
 */
export function springTransition(s: SpringSpec): Pick<
  Required<ViewStyle>,
  "transitionDuration" | "transitionTimingFunction"
> {
  const omega = Math.sqrt(s.stiffness);
  const zeta = s.damping;
  let ms: number;
  let curve: TimingFunction;
  if (zeta < 1) {
    ms = (-Math.log(0.02 * Math.sqrt(1 - zeta * zeta)) / (zeta * omega)) * 1000;
    const overshoot = Math.exp((-zeta * Math.PI) / Math.sqrt(1 - zeta * zeta));
    curve = `cubic-bezier(0.3, ${(1 + overshoot * 5.6).toFixed(2)}, 0.6, 1)` as TimingFunction;
  } else {
    ms = (5.8 / omega) * 1000;
    curve = bezier("standard");
  }
  return { transitionDuration: Math.round(ms / 10) * 10, transitionTimingFunction: curve };
}

/** State-layer opacities (sys.json state.stateLayerOpacity). */
export const STATE_LAYER_OPACITY = sys.state.stateLayerOpacity;

/**
 * The pressed/hovered/focused layer color for a container: with a filled
 * (opaque) container the layer is pre-composited into the background
 * (flat blend — equals the spec sandwich for opaque containers); with a
 * transparent container (text/outlined) the layer color itself is
 * returned semi-transparent and composites over whatever the parent
 * draws, which is exactly the spec's rendering for those variants.
 */
export function stateLayerBackground(
  container: string | null,
  layerColor: string,
  alpha: number,
): string {
  return container === null ? withAlpha(layerColor, alpha) : blend(container, layerColor, alpha);
}

/**
 * The symmetric hitSlop that lifts a view's touch target to at least
 * minTouchTarget (sys.json a11y.minTouchTarget) — returns undefined when
 * the view already meets it. Exported for unit tests; components should
 * pass the result straight to `hitSlop`.
 */
export function hitSlopForTarget(
  width: number,
  height: number,
  minTarget: number = sys.a11y.minTouchTarget,
): number | undefined {
  const m = Math.min(width, height);
  return m >= minTarget ? undefined : Math.ceil((minTarget - m) / 2);
}
