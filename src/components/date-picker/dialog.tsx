/**
 * The modal calendar picker: it owns the draft that dies when the dialog closes and mounts its
 * surface through the exit animation.
 *
 * References:
 * - .agents/skills/material-design/references/components/date-pickers/
 *   {specs,guidelines,accessibility}.md
 * - .agents/skills/material-implementation/source/androidx-material3/{DatePicker,DatePickerDialog}.kt
 */

import type { DatePickerDialogProps } from './types'

import { effect, signal } from 'nsh'
import { normalizeISO } from '../../foundation/calendar'
import { CalendarSurface } from './calendar-surface'
import { createDialogPresence } from './dialog-model'

/**
 * The modal date picker: a 360×524 card over the 32% scrim, with the 120dp header, the 40dp-cell grid,
 * a divider and the confirm action; the edit action swaps in the date-input field and the calendar action
 * back. Day presses update the draft only — `value`/`onChange` change on confirm, which validates the
 * draft against the current constraints (`undefined` stays committable).
 */
export function DatePickerDialog(props: DatePickerDialogProps) {
  const draft = signal<string | undefined>(normalizeISO(props.value))

  // Re-seed the draft from the committed value every time the dialog opens.
  effect(() => {
    if (props.open)
      draft.set(normalizeISO(props.value))
  })

  const { mounted } = createDialogPresence(props)

  return (
    <If when={mounted()}>
      <CalendarSurface {...props} draft={draft} onExited={() => mounted.set(false)} />
    </If>
  )
}
