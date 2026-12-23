/**
 * One segment's content row: the padded interior that measures its reserved width and holds the
 * leading slot and the label.
 *
 * References:
 * - .agents/skills/material-design/references/components/segmented-buttons/
 *   {specs,guidelines,accessibility}.md
 * - .agents/skills/material-implementation/source/androidx-material3/SegmentedButton.kt
 * - .agents/skills/material-implementation/source/androidx-material3/tokens/
 *   OutlinedSegmentedButtonTokens.kt
 */

import type { Bounds } from 'nsh'

import type { SegmentedButtonColors } from './data'
import type { SegmentedButtonModel } from './model'
import type { SegmentedButtonOption } from './types'

import { Text, View } from 'nsh'
import { RenderIconSlot } from '../../foundation/icon-slot'
import { reservedSegmentWidth, SEGMENT_ICON_LABEL_GAP, SEGMENT_PADDING_H } from './geometry'
import { SegmentedButtonSegmentLead } from './segment-lead'

/** One segment's interior: the leading slot and the label, inside the segment's padding. */
export function SegmentedButtonSegmentContent(props: {
  model: SegmentedButtonModel
  /** This row's option (the `Each` accessor, so every read follows the row). */
  option: () => SegmentedButtonOption
  /** This row's index among the group's segments (the `Each` accessor). */
  index: () => number
  /** This row's resolved colours (the segment's own state read). */
  colors: () => SegmentedButtonColors
}) {
  const m = props.model
  const option = props.option
  const colors = props.colors
  const at = props.index()

  const selected = () => m.isSelected(option().id)
  const disabled = () => option().disabled === true
  const iconSize = () => m.metrics().iconSize
  const icon = (
    <RenderIconSlot
      slot={option().icon}
      size={iconSize()}
      color={colors().icon}
    />
  )

  return (
    <View
      onLayout={(e: { bounds: Bounds }) => {
        const leadVisible = selected() || option().icon !== undefined
        m.recordWidth(at, reservedSegmentWidth(
          e.bounds.size.width,
          leadVisible,
          option().label != null,
          iconSize(),
        ))
      }}
      style={{
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        columnGap: SEGMENT_ICON_LABEL_GAP,
        paddingLeft: SEGMENT_PADDING_H,
        paddingRight: SEGMENT_PADDING_H,
      }}
    >
      <SegmentedButtonSegmentLead
        selected={selected()}
        iconSize={iconSize()}
        icon={option().icon !== undefined
          ? icon
          : null}
        checkColor={colors().icon}
        disabled={disabled()}
        disabledOpacity={colors().iconOpacity}
      />
      {option().label != null
        ? (
            <Text style={[
              m.labelTextStyle(),
              { color: colors().labelText },
            ]}
            >
              {option().label}
            </Text>
          )
        : null}
    </View>
  )
}
