/**
 * Theme-override fixture for
 * tests/components/date-range-picker/date-range-picker.test.tsx (the
 * button-group-override precedent): the SAME real DateRangePicker under the
 * spec defaults and under an app theme that registers `dateRangePicker` and
 * overrides the hub's date geometry / label / weekday / subhead rows.
 *
 * The point is the CONSUMERS, not the tree:
 * - `date.container.width/height` must reach the real 40dp cells (the grid
 *   width is 7 x the cell, so the wrapper's onLayout frame moves);
 * - `date.unselected.labelText.color` and `weekdays.labelText.color` must
 *   reach the real rendered Text spans (spanStyle reads them);
 * - `date.labelText` columns feed the DERIVED `type` aggregate, so a size
 *   override reaches the real day number's fontSize without restating type;
 * - `date.today.container.outline.width` reaches the real ring width (not
 *   headlessly readable on the View — read back through the same tree the
 *   component binds, and stated as such);
 * - `rangeSelection.month.subhead.color` reaches the month label span.
 *
 * EVIDENCE BOUNDARY: headless `spanStyle` reads TEXT spans only; the cell
 * fill / band / outline draw on Views, so those values are proved through
 * the same token tree the component binds, not through pixels.
 */

import type { DateRangePickerTokenContract } from '@teages/native-shell-material'

import { darkSys, DATE_RANGE_PICKER_TOKEN_NAME, DATE_RANGE_PICKER_TOKENS, DateRangePicker, defineMaterialTheme, lightSys, materialRef, useCompTokens } from '@teages/native-shell-material'
import { colorScheme, mount, signal, Text, View } from 'nsh'
import { BaselineTheme } from '../../src/baseline-theme'

const app = defineMaterialTheme<{ dateRangePicker: DateRangePickerTokenContract }>({
  comp: { dateRangePicker: DATE_RANGE_PICKER_TOKENS },
})

/** Distinctive values so no assertion can coincide with the spec defaults. */
const OVERRIDDEN_CELL = 48
const OVERRIDDEN_LABEL_SIZE = 13
const OVERRIDDEN_LABEL_COLOR = '#004400'
const OVERRIDDEN_WEEKDAY_COLOR = '#005500'
const OVERRIDDEN_SUBHEAD_COLOR = '#006600'
const OVERRIDDEN_TODAY_OUTLINE_WIDTH = 3

/**
 * The probes read the tree in the OVERRIDING scope (a child of Provider),
 * so they bind exactly the paths the component binds.
 */
function Probes() {
  const tokens = useCompTokens<DateRangePickerTokenContract>(
    DATE_RANGE_PICKER_TOKEN_NAME,
    DATE_RANGE_PICKER_TOKENS,
  )
  return (
    <View>
      <Text testID="override-cell">{`${tokens.date.container.width()}x${tokens.date.container.height()}`}</Text>
      <Text testID="override-outline-width">
        {`${tokens.date.today.container.outline.width()}`}
      </Text>
      <Text testID="override-day-type">
        {`${tokens.date.labelText.type().fontSize}px`}
      </Text>
    </View>
  )
}

function Demo() {
  const defaultFrame = signal('0x0')
  const overrideFrame = signal('0x0')
  return (
    <View style={{
      flexDirection: 'column',
      rowGap: 8,
      padding: 16,
      alignItems: 'flex-start',
    }}
    >
      <View
        testID="drp-default-wrap"
        onLayout={e =>
          defaultFrame.set(`${Math.round(e.size.width)}x${Math.round(e.size.height)}`)}
      >
        <DateRangePicker
          start="2025-06-10"
          end="2025-06-12"
          testID="drp-default"
        />
      </View>
      <Text testID="default-frame">{`default ${defaultFrame()}`}</Text>
      <app.Provider
        reference={materialRef}
        system={colorScheme() === 'dark'
          ? darkSys
          : lightSys}
        components={{
          dateRangePicker: {
            date: {
              container: {
                width: OVERRIDDEN_CELL,
                height: OVERRIDDEN_CELL,
                shape: 'medium',
              },
              labelText: { size: OVERRIDDEN_LABEL_SIZE },
              unselected: {
                labelText: { color: OVERRIDDEN_LABEL_COLOR },
              },
              today: {
                container: {
                  outline: { width: OVERRIDDEN_TODAY_OUTLINE_WIDTH },
                },
              },
            },
            rangeSelection: {
              month: {
                subhead: { color: OVERRIDDEN_SUBHEAD_COLOR },
              },
            },
            weekdays: {
              labelText: { color: OVERRIDDEN_WEEKDAY_COLOR },
            },
          },
        }}
      >
        <View
          testID="drp-override-wrap"
          onLayout={e =>
            overrideFrame.set(`${Math.round(e.size.width)}x${Math.round(e.size.height)}`)}
        >
          <DateRangePicker
            start="2025-06-10"
            end="2025-06-12"
            testID="drp-override"
          />
        </View>
        <Text testID="override-frame">{`override ${overrideFrame()}`}</Text>
        <Probes />
      </app.Provider>
    </View>
  )
}

mount(() => (
  <BaselineTheme>
    <Demo />
  </BaselineTheme>
))
