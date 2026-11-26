/**
 * The linear progress form: the flat bar or the Expressive wavy bar, determinate when `value` is
 * given and the two-line indeterminate loop when it is not.
 *
 * References:
 * - .agents/skills/material-design/references/components/progress-indicators/
 *   {overview,specs,guidelines,accessibility}.md
 * - .agents/skills/material-implementation/source/androidx-material3/
 *   {ProgressIndicator,WavyProgressIndicator}.kt
 * - .agents/skills/material-implementation/source/androidx-material3/tokens/
 *   {ProgressIndicator,LinearProgressIndicator,CircularProgressIndicator}Tokens.kt
 */

import type { LinearProgressProps } from './types'

import { DeterminateLinear } from './determinate-linear'
import { DeterminateWavyLinear } from './determinate-wavy-linear'
import { IndeterminateLinear } from './indeterminate-linear'
import { IndeterminateWavyLinear } from './indeterminate-wavy-linear'

/** The linear progress bar: the 4dp flat form, or the Expressive wavy form via `shape="wavy"`. */
export function LinearProgress(props: LinearProgressProps) {
  const wavy = props.shape === 'wavy'
  const height = props.height
  const stop = props.stopIndicator ?? true
  return (
    <>
      {props.value === undefined
        ? (
            wavy
              ? (
                  <IndeterminateWavyLinear
                    height={height}
                    color={props.color}
                    trackColor={props.trackColor}
                    testID={props.testID}
                    accessibilityLabel={props.accessibilityLabel}
                    class={props.class}
                    style={props.style}
                  />
                )
              : (
                  <IndeterminateLinear
                    height={height}
                    color={props.color}
                    trackColor={props.trackColor}
                    testID={props.testID}
                    accessibilityLabel={props.accessibilityLabel}
                    class={props.class}
                    style={props.style}
                  />
                )
          )
        : wavy
          ? (
              <DeterminateWavyLinear
                value={props.value}
                height={height}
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
              <DeterminateLinear
                value={props.value}
                height={height}
                color={props.color}
                trackColor={props.trackColor}
                stop={stop}
                testID={props.testID}
                accessibilityLabel={props.accessibilityLabel}
                class={props.class}
                style={props.style}
              />
            )}
    </>
  )
}
