/**
 * MD3 theme resolution layer (L2): turns the design-token DATA in
 * ./tokens/*.json (colors included, ./tokens/color.json) into reactive,
 * structured nsh styles. Components never read tokens or hex values
 * directly — they call these helpers, so the data stays migratable (JSON)
 * and every component visuals decision flows through one place.
 *
 * Reactivity: the `md.sys.*` token nodes track the theme and the appearance,
 * but nsh re-evaluates JSX EXPRESSIONS, not component bodies (a body runs
 * once per mount). Call a token node (and withAlpha/blend) inside a JSX
 * expression, or behind a `computed()` the expression calls — a read
 * assigned to a top-level const in a component body freezes at mount.
 *
 * Style-first policy: everything below produces `style` values
 * (ViewStyle/TextStyle fragments), not Tailwind class names. Known
 * deviations from the token data are documented at each helper and in the
 * consuming component's tokens.ts.
 */

import type { TextStyle, ViewStyle } from 'nsh'

import type { BaseTheme } from './material-theme'
import sys from './tokens/sys.json'

export type { RoleName } from './theme-resolve'
export { BASELINE_COLOR, ROLE_NAMES } from './theme-resolve'

/** Parses `#rgb`, `#rrggbb` or `#rrggbbaa` to [r, g, b, a]; null if not hex. */
function parseHex(color: string): [number, number, number, number] | null {
  const m = /^#([0-9a-f]{3,8})$/i.exec(color.trim())
  if (!m)
    return null
  let h = m[1]
  if (h.length === 3 || h.length === 4) {
    h = h
      .split('')
      .map(c => c + c)
      .join('')
  }
  if (h.length !== 6 && h.length !== 8)
    return null
  const r = Number.parseInt(h.slice(0, 2), 16)
  const g = Number.parseInt(h.slice(2, 4), 16)
  const b = Number.parseInt(h.slice(4, 6), 16)
  const a = h.length === 8
    ? Number.parseInt(h.slice(6, 8), 16) / 255
    : 1
  return [r, g, b, a]
}

function hex2(n: number) {
  return Math.max(0, Math.min(255, Math.round(n)))
    .toString(16)
    .padStart(2, '0')
}

/**
 * `color` at `opacity` (0..1), as an 8-digit hex string (the engine and the
 * test spanStyle both speak `#rrggbbaa`). The result's alpha is the
 * color's own alpha MULTIPLIED by `opacity` (md.sys opacity semantics:
 * a component token's opacity scales its color) — never a source-over
 * composite of the same color, which would force full opacity. Non-hex
 * colors (already-rgba strings from elsewhere) pass through unchanged.
 */
export function withAlpha(color: string, opacity: number): string {
  const p = parseHex(color)
  if (!p)
    return color
  const a = Math.max(0, Math.min(1, opacity))
  return `#${hex2(p[0])}${hex2(p[1])}${hex2(p[2])}${hex2(p[3] * a * 255)}`
}

/**
 * Flat source-over composite of `overlay` at `overlayAlpha` over an
 * OPAQUE `container`, as `#rrggbb`. For opaque containers this equals the
 * spec's "state layer sandwich" (container → on-* layer → content)
 * pixel-for-pixel under standard alpha compositing; semi-transparent
 * containers must use the overlay approach instead (see
 * stateLayerBackground). Runtime pixel-equality remains a verification TODO,
 * not an established fact.
 */
export function blend(container: string, overlay: string, overlayAlpha: number): string {
  const c = parseHex(container)
  const o = parseHex(overlay)
  if (!c || !o)
    return container
  const a = o[3] * Math.max(0, Math.min(1, overlayAlpha))
  return `#${hex2(o[0] * a + c[0] * (1 - a))}${hex2(o[1] * a + c[1] * (1 - a))}${hex2(
    o[2] * a + c[2] * (1 - a),
  )}`
}

/** Shape corner tokens (sys.json shape.corner keys). */
export type CornerToken = keyof typeof sys.shape.corner

