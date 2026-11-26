/**
 * TimeInput's read model: the per-field buffers, the 12h half-day, validity reporting and the
 * commit path — every member a closure over the SAME props object (a component body runs once).
 * Placement stays out: the field and period layers build their own boxes.
 *
 * References:
 * - .agents/skills/material-design/references/components/time-pickers/
 *   {specs,guidelines,accessibility}.md
 * - .agents/skills/material-implementation/source/androidx-material3/
 *   {TimePicker,TimePickerDialog,ScrollField}.kt, tokens/{TimePicker,TimeInput}Tokens.kt
 */

import type { InputRef } from 'nsh'
import type { AmPm } from '../../foundation/time'
import type { ComponentTokenTree } from '../../foundation/token/component-tokens'
import type { TimeInputTokenContract, TimePickerTokenContract } from './tokens'
import type { TimeInputProps, TimePickerVariant } from './types'

import { effect, signal } from 'nsh'
import {
  clampStepMinutes,
  formatTime,
  from12h,
  normalizeTime,
  parseTime,
  stepTime,
  to12h,
} from '../../foundation/time'
import { timePickerColors } from './colors'
import { timePickerMetrics } from './data'

export function createTimeInputModel(
  props: TimeInputProps,
  tokens: ComponentTokenTree<TimeInputTokenContract>,
  pickerTokens: ComponentTokenTree<TimePickerTokenContract>,
) {
  const is12 = () => (props.variant ?? 24) === 12
  // The stepper step is a UI knob, not a trusted number: `Math.max(1, NaN)` is NaN and
  // `stepTime("00:00", Infinity)` formats "NaN:NaN".
  const step = () => clampStepMinutes(props.minuteStep)
  const groupLabel = () => props.accessibilityLabel ?? props.label ?? 'Time'

  // Per-field text buffers (free while typing, normalized on blur) plus the 12h half-day.
  // `lastEmitted` lets the seed effect tell "parent echoed our commit" from "external change".
  const hhText = signal('')
  const mmText = signal('')
  const ampm = signal<AmPm>('AM')
  const hourFocused = signal(false)
  const mmFocused = signal(false)
  let lastEmitted: string | undefined = normalizeTime(props.value)
  let lastVariant: TimePickerVariant | undefined = props.variant
  let mmNode: InputRef | null = null // return-key focus chain: hh → mm

  /** Fill the buffers from a normalized (or `undefined`) value, converting the hour to the current clock face. */
  const seedFrom = (t: string | undefined) => {
    if (t === undefined) {
      hhText.set('')
      mmText.set('')
      return
    }
    const p = parseTime(t)
    if (p === null)
      return // unreachable: t is normalized
    if (is12()) {
      const v = to12h(p.hour)
      // Same two-digit hour the dial display prints ("09", not "9").
      hhText.set(String(v.hour12).padStart(2, '0'))
      ampm.set(v.ampm)
    }
    else {
      hhText.set(String(p.hour).padStart(2, '0'))
    }
    mmText.set(String(p.minute).padStart(2, '0'))
  }

  // Seed at setup and re-seed on external changes: a parent echoing our own commit leaves
  // the buffers alone mid-typing; an outside `value` change or a 24↔12 flip re-seeds them.
  effect(() => {
    const norm = normalizeTime(props.value)
    const variant = props.variant
    if (norm === lastEmitted && variant === lastVariant)
      return
    lastVariant = variant
    lastEmitted = norm
    seedFrom(norm)
  })
  seedFrom(lastEmitted)

  // Field parsers: digits-only buffers → the field's clock number, or null when out of range.
  const hourField = (text: string): number | null => {
    if (text === '')
      return null
    const n = Number(text)
    if (!Number.isInteger(n))
      return null
    if (is12()) {
      return n >= 1 && n <= 12
        ? n
        : null
    }
    return n >= 0 && n <= 23
      ? n
      : null
  }
  const minuteField = (text: string): number | null => {
    if (text === '')
      return null
    const n = Number(text)
    return Number.isInteger(n) && n >= 0 && n <= 59
      ? n
      : null
  }

  // Visible-buffer validity: complete, or valid-empty (both cleared); anything else is invalid.
  const buffersValid = () =>
    (hourField(hhText()) !== null && minuteField(mmText()) !== null)
    || (hhText() === '' && mmText() === '')

  // Report validity FLIPS only: `lastValidity` starts true, so no initial call.
  let lastValidity = true
  effect(() => {
    const valid = buffersValid()
    if (valid !== lastValidity) {
      lastValidity = valid
      props.onValidityChange?.(valid)
    }
  })

  // The supporting-text slot's invalid state: garbage OR a half-filled pair.
  const invalid = () => !buffersValid()

  /**
   * Re-derive the value from the buffers and report it: both valid → "HH:MM"; either
   * empty → `undefined` (a clear); garbage → no report (the error state shows).
   */
  const commit = () => {
    const h = hourField(hhText())
    const m = minuteField(mmText())
    if (h === null || m === null) {
      if ((hhText() === '' || mmText() === '') && lastEmitted !== undefined) {
        lastEmitted = undefined
        props.onChange?.(undefined)
      }
      return
    }
    const h24 = is12()
      ? from12h(h, ampm())
      : h
    if (h24 === null)
      return // unreachable: h is 1..12 on the 12h face
    const next = formatTime(h24, m)
    if (next === lastEmitted)
      return
    lastEmitted = next
    props.onChange?.(next)
  }

  /** Digits only, two at most (pastes included). */
  const digits = (raw: string) => raw.replace(/\D+/g, '').slice(0, 2)

  // Blur = normalize: clamp a non-empty buffer into the field's range, zero-pad, commit.
  const blurHour = () => {
    hourFocused.set(false)
    const raw = hhText()
    if (raw === '')
      return
    let n = Number(raw)
    if (is12()) {
      n = n < 1 || n > 12
        ? 12
        : n // a typed "0" on the 12h face means 12
    }
    else {
      n = Math.min(23, Math.max(0, n))
    }
    hhText.set(String(n).padStart(2, '0'))
    commit()
  }
  const blurMinute = () => {
    mmFocused.set(false)
    const raw = mmText()
    if (raw === '')
      return
    const n = Math.min(59, Math.max(0, Number(raw)))
    mmText.set(String(n).padStart(2, '0'))
    commit()
  }

  /** +/- one step, wrapping across midnight; seeds from midnight when the field has no value yet. */
  const stepBy = (deltaSteps: number) => {
    const next = stepTime(lastEmitted ?? '00:00', deltaSteps * step())
    if (next === undefined)
      return // unreachable: base is normalized
    lastEmitted = next
    seedFrom(next)
    props.onChange?.(next)
  }

  // The inputs read "Hour"/"Minute"; an explicit accessibilityLabel may prefix them.
  const hourA11y = () => props.accessibilityLabel
    ? `${props.accessibilityLabel} — hour`
    : 'Hour'
  const minuteA11y = () => props.accessibilityLabel
    ? `${props.accessibilityLabel} — minute`
    : 'Minute'

  // Every geometry/color read below is an ACCESSOR: the body runs once at mount.
  const pm = () =>
    timePickerMetrics(
      { picker: pickerTokens, input: tokens },
      {
        kind: 'input',
        vibrant: props.vibrant,
        is24: !is12(),
      },
    )
  const pcs = () =>
    timePickerColors({ picker: pickerTokens, input: tokens }, { vibrant: props.vibrant })

  /** One keystroke: keep the digits and re-derive the value. */
  const setHourText = (raw: string) => {
    hhText.set(digits(raw))
    commit()
  }
  const setMinuteText = (raw: string) => {
    mmText.set(digits(raw))
    commit()
  }

  /** Return-key focus chain: the hour's submit walks to the minute field. */
  const focusMinute = () => mmNode?.focus()

  return {
    props,
    tokens,
    pickerTokens,
    hhText,
    mmText,
    ampm,
    hourFocused,
    mmFocused,
    is12,
    step,
    groupLabel,
    invalid,
    commit,
    blurHour,
    blurMinute,
    stepBy,
    hourA11y,
    minuteA11y,
    pm,
    pcs,
    setHourText,
    setMinuteText,
    focusMinute,
    setMinuteNode: (node: InputRef) => {
      mmNode = node
    },
  }
}

export type TimeInputModel = ReturnType<typeof createTimeInputModel>
