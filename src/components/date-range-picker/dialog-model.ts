/**
 * The modal range picker's shell state: the open/escape presence both surfaces mount (the card and
 * scrim transition it plays is `../../foundation/modal-transition`).
 *
 * References:
 * - .agents/skills/material-design/references/components/date-pickers/
 *   {specs,guidelines,accessibility}.md
 * - .agents/skills/material-implementation/source/androidx-material3/
 *   {DateRangePicker,DateRangeInput,DateInput,DatePicker}.kt
 * - .agents/skills/material-implementation/source/androidx-material3/tokens/DatePickerModalTokens.kt
 */

import type { DateRangePickerDialogProps } from './dialog-types'

import { cleanup, effect, Keyboard, keymap, signal } from 'nsh'
import { createMountLatch } from '../../foundation/motion'

/** The mounted surface's props: the dialog's own plus the draft and the unmount report. */
export type RangeDialogSurfaceProps = DateRangePickerDialogProps & {
  draft: import('nsh').Signal<{ start?: string, end?: string }>
  onExited: () => void
}

export function createRangeDialogPresence(props: {
  open: boolean
  onDismiss?: () => void
}) {
  // Mounts while shown and stays mounted through the exit animation (the Dialog/ModalSurface pattern).
  const { mounted, markExited } = createMountLatch(() => props.open)

  // One dismissal path: the scrim press, the native attempts (via `onDismissAttempt`) and the button.
  const dismiss = signal<() => void>(() => {})
  dismiss.set(() => {
    Keyboard.dismiss()
    props.onDismiss?.()
  })

  // Escape is the one native attempt a focused text field swallows (the
  // audited Escape-while-editing rule), so the family keeps a
  // focus-independent binding while the dialog shows.
  effect(() => {
    if (!props.open)
      return
    const unbind = keymap.bind('escape', () => dismiss()(), { when: 'always' })
    cleanup(unbind)
  })

  return { mounted, markExited, dismiss }
}
