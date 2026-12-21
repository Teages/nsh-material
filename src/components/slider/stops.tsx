/**
 * Slider's stops layer: one 4dp dot per step-grid value, skipping the handle gaps and the centered
 * seam (guidelines: "Avoid having too many stop indicators").
 *
 * References:
 * - .agents/skills/material-design/references/components/sliders/{specs,guidelines}.md
 * - .agents/skills/material-implementation/source/androidx-material3/Slider.kt
 */

import type { ViewStyle } from 'nsh'
import type { SliderModel } from './model'

import { View } from 'nsh'
import { useMaterialTheme } from '../../foundation/token/material-theme'
import { cornerRadiusFrom } from '../../foundation/token/read'
import {
  sliderStopCenterShift,
  sliderStopInCenterSeam,
  sliderStopInHandleGap,
} from './layout'

export function SliderStops(props: { model: SliderModel }) {
  const md = useMaterialTheme()
  const m = props.model
  /** A stop's center, in screen space (a bottom-min vertical track flips it). */
  const screenShift = (g: number) => {
    const row = m.sizeRow()
    const shift = sliderStopCenterShift(g, row.trackCornerLeading, row.trackCornerTrailing)
    return m.vertical() && !m.minAtTop()
      ? -shift
      : shift
  }
  /** The rows the two skip tests share. */
  const skips = () => {
    const row = m.sizeRow()
    return {
      axisLength: m.axisLength(),
      seam: m.gapToken(),
      cornerLeading: row.trackCornerLeading,
      cornerTrailing: row.trackCornerTrailing,
      ends: m.isRange()
        ? [
            {
              fraction: m.frac0(),
              gap: m.gapPx(0),
            },
            {
              fraction: m.frac1(),
              gap: m.gapPx(1),
            },
          ]
        : [
            {
              fraction: m.frac0(),
              gap: m.gapPx(),
            },
          ],
    }
  }
  const dot = (g: number): ViewStyle => ({
    position: 'absolute',
    left: m.vertical()
      ? '50%'
      : `${g * 100}%`,
    top: m.vertical()
      ? `${(m.minAtTop()
        ? g
        : 1 - g) * 100}%`
      : (m.sizeRow().handle - m.stopSize()) / 2,
    marginLeft: m.vertical()
      ? -m.stopSize() / 2
      : screenShift(g) - m.stopSize() / 2,
    marginTop: m.vertical()
      ? screenShift(g) - m.stopSize() / 2
      : 0,
    width: m.stopSize(),
    height: m.stopSize(),
    borderRadius: cornerRadiusFrom(md, m.stopShape(), m.stopSize()),
    backgroundColor: g >= m.drawnLo() && g <= m.drawnHi()
      ? m.colors().stopActive
      : m.colors().stopInactive,
  })
  return (
    <If when={!m.trackSlotted() && m.props.stops === true}>
      <View
        style={{
          pointerEvents: 'none',
          position: 'absolute',
          top: 0,
          left: 0,
          right: 0,
          bottom: 0,
        }}
      >
        {m.stopGrid().map(g =>
          sliderStopInHandleGap(g, skips())
          || sliderStopInCenterSeam(g, m.centered(), skips())
            ? null
            : <View style={dot(g)} />,
        )}
      </View>
    </If>
  )
}
