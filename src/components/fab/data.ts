/**
 * The FAB family's resolvers over its size rows: one rendered form's geometry and label style,
 * and the extended row a controlled expand/collapse morphs.
 *
 * References:
 * - .agents/skills/material-design/references/components/floating-action-button/specs.md
 * - .agents/skills/material-design/references/components/extended-fab/specs.md
 * - .agents/skills/material-implementation/source/androidx-material3/FloatingActionButton.kt
 * - .agents/skills/material-implementation/source/androidx-material3/tokens/
 *   {Fab,ExtendedFab}*Tokens.kt
 */

import type { TextStyle } from 'nsh'
import type { ComponentTokenTree } from '../../foundation/token/component-tokens'
import type { CornerToken } from '../../foundation/token/keys'
import type { ExtendedFabTokenContract, FabSizeToken, FabSpecTokenContract } from './tokens-contracts'

/**
 * The resolved geometry + label style of one rendered form: a LABELED form uses
 * the `md.comp.extended-fab` size sets, an icon-only form `md.comp.fab`'s own.
 */
export interface FabMetrics {
  readonly height: number
  /** `null` = the labeled container hugs its content (no width row). */
  readonly width: number | null
  readonly iconSize: number
  readonly shape: CornerToken
  readonly leadingSpace: number | null
  readonly iconLabelSpace: number | null
  readonly trailingSpace: number | null
  /** The extended `label-text.type` aggregate; `null` for icon-only forms. */
  readonly type: TextStyle | null
}

export function fabMetrics(
  fab: ComponentTokenTree<FabSpecTokenContract>,
  extended: ComponentTokenTree<ExtendedFabTokenContract>,
  size: FabSizeToken,
  labeled: boolean,
): FabMetrics {
  if (labeled) {
    const row = size === 'large'
      ? extended.large
      : size === 'medium'
        ? extended.medium
        : extended.small
    return {
      height: row.container.height(),
      width: null,
      iconSize: row.icon.size(),
      shape: row.container.shape(),
      leadingSpace: row.leadingSpace(),
      iconLabelSpace: row.iconLabelSpace(),
      trailingSpace: row.trailingSpace(),
      type: row.labelText.type(),
    }
  }
  const row = size === 'small'
    ? fab.small
    : size === 'medium'
      ? fab.medium
      : size === 'large'
        ? fab.large
        : fab
  return {
    height: row.container.height(),
    width: row.container.width(),
    iconSize: row.icon.size(),
    shape: row.container.shape(),
    leadingSpace: null,
    iconLabelSpace: null,
    trailingSpace: null,
    type: null,
  }
}

/**
 * The extended size row a controlled expand/collapse morphs. AndroidX's
 * `*ExtendedFabMinimumWidth` is that row's container height, so the collapsed
 * form is a square of the same height.
 */
function extendedMorphRow(
  extended: ComponentTokenTree<ExtendedFabTokenContract>,
  size: FabSizeToken,
) {
  return size === 'large'
    ? extended.large
    : size === 'medium'
      ? extended.medium
      : extended.small
}

/**
 * Geometry of a controlled extended FAB: expanded hugs its content, collapsed is
 * the square of that row's height with the same padding.
 */
export function extendedMorphMetrics(
  extended: ComponentTokenTree<ExtendedFabTokenContract>,
  size: FabSizeToken,
  expanded: boolean,
): FabMetrics {
  const row = extendedMorphRow(extended, size)
  return {
    height: row.container.height(),
    width: expanded
      ? null
      : row.container.height(),
    iconSize: row.icon.size(),
    shape: row.container.shape(),
    leadingSpace: row.leadingSpace(),
    iconLabelSpace: row.iconLabelSpace(),
    trailingSpace: row.trailingSpace(),
    type: row.labelText.type(),
  }
}
