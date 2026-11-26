/**
 * The dialog surface: scrim + card, each with its own motion. Mounted fresh per open, so the enter
 * motions replay AND the draft seeds from the current `value` at mount.
 *
 * References:
 * - .agents/skills/material-design/references/components/time-pickers/
 *   {specs,guidelines,accessibility}.md
 * - .agents/skills/material-implementation/source/androidx-material3/
 *   {TimePicker,TimePickerDialog,ScrollField}.kt, tokens/{TimePicker,TimeInput}Tokens.kt
 */

import type { DialogTokenContract } from '../dialog/tokens'
import type { TimeInputTokenContract } from './tokens'
import type { TimePickerDialogOverlayProps } from './types-dialog'

import { createCentredModalTransition } from '../../foundation/modal-transition'
import { useCompTokens } from '../../foundation/token/component-tokens'
import { useMaterialTheme } from '../../foundation/token/material-theme'
import { DIALOG_TOKEN_NAME, DIALOG_TOKENS } from '../dialog/tokens'
import { TimePickerDialogCard } from './dialog-card'
import { createTimePickerDialogModel } from './dialog-model'
import { TimePickerDialogScrim } from './dialog-scrim'
import { TIME_INPUT_TOKEN_NAME, TIME_INPUT_TOKENS } from './tokens'

export function TimePickerDialogOverlay(props: TimePickerDialogOverlayProps) {
  const tokens = useCompTokens<TimeInputTokenContract>(TIME_INPUT_TOKEN_NAME, TIME_INPUT_TOKENS)
  const dialogTokens = useCompTokens<DialogTokenContract>(DIALOG_TOKEN_NAME, DIALOG_TOKENS)
  const md = useMaterialTheme()
  const { card, scrim } = createCentredModalTransition(md, {
    open: () => props.open,
    onExited: () => props.onExited(),
  })
  const model = createTimePickerDialogModel(props, {
    tokens,
    dialogTokens,
    md,
    card,
    scrim,
  })

  return (
    <>
      <TimePickerDialogScrim model={model} />
      <TimePickerDialogCard model={model} />
    </>
  )
}
