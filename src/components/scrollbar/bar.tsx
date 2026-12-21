/**
 * The scrollbar's own frame: the hidden absolute overlay that holds the track and the thumb of
 * the visual-only bar. (The interactive bar — the one that takes presses — is `./interactive-bar`.)
 *
 * References:
 * - .agents/skills/material-implementation/source/androidx-material3/Scrollbar.kt
 * - .agents/skills/material-design/references/foundations/writing/text-resizing.md
 */

import type { ScrollbarTokenContract } from './tokens'
import type { ScrollbarProps } from './types'

import { View } from 'nsh'
import { useCompTokens } from '../../foundation/token/component-tokens'
import { scrollbarOverlayStyle } from './layout'
import { createScrollbarModel, propsMetrics, scrollbarThumbColor } from './model'
import { renderScrollbarThumb } from './thumb'
import { SCROLLBAR_TOKEN_NAME, SCROLLBAR_TOKENS } from './tokens'
import { renderScrollbarTrack } from './track'

/** Renders a visual-only scrollbar from scroll metrics. */
export function Scrollbar(props: ScrollbarProps) {
  // nsh looks a context up once: bind the tokens in the body (the defaults keep it rendering).
  const tokens = useCompTokens<ScrollbarTokenContract>(
    SCROLLBAR_TOKEN_NAME,
    SCROLLBAR_TOKENS,
  )
  const model = createScrollbarModel(props, tokens, propsMetrics(props))

  return (
    <View
      // A visual-only bar has no scroll action to expose to assistive technology.
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      testID={model.geometry() === null
        ? undefined
        : props.testID}
      class={props.class}
      style={[
        {
          ...scrollbarOverlayStyle(),
          opacity: props.opacity ?? 1,
        },
        props.style,
      ]}
    >
      {model.geometry() === null
        ? null
        : (
            <View style={scrollbarOverlayStyle()}>
              {renderScrollbarTrack(model, {
                trackColor: props.trackColor,
                onTrackLayout: props.onTrackLayout,
              })}
              {renderScrollbarThumb(model, {
                testID: props.testID,
                onThumbLayout: props.onThumbLayout,
                thumbColor: scrollbarThumbColor(model.thumb, props.thumbColor),
              })}
            </View>
          )}
    </View>
  )
}
