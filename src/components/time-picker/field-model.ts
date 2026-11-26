/**
 * TimePicker's display-field editing model: the two text buffers, the caret's edit state and the
 * digit/blur/submit path that keeps the dial and the fields in step. Every member is a closure over
 * the picker model (a component body runs once).
 *
 * References:
 * - .agents/skills/material-design/references/components/time-pickers/
 *   {specs,guidelines,accessibility}.md
 * - .agents/skills/material-implementation/source/androidx-material3/
 *   {TimePicker,TimePickerDialog,ScrollField}.kt, tokens/{TimePicker,TimeInput}Tokens.kt
 */

import type { InputRef } from 'nsh'
import type { TimePickerModel } from './picker-model'
import type { TimePickerPhase } from './types'

import { effect, Keyboard, signal } from 'nsh'
import { from12h } from '../../foundation/time'
import { selectFieldContents } from './select-field'

// ── The dial display fields' inline text entry ─────────────────────────────
// The fields are REAL text inputs: focusing one selects its phase, typing updates the
// value (and the dial) live for a valid buffer, and return/blur commits. An out-of-range
// or partial buffer reverts on blur (androidx's TimeInputTransformation rule).
export function createTimePickerFields(model: TimePickerModel) {
  const hourText = signal('')
  const minuteText = signal('')
  const editing = signal<TimePickerPhase | null>(null)
  let hourNode: InputRef | null = null
  let minuteNode: InputRef | null = null
  const fieldText = (field: TimePickerPhase) => field === 'hour'
    ? hourText
    : minuteText
  const fieldNode = (field: TimePickerPhase) => field === 'hour'
    ? hourNode
    : minuteNode

  // The buffers follow the committed value whenever their field is not being
  // edited; the field under the user's caret keeps its text.
  effect(() => {
    const h = model.displayText('hour')
    const m = model.displayText('minute')
    if (editing() !== 'hour')
      hourText.set(h)
    if (editing() !== 'minute')
      minuteText.set(m)
  })

  /** Digits only, two at most. */
  const fieldDigits = (raw: string) => raw.replace(/\D+/g, '').slice(0, 2)

  /**
   * The buffer's legal value on the current clock, or null (empty/partial/out of
   * range). 24h hours 0–23; 12h hours 1–12; minutes 0–59.
   */
  const fieldValue = (field: TimePickerPhase, text: string): number | null => {
    if (text === '')
      return null
    const n = Number(text)
    if (!Number.isInteger(n))
      return null
    if (field === 'hour') {
      return model.is24()
        ? (n >= 0 && n <= 23
            ? n
            : null)
        : (n >= 1 && n <= 12
            ? n
            : null)
    }
    return n >= 0 && n <= 59
      ? n
      : null
  }

  /** Move the value (and the dial) for a legal hour buffer. */
  const applyHourText = (n: number) => {
    if (model.is24()) {
      model.setHour(n)
      return
    }
    const h24 = from12h(n, model.period())
    if (h24 !== null)
      model.setHour(h24)
  }

  /**
   * A dial/tap/period interaction moved the value: the fields show it.
   */
  function syncFieldText() {
    hourText.set(model.displayText('hour'))
    minuteText.set(model.displayText('minute'))
  }

  /** One keystroke: keep the raw digits, and move the dial only when legal. */
  const onFieldText = (field: TimePickerPhase, raw: string) => {
    const text = fieldDigits(raw)
    fieldText(field).set(text)
    // Editing a field selects its phase (a field may already hold the focus
    // after the automatic hour→minute advance, so focus alone is not enough).
    model.setPhase(field)
    const n = fieldValue(field, text)
    if (n === null)
      return
    if (field === 'hour')
      applyHourText(n)
    else
      model.setMinute(n)
  }

  /** Return/blur: commit a legal buffer and normalize, else revert to the value. */
  const commitField = (field: TimePickerPhase) => {
    const n = fieldValue(field, fieldText(field)())
    if (n !== null) {
      if (field === 'hour')
        applyHourText(n)
      else
        model.setMinute(n)
    }
    fieldText(field).set(model.displayText(field))
  }

  // The active field's native ref, for a host's initial-focus pass; re-reported
  // when the phase changes.
  effect(() => {
    const active = model.phase()
    const node = active === 'hour'
      ? hourNode
      : minuteNode
    if (node)
      model.props.activeFieldRef?.(node)
  })

  return {
    hourText,
    minuteText,
    editing,
    fieldText,
    syncFieldText,
    /** A field's native ref: the registry writes it, and reports it when it holds the phase. */
    setNode: (field: TimePickerPhase, node: InputRef) => {
      if (field === 'hour')
        hourNode = node
      else
        minuteNode = node
      if (model.phase() === field && node)
        model.props.activeFieldRef?.(node)
    },
    onFieldText,
    commitField,
    /** Tab/pointer focus selects the phase and selects the buffer's whole text. */
    focusField: (field: TimePickerPhase) => {
      editing.set(field)
      model.setPhase(field)
      const node = fieldNode(field)
      if (node)
        model.props.activeFieldRef?.(node)
      selectFieldContents(node, fieldText(field)().length)
    },
    blurField: (field: TimePickerPhase) => {
      editing.set(null)
      commitField(field)
    },
    submitField: (field: TimePickerPhase) => {
      commitField(field)
      // Return walks hour → minute like the input mode; the minute's
      // return commits and dismisses the keyboard.
      if (field === 'hour')
        minuteNode?.focus()
      else
        Keyboard.dismiss()
    },
  }
}

export type TimePickerFields = ReturnType<typeof createTimePickerFields>
