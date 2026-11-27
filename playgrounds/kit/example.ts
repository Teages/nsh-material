/**
 * An example's row: the values its knob takes, the caption under each
 * instance and the slug that tells the instances apart.
 */

import type { CatalogExample, ExampleValue } from '../registry/model'
import type { Knob, KnobValue } from './spec'

/** The values an example shows: its own, else its knob's domain. */
export function exampleValues(example: CatalogExample, knob: Knob): KnobValue[] {
  if (example.values !== undefined)
    return [...example.values]
  switch (knob.kind) {
    case 'choice':
      return [...knob.options]
    case 'toggle':
      return [false, true]
    case 'optionalToggle':
      return [undefined, false, true]
    case 'number': {
      const middle = (knob.min + knob.max) / 2
      return knob.min === knob.max
        ? [knob.min]
        : [knob.min, middle, knob.max]
    }
    case 'text':
      return [knob.initial]
  }
}

/** Whether a value is one the knob can hold. */
export function knobAccepts(knob: Knob, value: ExampleValue): boolean {
  if (value === undefined)
    return knob.kind === 'optionalToggle'
  switch (knob.kind) {
    case 'choice':
      return typeof value === 'string' && (knob.options as readonly string[]).includes(value)
    case 'toggle':
    case 'optionalToggle':
      return typeof value === 'boolean'
    case 'text':
      return typeof value === 'string'
    case 'number':
      return typeof value === 'number' && value >= knob.min && value <= knob.max
  }
}

/** The caption under an instance: a boolean as a person reads it, else its label, else its value. */
export function exampleCaption(knob: Knob, value: KnobValue): string {
  if (value === undefined)
    return 'Default'
  if (value === true)
    return 'On'
  if (value === false)
    return 'Off'
  if (knob.kind === 'choice' && typeof value === 'string')
    return knob.labels?.[value] ?? value
  return String(value)
}

/**
 * Each value's slug — the tail of its instance's test id (`subject-<slug>`).
 * A boolean reads as its caption does (`off`, `on`) and an absent value is
 * `default`; a value with no letters or digits takes its index; two that
 * would share a slug are told apart by it.
 */
export function exampleSlugs(values: readonly KnobValue[]): string[] {
  const slug = (value: KnobValue, index: number): string => {
    const text = (value === undefined
      ? 'default'
      : value === true
        ? 'on'
        : value === false
          ? 'off'
          : String(value).toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, ''))
    return text === ''
      ? String(index)
      : text
  }
  const slugs = values.map(slug)
  return slugs.map((text, index) => slugs.indexOf(text) === index
    ? text
    : `${text}-${index}`)
}
