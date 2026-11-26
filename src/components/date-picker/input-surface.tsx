/**
 * The modal date-input surface: the scrim and the card, its 120dp header, the outlined MM/DD/YYYY
 * field and the divider + confirm chrome, each with its own motion; mounted fresh per open, so enter
 * replays.
 *
 * References:
 * - .agents/skills/material-design/references/components/date-pickers/
 *   {specs,guidelines,accessibility}.md
 * - .agents/skills/material-implementation/source/androidx-material3/
 *   {DatePickerDialog,DateInput}.kt
 * - .agents/skills/material-implementation/source/androidx-material3/tokens/DateInputModalTokens.kt
 */

import type { InputRef } from 'nsh'
import type { DateInputTokenContract, DatePickerTokenContract } from './tokens'
import type { DatePickerInputDialogProps } from './types'

import { cleanup, effect, Keyboard, keymap, setAccessibilityFocus, signal, View } from 'nsh'
import { formatLongISO, normalizeISO } from '../../foundation/calendar'
import { createCentredModalTransition } from '../../foundation/modal-transition'
import { useCompTokens } from '../../foundation/token/component-tokens'
import { useMaterialTheme } from '../../foundation/token/material-theme'
import { cornerRadiusFrom } from '../../foundation/token/read'
import { DatePickerDialogActions } from './dialog-actions'
import { DatePickerDialogHeader } from './dialog-header'
import { DateInputField } from './input-field'
import { createDateInputState } from './input-state'
import {
  DATE_INPUT_TOKEN_NAME,
  DATE_INPUT_TOKENS,
  DATE_PICKER_TOKEN_NAME,
  DATE_PICKER_TOKENS,
} from './tokens'

/** The mounted input surface's props: the dialog's own plus the unmount report. */
export type InputDialogSurfaceProps = DatePickerInputDialogProps & { onExited: () => void }

export function InputSurface(props: InputDialogSurfaceProps) {
  // nsh looks a context up once: bind the tokens in the body (the input set is its own component).
  const tokens = useCompTokens<DateInputTokenContract>(DATE_INPUT_TOKEN_NAME, DATE_INPUT_TOKENS)
  // NOTE: the input set publishes no scrim row, so it reads `comp.datePicker.scrim`.
  const pickerTokens = useCompTokens<DatePickerTokenContract>(
    DATE_PICKER_TOKEN_NAME,
    DATE_PICKER_TOKENS,
  )
  const md = useMaterialTheme()
  const container = tokens.modal.container
  const header = tokens.modal.header
  const { scrim, card } = createCentredModalTransition(md, {
    open: () => props.open,
    onExited: () => props.onExited(),
  })

  const input = createDateInputState(normalizeISO(props.value), props)
  // Enter writes the canonical display without leaving the field; confirm stays the commit.
  const fieldFocused = signal(false)
  effect(() => {
    if (!fieldFocused())
      return
    const unbind = keymap.bind('enter', () => input.canonicalize(), { when: 'always' })
    cleanup(unbind)
  })

  const commit = () => {
    // Hard block under the disabled button: a stale render cannot commit a non-committable buffer.
    if (!input.draftValid())
      return
    Keyboard.dismiss()
    props.onChange?.(input.draftISO())
    props.confirm?.onPress()
  }

  const dismiss = () => {
    Keyboard.dismiss()
    props.onDismiss?.()
  }

  const draftText = () => {
    const d = input.draftISO()
    return d === undefined
      ? 'No date selected'
      : formatLongISO(d)
  }

  // The opening focus: the date field itself. `setAccessibilityFocus` moves the screen reader only.
  let fieldNode: InputRef | undefined
  let focusedOnce = false
  effect(() => {
    if (focusedOnce || fieldNode === undefined)
      return
    focusedOnce = true
    setAccessibilityFocus(fieldNode)
  })

  return (
    // The dialog stage (the audited Dialog shape): the scrim is the card's hidden SIBLING.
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
            backgroundColor: pickerTokens.scrim(),
          },
          scrim.style,
        ]}
        onPress={dismiss}
      />
      <View
        testID={props.testID}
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
        {/* The 120dp header (the input set's rows agree with the modal set's on every value). */}
        <DatePickerDialogHeader
          header={header}
          headline={props.headline}
          draftText={draftText()}
          testID={props.testID}
        />
        {/* The outlined field at androidx DateInputContent's insets (24 / 24 / 10). */}
        <View
          style={{
            flex: 1,
            paddingLeft: 24,
            paddingRight: 24,
            paddingTop: 10,
          }}
        >
          <DateInputField
            state={input}
            label="Date"
            // accessibility.md §Labeling elements: the caller's headline names the field's purpose, the
            // pattern joins it as the helper text does.
            accessibilityLabel={`${props.headline ?? 'Date'}, MM/DD/YYYY`}
            placeholder="MM/DD/YYYY"
            inputRef={node => (fieldNode = node)}
            onFocusChange={focused => fieldFocused.set(focused)}
            testID={props.testID
              ? `${props.testID}-field`
              : undefined}
          />
        </View>
        <DatePickerDialogActions
          testID={props.testID}
          confirm={props.confirm}
          disabled={!input.draftValid()}
          onCancel={dismiss}
          onConfirm={commit}
          inset={24}
          paddingBottom={12}
        />
      </View>
    </View>
  )
}
