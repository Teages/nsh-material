/**
 * A playground's state as the launch parameters give it and as it is spelled
 * back to the embedding page: a flat `name=value` object for every view, knob
 * and stage value, so an address, a test's `host.params` and the controls all
 * speak the same parameters.
 *
 * `stageHeight=auto` has the stage hug its content, its height reported to the
 * embedding page; natively it fills the window instead. `menu=hidden` leaves
 * out the bar's view menu: a page that embeds every view of its own navigates.
 * `bare=1` leaves out the bar and its panel too: a preview of the subject alone.
 */

import type { CatalogExample } from '../registry/model'
import type { Knobs, KnobValue } from './spec'

import { RESERVED_PARAMS, STAGE_KNOBS } from './environment'
import { coerce } from './params'

/** The knob view's id: the `view` parameter, the view menu's first item, the registry's reserved word. */
export const PROPS_VIEW = 'props'

/** Every knob's value from the parameters that name them. */
export function knobValues(knobs: Knobs, params: Record<string, unknown>): Record<string, KnobValue> {
  const values: Record<string, KnobValue> = {}
  for (const [name, knob] of Object.entries(knobs))
    values[name] = coerce(knob, params[name])
  return values
}

export interface Launch {
  /** The view that opens: the knob view, or an example's id. */
  view: string
  /** The scheme the parameters asked for; undefined leaves the platform's. */
  scheme: 'light' | 'dark' | undefined
  /** Whether the stage hugs its content and reports its height (`stageHeight=auto`). */
  auto: boolean
  /** Whether the bar offers its view menu (`menu=hidden` leaves it out). */
  menu: boolean
  /** Whether the bar and its panel are left out (`bare=1`): the subject alone. */
  bare: boolean
  knobs: Record<string, KnobValue>
  stage: Record<string, KnobValue>
}

/**
 * Refuses a parameter no knob and no launch option names: a renamed knob would
 * otherwise fall back to its initial value, silently, in a test that still
 * passes.
 */
function checkParams(spec: { knobs: Knobs }, params: Record<string, unknown>): void {
  const known = [
    ...RESERVED_PARAMS,
    ...Object.keys(spec.knobs),
  ]
  for (const name of Object.keys(params)) {
    if (!known.includes(name))
      throw new Error(`unknown launch parameter \`${name}\`: the playground takes \`${known.join('`, `')}\``)
  }
}

/**
 * The state the app opens with: the parameters that are valid, every other knob
 * at its initial value. A parameter that names no knob and no launch option is
 * refused, so a renamed one fails instead of falling back.
 */
export function readLaunch(
  spec: { knobs: Knobs, examples: readonly CatalogExample[] },
  params: Record<string, unknown>,
): Launch {
  checkParams(spec, params)
  const asked = typeof params.view === 'string'
    ? params.view
    : undefined
  const view = asked !== undefined && (asked === PROPS_VIEW || spec.examples.some(example => example.id === asked))
    ? asked
    : PROPS_VIEW
  const scheme = params.scheme === 'dark' || params.scheme === 'light'
    ? params.scheme
    : undefined
  return {
    view,
    scheme,
    auto: params.stageHeight === 'auto',
    menu: params.menu !== 'hidden',
    bare: params.bare === '1' || params.bare === 'true',
    knobs: knobValues(spec.knobs, params),
    stage: knobValues(STAGE_KNOBS, params),
  }
}

/** The parameters that reproduce a state: the view, the scheme, then every knob at a non-initial value. */
export function stateQuery(
  view: string,
  scheme: string,
  knobParams: readonly string[],
  stageParams: readonly string[],
): string {
  return [
    `view=${view}`,
    `scheme=${scheme}`,
    ...knobParams,
    ...stageParams,
  ].join('&')
}
