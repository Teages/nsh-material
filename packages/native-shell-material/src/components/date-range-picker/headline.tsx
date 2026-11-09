/**
 * The range header — the hub's range anatomy "Headline" / "Selected date
 * range" (date-pickers/guidelines.md:111, "13. Selected date range start
 * date") and androidx's `DateRangePickerDefaults.DateRangePickerHeadline`
 * (`DateRangePicker.kt:414-522`).
 *
 * androidx draws the start, a "-" delimiter and the end, and exposes the row
 * as ONE element: `clearAndSetSemantics { contentDescription = "$start:
 * $verbose, $end: $verbose" }` with a polite live region (`:497-518`). The
 * visible texts are therefore hidden from assistive technologies and the row
 * carries the composed name; the change announcement rides the family's
 * `announce()` channel instead (one announcement per change, not two).
 *
 * References:
 * - .agents/skills/material-design/references/components/date-pickers/
 *   {guidelines,accessibility}.md
 * - .agents/skills/material-3/references/androidx-material3/DateRangePicker.kt
 * - .agents/skills/material-3/references/androidx-material3/tokens/DatePickerModalTokens.kt
 */

import type { DateRangePickerTokenContract } from './tokens'

import { Text, View } from 'nsh'
import { formatLongISO, normalizeISO } from '../../foundation/calendar'
import { useCompTokens } from '../../foundation/token/component-tokens'
import { DATE_RANGE_PICKER_TOKEN_NAME, DATE_RANGE_PICKER_TOKENS } from './tokens'

/**
 * The range header's spoken no-selection phrases — androidx takes them from
 * strings.xml (`DatePickerNoSelectionDescription`), which is not in the
 * vendored source, so the family states the same meaning in its own words.
 */
const NO_START = 'No start date selected'
const NO_END = 'No end date selected'
/**
 * The range header: the supporting label (the hub anatomy's "Supporting
 * text") and the start–end headline in the 128dp header box
 * (`range-selection.header.*`). See the module header.
 */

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
      {/* The start–end row is the ONE element androidx's clearAndSetSemantics
          names; its visible texts are decoration for assistive technologies. */}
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
