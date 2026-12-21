/**
 * Style math over token VALUES: alpha, state-layer compositing, shadow
 * re-tinting, the spring-to-CSS-transition projection and the touch-target
 * hit slop. Nothing here reads a theme — callers pass the values they read
 * from the provided theme (../token/read, `md.sys.*`).
 */

import type { ViewStyle } from 'nsh'
import type { ElevationLevel, SpringSpec } from './token/keys'
import { SYS_A11Y, SYS_ELEVATION } from './theme/tokens/sys'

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

/** One parsed outer layer of a CSS `box-shadow` string (`x y blur [spread] color`). */
export interface ShadowLayer {
  readonly offsetX: number
  readonly offsetY: number
  readonly blur: number
  readonly spread: number
  readonly color: string
}

/** Per-side outer penumbra reach of a `box-shadow`, in dp (rounded up to whole points). */
export interface ShadowBleed {
  readonly top: number
  readonly right: number
  readonly bottom: number
  readonly left: number
  readonly max: number
}

const ZERO_BLEED: ShadowBleed = {
  top: 0,
  right: 0,
  bottom: 0,
  left: 0,
  max: 0,
}

/** Splits a comma-separated CSS `box-shadow` list without breaking inside `rgba(...)`. */
function splitShadowLayers(value: string): string[] {
  const out: string[] = []
  let depth = 0
  let start = 0
  for (let i = 0; i < value.length; i++) {
    const char = value[i]
    if (char === '(') {
      depth++
    }
    else if (char === ')') {
      depth = Math.max(0, depth - 1)
    }
    else if (char === ',' && depth === 0) {
      out.push(value.slice(start, i))
      start = i + 1
    }
  }
  out.push(value.slice(start))
  return out.map(layer => layer.trim()).filter(layer => layer.length > 0)
}

/** Whitespace tokenizer that keeps parenthesized colour arguments together. */
function shadowLayerTokens(layer: string): string[] {
  const out: string[] = []
  let current = ''
  let depth = 0
  for (const char of layer) {
    if (char === '(') {
      depth++
    }
    else if (char === ')') {
      depth = Math.max(0, depth - 1)
    }
    if (/\s/.test(char) && depth === 0) {
      if (current.length > 0) {
        out.push(current)
        current = ''
      }
    }
    else {
      current += char
    }
  }
  if (current.length > 0)
    out.push(current)
  return out
}

/** Parses an optional-px length token as a number, or null when it is not one. */
function shadowLength(token: string): number | null {
  const value = Number(token.endsWith('px')
    ? token.slice(0, -2)
    : token)
  return Number.isFinite(value)
    ? value
    : null
}

/**
 * Parses the sys elevation `boxShadow` strings into outer layers (`x y blur [spread] colour`).
 * `null`, empty, `inset` or unparseable layers are dropped.
 */
export function parseShadowLayers(boxShadow: string | null): ShadowLayer[] {
  if (boxShadow === null)
    return []
  const out: ShadowLayer[] = []
  for (const layer of splitShadowLayers(boxShadow)) {
    const tokens = shadowLayerTokens(layer)
    if (tokens.some(token => token.toLowerCase() === 'inset'))
      continue
    if (tokens.length < 4 || tokens.length > 5)
      continue
    const geometry = tokens.slice(0, -1).map(shadowLength)
    if (geometry.includes(null))
      continue
    const [offsetX, offsetY, blur, spread] = geometry as number[]
    out.push({
      offsetX,
      offsetY,
      blur,
      spread: spread ?? 0,
      color: tokens[tokens.length - 1],
    })
  }
  return out
}

/**
 * Outer penumbra reach of a `boxShadow` string on each side, matching NSH's own popup shadow room
 * (`reach = spread + 1.5 * max(0, blur)`). Use for explicit canvas/strip/viewport padding around
 * elevated surfaces — never pair with negative-margin or negative-offset compensation.
 */
export function shadowBleed(boxShadow: string | null): ShadowBleed {
  const layers = parseShadowLayers(boxShadow)
  if (layers.length === 0)
    return ZERO_BLEED
  let top = 0
  let right = 0
  let bottom = 0
  let left = 0
  for (const layer of layers) {
    const reach = layer.spread + 1.5 * Math.max(0, layer.blur)
    top = Math.max(top, reach - layer.offsetY)
    right = Math.max(right, reach + layer.offsetX)
    bottom = Math.max(bottom, reach + layer.offsetY)
    left = Math.max(left, reach - layer.offsetX)
  }
  const t = Math.ceil(top)
  const r = Math.ceil(right)
  const b = Math.ceil(bottom)
  const l = Math.ceil(left)
  return {
    top: t,
    right: r,
    bottom: b,
    left: l,
    max: Math.max(t, r, b, l),
  }
}

