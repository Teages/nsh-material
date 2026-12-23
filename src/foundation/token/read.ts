/**
 * Readers over a provided theme: the nsh-native shapes (a `TextStyle`, an nsh
 * spring config, a CSS timing function, a radius) of `md.sys.*` tokens.
 *
 * Every reader takes the theme (`useMaterialTheme()` bound in the component
 * body) and reads its nodes WHEN CALLED, so call it where the value is used —
 * a JSX expression, a `computed()`, an event handler or animation setup, a
 * component token's `derive` — never in a body const, which freezes at mount.
 */

import type { TextStyle, ViewStyle } from 'nsh'
import type {
  CornerToken,
  DurationToken,
  EasingPath,
  EasingSet,
  EasingToken,
  SpacingToken,
  SpringSpec,
  SpringToken,
  TypeRole,
  TypeSet,
} from './keys'
import type { BaseTheme } from './material-theme'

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
  fontVariationSettings?: string | null
}): TextStyle {
  const style: TextStyle = {
    fontSize: row.size,
    lineHeight: row.lineHeight,
    fontWeight: row.weight,
    letterSpacing: row.tracking,
  }
  if (row.font !== null)
    style.fontFamily = row.font
  if (row.fontVariationSettings != null)
    style.fontVariationSettings = row.fontVariationSettings
  return style
}

/**
 * The typescale row of the theme, as a Text style. `baseline` reads the
 * canonical `md.sys.typescale.<role>` row; `emphasized` reads the hub's
 * `md.sys.typescale.emphasized.<role>` branch.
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

/**
 * A corner token as a radius in pt (`md.sys.shape.corner.<corner>`).
 *
 * `"full"` reads the theme's `md.sys.shape.corner.full`: the baseline
 * publishes no number (`null`), which means the container-relative corner —
 * half the container's smaller side (pass the known height for fixed-height
 * containers: an exact number keeps CSS transitions interpolating through
 * visible steps, where 9999 would jump). A theme that pins `full` to a
 * number gets that number for every `full` corner.
 */
export function cornerRadiusFrom(md: BaseTheme, corner: CornerToken | 'full', containerMinSide: number): number {
  if (corner === 'full')
    return md.sys.shape.corner.full() ?? containerMinSide / 2
  return md.sys.shape.corner[corner]()
}

/** A system spacing token in pt (`md.sys.measurement.<name>`). */
export function spacingFrom(md: BaseTheme, name: SpacingToken): number {
  return md.sys.measurement[name]()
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
 * The theme's spring (`md.sys.motion.spring.<speed>.<kind>`, expressive/GM3
 * default, or the `.standard` branch).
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

/**
 * A spring token as an nsh spring config (spread it over a `toValue`):
 * converts the token's damping FRACTION ζ into the damping COEFFICIENT
 * c = ζ·2·√(k·m) that `Animated.spring` integrates (its defaults 170/26
 * follow the same convention). Spreading the raw spring turns ζ 0.9 into
 * c 0.9 ≈ ζ 0.012 — a near-undamped wobble that visibly rings for seconds.
 * Mass defaults to 1: androidx normalizes it out of the tokens.
 */
export function springConfigOf(s: SpringSpec, mass = 1): { stiffness: number, damping: number, mass: number } {
  return {
    stiffness: s.stiffness,
    damping: s.damping * 2 * Math.sqrt(s.stiffness * mass),
    mass,
  }
}

/** [[springConfigOf]] over the theme's spring row (see [[springFrom]]). */
export function springConfigFrom(
  md: BaseTheme,
  name: SpringToken,
  scheme: 'expressive' | 'standard' = 'expressive',
  mass = 1,
): { stiffness: number, damping: number, mass: number } {
  return springConfigOf(springFrom(md, name, scheme), mass)
}

function easingCurveFrom(md: BaseTheme, name: EasingPath): readonly number[] {
  const [set, part] = name.split('.') as [EasingToken, keyof EasingSet | undefined]
  return md.sys.motion.easing[set][part ?? 'base']()
}

/** The style-engine type of a CSS timing function. */
type TimingFunction = NonNullable<ViewStyle['transitionTimingFunction']>

/**
 * An easing path as a CSS `cubic-bezier()` string.
 *
 * The set-name spelling reads the LOCAL base channel (`easing.<set>.base`,
 * the nsh projection of the hub's `<set>` base); `.decelerate`/`.accelerate`
 * are the hub's direction rows. The hub's EMPHASIZED base is not one CSS
 * bezier (it is a two-segment path); the baseline's base row is the STANDARD
 * curve as the documented fallback, NOT a claim that emphasized is exactly
 * that curve.
 */
export function bezierFrom(md: BaseTheme, name: EasingPath): TimingFunction {
  const [x1, y1, x2, y2] = easingCurveFrom(md, name)
  return `cubic-bezier(${x1}, ${y1}, ${x2}, ${y2})` as TimingFunction
}

/**
 * An easing path as nsh's native `Easing` value (the array form
 * `Animated.timing` / `keyframes` take). [[bezierFrom]] is the CSS string
 * projection of the same token for view transitions.
 */
export function easingFrom(md: BaseTheme, name: EasingPath): import('nsh').Easing {
  const curve = easingCurveFrom(md, name)
  // The explicit tuple (not a cast) keeps the readonly token value from being
  // handed to a mutable parameter by accident.
  const tuple: [number, number, number, number] = [curve[0], curve[1], curve[2], curve[3]]
  return tuple
}

/** A duration token in milliseconds (`md.sys.motion.duration.<name>`). */
export function durationFrom(md: BaseTheme, name: DurationToken): number {
  return md.sys.motion.duration[name]()
}

/** One state-layer opacity (`md.sys.state.<state>.stateLayerOpacity`). */
export function stateLayerOpacityFrom(
  md: BaseTheme,
  state: 'hover' | 'focus' | 'pressed' | 'dragged',
): number {
  return md.sys.state[state].stateLayerOpacity()
}

/**
 * The shared disabled opacity (`md.sys.state.disabled.opacity`): the one
 * value a disabled container, label or icon layer composes at (0.38 in the
 * baseline; androidx `StateLayerTokens.DisabledOpacity`).
 */
export function disabledOpacityFrom(md: BaseTheme): number {
  return md.sys.state.disabled.opacity()
}
