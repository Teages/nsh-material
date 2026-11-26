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

import { effect, signal } from 'nsh'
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
  const hourValue = signal(0)
  const minuteValue = signal(0)
  const period = signal<AmPm>('AM')
  let lastEmitted: string | undefined = normalizeTime(props.value)

  const seed = (t: string | undefined) => {
    const p = parseTime(t ?? '00:00') ?? { hour: 0, minute: 0 }
    hourValue.set(p.hour)
    minuteValue.set(p.minute)
    period.set(p.hour < 12
      ? 'AM'
      : 'PM')
  }
  effect(() => {
    const norm = normalizeTime(props.value)
    if (norm === lastEmitted)
      return
    lastEmitted = norm
    seed(norm)
  })
  seed(lastEmitted)

  const commit = (h: number, m: number) => {
    const next = formatTime(h, m)
    if (next === lastEmitted)
      return
    lastEmitted = next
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

export type TimeScrollModel = ReturnType<typeof createTimeScrollModel>
