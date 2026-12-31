/**
 * TimeScroll's read model: the two wheel values, the 12h half-day, the commit path and the metric
 * reads the wheels are built from — every member a closure over the SAME props object.
 *
 * References:
 * - .agents/skills/material-design/references/components/time-pickers/
 *   {specs,guidelines,accessibility}.md
 * - .agents/skills/material-implementation/source/androidx-material3/
 *   {TimePicker,TimePickerDialog,ScrollField}.kt, tokens/{TimePicker,TimeInput}Tokens.kt
 */

import type { AmPm } from '../../foundation/time'
import type { ComponentTokenTree } from '../../foundation/token/component-tokens'
import type { TimePickerColorSet } from './colors'
import type { PickerMetrics } from './data'
import type { TimeInputTokenContract, TimePickerTokenContract } from './tokens'
import type { TimePickerVariant, TimeScrollProps } from './types'

import { computed, linkedSignal, signal, untracked } from 'nsh'
import { formatTime, normalizeTime, parseTime } from '../../foundation/time'
import { timePickerColors } from './colors'
import { timePickerMetrics } from './data'
import {
  scrollHourAt,
  scrollHourCount,
  scrollHourFromIndex,
  scrollHourIndex,
} from './scroll-geometry'

export function createTimeScrollModel(
  props: TimeScrollProps,
  tokens: ComponentTokenTree<TimeInputTokenContract>,
  pickerTokens: ComponentTokenTree<TimePickerTokenContract>,
) {
  const variant = (): TimePickerVariant => props.variant ?? 24
  const is24 = () => variant() === 24
  const groupLabel = () => props.accessibilityLabel ?? props.label ?? 'Time'
  const externalState = computed<{ value: string | undefined, epoch: number }>((prev) => {
    const value = normalizeTime(props.value)
    if (prev !== undefined && prev.value === value)
      return prev
    return {
      value,
      epoch: prev === undefined
        ? 0
        : prev.epoch + 1,
    }
  })
  const emission = signal<{
    external: string | undefined
    epoch: number
    value: string | undefined
  } | null>(null)
  const lastEmitted = () => {
    const state = externalState()
    const emit = emission()
    if (emit !== null && emit.epoch === state.epoch)
      return emit.value
    return state.value
  }
  const emit = (value: string | undefined) => {
    const state = externalState()
    emission.set({ external: state.value, epoch: state.epoch, value })
  }
  const seeded = (t: string | undefined) => {
    const p = parseTime(t ?? '00:00') ?? { hour: 0, minute: 0 }
    return {
      hour: p.hour,
      minute: p.minute,
      period: (p.hour < 12
        ? 'AM'
        : 'PM') as AmPm,
    }
  }
  const seedState = computed<{
    revision: number
    external: string | undefined
    epoch: number
    hour: number
    minute: number
    period: AmPm
  }>((prev) => {
    const state = externalState()
    const external = state.value
    if (prev === undefined) {
      return {
        revision: 0,
        external,
        epoch: state.epoch,
        ...seeded(external),
      }
    }
    if (external === prev.external)
      return prev
    const last = emission()
    if (last !== null && last.epoch === prev.epoch && last.value === external)
      return { ...prev, external, epoch: state.epoch }
    return {
      revision: prev.revision + 1,
      external,
      epoch: state.epoch,
      ...seeded(external),
    }
  })
  const seedRevision = computed(() => seedState().revision)
  const hourValue = linkedSignal<number>(() => {
    seedRevision()
    return untracked(() => seedState().hour)
  })
  const minuteValue = linkedSignal<number>(() => {
    seedRevision()
    return untracked(() => seedState().minute)
  })
  const period = linkedSignal<AmPm>(() => {
    seedRevision()
    return untracked(() => seedState().period)
  })

  const commit = (h: number, m: number) => {
    const next = formatTime(h, m)
    if (next === lastEmitted())
      return
    emit(next)
    props.onChange?.(next)
  }
  const setHour = (h: number) => {
    const next = ((h % 24) + 24) % 24
    hourValue.set(next)
    period.set(next < 12
      ? 'AM'
      : 'PM')
    commit(next, minuteValue())
  }
  const setMinute = (m: number) => {
    const next = ((m % 60) + 60) % 60
    minuteValue.set(next)
    commit(hourValue(), next)
  }

  const m = (): PickerMetrics =>
    timePickerMetrics(
      { picker: pickerTokens, input: tokens },
      {
        kind: 'scroll',
        vibrant: true,
        contained: props.contained,
        is24: is24(),
      },
    )
  const c = (): TimePickerColorSet =>
    timePickerColors({ picker: pickerTokens, input: tokens }, { vibrant: true })
  const itemH = () => m().itemH

  return {
    props,
    tokens,
    pickerTokens,
    hourValue,
    minuteValue,
    period,
    variant,
    is24,
    groupLabel,
    setHour,
    setMinute,
    m,
    c,
    itemH,
    hourItems: () => scrollHourCount(is24()),
    hourIndex: () => scrollHourIndex(hourValue(), is24()),
    hourAt: (index: number) => scrollHourAt(index, is24()),
    hourFromIndex: (index: number) => scrollHourFromIndex(index, period(), hourValue(), is24()),
  }
}
