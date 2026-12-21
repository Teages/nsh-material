/**
 * Date Picker's weekday header: one full-name column header per letter, each with its tooltip.
 *
 * References:
 * - .agents/skills/material-design/references/components/date-pickers/
 *   {specs,guidelines,accessibility}.md
 * - .agents/skills/material-implementation/source/androidx-material3/{DatePicker,DatePickerDialog}.kt
 */

import type { PickerGridModel } from './grid-model'

import { signal, Text, View } from 'nsh'
import { WEEKDAY_LETTERS, WEEKDAY_NAMES } from '../../foundation/calendar'
import { modalDismissScope } from '../../foundation/modal-surface'
import { Tooltip } from '../tooltip'

export function GridWeekdays(props: { model: PickerGridModel }) {
  const m = props.model
  // The weekday cells are not interactive (accessibility.md: tooltip on pointer hover only), so the
  // tooltip is controlled rather than the `longpress` wrapper whose press handlers make the web host
  // expose an extra `button` around each `columnheader`.
  const insideModal = modalDismissScope()
  const hovered = WEEKDAY_LETTERS.map(() => signal(false))
  return (
    // NOTE: nsh orders zIndex among siblings only (components/menu/surface.tsx), and the tooltip pill
    // hangs inside this row: without a rank above the day rows below it, their text and the selected
    // day's circle paint over the pill (observed: the Thursday pill cut by the selected date). 20 keeps
    // the nav row's month/year panels (grid-nav.tsx, 30) above these tooltips too.
    <View role="row" style={{ flexDirection: 'row', zIndex: 20 }}>
      {WEEKDAY_LETTERS.map((_, i) => {
        const shown = hovered[i]!
        const name = WEEKDAY_NAMES[(i + m.start()) % 7]
        return (
          <Tooltip
            label={name}
            caret="below"
            wrapper="neutral"
            trigger="controlled"
            open={shown()}
            // A passive hint inside a modal leaves Escape to the modal (the Tooltip rule).
            {...(insideModal
              ? {}
              : {
                  onDismiss: () => shown.set(false),
                })}
          >
            <View
              role="columnheader"
              accessibilityLabel={name}
              onMouseEnter={() => shown.set(true)}
              onMouseLeave={() => shown.set(false)}
              style={{
                width: m.size(),
                height: m.size(),
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              <Text
                // The header's name is the full weekday, so the bare letter is not a second stop.
                accessibilityElementsHidden
                style={[
                  m.weekdays.labelText.type(),
                  {
                    color: m.weekdays.labelText.color(),
                  },
                ]}
              >
                {WEEKDAY_LETTERS[(i + m.start()) % 7]}
              </Text>
            </View>
          </Tooltip>
        )
      })}
    </View>
  )
}
