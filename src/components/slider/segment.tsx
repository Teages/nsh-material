/**
 * One slice of the Slider's default track: an absolutely positioned box holding a rounded bar, plus
 * the outer end stop that anchors a segment's contrast (guidelines' end stop).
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

/** The outer end stop: the guidelines' contrast anchor at a segment's track end. */
function SliderEndStop(props: {
  model: SliderModel
  axis: 'horizontal' | 'vertical'
  edge: 'leading' | 'trailing'
}) {
  const md = useMaterialTheme()
  const m = props.model
  const size = () => m.stopSize()
  const along = () => {
    const row = m.sizeRow()
    return (props.edge === 'leading'
      ? row.trackCornerLeading
      : row.trackCornerTrailing) - size() / 2
  }
  /** Centered across the segment: the inactive track is the segment's thin side. */
  const across = () => (m.sizeRow().inactiveTrack - size()) / 2
  const style = (): ViewStyle => ({
    pointerEvents: 'none',
    position: 'absolute',
    width: size(),
    height: size(),
    borderRadius: cornerRadiusFrom(md, m.stopShape(), size()),
    backgroundColor: m.colors().endStop,
    ...(props.axis === 'horizontal'
      ? {
          top: across(),
          ...(props.edge === 'leading'
            ? {
                left: along(),
              }
            : {
                right: along(),
              }),
        }
      : {
          left: across(),
          ...(props.edge === 'leading'
            ? {
                top: along(),
              }
            : {
                bottom: along(),
              }),
        }),
  })
  return <View style={style()} />
}

/** One slice of the track: an absolutely positioned box holding a rounded bar and its end stop. */
export function SliderSegment(props: {
  model: SliderModel
  /** The segment's slice of the track box. */
  box: ViewStyle
  /** The bar inside it: flex 1, its gaps, corners and colour. */
  bar: ViewStyle
  /** The outer end stop, when this segment carries one. */
  endStop?: { axis: 'horizontal' | 'vertical', edge: 'leading' | 'trailing' }
}) {
  return (
    <View disabled={props.model.props.disabled} style={props.box}>
      <View style={props.bar}>
        {props.endStop
          ? <SliderEndStop model={props.model} {...props.endStop} />
          : null}
      </View>
    </View>
  )
}
