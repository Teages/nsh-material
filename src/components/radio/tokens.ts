/**
 * The Radio's component tokens (`md.comp.radio-button.*`).
 *
 * The DEFINITIONS follow the hub's own row names. Multi-word hub ids are
 * camelCased (`state-layer` → `stateLayer`, `radio-button` → `radioButton`):
 *
 *   md.comp.radio-button.icon.size
 *   md.comp.radio-button.state-layer.size
 *   md.comp.radio-button.selected.icon.color
 *   md.comp.radio-button.unselected.icon.color
 *   md.comp.radio-button.<selected|unselected>.{hover,focus,pressed}.
 *       icon.color
 *   md.comp.radio-button.<selected|unselected>.{hover,focus,pressed}.
 *       state-layer.{color,opacity}
 *   md.comp.radio-button.disabled.<selected|unselected>.
 *       icon.{color,opacity}
 *
 * Two rows are EXTENSIONS (the hub prints the value as a Color-section RULE,
 * not as a token row; recorded in ./tokens.json's `naming.extensions`):
 *
 *   comp.radioButton.label      — the adjacent text label color (on-surface,
 *                                 "remains the same even if interacting …
 *                                 even if disabled").
 *
 * Geometry that has NO hub row stays in ./tokens.json and is NOT exposed as
 * a token: the 2dp ring stroke and the 12→10dp dot are androidx private
 * implementation constants, and the 48dp target/row metrics are API values.
 * `icon.size` / `state-layer.size` DO have hub rows, so they are published
 * here from the JSON's single numeric source.
 *
 * ## Where the tables come from
 *
 * Hub `components/radio-button/specs.md` snapshot 2026-05-21, cross-checked
 * against androidx material3 `RadioButton.kt` + `tokens/RadioButtonTokens.kt`
 * (VERSION v0_117). The hub wins on conflicts; deltas are recorded:
 *
 * - **selected icon is primary in EVERY state** (hover/focus/pressed rows
 *   repeat it); its pressed STATE LAYER is on-surface while hover/focus layer
 *   primary.
 * - **unselected icon** is on-surface-variant at rest, on-surface under
 *   hover/focus/pressed (each row is printed separately and kept separate),
 *   with an on-surface hover/focus state layer and a primary pressed layer.
 * - **disabled** splits into `.color` (on-surface) + `.opacity` (0.38) as the
 *   hub prints them. There are no disabled state-layer or label rows; the
 *   label never dims.
 *
 * ## Leaf contracts
 *
 * Enabled icon rows land only in the glyph's `borderColor`/`backgroundColor`,
 * so they are `AnimatedColor`. State-layer rows compose through `withAlpha`
 * (and the pressed row feeds the ripple ink), so they are `StaticColor`; their
 * `.opacity` is the sys `state-layer-opacity` reference. Disabled icon rows
 * are `StaticColor` for the same reason: the resolver composes
 * `withAlpha(color, opacity)` before painting (a native animated field cannot
 * pass through that composite).
 */

import type {
  AnimatedColor,
  ComponentDefaults,
  StaticColor,
} from '../../foundation/component-tokens'
import { colorRef as sharedColorRef } from '../../foundation/component-refs'
import data from './tokens.json'

/** The non-color data in ./tokens.json (the single numeric source). */
interface RadioGeometryData {
  size: { icon: number, stateLayer: number }
}

const GEOMETRY = data as unknown as RadioGeometryData

/**
 * One interaction row: the hub prints an icon color AND a state layer with
 * its own color and sys opacity.
 */
export interface RadioInteractionTokenContract {
  icon: { color: AnimatedColor }
  stateLayer: { color: StaticColor, opacity: number }
}

/**
 * The `selected` / `unselected` sets: the rest icon plus the three
 * interaction rows.
 */
export interface RadioSetTokenContract {
  icon: { color: AnimatedColor }
  hover: RadioInteractionTokenContract
  focus: RadioInteractionTokenContract
  pressed: RadioInteractionTokenContract
}

/** A disabled set: the hub splits color and opacity into two rows. */
export interface RadioDisabledTokenContract {
  /** Static: the resolver composes it with `.opacity` via `withAlpha`. */
  icon: { color: StaticColor, opacity: number }
}

/** `md.comp.radio-button.*` — the Radio family's PUBLIC value contract. */
export interface RadioTokenContract {
  icon: { size: number }
  stateLayer: { size: number }
  selected: RadioSetTokenContract
  unselected: RadioSetTokenContract
  disabled: {
    selected: RadioDisabledTokenContract
    unselected: RadioDisabledTokenContract
  }
  /** Extension row (no hub token): the adjacent label color rule. */
  label: AnimatedColor
}

/**
 * A reference to one system color role. The shared helper is the
 * implementation; the parameter keeps this family's own role set.
 */
const colorRef = (role: 'primary' | 'onSurface' | 'onSurfaceVariant') => sharedColorRef(role)

const STATE_KEY = { hover: 'hover', focus: 'focus', pressed: 'pressed' } as const

/**
 * One interaction row from its icon color + layer color. The layer opacity
 * is the sys row, resolved in the reading scope.
 */
function interaction(
  icon: 'primary' | 'onSurface',
  layer: 'primary' | 'onSurface',
  state: keyof typeof STATE_KEY,
): ComponentDefaults<RadioInteractionTokenContract> {
  return {
    icon: {
      color: colorRef(icon),
    },
    stateLayer: {
      color: colorRef(layer),
      opacity: md => md.sys.state[STATE_KEY[state]].stateLayerOpacity,
    },
  }
}

/**
 * One side (selected = primary glyph, unselected = on-surface-variant at
 * rest). The per-state rows are kept separate exactly as the hub prints
 * them, so a theme can override e.g. only the pressed icon.
 */
function set(
  rest: 'primary' | 'onSurfaceVariant',
  interacted: 'primary' | 'onSurface',
  hoverLayer: 'primary' | 'onSurface',
  pressedLayer: 'primary' | 'onSurface',
): ComponentDefaults<RadioSetTokenContract> {
  return {
    icon: {
      color: colorRef(rest),
    },
    hover: interaction(interacted, hoverLayer, 'hover'),
    focus: interaction(interacted, hoverLayer, 'focus'),
    pressed: interaction(interacted, pressedLayer, 'pressed'),
  }
}

/**
 * `md.comp.radio-button.*` — the Radio's token definitions, CHECKED against
 * the contract above.
 */
export const RADIO_TOKENS: ComponentDefaults<RadioTokenContract> = {
  icon: { size: GEOMETRY.size.icon },
  stateLayer: { size: GEOMETRY.size.stateLayer },
  selected: set('primary', 'primary', 'primary', 'onSurface'),
  unselected: set('onSurfaceVariant', 'onSurface', 'onSurface', 'primary'),
  disabled: {
    selected: {
      icon: {
        color: colorRef('onSurface'),
        opacity: 0.38,
      },
    },
    unselected: {
      icon: {
        color: colorRef('onSurface'),
        opacity: 0.38,
      },
    },
  },
  // Extension: the adjacent label is on-surface in every state (it never
  // dims) — the hub's Color-section rule, no token row.
  label: colorRef('onSurface'),
}
