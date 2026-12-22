/**
 * ListItem's shape selection: the positional rest corners of expressive/segmented rows (M3E
 * 16dp outer / 4dp inner, 16dp all around when selected) and the per-state corner pick.
 *
 * References:
 * - .agents/skills/material-design/references/components/lists/specs.md (Shape morphing)
 * - .agents/skills/material-implementation/source/androidx-material3/ListItemDefaults.kt
 *   (`segmentedShapes`, `defaultListItemShapes`)
 * - .agents/skills/material-implementation/source/androidx-material3/tokens/
 *   {ListTokens,ReorderListTokens}.kt
 */

import type { ComponentTokenTree } from '../../foundation/token/component-tokens'
import type { BaseTheme } from '../../foundation/token/material-theme'
import type { ListTokenContract } from './tokens'

import { cornerRadiusFrom } from '../../foundation/token/read'

/** A row's place among its list's rows. */
export type ListItemPosition = 'first' | 'middle' | 'last' | 'single'

/** Per-corner radii of one row, in the engine's camelCase style keys. */
export interface ListItemCornerRadii {
  borderTopLeftRadius: number
  borderTopRightRadius: number
  borderBottomRightRadius: number
  borderBottomLeftRadius: number
}

/** What the row's shape selection reads. */
export interface ListItemShapeState {
  /** Position among the list's rows; absent for a standalone row (uniform rest corner). */
  position?: ListItemPosition
  selected?: boolean
  disabled?: boolean
  dragged?: boolean
  interaction?: 'rest' | 'hover' | 'focus' | 'pressed'
  /** The baseline visual set: square rows, corner.large only while selected. */
  baseline?: boolean
}

/**
 * The position of row `index` among `count` rows (androidx `segmentedShapes`): one row is
 * `single` (all outer corners), the ends are `first`/`last` and the rows between them `middle`.
 */
export function listItemPosition(index: number, count: number): ListItemPosition {
  if (count <= 1)
    return 'single'
  if (index <= 0)
    return 'first'
  if (index >= count - 1)
    return 'last'
  return 'middle'
}

function uniform(radius: number): ListItemCornerRadii {
  return {
    borderTopLeftRadius: radius,
    borderTopRightRadius: radius,
    borderBottomRightRadius: radius,
    borderBottomLeftRadius: radius,
  }
}

/**
 * The four corner radii of one row from its position and state. The positional override applies
 * to the expressive REST shape only (androidx `segmentedShapes` copies `defaultShapes.shape`):
 * selected, pressed, focused, hovered and dragged rows keep their uniform state corners.
 */
export function listItemCornerRadii(
  state: ListItemShapeState,
  tokens: ComponentTokenTree<ListTokenContract>,
  md: BaseTheme,
): ListItemCornerRadii {
  const item = tokens.listItem
  const radius = (corner: Parameters<typeof cornerRadiusFrom>[1]) =>
    cornerRadiusFrom(md, corner, 0)

  if (state.baseline) {
    const corner = state.selected
      ? item.selected.container.shape()
      : item.container.shape()
    return uniform(radius(corner))
  }

  const interaction = state.interaction ?? 'rest'
  // androidx ListItemShapes.shapeForInteraction: pressed > dragged > selected > focused >
  // hovered > rest.
  if (interaction === 'pressed') {
    const corner = state.selected
      ? item.selected.pressed.container.expressive.shape()
      : item.pressed.container.expressive.shape()
    return uniform(radius(corner))
  }
  if (state.dragged)
    return uniform(radius(tokens.reorder.item.shape()))
  if (state.selected) {
    if (interaction === 'focus')
      return uniform(radius(item.selected.focused.container.expressive.shape()))
    if (interaction === 'hover')
      return uniform(radius(item.selected.hovered.container.expressive.shape()))
    const corner = state.disabled
      ? item.selected.disabled.container.expressive.shape()
      : item.selected.container.expressive.shape()
    return uniform(radius(corner))
  }
  if (interaction === 'focus')
    return uniform(radius(item.focused.container.expressive.shape()))
  if (interaction === 'hover')
    return uniform(radius(item.hovered.container.expressive.shape()))

  // Rest: the expressive/segmented positional geometry (ListTokens.ContainerShape outer corners,
  // ItemContainerExpressiveShape inner ones).
  const inner = radius(state.disabled
    ? item.disabled.container.expressive.shape()
    : item.container.expressive.shape())
  const outer = radius(tokens.container.shape())
  switch (state.position) {
    case 'single':
      return uniform(outer)
    case 'first':
      return {
        borderTopLeftRadius: outer,
        borderTopRightRadius: outer,
        borderBottomRightRadius: inner,
        borderBottomLeftRadius: inner,
      }
    case 'last':
      return {
        borderTopLeftRadius: inner,
        borderTopRightRadius: inner,
        borderBottomRightRadius: outer,
        borderBottomLeftRadius: outer,
      }
    default:
      // `middle` and standalone rows keep the inner corner on all four corners.
      return uniform(inner)
  }
}
