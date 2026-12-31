/**
 * The calendar dialog's draft model: the display-mode switch, the shared MM/DD/YYYY input state, the
 * complete/empty-to-draft sync and the guarded commit.
 *
 * References:
 * - .agents/skills/material-design/references/components/date-pickers/
 *   {specs,guidelines,accessibility}.md
 * - .agents/skills/material-implementation/source/androidx-material3/{DatePickerDialog,DateInput}.kt
 */

import type { Signal } from 'nsh'
import type { DatePickerDialogProps } from './types'

import { cleanup, effect, Keyboard, keymap, signal } from 'nsh'
import { formatLongISO, isSelectableISO } from '../../foundation/calendar'
import { createDateInputState } from './input-state'

export function createCalendarDraftModel(
  props: DatePickerDialogProps & { draft: Signal<string | undefined> },
) {
  const draft = props.draft

  // The display-mode switch is bidirectional (androidx DisplayModeToggleButton); both modes share the draft.
  const mode = signal<'calendar' | 'input'>('calendar')
  const input = createDateInputState(draft(), props)
  const inputFocused = signal(false)
  effect(() => {
    if (!inputFocused())
      return
    const unbind = keymap.bind('enter', () => input.canonicalize(), { when: 'always' })
    cleanup(unbind)
  })

  const currentDraft = () => mode() === 'input'
    ? input.draftISO()
    : draft()
  const currentValid = () => mode() === 'input'
    ? input.draftValid()
    : draft() === undefined
      || isSelectableISO(draft()!, props.min, props.max, props.disabledDates)

  const draftText = () => {
    const d = currentDraft()
    return d === undefined
      ? 'No date selected'
      : formatLongISO(d)
  }

  const commitValue = (value: string | undefined) => {
    // Guard under the disabled button: a boundary update between a render and a press cannot commit.
    if (
      value !== undefined
      && !isSelectableISO(value, props.min, props.max, props.disabledDates)
    ) {
      return
    }
    Keyboard.dismiss()
    props.onChange?.(value)
    props.confirm?.onPress()
  }

  const commit = () => {
    if (!currentValid())
      return
    commitValue(currentDraft())
  }

  // NOTE: a web click can deliver the press twice in one turn, which would toggle straight back.
  let modeToggleGuard = false
  const toggleMode = () => {
    if (modeToggleGuard)
      return
    modeToggleGuard = true
    Promise.resolve().then(() => {
      modeToggleGuard = false
    })
    if (mode() === 'input') {
      // A complete/empty input becomes the shared draft when leaving the input mode; partial or
      // invalid text never overwrites it.
      if (input.draftValid()) {
        const iso = input.draftISO()
        if (iso !== draft())
          draft.set(iso)
      }
      mode.set('calendar')
      return
    }
    input.resetFrom(draft())
    mode.set('input')
  }

  const dismiss = () => {
    if (!props.open)
      return
    Keyboard.dismiss()
    props.onDismiss?.()
  }

  return {
    mode,
    input,
    inputFocused,
    currentDraft,
    currentValid,
    draftText,
    commitValue,
    commit,
    toggleMode,
    dismiss,
  }
}
