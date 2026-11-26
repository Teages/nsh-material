/**
 * `md.comp.primaryNavigationTab.*` — the PRIMARY tabs' token definitions (override address
 * `comp.primaryNavigationTab.*`, see TABS_TOKEN_NAMES).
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
import type { PrimaryNavigationTabTokenContract } from './tokens-contract'
import { colorRef, componentNode } from '../../foundation/token/component-refs'
import { derive, textStyleFromColumns } from '../../foundation/token/component-tokens'
import { typeStyleFrom } from '../../foundation/token/read'
import {
  containerRow,
  focusIndicator,
  iconStates,
  labelColumns,
  labelStates,
  stateLayer,
  TITLE_SMALL,
} from './tokens-shared'

/** `md.comp.primaryNavigationTab.*` — the PRIMARY tabs' token definitions. */
export const PRIMARY_NAVIGATION_TAB_TOKENS: ComponentDefaults<PrimaryNavigationTabTokenContract>
  = {
    container: containerRow(),
    withIconAndLabelText: {
      container: { height: 64 },
    },
    withLabelText: {
      labelText: {
        ...labelColumns(TITLE_SMALL),
        type: derive((md, comp) =>
          textStyleFromColumns(typeStyleFrom(md, TITLE_SMALL), componentNode<TypeColumnNodes>(comp, 'withLabelText', 'labelText'))),
      },
      // The active rows keep primary in every interaction state; the inactive rows
      // darken to on-surface under hover/focus/pressed.
      active: labelStates('primary', 'primary'),
      inactive: labelStates('onSurfaceVariant', 'onSurface'),
    },
    withIcon: {
      icon: { size: 24 },
      active: iconStates('primary', 'primary'),
      inactive: iconStates('onSurfaceVariant', 'onSurface'),
    },
    activeIndicator: {
      color: colorRef('primary'),
      height: 3,
      // §Measurements "3, 3, 0, 0" — applied to the top corners only.
      shape: 3,
    },
    active: {
      hover: stateLayer('hover', 'primary'),
      focus: stateLayer('focus', 'primary'),
      pressed: stateLayer('pressed', 'primary'),
    },
    inactive: {
      hover: stateLayer('hover', 'onSurface'),
      focus: stateLayer('focus', 'onSurface'),
      // The hub's swapped pressed pair: inactive PRESSED is primary too.
      pressed: stateLayer('pressed', 'primary'),
    },
    focus: {
      indicator: focusIndicator(),
    },
  }
