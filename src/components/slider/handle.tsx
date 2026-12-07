/**
 * The default handle at its anchor: the bar that narrows on press, drag and focus.
 *
 * References:
 * - .agents/skills/material-design/references/components/sliders/{specs,guidelines}.md
 * - .agents/skills/material-implementation/source/androidx-material3/Slider.kt
 */

import type { ViewStyle } from 'nsh'
import type { SliderModel } from './model'
import type { SliderEnd } from './types'

import { View } from 'nsh'
import { useMaterialTheme } from '../../foundation/token/material-theme'
import { cornerRadiusFrom } from '../../foundation/token/read'
import { sliderAnchorBox, sliderFocusRing, sliderHandleRingFrame } from './layout'

/**
 * The default handle. `endEngaged` narrows the bar; the width rows themselves are the model's
 * (`handleWidths`).
 */
export function SliderHandle(props: { end: SliderEnd, model: SliderModel }) {
  const md = useMaterialTheme()
  const m = props.model
  const barWidth = () => {
    const widths = m.handleWidths()
    return m.props.disabled === true || !m.endEngaged(props.end)
      ? widths.rest
      : widths.interacted
  }
  const anchor = () => sliderAnchorBox({
    vertical: m.vertical(),
    fraction: m.fracOf(props.end),
    yFraction: m.yFracOf(props.end),
    width: m.restHandleWidth(),
    height: m.sizeRow().handle,
  })
  const bar = (): ViewStyle => ({
    width: m.vertical()
      ? m.sizeRow().handle
      : barWidth(),
    height: m.vertical()
      ? barWidth()
      : '100%',
    borderRadius: cornerRadiusFrom(md, m.handleShape(), m.restHandleWidth()),
    backgroundColor: m.colors().handle,
  })
  // Range mode's focus stops are the two `SliderThumbA11y` boxes, which paint their own ring; a
  // disabled slider cannot be focused.
  const ring = () => (m.props.disabled || m.isRange()
    ? null
    : sliderFocusRing(md))
  // NOTE: one tree — the orientation lives inside the style expressions, because a body-level
  // branch would freeze a mounted handle on its mount-time axis (components run once, styles
  // re-evaluate).
  return (
    <View disabled={m.props.disabled} style={anchor()}>
      {/* The ring frame is no focus stop: the root's `group/md-slider` carries the keyboard
          focus, so its `focus-visible` class owns the outlineStyle the helper leaves out. */}
      <View
        class={ring() !== null
          ? 'outline-none group-focus-visible/md-slider:outline-solid'
          : 'outline-none'}
        style={[
          sliderHandleRingFrame({
            vertical: m.vertical(),
            width: m.restHandleWidth(),
            height: m.sizeRow().handle,
            radius: cornerRadiusFrom(md, m.handleShape(), m.restHandleWidth()),
          }),
          ring() ?? {},
        ]}
      >
        <View style={bar()} />
      </View>
    </View>
  )
}
