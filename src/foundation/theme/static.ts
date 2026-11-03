/**
 * The baseline design data read directly, without a provided theme.
 *
 * These answer the SHIPPED baseline (./tokens/*.json, the same data
 * ./baseline lays out as `lightSys` / `darkSys`), so they never follow an
 * app's theme. Components read the provided theme through ../token/read
 * (`typeStyleFrom`, `cornerRadiusFrom`, `springConfigFrom`, …); these are for
 * data built outside the component tree, documentation and tests.
 */

import type { TextStyle, ViewStyle } from 'nsh'
import type {
  CornerToken,
  DurationToken,
  EasingPath,
  EasingSet,
  EasingToken,
  ElevationLevel,
  SpacingToken,
  SpringSpec,
  SpringToken,
  TypeRole,
  TypeSet,
} from '../token/keys'
import { springConfigOf } from '../token/read'
import data from './tokens/spacing.json'
import sys from './tokens/sys.json'

/** The baseline radius of a corner token, in pt (see `cornerRadiusFrom`). */
export function cornerRadius(corner: CornerToken | 'full', containerMinSide: number): number {
  if (corner === 'full')
    return containerMinSide / 2
  return sys.shape.corner[corner]
}

/** The baseline style fragment for an elevation level (empty for level 0). */
export function elevationStyle(level: ElevationLevel): ViewStyle {
  const shadow = sys.elevation.levels[level].boxShadow
  return shadow
    ? { boxShadow: shadow }
    : {}
}

/** The baseline text style of a typescale role (size, line height, weight, tracking). */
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
 * The baseline spring of a motion token, in the expressive (GM3 default) or
 * standard scheme. `damping` is the androidx damping FRACTION ζ — pass the
 * spec through `springConfig()` for Animated springs.
 */
export function spring(name: SpringToken, scheme: 'expressive' | 'standard' = 'expressive'): SpringSpec {
  return sys.motion.spring[scheme][name]
}

/** The baseline spring of a motion token as an nsh spring config (see `springConfigOf`). */
export function springConfig(
  name: SpringToken,
  scheme: 'expressive' | 'standard' = 'expressive',
  mass = 1,
): { stiffness: number, damping: number, mass: number } {
  return springConfigOf(spring(name, scheme), mass)
}

/** The style-engine type of a CSS timing function. */
type TimingFunction = NonNullable<ViewStyle['transitionTimingFunction']>

/** The baseline easing path as a CSS `cubic-bezier()` string. */
export function bezier(name: EasingPath): TimingFunction {
  const [set, part] = name.split('.') as [EasingToken, keyof EasingSet | undefined]
  const [x1, y1, x2, y2] = sys.motion.easing[set][part ?? 'base']
  return `cubic-bezier(${x1}, ${y1}, ${x2}, ${y2})` as TimingFunction
}

/** A baseline duration token in milliseconds. */
export function duration(name: DurationToken): number {
  return sys.motion.duration[name]
}

/** The baseline state-layer opacities. */
export const STATE_LAYER_OPACITY: Readonly<Record<'hover' | 'focus' | 'pressed' | 'dragged', number>>
  = sys.state.stateLayerOpacity

/** One row of the official spacing scale. */
export interface SpacingTokenEntry {
  /** The short token name (`space100`). */
  readonly name: SpacingToken
  /** The Material system token id (`md.sys.measurement.space100`). */
  readonly systemToken: string
  /** The value in dp (MD3 density is 1:1 here, so also pt). */
  readonly dp: number
  /** The value as a multiple of `space100` (8dp): 0.25, 0.5, … 9. */
  readonly multiplier: number
}

/**
 * The system spacing scale, 0dp..72dp in the hub's order, from
 * ./tokens/spacing.json (SOURCE: m3.material.io/styles/spacing/tokens, pinned
 * under .agents/skills/material-3/references/md3-reference-hub/docs/styles/
 * spacing/tokens.md). Custom units are a product's own extension and are not
 * part of this scale.
 */
export const SPACING_TOKENS: readonly SpacingTokenEntry[] = data.tokens.map(row => ({
  name: row.name as SpacingToken,
  systemToken: row.systemToken,
  dp: row.dp,
  multiplier: row.multiplier,
}))

const SPACING_BY_NAME = new Map<string, number>(SPACING_TOKENS.map(t => [t.name, t.dp]))

/** The baseline value of a system spacing token, in pt (see `spacingFrom`). */
export function spacing(name: SpacingToken): number {
  return SPACING_BY_NAME.get(name) ?? 0
}
