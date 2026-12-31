/**
 * The modal range picker: it owns the draft that dies when the dialog closes, mounts its surface
 * through the exit animation, and hosts the card on the native modal layer.
 *
 * References:
 * - .agents/skills/material-design/references/components/date-pickers/
 *   {specs,guidelines,accessibility}.md
 * - .agents/skills/material-implementation/source/androidx-material3/
 *   {DateRangePicker,DateRangeInput,DateInput,DatePicker}.kt
 * - .agents/skills/material-implementation/source/androidx-material3/tokens/DatePickerModalTokens.kt
 */

import type { DateRangePickerDialogProps } from './dialog-types'

import { computed, linkedSignal, untracked } from 'nsh'
import { normalizeISO } from '../../foundation/calendar'
import { ModalSurface } from '../../foundation/modal-surface'
import { GRID_HORIZONTAL_PADDING } from '../date-picker'
import { createRangeDialogPresence } from './dialog-model'
import { RangeDialogSurface } from './dialog-surface'

/**
 * The modal range picker: the draft range is owned here and `onChange` fires only on confirm, so closing
 * discards an uncommitted draft; reopening re-seeds it from `start`/`end`.
 */
export function DateRangePickerDialog(props: DateRangePickerDialogProps) {
  // Day presses and the two fields write the draft; confirm commits it. Reseeded on every opening
  // (and when the committed range changes while open); local edits hold until the next seed.
  const draftSeed = computed(() =>
    `${props.open}:${props.start ?? ''}:${props.end ?? ''}`,
  )
  const draft = linkedSignal<{ start?: string, end?: string }>(() => {
    draftSeed()
    return untracked(() => ({
      start: normalizeISO(props.start),
      end: normalizeISO(props.end),
    }))
  })

  const { mounted, markExited, dismiss } = createRangeDialogPresence(props)

  return (
    <If when={mounted()}>
      <ModalSurface
        open={mounted()}
        onDismissAttempt={() => dismiss()()}
        placement="center"
        style={{ padding: GRID_HORIZONTAL_PADDING }}
      >
        <RangeDialogSurface
          {...props}
          draft={draft}
          onExited={markExited}
        />
      </ModalSurface>
    </If>
  )
}
