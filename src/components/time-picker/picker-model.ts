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

import type { AmPm } from '../../foundation/time'
import type { ComponentTokenTree } from '../../foundation/token/component-tokens'
import type { TimePickerColorSet } from './colors'
import type { PickerMetrics } from './data'
import type { PeriodSelectorColors } from './period-selector'
import type { TimeInputTokenContract, TimePickerTokenContract } from './tokens'
import type { TimePickerPhase, TimePickerProps, TimePickerVariant } from './types'

import { effect, signal, windowSize } from 'nsh'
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

  const phase = signal<TimePickerPhase>('hour')
  const hour = signal(0)
  const minute = signal(0)
  const period = signal<AmPm>('AM')
  // The last value we reported (or seeded from), so a parent echoing our own
  // commit back never clobbers the draft.
  let lastEmitted: string | undefined = normalizeTime(props.value)

  const seed = (t: string | undefined) => {
    const p = parseTime(t ?? '00:00') ?? { hour: 0, minute: 0 }
    hour.set(p.hour)
    minute.set(p.minute)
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
  // A controlled phase follows the prop; the dial owns it otherwise.
  effect(() => {
    const next = props.phase
    if (next !== undefined && next !== phase())
      phase.set(next)
  })

  const commit = (h: number, m: number) => {
    const next = formatTime(h, m)
    if (next === lastEmitted)
      return
    lastEmitted = next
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
