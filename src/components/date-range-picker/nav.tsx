/**
 * The range picker's navigation row: the month/year triggers with their panels on the left and the
 * previous/next month arrows on the right.
 *
 * References:
 * - .agents/skills/material-design/references/components/date-pickers/
 *   {specs,guidelines,accessibility}.md
 * - .agents/skills/material-implementation/source/androidx-material3/{DateRangePicker,DatePicker}.kt
 * - .agents/skills/material-implementation/source/androidx-material3/tokens/DatePickerModalTokens.kt
 */

import type { DateRangeMenuModel } from './menu-model'
import type { DateRangePickerModel } from './model'

import { Text, View } from 'nsh'
import { InternalGlyph } from '../../foundation/internal-glyph'
import { IconButton } from '../button'
import { MODAL_NAV_ROW_HEIGHT } from '../date-picker'
import { RangeMenuTriggers } from './nav-triggers'

const HEADER_GAP = 4
const HEADER_SPACE_BELOW = 4

export function RangeNav(props: {
  model: DateRangePickerModel
  menu: DateRangeMenuModel
}) {
  const m = props.model
  const menu = props.menu

  const chevron = (dir: 'back' | 'forward') => (
    <InternalGlyph
      name={dir === 'back'
        ? 'chevron-left'
        : 'chevron-right'}
      size={20}
    />
  )
  const prevIcon = chevron('back')
  const nextIcon = chevron('forward')

  return (
    <View
      style={{
        flexDirection: 'row',
        alignItems: 'center',
        columnGap: HEADER_GAP,
        height: MODAL_NAV_ROW_HEIGHT,
        paddingBottom: HEADER_SPACE_BELOW,
      }}
    >
      {/* The triggers and their panels share one relative container above the grid, so the panel's rows
          are hit where they draw. */}
      <View
        class="relative"
        style={{
          flex: 1,
          flexDirection: 'row',
          zIndex: 30,
          columnGap: 2,
        }}
      >
        <RangeMenuTriggers model={m} menu={menu} />
      </View>
      <View tooltip={<Text>Previous month (Page Up)</Text>}>
        <IconButton
          variant="standard"
          icon={prevIcon}
          accessibilityLabel="Previous month"
          disabled={m.atStart() || menu.monthOpen() || menu.yearOpen()}
          onPress={() => m.stepMonth(-1)}
          testID={m.props.testID
            ? `${m.props.testID}-prev`
            : undefined}
        />
      </View>
      <View tooltip={<Text>Next month (Page Down)</Text>}>
        <IconButton
          variant="standard"
          icon={nextIcon}
          accessibilityLabel="Next month"
          disabled={m.atEnd() || menu.monthOpen() || menu.yearOpen()}
          onPress={() => m.stepMonth(1)}
          testID={m.props.testID
            ? `${m.props.testID}-next`
            : undefined}
        />
      </View>
    </View>
  )
}
