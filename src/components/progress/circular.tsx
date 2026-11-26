/**
 * The circular progress form: the flat ring or the Expressive wavy ring, determinate when `value` is
 * given and the 6s indeterminate cycle when it is not.
 *
 * References:
 * - .agents/skills/material-design/references/components/progress-indicators/
 *   {overview,specs,guidelines,accessibility}.md
 * - .agents/skills/material-implementation/source/androidx-material3/
 *   {ProgressIndicator,WavyProgressIndicator}.kt
 * - .agents/skills/material-implementation/source/androidx-material3/tokens/
 *   {ProgressIndicator,LinearProgressIndicator,CircularProgressIndicator}Tokens.kt
 */

import type { CircularProgressProps } from './types'

import { DeterminateRing } from './determinate-ring'
import { DeterminateWavyRing } from './determinate-wavy-ring'
import { IndeterminateRing } from './indeterminate-ring'
import { IndeterminateWavyRing } from './indeterminate-wavy-ring'

/** The circular progress ring: the 40dp flat form, or the Expressive wavy ring via `shape="wavy"`. */
export function CircularProgress(props: CircularProgressProps) {
  const wavy = props.shape === 'wavy'
  const size = props.size
  const strokeWidth = props.strokeWidth
  return (
    <>
      {props.value === undefined
        ? (
            wavy
              ? (
                  <IndeterminateWavyRing
                    size={size}
                    strokeWidth={strokeWidth}
                    color={props.color}
                    trackColor={props.trackColor}
                    testID={props.testID}
                    accessibilityLabel={props.accessibilityLabel}
                    class={props.class}
                    style={props.style}
                  />
                )
              : (
                  <IndeterminateRing
                    size={size}
                    strokeWidth={strokeWidth}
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
              <DeterminateWavyRing
                value={props.value}
                size={size}
                strokeWidth={strokeWidth}
                color={props.color}
                trackColor={props.trackColor}
                testID={props.testID}
                accessibilityLabel={props.accessibilityLabel}
                class={props.class}
                style={props.style}
              />
            )
          : (
              <DeterminateRing
                value={props.value}
                size={size}
                strokeWidth={strokeWidth}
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
