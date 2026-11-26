/**
 * The Expressive wavy linear bar: indeterminate by default, determinate when `value` is given.
 *
 * References:
 * - .agents/skills/material-design/references/components/progress-indicators/
 *   {overview,specs,guidelines,accessibility}.md
 * - .agents/skills/material-implementation/source/androidx-material3/
 *   {ProgressIndicator,WavyProgressIndicator}.kt
 * - .agents/skills/material-implementation/source/androidx-material3/tokens/
 *   {ProgressIndicator,LinearProgressIndicator,CircularProgressIndicator}Tokens.kt
 */

import type { WavyLinearProgressProps } from './types'

import { DeterminateWavyLinear } from './determinate-wavy-linear'
import { IndeterminateWavyLinear } from './indeterminate-wavy-linear'

/** The Expressive wavy linear bar: indeterminate by default, determinate when `value` is given. */
export function WavyLinearProgress(props: WavyLinearProgressProps) {
  const height = props.height
  const stop = props.stopIndicator ?? true
  return (
    <>
      {props.value !== undefined
        ? (
            <DeterminateWavyLinear
              value={props.value}
              height={height}
              amplitude={props.amplitude}
              wavelength={props.wavelength}
              color={props.color}
              trackColor={props.trackColor}
              stop={stop}
              testID={props.testID}
              accessibilityLabel={props.accessibilityLabel}
              class={props.class}
              style={props.style}
            />
          )
        : (
            <IndeterminateWavyLinear
              height={height}
              amplitude={props.amplitude}
              wavelength={props.wavelength}
              color={props.color}
              trackColor={props.trackColor}
              testID={props.testID}
              accessibilityLabel={props.accessibilityLabel}
              class={props.class}
              style={props.style}
            />
          )}
    </>
  )
}
