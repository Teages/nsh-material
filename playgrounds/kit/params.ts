/**
 * A knob's value as the launch parameters and the address carry it: every
 * value is one `name=value` pair, so a state is a flat object whether it
 * arrives as `host.params` or a query string the embedding page parsed, and it
 * goes back to that page the same way.
 */

import type { Knob, Knobs, KnobValue } from './spec'

const TRUE: readonly unknown[] = [true, 1, 'true', '1']
const FALSE: readonly unknown[] = [false, 0, 'false', '0']
/** What spells an absent optional toggle. */
const UNSET: readonly unknown[] = ['', 'default']

function boolean(raw: unknown, fallback: boolean): boolean {
  if (TRUE.includes(raw))
    return true
  return FALSE.includes(raw)
    ? false
    : fallback
}

/** The value a parameter gives a knob: the knob's initial value when it is absent or malformed. */
export function coerce(knob: Knob, raw: unknown): KnobValue {
  const absent = raw === undefined || raw === null
  switch (knob.kind) {
    case 'choice':
      return typeof raw === 'string' && (knob.options as readonly string[]).includes(raw)
        ? raw
        : knob.initial
    case 'toggle':
      return absent
        ? knob.initial
        : boolean(raw, knob.initial)
    case 'optionalToggle':
      if (absent)
        return knob.initial
      if (UNSET.includes(raw))
        return undefined
      return TRUE.includes(raw)
        ? true
        : FALSE.includes(raw)
          ? false
          : knob.initial
    case 'text':
      return typeof raw === 'string'
        ? raw
        : absent
          ? knob.initial
          : String(raw)
    case 'number': {
      const n = typeof raw === 'number'
        ? raw
        : typeof raw === 'string' && raw.trim() !== ''
          ? Number(raw)
          : Number.NaN
      if (!Number.isFinite(n))
        return knob.initial
      const clamped = Math.min(knob.max, Math.max(knob.min, n))
      // On the knob's own grid: a parameter off the step lands on the nearest one.
      return knob.step > 0
        ? Number((knob.min + Math.round((clamped - knob.min) / knob.step) * knob.step).toPrecision(12))
        : clamped
    }
  }
}

/** The value as a parameter spells it. */
export function formatValue(value: KnobValue): string {
  return value === undefined
    ? 'default'
    : String(value)
}

export function isDefault(knob: Knob, value: KnobValue): boolean {
  return formatValue(value) === formatValue(knob.initial)
}

/**
 * The knobs that differ from their initial value, in declaration order:
 * `variant=tonal&size=lg`, empty when everything is at its default.
 */
export function changedParams(knobs: Knobs, values: Record<string, KnobValue>): string[] {
  const pairs: string[] = []
  for (const [name, knob] of Object.entries(knobs)) {
    const value = values[name]
    if (!isDefault(knob, value))
      pairs.push(`${name}=${encodeURIComponent(formatValue(value))}`)
  }
  return pairs
}
