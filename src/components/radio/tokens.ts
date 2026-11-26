/**
 * The Radio's component tokens (`md.comp.radio-button.*`), following the hub's row
 * names.
 *
 * References:
 * - .agents/skills/material-design/references/components/radio-button/specs.md
 * - .agents/skills/material-implementation/source/androidx-material3/RadioButton.kt
 * - .agents/skills/material-implementation/source/androidx-material3/tokens/RadioButtonTokens.kt
 */

import type {
  AnimatedColor,
  ComponentDefaults,
  StaticColor,
} from '../../foundation/token/component-tokens'
import { colorRef as sharedColorRef } from '../../foundation/token/component-refs'

export interface RadioInteractionTokenContract {
  icon: { color: AnimatedColor }
  stateLayer: { color: StaticColor, opacity: number }
}

export interface RadioSetTokenContract {
  icon: { color: AnimatedColor }
  hover: RadioInteractionTokenContract
  focus: RadioInteractionTokenContract
  pressed: RadioInteractionTokenContract
}

/** A disabled set: the hub splits color and opacity into two rows. */
export interface RadioDisabledTokenContract {
  icon: { color: StaticColor, opacity: number }
}

export interface RadioTokenContract {
  icon: { size: number }
  stateLayer: { size: number }
  selected: RadioSetTokenContract
  unselected: RadioSetTokenContract
  disabled: {
    selected: RadioDisabledTokenContract
    unselected: RadioDisabledTokenContract
  }
  /** Extension: the adjacent label colour rule (no hub token row). */
  label: AnimatedColor
}

const colorRef = (role: 'primary' | 'onSurface' | 'onSurfaceVariant') => sharedColorRef(role)

const STATE_KEY = { hover: 'hover', focus: 'focus', pressed: 'pressed' } as const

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

/** One side, with the per-state rows kept separate exactly as the hub prints them. */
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
  // Extension: the adjacent label is on-surface in every state (no hub token row).
  label: colorRef('onSurface'),
}
