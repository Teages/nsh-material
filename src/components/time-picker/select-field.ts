/**
 * The shared select-all pass for the family's real text fields: focus selects the whole buffer.
 *
 * References:
 * - .agents/skills/material-design/references/components/time-pickers/
 *   {specs,guidelines,accessibility}.md
 * - .agents/skills/material-implementation/source/androidx-material3/
 *   {TimePicker,TimePickerDialog,ScrollField}.kt, tokens/{TimePicker,TimeInput}Tokens.kt
 */

import type { InputRef } from 'nsh'

/** Select the whole field on focus; the timeout runs after the click's caret placement. */
export function selectFieldContents(node: InputRef | null, length: number) {
  if (node == null || length <= 0)
    return
  node.setSelection(0, length)
  setTimeout(() => node.setSelection(0, length), 0)
}
