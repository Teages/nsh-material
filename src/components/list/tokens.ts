/**
 * `md.comp.list.*`: the hub's two sets under one tree (namespace `comp.list.*`, registration
 * key `list`) — "List - Common" (the list-item rows, the container shape and the segmented
 * gap) and "List - Expand" (the folder-like expand interaction).
 *
 * References:
 * - .agents/skills/material-design/references/components/lists/specs.md
 * - .agents/skills/material-implementation/source/androidx-material3/{ListItem,ListItemDefaults}.kt
 * - .agents/skills/material-implementation/source/androidx-material3/tokens/ListTokens.kt
 *
 * NOTE: the dragged rows are published baseline-only (specs.md "Color › Dragged (baseline
 * only)"); the family owns no reorder gesture, so `ListItem.dragged` paints them and the
 * expressive set ignores the prop. No supporting/overline/trailing dragged rows exist.
 *
 * Not published: the media/avatar sub-components (they compose through the caller's leading
 * slot), the ambiguous `unselected.trailing-icon` row and the segmented container row.
 */

import type { ComponentDefaults } from '../../foundation/token/component-tokens'
import type { ListTokenContract } from './tokens-contract'

import { LIST_COMMON_TOKENS } from './tokens-common'
import { LIST_EXPAND_TOKENS } from './tokens-expand'

export * from './tokens-contract'

/** The hub's registration key / override address (`md.comp.list.*`). */
export const LIST_TOKEN_NAME = 'list'

/** `md.comp.list.*` — the List's token definitions, CHECKED against the public contract above. */
export const LIST_TOKENS: ComponentDefaults<ListTokenContract> = {
  ...LIST_COMMON_TOKENS,
  ...LIST_EXPAND_TOKENS,
}
