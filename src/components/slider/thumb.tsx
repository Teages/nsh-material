/**
 * The thumb a caller sees: the default bar, composable inside a `thumb` slot (`./thumb-anchor` is
 * where the component places it).
 *
 * References:
 * - .agents/skills/material-design/references/components/sliders/{specs,guidelines}.md
 * - .agents/skills/material-implementation/source/androidx-material3/Slider.kt
 */

import type { Bounds, ViewStyle } from 'nsh'
import type { SliderInteraction } from './data'
import type { SliderTokenContract } from './tokens'
import type { SliderSize, SliderState } from './types'

import { View } from 'nsh'
import { useCompTokens } from '../../foundation/token/component-tokens'
import { useMaterialTheme } from '../../foundation/token/material-theme'
import { cornerRadiusFrom } from '../../foundation/token/read'
import { sliderColors, sliderHandleWidth, sliderSize } from './data'
import { SLIDER_TOKENS } from './tokens'

/**
 * The default thumb bar (androidx SliderDefaults.Thumb): 4dp, narrowing to 2dp while pressed,
 * dragged or focused (snap, no transition). Exported so a `thumb` slot can compose it under
 * caller art; call it from JSX/slots so the handle colour stays reactive.
 */
export function SliderThumb(props: {
  state: SliderState
  size?: SliderSize
  /** Standard container observation, forwarded to the bar. */
  onLayout?: (e: { bounds: Bounds }) => void
}) {
  const md = useMaterialTheme()
  const tokens = useCompTokens<SliderTokenContract>('slider', SLIDER_TOKENS)
  const row = () => sliderSize(props.size ?? 'xs', tokens)
  const interaction = (): SliderInteraction | undefined =>
    props.state.dragged
      ? 'pressed'
      : props.state.focused ? 'focus' : undefined
  const colors = () =>
    sliderColors({
      disabled: props.state.disabled === true,
      interaction: interaction(),
    }, tokens)
  const restWidth = () =>
    props.state.disabled === true
      ? tokens.disabled.handle.width()
      : tokens.handle.width()
  const narrow = () => {
    if (props.state.disabled === true)
      return restWidth()
    return sliderHandleWidth(props.state.dragged || props.state.focused, tokens, interaction())
  }
  const style = (): ViewStyle => ({
    pointerEvents: 'none',
    ...(props.state.orientation === 'vertical'
      ? {
          width: row().handle,
          height: narrow(),
          borderRadius: cornerRadiusFrom(md, tokens.handle.shape(), restWidth()),
          backgroundColor: colors().handle,
        }
      : {
          width: narrow(),
          height: '100%',
          borderRadius: cornerRadiusFrom(md, tokens.handle.shape(), restWidth()),
          backgroundColor: colors().handle,
        }),
  })
  // One tree: the orientation lives in the style expression (a body-level branch would
  // freeze a mounted thumb on its mount-time axis).
  return <View onLayout={props.onLayout} style={style()} />
}
