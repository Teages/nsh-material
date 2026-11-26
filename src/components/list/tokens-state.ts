/**
 * The list token tree's interaction row builders: each state's on-surface color plus its own sys
 * state-layer rate, and the disabled/dragged composites they share.
 *
 * References:
 * - .agents/skills/material-design/references/components/lists/specs.md
 * - .agents/skills/material-implementation/source/androidx-material3/{ListItem,ListItemDefaults}.kt
 * - .agents/skills/material-implementation/source/androidx-material3/tokens/ListTokens.kt
 */

import type { ComponentDefaults } from '../../foundation/token/component-tokens'
import type { RoleName } from '../../foundation/token/keys'
import type { BaseTheme } from '../../foundation/token/material-theme'
import type {
  ListInteractionTokenContract,
  ListSelectedInteractionTokenContract,
} from './tokens-contract'

import { colorRef } from '../../foundation/token/component-refs'

/** The hub's state-row name for a sys interaction row (`hover` → `hover`). */
const STATE_KEY = { hover: 'hover', focus: 'focus', pressed: 'pressed' } as const

/** One interaction row: the on-surface sys color ref plus its own sys rate. */
function stateLayer(state: keyof typeof STATE_KEY) {
  return {
    color: colorRef('onSurface'),
    opacity: (md: BaseTheme) => md.sys.state[STATE_KEY[state]].stateLayerOpacity,
  }
}

/** The disabled state layer: on-surface @ the hub's 0.1 (no sys rate row is published). */
export function disabledStateLayer() {
  return {
    color: colorRef('onSurface'),
    opacity: 0.1,
  }
}

/** The dragged state layer: on-surface at the sys `dragged` rate (0.16). */
export function draggedStateLayer() {
  return {
    color: colorRef('onSurface'),
    opacity: (md: BaseTheme) => md.sys.state.dragged.stateLayerOpacity,
  }
}

/** One disabled content channel: on-surface at the hub's 0.38. */
export function disabledContent() {
  return {
    color: colorRef('onSurface'),
    opacity: 0.38,
  }
}

/** One unselected interaction row (the hub spells icon rows `leading-icon.icon.color`). */
export function interaction(
  kind: 'hover' | 'focus' | 'pressed',
  labelRole: RoleName,
  iconRole: RoleName,
): ComponentDefaults<ListInteractionTokenContract> {
  return {
    stateLayer: stateLayer(kind),
    labelText: {
      color: colorRef(labelRole),
    },
    leadingIcon: {
      icon: {
        color: colorRef(iconRole),
      },
    },
    trailingIcon: {
      icon: {
        color: colorRef(iconRole),
      },
    },
  }
}

/** One selected interaction row (the hub drops the `.icon` segment). */
export function selectedInteraction(
  kind: 'hover' | 'focus' | 'pressed',
  labelRole: RoleName,
  iconRole: RoleName,
): ComponentDefaults<ListSelectedInteractionTokenContract> {
  return {
    stateLayer: stateLayer(kind),
    labelText: {
      color: colorRef(labelRole),
    },
    leadingIcon: {
      color: colorRef(iconRole),
    },
    trailingIcon: {
      color: colorRef(iconRole),
    },
  }
}
