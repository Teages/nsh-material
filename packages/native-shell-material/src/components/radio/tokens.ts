/**
 * The Radio's component tokens (`md.comp.radio-button.*`), following the hub's
 * own row names (multi-word ids camelCased).
 *
 * References:
 * - .agents/skills/material-design/references/components/radio-button/specs.md
 * - .agents/skills/material-3/references/androidx-material3/RadioButton.kt
 * - .agents/skills/material-3/references/androidx-material3/tokens/RadioButtonTokens.kt
 *
 * Override paths:
 *
 *   md.comp.radioButton.icon.size
 *   md.comp.radioButton.stateLayer.size
 *   md.comp.radioButton.selected.icon.color
 *   md.comp.radioButton.unselected.icon.color
 *   md.comp.radioButton.<selected|unselected>.{hover,focus,pressed}.icon.color
 *   md.comp.radioButton.<selected|unselected>.{hover,focus,pressed}.stateLayer.{color,opacity}
 *   md.comp.radioButton.disabled.<selected|unselected>.icon.{color,opacity}
 *   md.comp.radioButton.label            (extension: the adjacent label color)
 *
 * Enabled icon rows land only in the glyph's `borderColor`/`backgroundColor`,
 * so they are `AnimatedColor`; state-layer and disabled rows compose through
 * `withAlpha`, so they are `StaticColor`.
 */

import type {
  AnimatedColor,
  ComponentDefaults,
  StaticColor,
} from '../../foundation/token/component-tokens'
import { colorRef as sharedColorRef } from '../../foundation/token/component-refs'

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
  icon: { size: 20 },
  stateLayer: { size: 40 },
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
