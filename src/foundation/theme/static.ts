/**
 * The baseline design data read directly, without a provided theme.
 *
 * These answer the SHIPPED baseline (./tokens/*.ts, the same data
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
import type { SpacingTokenEntry } from './tokens/spacing'
import { springConfigOf } from '../token/read'
import { SPACING_SCALE } from './tokens/spacing'
import { SYS_CORNER, SYS_DURATION, SYS_EASING, SYS_ELEVATION, SYS_SPRING, SYS_STATE, SYS_TYPESCALE } from './tokens/sys'

export type { SpacingTokenEntry }

/**
 * The baseline radius of a corner token, in pt (see `cornerRadiusFrom`). The
 * shipped `full` is container-relative, so it is half the container's smaller
 * side here; a THEME that pins `md.sys.shape.corner.full` reaches it through
 * `cornerRadiusFrom`, not this data read.
 */
export function cornerRadius(corner: CornerToken | 'full', containerMinSide: number): number {
  if (corner === 'full')
    return containerMinSide / 2
  return SYS_CORNER[corner]
}

/** The baseline style fragment for an elevation level (empty for level 0). */
export function elevationStyle(level: ElevationLevel): ViewStyle {
  const shadow = SYS_ELEVATION[level].boxShadow
  return shadow
    ? { boxShadow: shadow }
    : {}
}

/** The baseline text style of a typescale role (size, line height, weight, tracking). */
export function typeStyle(r: TypeRole, set: TypeSet = 'baseline'): TextStyle {
  const row = SYS_TYPESCALE[set][r]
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
  return SYS_SPRING[scheme][name]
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
  const [x1, y1, x2, y2] = SYS_EASING[set][part ?? 'base']
  return `cubic-bezier(${x1}, ${y1}, ${x2}, ${y2})` as TimingFunction
}

/** A baseline duration token in milliseconds. */
export function duration(name: DurationToken): number {
  return SYS_DURATION[name]
}

/** The baseline state-layer opacities. */
export const STATE_LAYER_OPACITY: Readonly<Record<'hover' | 'focus' | 'pressed' | 'dragged', number>>
  = SYS_STATE.stateLayerOpacity

/** The baseline shared disabled opacity (0.38): every disabled layer composes at it (see `disabledOpacityFrom`). */
export const DISABLED_OPACITY: number = SYS_STATE.disabledOpacity

/** The system spacing scale, 0dp..72dp in the hub's order (see ./tokens/spacing). */
export const SPACING_TOKENS: readonly SpacingTokenEntry[] = SPACING_SCALE

const SPACING_BY_NAME = new Map<string, number>(SPACING_TOKENS.map(t => [t.name, t.dp]))

/** The baseline value of a system spacing token, in pt (see `spacingFrom`). */
export function spacing(name: SpacingToken): number {
  return SPACING_BY_NAME.get(name) ?? 0
}
