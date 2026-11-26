/**
 * The modal date-input picker: it mounts its surface through the exit animation and keeps the typed
 * buffer as the draft.
 *
 * References:
 * - .agents/skills/material-design/references/components/date-pickers/
 *   {specs,guidelines,accessibility}.md
 * - .agents/skills/material-implementation/source/androidx-material3/
 *   {DatePickerDialog,DateInput}.kt
 */

import type { DatePickerInputDialogProps } from './types'

import { createDialogPresence } from './dialog-model'
import { InputSurface } from './input-surface'

/**
 * The modal date input: a 328×512 card over the 32% scrim, with the 120dp header, the outlined
 * MM/DD/YYYY field and the divider + confirm chrome. The typed buffer IS the draft (complete and valid →
 * the ISO, empty → a clear), and only Enter/blur writes the canonical display.
 */
export function DatePickerInputDialog(props: DatePickerInputDialogProps) {
  const { mounted } = createDialogPresence(props)

  return (
    <If when={mounted()}>
      <InputSurface {...props} onExited={() => mounted.set(false)} />
    </If>
  )
}
