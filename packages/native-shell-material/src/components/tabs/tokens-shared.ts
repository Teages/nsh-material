/**
 * The token defaults both navigation-tab sets build from (the label-text columns, the state-layer
 * rows, the focus indicator and the container row).
 *
 * References:
 * - .agents/skills/material-design/references/components/tabs/specs.md
 * - .agents/skills/material-3/references/androidx-material3/{Tab,TabRow}.kt
 * - .agents/skills/material-3/references/androidx-material3/tokens/
 *   {Primary,Secondary}NavigationTabTokens.kt
 */

import type { ComponentDefaults } from '../../foundation/token/component-tokens'
import type { RoleName, TypeRole } from '../../foundation/token/keys'
import type { BaseTheme } from '../../foundation/token/material-theme'
import type {
  NavigationTabFocusIndicatorContract,
  NavigationTabIconStateContract,
  NavigationTabLabelStateContract,
  NavigationTabLabelTextContract,
  NavigationTabStateLayerContract,
  PrimaryNavigationTabTokenContract,
} from './tokens-contract'
import { colorRef, typescaleRowFrom } from '../../foundation/token/component-refs'

/** The label-text columns as token DEFAULTS, read from the sys typescale row. */
export function labelColumns(
  role: TypeRole,
): ComponentDefaults<Omit<NavigationTabLabelTextContract, 'type'>> {
  return {
    font: (md: BaseTheme) => typescaleRowFrom(md, role).font,
    size: (md: BaseTheme) => typescaleRowFrom(md, role).size,
    lineHeight: (md: BaseTheme) => typescaleRowFrom(md, role).lineHeight,
    tracking: (md: BaseTheme) => typescaleRowFrom(md, role).tracking,
    weight: (md: BaseTheme) => typescaleRowFrom(md, role).weight,
  }
}

/** The five columns of one label-text row (both hub sets use title-small). */
export const TITLE_SMALL: TypeRole = 'titleSmall'

/** One interaction row's state layer: the hub's color row plus the sys opacity row. */
export function stateLayer(
  kind: 'hover' | 'focus' | 'pressed',
  role: RoleName,
): ComponentDefaults<NavigationTabStateLayerContract> {
  return {
    stateLayer: {
      color: colorRef(role),
      opacity: md => md.sys.state[kind].stateLayerOpacity,
    },
  }
}

/** The hub's `focus.indicator.*` rows (color + the two sys null rows). */
export function focusIndicator(): ComponentDefaults<NavigationTabFocusIndicatorContract> {
  return {
    color: colorRef('secondary'),
    // The pinned snapshots publish no numeric values: the sys rows stay addressable null
    // defaults. The hub's tabs rows name `focus-indicator.inner-offset`; the vendored sys
    // tree models `focusIndicator.outerOffset` (the only published address).
    thickness: md => md.sys.state.focusIndicator.thickness,
    outline: {
      offset: md => md.sys.state.focusIndicator.outerOffset,
    },
  }
}

/**
 * Primary: one selection state's label rows (rest + the three interaction rows). The
 * active set repeats primary in every state; the inactive set darkens to on-surface.
 */
export function labelStates(
  rest: RoleName,
  interacted: RoleName,
): ComponentDefaults<NavigationTabLabelStateContract> {
  return {
    labelText: {
      color: colorRef(rest),
    },
    hover: {
      labelText: {
        color: colorRef(interacted),
      },
    },
    focus: {
      labelText: {
        color: colorRef(interacted),
      },
    },
    pressed: {
      labelText: {
        color: colorRef(interacted),
      },
    },
  }
}

/** Primary: one selection state's icon rows (same rows as the label set). */
export function iconStates(
  rest: RoleName,
  interacted: RoleName,
): ComponentDefaults<NavigationTabIconStateContract> {
  return {
    icon: {
      color: colorRef(rest),
    },
    hover: {
      icon: {
        color: colorRef(interacted),
      },
    },
    focus: {
      icon: {
        color: colorRef(interacted),
      },
    },
    pressed: {
      icon: {
        color: colorRef(interacted),
      },
    },
  }
}

/** The container row both sets share: surface / corner none / 48dp / level0. */
export function containerRow(): ComponentDefaults<PrimaryNavigationTabTokenContract['container']> {
  return {
    color: colorRef('surface'),
    shape: md => md.sys.shape.corner.none,
    height: 48,
    elevation: md => md.sys.elevation.level0,
  }
}
