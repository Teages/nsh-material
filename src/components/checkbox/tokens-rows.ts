/**
 * The Checkbox token table's row builders: one row of role references, one interaction row over it,
 * and the error set's own state layers.
 *
 * References:
 * - .agents/skills/material-design/references/components/checkbox/specs.md
 * - .agents/skills/material-implementation/source/androidx-material3/Checkbox.kt
 * - .agents/skills/material-implementation/source/androidx-material3/tokens/CheckboxTokens.kt
 */

import type {
  ComponentDefaults,
} from '../../foundation/token/component-tokens'
import type {
  CheckboxRowTokenContract,
  CheckboxStateTokenContract,
} from './tokens-contracts'
import { colorRef as sharedColorRef } from '../../foundation/token/component-refs'

export function colorRef(role:
  | 'onSurface'
  | 'onSurfaceVariant'
  | 'primary'
  | 'onPrimary'
  | 'secondary'
  | 'error'
  | 'onError'
  | 'surface') {
  return sharedColorRef(role)
}

export const STATE_KEY = { hover: 'hover', focus: 'focus', pressed: 'pressed' } as const

export function row(roles: {
  container: 'onSurface' | 'primary' | 'error' | null
  outline: 'onSurface' | 'onSurfaceVariant' | 'error' | null
  outlineWidth: number
  icon: 'onSurface' | 'onPrimary' | 'onError'
}): ComponentDefaults<CheckboxRowTokenContract> {
  return {
    container: {
      color: roles.container === null
        ? null
        : colorRef(roles.container),
    },
    outline: {
      color: roles.outline === null
        ? null
        : colorRef(roles.outline),
      width: roles.outlineWidth,
    },
    icon: {
      color: colorRef(roles.icon),
    },
  }
}

export function interaction(
  roles: Parameters<typeof row>[0],
  state: keyof typeof STATE_KEY,
  layer: 'onSurface' | 'primary' | 'error',
): ComponentDefaults<CheckboxStateTokenContract> {
  return {
    ...row(roles),
    stateLayer: {
      color: colorRef(layer),
      opacity: md => md.sys.state[STATE_KEY[state]].stateLayerOpacity,
    },
  }
}

export function errorLayer(state: keyof typeof STATE_KEY) {
  return {
    stateLayer: {
      color: colorRef('error'),
      opacity: (md: import('../../foundation/token/material-theme').BaseTheme) =>
        md.sys.state[STATE_KEY[state]].stateLayerOpacity,
    },
  }
}
