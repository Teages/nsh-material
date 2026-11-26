/**
 * The navigation drawer's default token VALUES: the container sets, the 360dp/100% geometry, the
 * 56dp active-indicator pill, the active/inactive interaction rows, the label/headline typography,
 * the focus ring and the scrim — `md.comp.navigationDrawer.*`.
 *
 * References:
 * - .agents/skills/material-design/references/components/navigation-drawer/
 *   {specs,guidelines,accessibility}.md
 * - .agents/skills/material-implementation/source/androidx-material3/NavigationDrawer.kt
 * - .agents/skills/material-implementation/source/androidx-material3/tokens/
 *   NavigationDrawerTokens.kt
 */

import type { TextStyle } from 'nsh'
import type { ComponentDefaults } from '../../foundation/token/component-tokens'
import type { TypeRole } from '../../foundation/token/keys'
import type { BaseTheme } from '../../foundation/token/material-theme'
import type { NavigationDrawerTokenContract } from './tokens-contract'

import { colorRef, columnsAt, typescaleColumns } from '../../foundation/token/component-refs'

const STATE_KEY = { hover: 'hover', focus: 'focus', pressed: 'pressed' } as const

function stateOpacity(state: keyof typeof STATE_KEY) {
  return {
    stateLayer: {
      opacity: (md: BaseTheme) => md.sys.state[STATE_KEY[state]].stateLayerOpacity,
    },
  }
}

const LABEL_COLUMNS = columnsAt('labelText')
const HEADLINE_COLUMNS = columnsAt('headline')

/** `md.comp.navigation-drawer.label-text.font = label-large`. */
const LABEL_ROLE: TypeRole = 'labelLarge'
/** `md.comp.navigation-drawer.headline.font = title-small`. */
const HEADLINE_ROLE: TypeRole = 'titleSmall'

/**
 * `label-large.weight.prominent` (700): the emphasis lives in the sys EMPHASIZED set,
 * while `md.sys.typescale` publishes the baseline columns only (500).
 */
const ACTIVE_LABEL_WEIGHT = 700 as NonNullable<TextStyle['fontWeight']>

/** `md.comp.navigationDrawer.*` — the drawer's token definitions, checked against the contract. */
export const NAVIGATION_DRAWER_TOKENS: ComponentDefaults<NavigationDrawerTokenContract> = {
  // The measurements table: 360dp wide, 100% high, "0,16,16,0dp" END radii.
  container: {
    width: 360,
    height: '100%',
    shape: 'large',
  },
  standard: {
    container: {
      color: colorRef('surface'),
      elevation: md => md.sys.elevation.level0,
    },
  },
  modal: {
    container: {
      color: colorRef('surfaceContainerLow'),
      // The hub row; androidx's modal drawer is level0.
      elevation: md => md.sys.elevation.level1,
    },
  },
  icon: { size: 24 },
  activeIndicator: {
    color: colorRef('secondaryContainer'),
    // The item row's minHeight (androidx ActiveIndicatorHeight).
    height: 56,
    // 336 = 360 − 2×12: the renderer DERIVES the item inset from this row and the width.
    width: 336,
    shape: 'full',
  },
  labelText: typescaleColumns(LABEL_ROLE, LABEL_COLUMNS),
  active: {
    labelText: {
      color: colorRef('onSecondaryContainer'),
      weight: ACTIVE_LABEL_WEIGHT,
    },
    icon: {
      color: colorRef('onSecondaryContainer'),
    },
    // Both states layer on-secondary-container; the active content never darkens.
    hover: {
      stateLayer: {
        color: colorRef('onSecondaryContainer'),
      },
      icon: {
        color: colorRef('onSecondaryContainer'),
      },
      labelText: {
        color: colorRef('onSecondaryContainer'),
      },
    },
    focus: {
      stateLayer: {
        color: colorRef('onSecondaryContainer'),
      },
      icon: {
        color: colorRef('onSecondaryContainer'),
      },
      labelText: {
        color: colorRef('onSecondaryContainer'),
      },
    },
    pressed: {
      stateLayer: {
        color: colorRef('onSecondaryContainer'),
      },
      icon: {
        color: colorRef('onSecondaryContainer'),
      },
      labelText: {
        color: colorRef('onSecondaryContainer'),
      },
    },
  },
  inactive: {
    labelText: {
      color: colorRef('onSurfaceVariant'),
    },
    icon: {
      color: colorRef('onSurfaceVariant'),
    },
    // The drawer's own rows darken both the layer and the content to on-surface.
    hover: {
      stateLayer: {
        color: colorRef('onSurface'),
      },
      icon: {
        color: colorRef('onSurface'),
      },
      labelText: {
        color: colorRef('onSurface'),
      },
    },
    focus: {
      stateLayer: {
        color: colorRef('onSurface'),
      },
      icon: {
        color: colorRef('onSurface'),
      },
      labelText: {
        color: colorRef('onSurface'),
      },
    },
    // …but the hub's pressed layer is on-secondary-container; its content stays on-surface.
    pressed: {
      stateLayer: {
        color: colorRef('onSecondaryContainer'),
      },
      icon: {
        color: colorRef('onSurface'),
      },
      labelText: {
        color: colorRef('onSurface'),
      },
    },
  },
  // The set-root opacities, printed once and read by BOTH selection states.
  hover: stateOpacity('hover'),
  focus: {
    ...stateOpacity('focus'),
    indicator: {
      color: colorRef('secondary'),
      thickness: md => md.sys.state.focusIndicator.thickness,
      // The navigation drawer rows name `focus-indicator.inner-offset`.
      offset: md => md.sys.state.focusIndicator.innerOffset,
    },
  },
  pressed: stateOpacity('pressed'),
  headline: {
    color: colorRef('onSurfaceVariant'),
    ...typescaleColumns(HEADLINE_ROLE, HEADLINE_COLUMNS),
  },
  // NOTE: the hub's scrim rows are deprecated; androidx ScrimTokens.ContainerOpacity.
  scrim: {
    color: colorRef('scrim'),
    opacity: 0.32,
  },
}
