/**
 * The time-picker dialog's props: the public modal surface and the overlay's private report channels.
 *
 * References:
 * - .agents/skills/material-design/references/components/time-pickers/
 *   {specs,guidelines,accessibility}.md
 * - .agents/skills/material-implementation/source/androidx-material3/
 *   {TimePicker,TimePickerDialog,ScrollField}.kt, tokens/{TimePicker,TimeInput}Tokens.kt
 */

import type { TimePickerVariant } from './types'

export interface TimePickerDialogProps {
  /** Whether the dialog shows. */
  open: boolean
  /**
   * Called when the scrim is tapped or Escape pressed (closing is the
   * caller's job).
   */
  onDismiss?: () => void
  /** The committed time (local 24-hour "HH:MM"); `undefined` = none. */
  value?: string
  /**
   * Called when `confirm` is pressed, with the draft (may be `undefined` — a clear). Confirm
   * only runs while the inner buffers are valid or valid-empty.
   */
  onChange?: (next: string | undefined) => void
  /** Clock for the inner picker: 24 (default) or 12. */
  variant?: TimePickerVariant
  /** Which picker the card hosts: the text input (default) or the clock dial. */
  mode?: 'input' | 'dial'
  /** Stepper step for the inner TimeInput (see TimeInputProps). */
  minuteStep?: number
  /** Dialog title (default "Select time"). */
  headline?: string
  /**
   * The commit action; its `onPress` runs after the draft is committed via
   * `onChange` (close the dialog there). Omit for a look-at-only dialog.
   */
  confirm?: { label: string, onPress: () => void }
  /**
   * The visible Cancel action. Default: shown (label "Cancel") when the dialog has a
   * dismiss path; its press reports `onPress` if given, else `onDismiss`. `false` hides it.
   */
  cancel?: { label?: string, onPress?: () => void } | false
  testID?: string
  /** Extra classes for the card, merged after the component's own. */
  class?: string
  /** Style passthrough for the card. */
  style?: any
}

/**
 * The dialog's own props plus the unmount report and the scrim-report channel;
 * `{...props}` keeps every prop a getter, so the surface follows `open`.
 */
export type TimePickerDialogOverlayProps = TimePickerDialogProps & {
  onExited: () => void
  /** The scrim press reports its reason through the same channel. */
  onDismissAttempt: (reason: 'backdrop') => void
}