/**
 * A corner radius in pt. `"full"` resolves to half the container's smaller
 * side (pass the known height for fixed-height containers); the renderer
 * clamps anything larger to the same value, but an exact number keeps
 * CSS transitions interpolating through visible steps (9999 jumps).
 */
export function cornerRadius(corner: CornerToken | 'full', containerMinSide: number): number {
  if (corner === 'full')
    return containerMinSide / 2
  return sys.shape.corner[corner]
}

/** Elevation level names (sys.json elevation.levels keys). */
export type ElevationLevel = keyof typeof sys.elevation.levels

/**
 * The STATIC baseline style fragment for an elevation level (empty for
 * level 0). Components read the reading-scope row
 * (`md.sys.elevation.<level>().boxShadow`), whose shadow already follows
 * `md.sys.color.shadow`; this helper is the data-level reference used by
 * tests and by code outside any theme scope.
 */
export function elevationStyle(level: ElevationLevel): ViewStyle {
  const shadow = sys.elevation.levels[level].boxShadow
  return shadow
    ? { boxShadow: shadow }
    : {}
}

/**
 * Re-tints an elevation row's baked shadow with the component's
 * `container.shadow-color` row.
 *
 * The `sys.elevation` CSS strings carry the spec's shadow COLOR baked in
 * (`rgba(0, 0, 0, α)` — md.sys.color.shadow is black, and this repo's baseline
 * scheme has no `shadow` role, so the strings are the recorded substitute).
 * A component that publishes `shadow-color` (md.comp.snackbar, …) must still
 * CONSUME it: this keeps every layer's offset/blur/spread and alpha and only
 * substitutes the rgb channels (times the token color's own alpha), so a themed
 * shadow color changes the painted shadow instead of being a dead node.
 *
 * Non-hex token colors pass through unchanged (the CSS string is returned).
 */
export function shadowWithColor(boxShadow: string | null, color: string): string | null {
  if (boxShadow === null)
    return null
  const p = parseHex(color)
  if (!p)
    return boxShadow
  return boxShadow.replace(/rgba?\([^)]*\)|#[0-9a-f]{3,8}/gi, (token) => {
    const hex = parseHex(token)
    let alpha = hex ? hex[3] : 1
    if (!hex) {
      const m = /^rgba\([^,]+,[^,]+,[^,]+,\s*([\d.]+)\s*\)$/i.exec(token)
      if (m)
        alpha = Number(m[1])
    }
    return `rgba(${p[0]}, ${p[1]}, ${p[2]}, ${(p[3] * alpha).toFixed(4)})`
  })
}

/**
 * An elevation row's `boxShadow` with its baked shadow color replaced by the
 * reading scope's `md.sys.color.shadow`.
 *
 * The sys data's CSS strings bake `rgba(0,0,0,α)` (the spec's Shadow role). The
 * default color is that same black, and it returns the string UNCHANGED so the
 * published elevation rows keep their exact bytes; any other theme color
 * re-tints every layer through [[shadowWithColor]] (geometry and per-layer
 * alpha preserved). This is the single point that makes a `sys.color.shadow`
 * override reach every elevation draw (the `md.sys.elevation` rows are
 * derived in the reading scope), without every component re-tinting itself.
 */
export function elevationShadow(boxShadow: string | null, color: string): string | null {
  if (boxShadow === null)
    return null
  const p = parseHex(color)
  // Black at full alpha is the value the strings already bake in.
  if (p !== null && p[0] === 0 && p[1] === 0 && p[2] === 0 && p[3] === 1)
    return boxShadow
  return shadowWithColor(boxShadow, color)
}

/** Typescale role names (sys.json type.baseline keys). */
export type TypeRole = keyof typeof sys.type.baseline

/** The two type-style sets of the M3 scale. */
export type TypeSet = 'baseline' | 'emphasized'

/**
 * The full text style of a typescale role (size, line height, weight, tracking).
 *
 * This is the STATIC baseline read (the app's design data), for code outside
 * any scope. A component that must follow the reading scope uses
 * [[typeStyleFrom]] instead, which aggregates the hub's `md.sys.typescale`
 * columns in that scope.
 */
