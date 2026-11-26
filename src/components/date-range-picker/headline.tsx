/**
 * The range header: the supporting label and the start–end headline row.
 *
 * References:
 * - .agents/skills/material-design/references/components/date-pickers/
 *   {guidelines,accessibility}.md
 * - .agents/skills/material-implementation/source/androidx-material3/DateRangePicker.kt
 * - .agents/skills/material-implementation/source/androidx-material3/tokens/DatePickerModalTokens.kt
 */

import type { DateRangePickerTokenContract } from './tokens'

import { Text, View } from 'nsh'
import { formatLongISO, normalizeISO } from '../../foundation/calendar'
import { useCompTokens } from '../../foundation/token/component-tokens'
import { DATE_RANGE_PICKER_TOKEN_NAME, DATE_RANGE_PICKER_TOKENS } from './tokens'

/**
 * NOTE: androidx takes the spoken no-selection phrases from strings.xml (not in the vendored source),
 * so the family words them itself.
 */
const NO_START = 'No start date selected'
const NO_END = 'No end date selected'
/** The range header: the supporting label and the start–end row in the 128dp box. */
export function DateRangeHeadline(props: {
  start?: string
  end?: string
  label?: string
  testID?: string
}) {
  const tokens = useCompTokens<DateRangePickerTokenContract>(
    DATE_RANGE_PICKER_TOKEN_NAME,
    DATE_RANGE_PICKER_TOKENS,
  )
  const start = () => normalizeISO(props.start)
  const end = () => normalizeISO(props.end)
  const startText = () =>
    start() === undefined
      ? 'Start date'
      : formatLongISO(start()!)
  const endText = () =>
    end() === undefined
      ? 'End date'
      : formatLongISO(end()!)
  const spoken = () =>
    `Start date: ${start() === undefined
      ? NO_START
      : formatLongISO(start()!)}, `
      + `End date: ${end() === undefined
        ? NO_END
        : formatLongISO(end()!)}`
  return (
    <View
      testID={props.testID}
      style={{
        height: tokens.rangeSelection.header.container.height(),
        flexDirection: 'column',
        justifyContent: 'center',
      }}
    >
      {props.label === undefined
        ? null
        : (
            <Text
              style={[
                tokens.rangeSelection.header.headline.type(),
                {
                  color: tokens.rangeSelection.header.headline.color(),
                },
              ]}
            >
              {props.label}
            </Text>
          )}
      {/* The row is the one element androidx's clearAndSetSemantics names; its texts are decoration. */}
      <View
        accessible
        role="text"
        accessibilityLabel={spoken()}
        style={{ flexDirection: 'row', columnGap: 4 }}
      >
        {[
          startText(),
          '-',
          endText(),
        ].map(text => (
          <Text
            accessibilityElementsHidden
            style={[
              tokens.rangeSelection.header.headline.type(),
              {
                color: tokens.rangeSelection.header.headline.color(),
              },
            ]}
          >
            {text}
          </Text>
        ))}
      </View>
    </View>
  )
}
