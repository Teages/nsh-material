/**
 * `md.comp.list.*`: the hub's two sets plus the AndroidX reorder set under one tree (namespace
 * `comp.list.*`, registration key `list`) — "List - Common" (the list-item rows, the container
 * shape and the segmented gap), "List - Expand" (the folder-like expand interaction) and
 * `ReorderListTokens` (the expressive dragged row's fill, content and shape).
 *
 * References:
 * - .agents/skills/material-design/references/components/lists/specs.md
 * - .agents/skills/material-implementation/source/androidx-material3/{ListItem,ListItemDefaults}.kt
 * - .agents/skills/material-implementation/source/androidx-material3/tokens/
 *   {ListTokens,ReorderListTokens}.kt
 *
 * NOTE: the family owns no reorder gesture; `ListItem.dragged` is a caller-driven visual state.
 * Baseline rows read the hub's dragged rows (specs.md "Color › Dragged (baseline only)");
 * expressive/segmented rows read the merged `reorder` set. No supporting/overline/trailing
 * dragged rows exist in the hub set.
 *
 * Not published: the media/avatar sub-components (they compose through the caller's leading
 * slot), the ambiguous `unselected.trailing-icon` row and the segmented container row.
 */

import type { ComponentDefaults } from '../../foundation/token/component-tokens'
import type { ListTokenContract } from './tokens-contract'

import { LIST_COMMON_TOKENS } from './tokens-common'
import { LIST_EXPAND_TOKENS } from './tokens-expand'
import { LIST_REORDER_TOKENS } from './tokens-reorder'

export * from './tokens-contract'

/** The hub's registration key / override address (`md.comp.list.*`). */
export const LIST_TOKEN_NAME = 'list'

/** `md.comp.list.*` — the List's token definitions, CHECKED against the public contract above. */
export const LIST_TOKENS: ComponentDefaults<ListTokenContract> = {
  ...LIST_COMMON_TOKENS,
  ...LIST_EXPAND_TOKENS,
  ...LIST_REORDER_TOKENS,
}