export function typeStyle(r: TypeRole, set: TypeSet = 'baseline'): TextStyle {
  const row = sys.type[set][r]
  return {
    fontSize: row.size,
    lineHeight: row.lineHeight,
    fontWeight: row.weight,
    letterSpacing: row.tracking,
  }
}

/**
 * The typescale row of the READING scope, as a Text style.
 *
 * This is the nsh-native aggregate over the canonical
 * `md.sys.typescale.<role>.<column>` nodes: it reads the five columns from the
 * scoped node (never a second copy of the numbers), then converts them to the
 * `TextStyle` a `Text` spreads. `baseline` reads
 * `md.sys.typescale.<role>`; `emphasized` reads
 * `md.sys.typescale.emphasized.<role>`.
 *
 * Take the theme from `useMaterialTheme()` in the component body and call this
 * where the style is used (a JSX expression, a `computed()`, or a component
 * token's `derive` callback) — never in the body as a bare const, which would
 * freeze at mount. This is what makes a `sys.typescale` override a live token
 * for every non-token consumer.
 */
/**
 * A typescale row (the hub's five columns) as a Text style fragment. One
 * conversion for the baseline and emphasized sets, so the two cannot drift.
 */
export function typescaleToTextStyle(row: {
  font: string | null
  size: number
  lineHeight: number
  tracking: number
  weight: number
}): TextStyle {
  const style: TextStyle = {
    fontSize: row.size,
    lineHeight: row.lineHeight,
    fontWeight: row.weight,
    letterSpacing: row.tracking,
  }
  if (row.font !== null)
    style.fontFamily = row.font
  return style
}

/**
 * The typescale row of the READING scope, as a Text style. `baseline` reads
 * the canonical `md.sys.typescale.<role>` row; `emphasized` reads the hub's
 * `md.sys.typescale.emphasized.<role>` branch. Both go through the SAME
 * `typescaleToTextStyle` conversion, so the two sets cannot drift.
 */
export function typeStyleFrom(
  md: BaseTheme,
  r: TypeRole,
  set: TypeSet = 'baseline',
): TextStyle {
  return set === 'emphasized'
    ? typescaleToTextStyle(md.sys.typescale.emphasized[r]())
    : typescaleToTextStyle(md.sys.typescale[r]())
}

/** A spring from the motion physics system (mass normalized to 1). */
export interface SpringSpec {
  stiffness: number
  damping: number
}

/** Spring token names shared by both motion schemes. */
export type SpringToken = keyof typeof sys.motion.spring.expressive

/**
 * The spring parameters of a motion token ("fastSpatial", …), in the
 * expressive (GM3 default) or standard scheme. NOTE: `damping` is the
 * androidx damping FRACTION (dampingRatio ζ, 0..1 — MotionTokens.kt's
 * values), NOT the damping coefficient nsh's `Animated.spring` takes —
 * pass the spec through `springConfig()` for Animated springs. For the
 * CSS-transition projection see `springTransition`.
 */
export function spring(name: SpringToken, scheme: 'expressive' | 'standard' = 'expressive'): SpringSpec {
  return sys.motion.spring[scheme][name]
}

/** Flat androidx spring name -> the hub's canonical `<speed>.<kind>` path. */
const SPRING_PATH: Record<SpringToken, readonly [speed: 'fast' | 'default' | 'slow', kind: 'spatial' | 'effects']> = {
  fastSpatial: ['fast', 'spatial'],
  defaultSpatial: ['default', 'spatial'],
  slowSpatial: ['slow', 'spatial'],
  fastEffects: ['fast', 'effects'],
  defaultEffects: ['default', 'effects'],
  slowEffects: ['slow', 'effects'],
}

