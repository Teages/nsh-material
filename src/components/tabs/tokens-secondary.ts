/**
 * `md.comp.secondaryNavigationTab.*` — the SECONDARY tabs' token definitions (override address
 * `comp.secondaryNavigationTab.*`, see TABS_TOKEN_NAMES).
 *
 * References:
 * - .agents/skills/material-design/references/components/tabs/specs.md
 * - .agents/skills/material-implementation/source/androidx-material3/{Tab,TabRow}.kt
 * - .agents/skills/material-implementation/source/androidx-material3/tokens/
 *   {Primary,Secondary}NavigationTabTokens.kt
 */

import type {
  ComponentDefaults,
  TypeColumnNodes,
} from '../../foundation/token/component-tokens'
import type { SecondaryNavigationTabTokenContract } from './tokens-contract'
import { colorRef, componentNode } from '../../foundation/token/component-refs'
import { derive, textStyleFromColumns } from '../../foundation/token/component-tokens'
import { typeStyleFrom } from '../../foundation/token/read'
import {
  containerRow,
  focusIndicator,
  labelColumns,
  stateLayer,
  TITLE_SMALL,
} from './tokens-shared'

/** `md.comp.secondaryNavigationTab.*` — the SECONDARY tabs' token definitions. */
export const SECONDARY_NAVIGATION_TAB_TOKENS: ComponentDefaults<SecondaryNavigationTabTokenContract>
  = {
    container: containerRow(),
    // COMPONENT EXTENSION: the hub's measurements table's 64dp icon-and-label height; the
    // secondary set publishes no row for the composition.
    withIconAndLabelText: {
      container: { height: 64 },
    },
    labelText: {
      ...labelColumns(TITLE_SMALL),
      type: derive((md, comp) =>
        textStyleFromColumns(typeStyleFrom(md, TITLE_SMALL), componentNode<TypeColumnNodes>(comp, 'labelText'))),
    },
    // The secondary set has NO with-label-text prefix: the selection rows sit directly
    // under the namespace.
    active: {
      labelText: {
        color: colorRef('onSurface'),
      },
    },
    inactive: {
      labelText: {
        color: colorRef('onSurfaceVariant'),
      },
    },
    withIcon: {
      icon: { size: 24 },
      active: {
        icon: {
          color: colorRef('onSurface'),
        },
      },
      inactive: {
        icon: {
          color: colorRef('onSurfaceVariant'),
        },
      },
      // One interaction row set covers BOTH selection states.
      hover: {
        icon: {
          color: colorRef('onSurface'),
        },
      },
      focus: {
        icon: {
          color: colorRef('onSurface'),
        },
      },
      pressed: {
        icon: {
          color: colorRef('onSurface'),
        },
      },
    },
    // No active-indicator shape row exists in the secondary set.
    activeIndicator: {
      color: colorRef('primary'),
      height: 2,
    },
    hover: {
      labelText: {
        color: colorRef('onSurface'),
      },
      ...stateLayer('hover', 'onSurface'),
    },
    focus: {
      labelText: {
        color: colorRef('onSurface'),
      },
      ...stateLayer('focus', 'onSurface'),
      indicator: focusIndicator(),
    },
    pressed: {
      labelText: {
        color: colorRef('onSurface'),
      },
      ...stateLayer('pressed', 'onSurface'),
    },
  }
