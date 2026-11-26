/**
 * Progress's token-row resolvers: the colours a canvas pass paints and the canvas cap a shape row
 * draws.
 *
 * References:
 * - .agents/skills/material-design/references/components/progress-indicators/
 *   {specs,accessibility}.md
 * - .agents/skills/material-implementation/source/androidx-material3/
 *   {ProgressIndicator,WavyProgressIndicator}.kt
 * - .agents/skills/material-implementation/source/androidx-material3/tokens/
 *   {ProgressIndicator,LinearProgressIndicator,CircularProgressIndicator}Tokens.kt
 */

import type { AnimatedColor, ComponentTokenTree } from '../../foundation/token/component-tokens'
import type { ProgressTokenContract } from './tokens'
import type { ImplProps } from './types'

export function drawColors(
  props: ImplProps,
  tokens: ComponentTokenTree<ProgressTokenContract>,
): { ink: AnimatedColor, track: AnimatedColor, trackVisible: boolean, stop: AnimatedColor } {
  return {
    ink: props.color ?? tokens.activeIndicator.color(),
    track: props.trackColor ?? tokens.track.color(),
    trackVisible: props.trackColor !== null,
    stop: tokens.stopIndicator.color(),
  }
}

/** A shape row → the canvas cap: `none` draws butt, every other corner the round cap. */
export function capForShape(shape: string): 'round' | 'butt' {
  return shape === 'none'
    ? 'butt'
    : 'round'
}
