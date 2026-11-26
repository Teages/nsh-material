/**
 * The modal range picker's draft model: the calendar/input mode, the two MM/DD/YYYY buffers, their
 * cross-field validation and the commit paths the action row and the Enter key drive.
 *
 * References:
 * - .agents/skills/material-design/references/components/date-pickers/
 *   {specs,guidelines,accessibility}.md
 * - .agents/skills/material-implementation/source/androidx-material3/
 *   {DateRangePicker,DateRangeInput,DateInput,DatePicker}.kt
 */

import type { Signal } from 'nsh'
import type { DateInputState } from '../date-picker'
import type { DateRangePickerDialogProps } from './dialog-types'

import { cleanup, effect, Keyboard, keymap, signal } from 'nsh'
import { isSelectableISO } from '../../foundation/calendar'
import { createDateInputState } from '../date-picker'

/** The range's cross-field validation for the two manual-entry fields. */
function rangeInputErrors(
  start: DateInputState,
  end: DateInputState,
): { start?: string, end?: string } {
  // androidx DateInput.kt:333-343 — the range input's two cross-field errors (strings.xml is not in
  // the vendored source, so the family words them itself).
  const s = start.draftISO()
  const e = end.draftISO()
  if (s === undefined || e === undefined)
    return {}
  if (s > e)
    return { start: 'Start date must be on or before the end date.', end: 'End date must be on or after the start date.' }
  return {}
}

export function createRangeDraftModel(
  props: DateRangePickerDialogProps,
  draft: Signal<{ start?: string, end?: string }>,
) {
  // The mode switch: the edit glyph opens manual entry, the calendar glyph swaps back (androidx
  // DisplayModeToggleButton).
  const mode = signal<'calendar' | 'input'>('calendar')
  // The two MM/DD/YYYY buffers, sharing the date picker's one typed-entry contract.
  const startInput = createDateInputState(draft().start, props)
  const endInput = createDateInputState(draft().end, props)
  // Field focus gates the commit bindings (keymap is app-wide).
  const startFocused = signal(false)
  const endFocused = signal(false)

  const commitStart = () => {
    const iso = startInput.draftISO()
    if (!startInput.draftValid() || rangeInputErrors(startInput, endInput).start !== undefined)
      return
    startInput.resetFrom(iso)
    if (iso === draft().start && draft().end === undefined)
      return
    draft.set({ start: iso, end: draft().end })
  }
  const commitEnd = () => {
    const iso = endInput.draftISO()
    if (!endInput.draftValid() || rangeInputErrors(startInput, endInput).end !== undefined)
      return
    endInput.resetFrom(iso)
    draft.set({ start: draft().start, end: iso })
  }

  // Enter commits a focused field without waiting for blur (the date-picker dialogs' rule).
  effect(() => {
    if (!startFocused() && !endFocused())
      return
    const unbind = keymap.bind(
      'enter',
      () => (startFocused()
        ? commitStart()
        : commitEnd()),
      { when: 'always' },
    )
    cleanup(unbind)
  })

  const toggleMode = () => {
    if (mode() === 'input') {
      mode.set('calendar')
      return
    }
    startInput.resetFrom(draft().start)
    endInput.resetFrom(draft().end)
    mode.set('input')
  }

  const commitValue = (value: { start?: string, end?: string }) => {
    const ok = (iso: string | undefined) =>
      iso === undefined || isSelectableISO(iso, props.min, props.max, props.disabledDates)
    if (!ok(value.start) || !ok(value.end))
      return
    if (value.start !== undefined && value.end !== undefined && value.start > value.end)
      return
    Keyboard.dismiss()
    props.onChange?.(value)
    props.confirm?.onPress()
  }

  const canConfirm = () => {
    const value = draft()
    const ok = (iso: string | undefined) =>
      iso === undefined || isSelectableISO(iso, props.min, props.max, props.disabledDates)
    if (!ok(value.start) || !ok(value.end))
      return false
    return value.start === undefined || value.end === undefined || value.start <= value.end
  }

  /** The action row's commit: the draft as it stands (validated by `commitValue`). */
  const commitDraft = () => commitValue(draft())

  const startError = () => startInput.errorText() ?? rangeInputErrors(startInput, endInput).start
  const endError = () => endInput.errorText() ?? rangeInputErrors(startInput, endInput).end

  return {
    mode,
    startInput,
    endInput,
    startFocused,
    endFocused,
    commitStart,
    commitEnd,
    toggleMode,
    canConfirm,
    commitDraft,
    startError,
    endError,
  }
}

export type RangeDraftModel = ReturnType<typeof createRangeDraftModel>
