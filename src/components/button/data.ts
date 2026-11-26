/**
 * The button family's pure resolvers over its size tokens: `Button`'s resting and pressed container
 * corners, and `IconButton`'s size row, container width and resting corner.
 *
 * References:
 * - .agents/skills/material-design/references/components/buttons/specs.md
 * - .agents/skills/material-design/references/components/icon-buttons/specs.md
 * - .agents/skills/material-implementation/source/androidx-material3/IconButton.kt
 * - .agents/skills/material-implementation/source/androidx-material3/tokens/
 *   {Filled,FilledTonal,Elevated,Outlined,Text}ButtonTokens.kt
 */

import type { ComponentTokenTree } from '../../foundation/token/component-tokens'
import type { IconButtonSizeContract, IconButtonSizeToken, IconButtonTokenContract } from './icon-button-tokens'
import type { ButtonSizeTokenContract } from './tokens'
import type { ButtonShape, IconButtonWidth } from './types'

export function restCorner(
  sz: ComponentTokenTree<ButtonSizeTokenContract>,
  shape: ButtonShape,
  selected: boolean,
): number {
  if (shape === 'square') {
    return selected
      ? sz.selected.container.shape.square()
      : sz.container.shape.square()
  }
  return selected
    ? sz.selected.container.shape.round()
    : sz.container.shape.round()
}

export function pressedCorner(sz: ComponentTokenTree<ButtonSizeTokenContract>): number {
  return sz.pressed.container.shape()
}

/**
 * One icon-button size row and the container width it draws: `icon.size` plus the width
 * configuration's leading/trailing spaces.
 */
export function iconButtonSize(
  row: IconButtonSizeToken,
  width: IconButtonWidth | undefined,
  tokens: ComponentTokenTree<IconButtonTokenContract>,
): { row: ComponentTokenTree<IconButtonSizeContract>, width: number } {
  const s = tokens[row]
  const spaces
    = (width ?? 'default') === 'narrow'
      ? s.narrow
      : (width ?? 'default') === 'wide'
          ? s.wide
          : s.default
  return { row: s, width: s.icon.size() + spaces.leadingSpace() + spaces.trailingSpace() }
}

/** The icon button's resting corner: the toggle's row when `selected` is passed, else the row's. */
export function iconButtonRestCorner(
  row: ComponentTokenTree<IconButtonSizeContract>,
  selected: boolean | undefined,
): number {
  return selected
    ? row.selected.container.shape.round()
    : row.container.shape.round()
}