/**
 * The spring of the READING scope (`md.sys.motion.spring.<speed>.<kind>`,
 * expressive/GM3 default, or the `.standard` branch). Pass the theme from
 * `useMaterialTheme()` read in the component body; call this inside an event
 * handler / animation setup so a theme override is picked up at that moment.
 * `spring()` stays the static baseline read.
 */
export function springFrom(
  md: BaseTheme,
  name: SpringToken,
  scheme: 'expressive' | 'standard' = 'expressive',
): SpringSpec {
  const [speed, kind] = SPRING_PATH[name]
  return scheme === 'standard'
    ? md.sys.motion.spring.standard[speed][kind]()
    : md.sys.motion.spring[speed][kind]()
}

/** [[springConfig]] over the reading scope's spring row (see [[springFrom]]). */
export function springConfigFrom(
  md: BaseTheme,
  name: SpringToken,
  scheme: 'expressive' | 'standard' = 'expressive',
  mass = 1,
): { stiffness: number, damping: number, mass: number } {
  const s = springFrom(md, name, scheme)
  return {
    stiffness: s.stiffness,
    damping: s.damping * 2 * Math.sqrt(s.stiffness * mass),
    mass,
  }
}

/**
 * A motion token as an nsh spring config (spread it over a `toValue`):
 * converts the token's damping FRACTION ζ into the damping COEFFICIENT
 * c = ζ·2·√(k·m) that `Animated.spring` integrates (its defaults 170/26
 * follow the same convention). Spreading the raw `spring()` token turns
 * ζ 0.9 into c 0.9 ≈ ζ 0.012 — a near-undamped wobble that visibly rings
 * for seconds (the split-button chevron bug this fixed). Mass defaults to
 * 1: androidx normalizes it out of the tokens.
 */
export function springConfig(
  name: SpringToken,
  scheme: 'expressive' | 'standard' = 'expressive',
  mass = 1,
): { stiffness: number, damping: number, mass: number } {
  const s = spring(name, scheme)
  return {
    stiffness: s.stiffness,
    damping: s.damping * 2 * Math.sqrt(s.stiffness * mass),
    mass,
  }
}

/** The hub's two easing sets (`md.sys.motion.easing.<set>`). */
export type EasingToken = keyof typeof sys.motion.easing

/**
 * One easing set: the base curve plus the two direction rows.
 *
 * SOURCE MAPPING: the hub's base path is `md.sys.motion.easing.<set>` itself
 * (with `.decelerate`/`.accelerate` as its siblings). A token node is either
 * a callable value or a group of sibling tokens, so it cannot be both; nsh
 * therefore projects the set as three leaves and carries the hub's base curve
 * in the LOCAL `easing.<set>.base` value channel. That `base` key is an nsh
 * adaptation, NOT a hub token path; `bezier(md, "<set>")` is the ergonomic
 * bridge to the hub spelling.
 */
export interface EasingSet {
  readonly base: readonly number[]
  readonly decelerate: readonly number[]
  readonly accelerate: readonly number[]
}

/**
 * A hub easing path: the set's base curve (`standard`) or one of its
 * direction rows (`standard.decelerate`). The canonical token path of the
 * base curve is `standard.base`; the set name is the helper spelling.
 */
export type EasingPath = EasingToken | `${EasingToken}.decelerate` | `${EasingToken}.accelerate`

/** One easing path's curve from the design data. */
function easingCurve(name: EasingPath): readonly number[] {
  const [set, part] = name.split('.') as [EasingToken, keyof EasingSet | undefined]
  return sys.motion.easing[set][part ?? 'base']
}

/** The style-engine type of a CSS timing function. */
type TimingFunction = NonNullable<ViewStyle['transitionTimingFunction']>

/** An easing path as a CSS `cubic-bezier()` string. */
export function bezier(name: EasingPath): TimingFunction {
  const [x1, y1, x2, y2] = easingCurve(name)
  return `cubic-bezier(${x1}, ${y1}, ${x2}, ${y2})` as TimingFunction
}

