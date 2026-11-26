/**
 * The public indicator: the morph loop by default, the determinate form when `progress` is given.
 *
 * References:
 * - .agents/skills/material-design/references/components/loading-indicator/
 *   {overview,specs,guidelines,accessibility}.md
 * - .agents/skills/material-implementation/source/androidx-material3/LoadingIndicator.kt
 * - .agents/skills/material-implementation/source/androidx-material3/tokens/
 *   LoadingIndicatorTokens.kt
 */

import type { LoadingIndicatorProps } from './types'

import { DeterminateMorphingIndicator } from './determinate-indicator'
import { MorphingIndicator } from './morphing-indicator'

export function LoadingIndicator(props: LoadingIndicatorProps) {
  return (
    <>
      {props.progress === undefined
        ? (
            <MorphingIndicator
              size={props.size}
              color={props.color}
              testID={props.testID}
              accessibilityLabel={props.accessibilityLabel}
              accessibilityElementsHidden={props.accessibilityElementsHidden}
              class={props.class}
              style={props.style}
            />
          )
        : (
            <DeterminateMorphingIndicator
              progress={props.progress}
              size={props.size}
              color={props.color}
              testID={props.testID}
              accessibilityLabel={props.accessibilityLabel}
              accessibilityElementsHidden={props.accessibilityElementsHidden}
              class={props.class}
              style={props.style}
            />
          )}
    </>
  )
}
