/**
 * `md.comp.button.*` row builders: the resting, interaction and disabled rows, the state-layer
 * opacity rows, the toggle sets and the elevation each variant's rows read.
 *
 * References:
 * - .agents/skills/material-design/references/components/buttons/{specs,guidelines}.md
 * - .agents/skills/material-3/references/androidx-material3/tokens/BaselineButtonTokens.kt
 * - .agents/skills/material-3/references/androidx-material3/tokens/
 *   {Filled,FilledTonal,Elevated,Outlined,Text}ButtonTokens.kt
 * - .agents/skills/material-3/references/androidx-material3/ToggleButton.kt
 */

import type { ComponentDefaults } from '../../foundation/token/component-tokens'
import type { ElevationLevel, RoleName } from '../../foundation/token/keys'
import type { BaseTheme } from '../../foundation/token/material-theme'
import type {
  ButtonDisabledContract,
  ButtonInteractionContract,
  ButtonRowContract,
  ButtonStateSetContract,
  ButtonToggleStateContract,
  ButtonVariantContract,
} from './tokens-contracts'
import type { ButtonVariant } from './types'
import { colorRef, elevationRef } from '../../foundation/token/component-refs'

export interface VariantData {
  elevation: {
    rest: ElevationLevel
    focus: ElevationLevel
    pressed: ElevationLevel
    disabled?: ElevationLevel
  }
  hasToggle: boolean
}

/**
 * NOTE: the hub marks the filled/tonal/elevated hover elevation rows "no longer
 * part of the design spec", so hover keeps the resting depth.
 */
export const BUTTON_VARIANTS: Record<ButtonVariant, VariantData> = {
  filled: {
    elevation: { rest: 'level0', focus: 'level0', pressed: 'level0' },
    hasToggle: true,
  },
  tonal: {
    elevation: { rest: 'level0', focus: 'level0', pressed: 'level0' },
    hasToggle: true,
  },
  elevated: {
    elevation: {
      rest: 'level1',
      focus: 'level1',
      pressed: 'level1',
      disabled: 'level0',
    },
    hasToggle: true,
  },
  outlined: {
    elevation: { rest: 'level0', focus: 'level0', pressed: 'level0' },
    hasToggle: true,
  },
  text: {
    elevation: { rest: 'level0', focus: 'level0', pressed: 'level0' },
    hasToggle: false,
  },
}

export interface RowSpec {
  container: RoleName | null
  labelText: RoleName
  icon: RoleName
  stateLayer: RoleName
  outline: RoleName | null
  elevation: ElevationLevel
}

function row(spec: RowSpec): ComponentDefaults<ButtonRowContract> {
  return {
    container: {
      color: spec.container === null
        ? null
        : colorRef(spec.container),
      elevation: elevationRef(spec.elevation),
    },
    labelText: {
      color: colorRef(spec.labelText),
    },
    icon: {
      color: colorRef(spec.icon),
    },
    outline: {
      color: spec.outline === null
        ? null
        : (md: BaseTheme) => md.sys.color[spec.outline as RoleName],
    },
  }
}

/**
 * NOTE: the hub lists opacity 0.1 but no `.container.color` for the outlined
 * (unselected) disabled row, so that row keeps a transparent container.
 */
function disabledRow(
  spec: RowSpec,
  level: ElevationLevel,
  filled = true,
): ComponentDefaults<ButtonDisabledContract> {
  return {
    container: {
      color: filled
        ? colorRef('onSurface')
        : null,
      elevation: elevationRef(level),
      opacity: 0.1,
    },
    labelText: {
      color: colorRef('onSurface'),
      opacity: 0.38,
    },
    icon: {
      color: colorRef('onSurface'),
      opacity: 0.38,
    },
    outline: {
      color: spec.outline === null
        ? null
        : (md: BaseTheme) => md.sys.color[spec.outline as RoleName],
    },
  }
}

const STATE_KEY = { hovered: 'hover', focused: 'focus', pressed: 'pressed' } as const

function interaction(
  spec: RowSpec,
  state: keyof typeof STATE_KEY,
): ComponentDefaults<ButtonInteractionContract> {
  return {
    stateLayer: {
      color: colorRef(spec.stateLayer),
      opacity: md => md.sys.state[STATE_KEY[state]].stateLayerOpacity,
    },
    container: {
      elevation: elevationRef(spec.elevation),
    },
    labelText: {
      color: colorRef(spec.labelText),
    },
    icon: {
      color: colorRef(spec.icon),
    },
  }
}

function stateSet(
  spec: RowSpec,
  elev: VariantData['elevation'],
): ComponentDefaults<ButtonStateSetContract> {
  return {
    ...row(spec),
    hovered: interaction({ ...spec, elevation: elev.rest }, 'hovered'),
    focused: interaction({ ...spec, elevation: elev.focus }, 'focused'),
    pressed: interaction({ ...spec, elevation: elev.pressed }, 'pressed'),
  }
}

function toggleSetFor(
  spec: RowSpec,
  elev: VariantData['elevation'],
  disabledFilled = true,
): ComponentDefaults<ButtonToggleStateContract> {
  return {
    ...stateSet(spec, elev),
    disabled: disabledRow(spec, elev.disabled ?? 'level0', disabledFilled),
  }
}

export function variantFor(
  variant: ButtonVariant,
  spec: RowSpec,
  unselected: RowSpec,
  selected: RowSpec,
  outlinedDisabled = true,
): ComponentDefaults<ButtonVariantContract> {
  const elev = BUTTON_VARIANTS[variant].elevation
  return {
    ...stateSet(spec, elev),
    disabled: disabledRow(spec, elev.disabled ?? 'level0', outlinedDisabled),
    unselected: toggleSetFor(unselected, elev, outlinedDisabled),
    // NOTE: a selected outlined toggle fills on-surface when disabled (hub row),
    // so only the unselected set drops the container.
    selected: toggleSetFor(selected, elev),
    toggle: { on: BUTTON_VARIANTS[variant].hasToggle },
  }
}
