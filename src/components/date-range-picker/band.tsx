/**
 * The range grid's in-range band: one row's `rangeSelection.activeIndicator` stretched behind the day
 * cells, a plain rect (androidx draws it with `drawRect`) whose ends sit at the start/end day's centre
 * and tuck under the endpoint circles — the circles, never the band, are the rounded ends.
 *
 * References:
 * - .agents/skills/material-design/references/components/date-pickers/specs.md
 *   (`range-selection.active-indicator.container.{color,height}`)
 * - .agents/skills/material-implementation/source/androidx-material3/DateRangePicker.kt
 *   (`drawRangeBackground`)
 */

import type { RangeBand } from './geometry'
import type { DateRangePickerTokenContract } from './tokens'

import { View } from 'nsh'
import { useCompTokens } from '../../foundation/token/component-tokens'
import { DATE_RANGE_PICKER_TOKEN_NAME, DATE_RANGE_PICKER_TOKENS } from './tokens'

export function RangeBandLayer(props: {
  /**
   * The row's band, computed in the row's own JSX expression: a read of `start`/`end` in the row's
   * body would re-run the row on every commit and remount its day cells, taking the keyboard focus
   * with them (the web keyboard table catches it).
   */
  band: RangeBand | null
  cellWidth: number
  cellHeight: number
  testID?: string
}) {
  const tokens = useCompTokens<DateRangePickerTokenContract>(
    DATE_RANGE_PICKER_TOKEN_NAME,
    DATE_RANGE_PICKER_TOKENS,
  )
  const height = () => tokens.rangeSelection.activeIndicator.container.height()

  return (
    <View
      role="none"
      testID={props.testID}
      style={[
        // A row outside the range draws nothing; the frame keeps its own binding so the row stays a
        // stable child and only this View's geometry follows the selection.
        {
          position: 'absolute',
          backgroundColor: tokens.rangeSelection.activeIndicator.container.color(),
        },
        props.band === null
          ? { width: 0, height: 0 }
          : {
              left: props.band.left * props.cellWidth,
              top: (props.cellHeight - height()) / 2,
              width: (props.band.right - props.band.left) * props.cellWidth,
              height: height(),
            },
      ]}
    />
  )
}
