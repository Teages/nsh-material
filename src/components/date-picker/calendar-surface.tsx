/**
 * The modal calendar picker's surface: the scrim and the card, its 120dp header, the calendar/input
 * swap and the confirm actions, each with its own motion; mounted fresh per open so enter replays.
 *
 * References:
 * - .agents/skills/material-design/references/components/date-pickers/
 *   {specs,guidelines,accessibility}.md
 * - .agents/skills/material-implementation/source/androidx-material3/
 *   {DatePicker,DatePickerDialog,DateInput}.kt
 * - .agents/skills/material-implementation/source/androidx-material3/tokens/DatePickerModalTokens.kt
 */

import type { Signal } from 'nsh'
import type { DatePickerTokenContract } from './tokens'
import type { DatePickerDialogProps } from './types'

import { View } from 'nsh'
import { createCentredModalTransition } from '../../foundation/modal-transition'
import { useCompTokens } from '../../foundation/token/component-tokens'
import { useMaterialTheme } from '../../foundation/token/material-theme'
import { cornerRadiusFrom } from '../../foundation/token/read'
import { createCalendarDraftModel } from './calendar-draft-model'
import { GRID_HORIZONTAL_PADDING } from './data'
import { DatePickerDialogActions } from './dialog-actions'
import { DatePickerDialogHeader } from './dialog-header'
import { PickerGrid } from './grid'
import { DateInputField } from './input-field'
import { DATE_PICKER_TOKEN_NAME, DATE_PICKER_TOKENS } from './tokens'

/** The mounted surface's props: the dialog's own plus the draft signal and the unmount report. */
export type DialogSurfaceProps = DatePickerDialogProps & {
  draft: Signal<string | undefined>
  onExited: () => void
}

export function CalendarSurface(props: DialogSurfaceProps) {
  // nsh looks a context up once: bind the tokens in the body (the model takes them as an argument).
  const tokens = useCompTokens<DatePickerTokenContract>(DATE_PICKER_TOKEN_NAME, DATE_PICKER_TOKENS)
  const md = useMaterialTheme()
  const container = tokens.modal.container
  const header = tokens.modal.header
  const { scrim, card } = createCentredModalTransition(md, {
    open: () => props.open,
    onExited: () => props.onExited(),
  })
  const model = createCalendarDraftModel(props)

  return (
    // The dialog stage (the audited Dialog shape): the scrim is the card's SIBLING, so a press in the
    // card never reaches the dismiss target — and the card must not be pressable, because a pressable
    // view is one accessibility element on iOS and would swallow the calendar.
    <View
      style={{
        position: 'absolute',
        left: 0,
        top: 0,
        right: 0,
        bottom: 0,
        zIndex: 50,
        justifyContent: 'center',
      }}
    >
      {/* The scrim: a backdrop, not a control — it takes the outside press and stays hidden from
          assistive tech and the Tab order (the Dialog ruling). */}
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
            backgroundColor: tokens.scrim(),
          },
          scrim.style,
        ]}
        onPress={model.dismiss}
      />
      <View
        testID={props.testID}
        // accessibility.md: the modal is a dialog, which names the surface and keeps the calendar reachable.
        role="dialog"
        accessibilityLabel={props.headline ?? 'Select date'}
        focusable={false}
        class={props.class}
        style={[
          {
            alignSelf: 'center',
            width: container.width(),
            height: container.height(),
            flexDirection: 'column',
            justifyContent: 'center',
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
        {/* NOTE: the modal's slots are inverted against their names — the `headline` prop is the
            supporting text (label-large) and the draft the headline display (headline-large). */}
        <DatePickerDialogHeader
          header={header}
          headline={props.headline}
          draftText={model.draftText()}
          testID={props.testID}
          switchMode={{
            icon: model.mode() === 'input'
              ? 'event'
              : 'edit',
            label: model.mode() === 'input'
              ? 'Switch to calendar'
              : 'Switch to date input',
            onPress: model.toggleMode,
          }}
        />
        {model.mode() === 'input'
          ? (
              <View
                style={{
                  flex: 1,
                  paddingLeft: 24,
                  paddingRight: 24,
                  paddingTop: 10,
                }}
              >
                <DateInputField
                  state={model.input}
                  label="Date"
                  accessibilityLabel={`${props.headline ?? 'Date'}, MM/DD/YYYY`}
                  placeholder="MM/DD/YYYY"
                  autoFocus
                  onFocusChange={focused => model.inputFocused.set(focused)}
                  testID={props.testID
                    ? `${props.testID}-field`
                    : undefined}
                />
              </View>
            )
          : (
              <View
                style={{
                  paddingLeft: GRID_HORIZONTAL_PADDING,
                  paddingRight: GRID_HORIZONTAL_PADDING,
                }}
              >
                <PickerGrid
                  mode="modal"
                  focusOnMount
                  value={props.draft()}
                  onChange={iso => props.draft.set(iso)}
                  onActivate={iso => model.commitValue(iso)}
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
        <DatePickerDialogActions
          testID={props.testID}
          confirm={props.confirm}
          disabled={!model.currentValid()}
          onCancel={model.dismiss}
          onConfirm={model.commit}
          inset={GRID_HORIZONTAL_PADDING}
        />
      </View>
    </View>
  )
}