/**
 * An easing path as a CSS `cubic-bezier()` string in the reading scope.
 *
 * The set-name spelling reads the LOCAL base channel (`easing.<set>.base`,
 * the nsh projection of the hub's `<set>` base); `.decelerate`/`.accelerate`
 * are the hub's direction rows. Note that the hub's EMPHASIZED base is not
 * one CSS bezier (it is a two-segment path); the local base row is the
 * STANDARD curve as the documented fallback (sys.json
 * `motion.emphasizedEasing`, which cites the hub's "use standard as fallback"
 * direction), NOT a claim that emphasized is exactly that curve. The
 * decelerate/accelerate rows are real single beziers in both sets.
 */
export function bezierFrom(md: BaseTheme, name: EasingPath): TimingFunction {
  const [set, part] = name.split('.') as [EasingToken, keyof EasingSet | undefined]
  const row = md.sys.motion.easing[set]
  const curve = row[part ?? 'base']()
  const [x1, y1, x2, y2] = curve
  return `cubic-bezier(${x1}, ${y1}, ${x2}, ${y2})` as TimingFunction
}

/**
 * The easing curve of the READING scope as nsh's native `Easing` value (the
 * array form `Animated.timing` / `keyframes` take). [[bezierFrom]] is the CSS
 * string projection of the same token for view transitions; both read the
 * same node, so a `sys.motion.easing.<set>.<curve>` override reaches whichever
 * channel the animation uses.
 */
export function easingFrom(md: BaseTheme, name: EasingPath): import('nsh').Easing {
  const [set, part] = name.split('.') as [EasingToken, keyof EasingSet | undefined]
  const curve = md.sys.motion.easing[set][part ?? 'base']()
  // The token carries four control points; nsh's tuple form is the same four
  // numbers. The explicit tuple (not a cast) keeps the readonly token value
  // from being handed to a mutable parameter by accident.
  const tuple: [number, number, number, number] = [curve[0], curve[1], curve[2], curve[3]]
  return tuple
}

/** Duration token names (sys.json motion.duration keys). */
export type DurationToken = keyof typeof sys.motion.duration

/** A duration token in milliseconds. */
export function duration(name: DurationToken): number {
  return sys.motion.duration[name]
}

/** A duration token in the reading scope (see [[duration]] for the static read). */
export function durationFrom(md: BaseTheme, name: DurationToken): number {
  return md.sys.motion.duration[name]()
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
  'transitionDuration' | 'transitionTimingFunction'
> {
  const omega = Math.sqrt(s.stiffness)
  const zeta = s.damping
  let ms: number
  let curve: TimingFunction
  if (zeta < 1) {
    ms = (-Math.log(0.02 * Math.sqrt(1 - zeta * zeta)) / (zeta * omega)) * 1000
    const overshoot = Math.exp((-zeta * Math.PI) / Math.sqrt(1 - zeta * zeta))
    curve = `cubic-bezier(0.3, ${(1 + overshoot * 5.6).toFixed(2)}, 0.6, 1)` as TimingFunction
  }
  else {
    ms = (5.8 / omega) * 1000
    curve = bezier('standard')
  }
  return { transitionDuration: Math.round(ms / 10) * 10, transitionTimingFunction: curve }
}

/**
 * State-layer opacities (sys.json state.stateLayerOpacity) — the STATIC
 * baseline. Components that must follow the reading scope call
 * [[stateLayerOpacityFrom]] with the theme bound in their body.
 */
export const STATE_LAYER_OPACITY = sys.state.stateLayerOpacity

/**
 * One state-layer opacity in the reading scope
 * (`md.sys.state.<state>.stateLayerOpacity`).
 */
export function stateLayerOpacityFrom(
  md: BaseTheme,
  state: 'hover' | 'focus' | 'pressed' | 'dragged',
): number {
  return md.sys.state[state].stateLayerOpacity()
}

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
  return container === null
    ? withAlpha(layerColor, alpha)
    : blend(container, layerColor, alpha)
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
  const m = Math.min(width, height)
  return m >= minTarget
    ? undefined
    : Math.ceil((minTarget - m) / 2)
}
