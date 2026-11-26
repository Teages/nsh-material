/**
 * The hub's "List - Expand" set: the expand container's shape and the collapsed/expanded chip
 * rows of the folder-like group.
 *
 * References:
 * - .agents/skills/material-design/references/components/lists/specs.md
 * - .agents/skills/material-implementation/source/androidx-material3/{ListItem,ListItemDefaults}.kt
 * - .agents/skills/material-implementation/source/androidx-material3/tokens/ListTokens.kt
 */

import type { ComponentDefaults } from '../../foundation/token/component-tokens'
import type { ListTokenContract } from './tokens-contract'

import { colorRef } from '../../foundation/token/component-refs'

/** The expand set's definitions, checked against the public contract. */
export const LIST_EXPAND_TOKENS: Pick<ComponentDefaults<ListTokenContract>, 'expand'> = {
  expand: {
    container: { shape: 'large' },
    trailingIcon: { shape: 'full' },
    collapsed: {
      listItem: {
        trailingIcon: {
          container: {
            color: colorRef('surface'),
          },
          icon: {
            color: colorRef('onSurface'),
          },
        },
      },
    },
    expanded: {
      listItem: {
        container: {
          color: colorRef('surface'),
        },
        trailingIcon: {
          container: {
            color: colorRef('surfaceContainer'),
          },
          icon: {
            color: colorRef('onSurface'),
          },
        },
      },
    },
  },
}