/** Per-side outer penumbra reach of a baseline `md.sys.elevation` level. */
export function elevationBleed(level: ElevationLevel): ShadowBleed {
  return shadowBleed(SYS_ELEVATION[level].boxShadow)
}

/** Rounds a positive shadow bleed up to the MD3 4dp grid for explicit strip/canvas/viewport room. */
export function shadowBleedGrid(bleed: number): number {
  return bleed <= 0
    ? 0
    : Math.ceil(bleed / 4) * 4
}

/** The style-engine type of a CSS timing function. */
type TimingFunction = NonNullable<ViewStyle['transitionTimingFunction']>

/**
 * The time for a spring's envelope to enter the ±2% band, in ms rounded to
 * 10: underdamped t = −ln(0.02·√(1−ζ²)) / (ζ·ω), else 5.8/ω (ζ ≥ 1);
 * ω = √stiffness, ζ = damping.
 */
function springSettleMs(s: SpringSpec): number {
  const omega = Math.sqrt(s.stiffness)
  const zeta = s.damping
  const ms = zeta < 1
    ? (-Math.log(0.02 * Math.sqrt(1 - zeta * zeta)) / (zeta * omega)) * 1000
    : (5.8 / omega) * 1000
  return Math.round(ms / 10) * 10
}

/**
 * Approximates a spring with a CSS transition, for properties nsh
 * transitions can animate but AnimatedValue cannot bind (borderRadius —
 * colors dropped off this list in 0.4: backgroundColor/borderColor/text
 * color bind through an interpolation now). The token data keeps the TRUE
 * spring; this projection is a documented deviation, NOT the spring itself:
 * - duration = the settle time ([[springSettleMs]]);
 * - overshoot m = e^(−ζπ/√(1−ζ²)) is folded into the first control
 *   point's y (easeOutBack-style: y1 = 1 + m·5.6, ≈1.56 at m = 0.10);
 *   ζ ≥ 1 has no overshoot and eases on `settle` — the hub's own fallback,
 *   the standard curve (`bezierFrom(md, 'standard')`).
 */
export function springTransition(s: SpringSpec, settle: TimingFunction): Pick<
  Required<ViewStyle>,
  'transitionDuration' | 'transitionTimingFunction'
> {
  const zeta = s.damping
  let curve = settle
  if (zeta < 1) {
    const overshoot = Math.exp((-zeta * Math.PI) / Math.sqrt(1 - zeta * zeta))
    curve = `cubic-bezier(0.3, ${(1 + overshoot * 5.6).toFixed(2)}, 0.6, 1)` as TimingFunction
  }
  return {
    transitionDuration: springSettleMs(s),
    transitionTimingFunction: curve,
  }
}

/**
 * The same spring-to-CSS-transition projection as [[springTransition]], but
 * ALWAYS on the settle curve — the spring's duration without the overshoot
 * lobe. For properties that must land exactly on their endpoints: the engine
 * does not clamp interpolated color channels, so an overshooting transition
 * that passes a near-white or near-black endpoint wraps the channel (a label
 * fading to on-primary flashes black mid-curve). A companion color that must
 * track an overshooting sibling (the Button label riding the container's
 * press-spring clock) takes this: same duration, monotonic curve, endpoints
 * exact.
 */
export function settleTransition(s: SpringSpec, settle: TimingFunction): Pick<
  Required<ViewStyle>,
  'transitionDuration' | 'transitionTimingFunction'
> {
  return {
    transitionDuration: springSettleMs(s),
    transitionTimingFunction: settle,
  }
}

/**
 * A spring as the two numbers a LayoutAnimation spring phase takes (frames
 * that AnimatedValue cannot bind: width, height, padding). nsh's layout
 * spring is a damping fraction plus a duration: the fraction is the token's
 * own ζ, the duration the spring's settle time ([[springSettleMs]]), so a
 * layout morph and a [[springTransition]] of the same token run together.
 */
export function springLayout(s: SpringSpec): { duration: number, springDamping: number } {
  return {
    duration: springSettleMs(s),
    springDamping: s.damping,
  }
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
 * The interactive target size (theme/tokens/sys SYS_A11Y), re-exported so a
 * component reads it here instead of the token data module.
 */
export const minTouchTarget: number = SYS_A11Y.minTouchTarget

/**
 * The symmetric hitSlop that lifts a view's touch target to at least
 * minTouchTarget (theme/tokens/sys SYS_A11Y) — returns undefined when
 * the view already meets it. Exported for unit tests; components should
 * pass the result straight to `hitSlop`.
 */
export function hitSlopForTarget(
  width: number,
  height: number,
  minTarget: number = minTouchTarget,
): number | undefined {
  const m = Math.min(width, height)
  return m >= minTarget
    ? undefined
    : Math.ceil((minTarget - m) / 2)
}
