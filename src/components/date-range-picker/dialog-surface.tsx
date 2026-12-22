/**
 * The modal range picker's card: the scrim and the card, its range header with the calendar/input mode
 * switch, the grid or the two fields, the divider and the action row.
 *
 * References:
 * - .agents/skills/material-design/references/components/date-pickers/
 *   {specs,guidelines,accessibility}.md
 * - .agents/skills/material-implementation/source/androidx-material3/
 *   {DateRangePicker,DateRangeInput,DateInput,DatePicker}.kt
 * - .agents/skills/material-implementation/source/androidx-material3/tokens/DatePickerModalTokens.kt
 */

import type { DatePickerTokenContract } from '../date-picker/tokens'
import type { RangeDialogSurfaceProps } from './dialog-model'
import type { DateRangePickerTokenContract } from './tokens'

import { View } from 'nsh'
import { InternalGlyph } from '../../foundation/internal-glyph'
import { createCentredModalTransition } from '../../foundation/modal-transition'
import { useCompTokens } from '../../foundation/token/component-tokens'
import { useMaterialTheme } from '../../foundation/token/material-theme'
import { cornerRadiusFrom } from '../../foundation/token/read'
import { IconButton } from '../button'
import {
  DATE_PICKER_TOKEN_NAME,
  DATE_PICKER_TOKENS,
  GRID_HORIZONTAL_PADDING,
} from '../date-picker'
import { RangeDialogActions } from './dialog-actions'
import { RangeDateFields } from './dialog-input'
import { createRangeDraftModel } from './draft-model'
import { DateRangeHeadline } from './headline'
import { DateRangePicker } from './index'
import { DATE_RANGE_PICKER_TOKEN_NAME, DATE_RANGE_PICKER_TOKENS } from './tokens'

/** The dialog card: scrim + card, each with its own motion; mounted fresh per open so enter replays. */
export function RangeDialogSurface(props: RangeDialogSurfaceProps) {
  // NOTE: the card chrome is the date picker's modal set — the range picker is the same modal, so one card
  // definition (the SearchView-embeds-SearchBar precedent for cross-family token reads).
  const picker = useCompTokens<DatePickerTokenContract>(DATE_PICKER_TOKEN_NAME, DATE_PICKER_TOKENS)
  const range = useCompTokens<DateRangePickerTokenContract>(
    DATE_RANGE_PICKER_TOKEN_NAME,
    DATE_RANGE_PICKER_TOKENS,
  )
  const md = useMaterialTheme()
  const container = picker.modal.container
  const { scrim, card } = createCentredModalTransition(md, {
    open: () => props.open,
    onExited: () => props.onExited(),
  })
  const draft = createRangeDraftModel(props, props.draft)

  const headline = () => props.headline ?? 'Select date range'
  const modeIcon = (
    <InternalGlyph name={draft.mode() === 'input'
      ? 'event'
      : 'edit'}
    />
  )

  return (
    <View
      style={{
        position: 'absolute',
        left: 0,
        top: 0,
        right: 0,
        bottom: 0,
        justifyContent: 'center',
      }}
    >
      {/* The scrim: a backdrop hidden from assistive tech and the Tab order (the Dialog ruling). */}
      <View
        testID={props.testID
          ? `${props.testID}-scrim`
          : undefined}
        focusable={false}
        accessibilityElementsHidden
        importantForAccessibility="no-hide-descendants"
        style={[
          {
            position: 'absolute',
            left: 0,
            top: 0,
            right: 0,
            bottom: 0,
            backgroundColor: picker.scrim(),
          },
          scrim.style,
        ]}
        onPress={() => props.onDismiss?.()}
      />
      <View
        testID={props.testID}
        // NOTE: nsh has no dialog role, so a named `group` carries the label (a container, so the grid
        // stays reachable).
        role="group"
        accessibilityLabel={headline()}
        focusable={false}
        class={props.class}
        style={[
          {
            alignSelf: 'center',
            width: container.width(),
            borderRadius: cornerRadiusFrom(md, container.shape(), container.width()),
            backgroundColor: container.color(),
            ...(container.elevation().boxShadow === null
              ? {}
              : { boxShadow: container.elevation().boxShadow ?? undefined }),
          },
          card.style,
          props.style,
        ]}
      >
        {/* The header: the range headline (with the supporting label in its own slot) and the mode switch. */}
        <View
          style={{
            height: range.rangeSelection.header.container.height(),
            flexDirection: 'row',
            alignItems: 'flex-start',
            paddingLeft: GRID_HORIZONTAL_PADDING,
            paddingRight: GRID_HORIZONTAL_PADDING / 2,
            paddingTop: 12,
          }}
        >
          <View style={{ flex: 1 }}>
            <DateRangeHeadline
              start={props.draft().start}
              end={props.draft().end}
              label={headline()}
              testID={props.testID
                ? `${props.testID}-headline`
                : undefined}
            />
          </View>
          <IconButton
            variant="standard"
            icon={modeIcon}
            accessibilityLabel={draft.mode() === 'input'
              ? 'Switch to calendar'
              : 'Switch to date input'}
            onPress={draft.toggleMode}
            testID={props.testID
              ? `${props.testID}-mode`
              : undefined}
          />
        </View>
        {draft.mode() === 'input'
          ? <RangeDateFields model={draft} testID={props.testID} />
          : (
              <View
                style={{
                  paddingLeft: GRID_HORIZONTAL_PADDING,
                  paddingRight: GRID_HORIZONTAL_PADDING,
                }}
              >
                <DateRangePicker
                  header={false}
                  focusOnMount
                  start={props.draft().start}
                  end={props.draft().end}
                  onChange={({ start, end }) => props.draft.set({ start, end })}
                  min={props.min}
                  max={props.max}
                  disabledDates={props.disabledDates}
                  startWeekday={props.startWeekday}
                  testID={props.testID
                    ? `${props.testID}-picker`
                    : undefined}
                />
              </View>
            )}
        <RangeDialogActions
          testID={props.testID}
          dismiss={props.dismiss}
          confirm={props.confirm}
          canConfirm={draft.canConfirm()}
          onDismiss={() => props.onDismiss?.()}
          onConfirm={draft.commitDraft}
        />
      </View>
    </View>
  )
}
