/**
 * The Expressive wavy ring: looping by default, determinate when `indeterminate` is false.
 *
 * References:
 * - .agents/skills/material-design/references/components/progress-indicators/
 *   {overview,specs,guidelines,accessibility}.md
 * - .agents/skills/material-implementation/source/androidx-material3/
 *   {ProgressIndicator,WavyProgressIndicator}.kt
 * - .agents/skills/material-implementation/source/androidx-material3/tokens/
 *   {ProgressIndicator,LinearProgressIndicator,CircularProgressIndicator}Tokens.kt
 */

import type { CircularWavyProgressProps } from './types'

import { DeterminateWavyRing } from './determinate-wavy-ring'
import { IndeterminateWavyRing } from './indeterminate-wavy-ring'

/** The Expressive wavy ring: looping by default, determinate when `indeterminate` is false. */
export function CircularWavyProgress(props: CircularWavyProgressProps) {
  return (
    <>
      {props.indeterminate === false
        ? (
            <DeterminateWavyRing
              value={props.value ?? 0}
              size={props.size}
              strokeWidth={props.strokeWidth}
              amplitude={props.amplitude}
              waves={props.waves}
              wavelength={props.wavelength}
              color={props.color}
              trackColor={props.trackColor}
              testID={props.testID}
              accessibilityLabel={props.accessibilityLabel}
              class={props.class}
              style={props.style}
            />
          )
        : (
            <IndeterminateWavyRing
              size={props.size}
              strokeWidth={props.strokeWidth}
              amplitude={props.amplitude}
              waves={props.waves}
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
