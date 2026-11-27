/**
 * A playground's declaration shapes: the knob kinds a subject declares and the
 * value each one holds. Pure data — the state model, the control area and the
 * docs all read one knob list.
 */

export interface KnobOptions {
  /** The control's caption; the knob's name, spaced and capitalised, without it. */
  label?: string
  /**
   * A change remounts the subject instead of updating its prop in place: for
   * a prop the component reads once, in its body (a size, a shape), which a
   * later prop change would not reach.
   */
  remount?: boolean
  /**
   * What a choice's options read as on their chips and under an example's
   * instances, by value: `labels: { cookie9Sided: 'Cookie 9-sided' }`. An
   * option without one reads as its value.
   */
  labels?: Readonly<Record<string, string>>
}

/** One of a fixed set of strings. */
export interface ChoiceKnob<T extends readonly string[] = readonly string[]> extends KnobOptions {
  readonly kind: 'choice'
  readonly options: T
  readonly initial: T[number]
}

export interface ToggleKnob extends KnobOptions {
  readonly kind: 'toggle'
  readonly initial: boolean
}

/** A boolean prop that is absent by default: `undefined`, then `false` or `true`. */
export interface OptionalToggleKnob extends KnobOptions {
  readonly kind: 'optionalToggle'
  readonly initial: boolean | undefined
}

export interface TextKnob extends KnobOptions {
  readonly kind: 'text'
  readonly initial: string
}

export interface NumberKnob extends KnobOptions {
  readonly kind: 'number'
  readonly initial: number
  readonly min: number
  readonly max: number
  readonly step: number
}

export type Knob = ChoiceKnob | ToggleKnob | OptionalToggleKnob | TextKnob | NumberKnob

export type Knobs = Record<string, Knob>

export type KnobValue<K extends Knob = Knob> = K extends ChoiceKnob<infer T>
  ? T[number]
  : K extends ToggleKnob
    ? boolean
    : K extends OptionalToggleKnob
      ? boolean | undefined
      : K extends TextKnob
        ? string
        : number

export type KnobValues<K extends Knobs> = { [N in keyof K]: KnobValue<K[N]> }

export function choice<const T extends readonly string[]>(
  options: T,
  initial: NoInfer<T[number]>,
  opts: KnobOptions = {},
): ChoiceKnob<T> {
  return {
    kind: 'choice',
    options,
    initial,
    ...opts,
  }
}

export function toggle(initial: boolean, opts: KnobOptions = {}): ToggleKnob {
  return { kind: 'toggle', initial, ...opts }
}

export function optionalToggle(initial?: boolean, opts: KnobOptions = {}): OptionalToggleKnob {
  return { kind: 'optionalToggle', initial, ...opts }
}

export function text(initial: string, opts: KnobOptions = {}): TextKnob {
  return { kind: 'text', initial, ...opts }
}

export interface NumberOptions extends KnobOptions {
  min?: number
  max?: number
  step?: number
}

export function number(initial: number, opts: NumberOptions = {}): NumberKnob {
  return {
    kind: 'number',
    initial,
    min: opts.min ?? 0,
    max: opts.max ?? 100,
    step: opts.step ?? 1,
    ...opts,
  }
}

/** The knob's name as a caption: `trailingIcon` → "Trailing icon". */
export function knobLabel(name: string, knob: Knob): string {
  if (knob.label)
    return knob.label
  const words = name.replace(/([a-z0-9])([A-Z])/g, '$1 $2').toLowerCase()
  return words.charAt(0).toUpperCase() + words.slice(1)
}
