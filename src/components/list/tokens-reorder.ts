/**
 * AndroidX `ReorderListTokens` — the expressive/segmented dragged item set (no hub list page).
 * The dragged elevation row stays on `listItem.dragged.container.elevation`
 * (`ListTokens.ItemDraggedContainerElevation`, level4).
 *
 * References:
 * - .agents/skills/material-implementation/source/androidx-material3/ListItemDefaults.kt
 * - .agents/skills/material-implementation/source/androidx-material3/tokens/ReorderListTokens.kt
 */

import type { ComponentDefaults } from '../../foundation/token/component-tokens'
import type { ListTokenContract } from './tokens-contract'

import { colorRef } from '../../foundation/token/component-refs'

/** The reorder set's definitions, checked against the public contract. */
export const LIST_REORDER_TOKENS: Pick<ComponentDefaults<ListTokenContract>, 'reorder'> = {
  reorder: {
    item: {
      container: {
        color: colorRef('tertiaryContainer'),
      },
      dropZone: {
        color: colorRef('surfaceContainerLow'),
      },
      labelText: {
        color: colorRef('onTertiaryContainer'),
      },
      leadingIcon: {
        color: colorRef('onTertiaryContainer'),
      },
      overline: {
        color: colorRef('onTertiaryContainer'),
      },
      shape: 'large',
      supportingText: {
        color: colorRef('onTertiaryContainer'),
      },
      trailingIcon: {
        color: colorRef('onTertiaryContainer'),
      },
      trailingSupportingText: {
        color: colorRef('onTertiaryContainer'),
      },
    },
  },
}
