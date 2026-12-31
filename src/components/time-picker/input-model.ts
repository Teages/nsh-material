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

import { computed, effect, linkedSignal, signal, untracked } from 'nsh'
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
  // `emission` records the last value we reported so a parent echoing our own commit is
  // recognized as an echo instead of an external seed change.
  const externalState = computed<{
    value: string | undefined
    variant: TimePickerVariant | undefined
    epoch: number
  }>((prev) => {
    const value = normalizeTime(props.value)
    const variant = props.variant
    if (prev !== undefined && prev.value === value && prev.variant === variant)
      return prev
    return {
      value,
      variant,
      epoch: prev === undefined
        ? 0
        : prev.epoch + 1,
    }
  })
  const emission = signal<{
    external: string | undefined
    variant: TimePickerVariant | undefined
    epoch: number
    value: string | undefined
  } | null>(null)
  /** The value currently committed/reported (our last emission until an external change). */
  const lastEmitted = () => {
    const state = externalState()
    const emit = emission()
    if (emit !== null && emit.epoch === state.epoch && emit.variant === state.variant)
      return emit.value
    return state.value
  }
  const emit = (value: string | undefined) => {
    const state = externalState()
    emission.set({
      external: state.value,
      variant: state.variant,
      epoch: state.epoch,
      value,
    })
  }

  interface SeedFields {
    hour: string
    minute: string
    period: AmPm
  }
  const seedValues = (
    t: string | undefined,
    variant: TimePickerVariant | undefined,
    period: AmPm,
  ): SeedFields => {
    if (t === undefined)
      return { hour: '', minute: '', period }
    const p = parseTime(t)
    if (p === null)
      return { hour: '', minute: '', period } // unreachable: t is normalized
    if ((variant ?? 24) === 12) {
      const v = to12h(p.hour)
      return {
        hour: String(v.hour12).padStart(2, '0'),
        minute: String(p.minute).padStart(2, '0'),
        period: v.ampm,
      }
    }
    return {
      hour: String(p.hour).padStart(2, '0'),
      minute: String(p.minute).padStart(2, '0'),
      period,
    }
  }
  const seedState = computed<{
    revision: number
    external: string | undefined
    variant: TimePickerVariant | undefined
    epoch: number
    hour: string
    minute: string
    period: AmPm
  }>((prev) => {
    const state = externalState()
    const external = state.value
    const variant = state.variant
    if (prev === undefined) {
      return {
        revision: 0,
        external,
        variant,
        epoch: state.epoch,
        ...seedValues(external, variant, 'AM'),
      }
    }
    if (external === prev.external && variant === prev.variant)
      return prev
    // A parent echoing our own commit back leaves the buffers alone mid-typing.
    if (variant === prev.variant) {
      const last = emission()
      if (
        last !== null
        && last.epoch === prev.epoch
        && last.variant === variant
        && last.value === external
      ) {
        return { ...prev, external, epoch: state.epoch }
      }
    }
    return {
      revision: prev.revision + 1,
      external,
      variant,
      epoch: state.epoch,
      ...seedValues(external, variant, prev.period),
    }
  })
  const seedRevision = computed(() => seedState().revision)
  const hhText = linkedSignal<string>(() => {
    seedRevision()
    return untracked(() => seedState().hour)
  })
  const mmText = linkedSignal<string>(() => {
    seedRevision()
    return untracked(() => seedState().minute)
  })
  const ampm = linkedSignal<AmPm>(() => {
    seedRevision()
    return untracked(() => seedState().period)
  })
  const hourFocused = signal(false)
  const mmFocused = signal(false)
  let mmNode: InputRef | null = null // return-key focus chain: hh → mm

  /** Fill the buffers from a normalized (or `undefined`) value, converting the hour to the current clock face. */
  const seedFrom = (t: string | undefined) => {
    const fields = seedValues(t, props.variant, ampm())
    hhText.set(fields.hour)
    mmText.set(fields.minute)
    ampm.set(fields.period)
  }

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
      // Caller state is outside the effect's tracked write context.
      untracked(() => props.onValidityChange?.(valid))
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
      if ((hhText() === '' || mmText() === '') && lastEmitted() !== undefined) {
        emit(undefined)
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
    if (next === lastEmitted())
      return
    emit(next)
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
    const next = stepTime(lastEmitted() ?? '00:00', deltaSteps * step())
    if (next === undefined)
      return // unreachable: base is normalized
    emit(next)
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
