/**
 * A knob set's live values: one signal per set, read by knob name. The
 * control area writes it, the stage's subject reads it, the state spells it.
 */

import type { Knobs, KnobValue } from './spec'

import { signal } from 'nsh'
import { changedParams } from './params'

export interface KnobStore {
  readonly knobs: Knobs
  get: (name: string) => KnobValue
  set: (name: string, value: KnobValue) => void
  /** The knobs that differ from their initial value, as `name=value` pairs. */
  changed: () => string[]
  /** Counts the changes to knobs declared `remount`: a new count is a new subject. */
  generation: () => number
}

export function createKnobStore(knobs: Knobs, initial: Record<string, KnobValue>): KnobStore {
  const values = signal<Record<string, KnobValue>>(initial)
  const generation = signal(0)
  return {
    knobs,
    get: name => values()[name],
    set: (name, value) => {
      if (values()[name] === value)
        return
      values.update(all => ({ ...all, [name]: value }))
      if (knobs[name]?.remount)
        generation.update(n => n + 1)
    },
    changed: () => changedParams(knobs, values()),
    generation: () => generation(),
  }
}

/**
 * The subject's props: one getter per knob, so a prop expression in the
 * subject's JSX (`variant={props.variant}`) follows its control.
 */
export function subjectProps(store: KnobStore): Record<string, KnobValue> {
  const props: Record<string, KnobValue> = {}
  for (const name of Object.keys(store.knobs)) {
    Object.defineProperty(props, name, {
      enumerable: true,
      get: () => store.get(name),
    })
  }
  return props
}
