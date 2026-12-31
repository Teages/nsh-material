/**
 * TimePicker's read model: the value signals (hour, minute, period, phase), the commit path, the
 * controlled-phase sync and the metric/colour accessors every layer composes with. Every member is
 * a closure over the SAME props object — the body runs once, a style expression is where a read
 * becomes a dependency. Placement stays out (each layer builds its own boxes).
 *
 * References:
 * - .agents/skills/material-design/references/components/time-pickers/
 *   {specs,guidelines,accessibility}.md
 * - .agents/skills/material-implementation/source/androidx-material3/
 *   {TimePicker,TimePickerDialog,ScrollField}.kt, tokens/{TimePicker,TimeInput}Tokens.kt
 */

import type { Signal } from 'nsh'
import type { AmPm } from '../../foundation/time'
import type { ComponentTokenTree } from '../../foundation/token/component-tokens'
import type { TimePickerColorSet } from './colors'
import type { PickerMetrics } from './data'
import type { PeriodSelectorColors } from './period-selector'
import type { TimeInputTokenContract, TimePickerTokenContract } from './tokens'
import type { TimePickerPhase, TimePickerProps, TimePickerVariant } from './types'

import { computed, linkedSignal, signal, untracked, windowSize } from 'nsh'
import { withAlpha } from '../../foundation/style'
import { formatTime, normalizeTime, parseTime, to12h } from '../../foundation/time'
import { timePickerColors } from './colors'
import { DISABLED_CONTENT_OPACITY } from './constants'
import { timePickerMetrics } from './data'

export function createTimePickerModel(
  props: TimePickerProps,
  tokens: ComponentTokenTree<TimePickerTokenContract>,
  inputTokens: ComponentTokenTree<TimeInputTokenContract>,
) {
  const variant = (): TimePickerVariant => props.variant ?? 24
  const is24 = () => variant() === 24
  const autoAdvance = () => props.autoSwitchToMinute !== false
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
  // The last value we reported (or seeded from), so a parent echoing our own
  // commit back never clobbers the draft.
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
  const hour = linkedSignal<number>(() => {
    seedRevision()
    return untracked(() => seedState().hour)
  })
  const minute = linkedSignal<number>(() => {
    seedRevision()
    return untracked(() => seedState().minute)
  })
  const period = linkedSignal<AmPm>(() => {
    seedRevision()
    return untracked(() => seedState().period)
  })
  // A controlled phase follows the prop (and keeps its last controlled value after release);
  // the dial owns it otherwise.
  const controlledOrLastPhase = computed<TimePickerPhase>(prev =>
    props.phase ?? prev ?? 'hour',
  )
  const phaseState = linkedSignal<TimePickerPhase>(() =>
    props.phase ?? controlledOrLastPhase(),
  )
  const phaseValue = computed<TimePickerPhase>(() => props.phase ?? phaseState())
  const phase: Signal<TimePickerPhase> = Object.assign(
    () => phaseValue(),
    {
      set: (value: TimePickerPhase) => {
        phaseState.set(value)
      },
      update: (fn: (value: TimePickerPhase) => TimePickerPhase) => {
        phase.set(fn(phaseValue()))
      },
    },
  )

  const commit = (h: number, m: number) => {
    const next = formatTime(h, m)
    if (next === lastEmitted())
      return
    emit(next)
    props.onChange?.(next)
  }
  const setPhase = (next: TimePickerPhase) => {
    if (phase() === next)
      return
    phase.set(next)
    props.onPhaseChange?.(next)
  }
  const setHour = (h24: number) => {
    const h = ((h24 % 24) + 24) % 24
    hour.set(h)
    period.set(h < 12
      ? 'AM'
      : 'PM')
    commit(h, minute())
  }
  const setMinute = (m: number) => {
    const next = ((Math.round(m) % 60) + 60) % 60
    minute.set(next)
    commit(hour(), next)
  }
  const afterHourPick = () => {
    if (autoAdvance())
      setPhase('minute')
  }

  // ── Renderer reads (L4): every geometry/color read below is an ACCESSOR ─

  /** The resolved layout: "auto" is the guidelines' §Landscape rule; an explicit `layout` wins. */
  const horizontal = () => {
    const wanted = props.layout ?? 'auto'
    if (wanted !== 'auto')
      return wanted === 'horizontal'
    const win = windowSize()
    return win.width > win.height
  }
  const m = (): PickerMetrics =>
    timePickerMetrics(
      { picker: tokens, input: inputTokens },
      {
        kind: 'dial',
        vibrant: props.vibrant,
        contained: props.contained,
        is24: is24(),
        layout: horizontal()
          ? 'horizontal'
          : 'vertical',
      },
    )
  const c = (): TimePickerColorSet =>
    timePickerColors({ picker: tokens, input: inputTokens }, { vibrant: props.vibrant })
  const dialSize = () => tokens.clockDial.container.size()
  const dim = (color: string) =>
    props.disabled
      ? withAlpha(color, DISABLED_CONTENT_OPACITY)
      : color
  const idOf = (suffix: string) => (props.testID
    ? `${props.testID}-${suffix}`
    : suffix)
  const periodColors = (): PeriodSelectorColors => {
    const set = c()
    return {
      selectedContainer: set.periodSelectedContainer,
      unselectedContainer: set.periodUnselectedContainer,
      selectedLabel: set.periodSelectedLabel,
      unselectedLabel: set.periodUnselectedLabel,
      outline: set.periodOutline,
    }
  }

  /** The number printed on the active phase's display field ("09", "05"). */
  const displayText = (field: TimePickerPhase) => {
    if (field === 'hour') {
      const h = is24()
        ? hour()
        : to12h(hour()).hour12
      return String(h).padStart(2, '0')
    }
    return String(minute()).padStart(2, '0')
  }

  return {
    props,
    tokens,
    inputTokens,
    phase,
    hour,
    minute,
    period,
    variant,
    is24,
    autoAdvance,
    groupLabel,
    commit,
    setPhase,
    setHour,
    setMinute,
    afterHourPick,
    horizontal,
    m,
    c,
    dialSize,
    dim,
    idOf,
    periodColors,
    displayText,
  }
}

export type TimePickerModel = ReturnType<typeof createTimePickerModel>
