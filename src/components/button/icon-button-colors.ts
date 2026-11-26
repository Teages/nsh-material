/**
 * `iconButtonColors`: the colours an `IconButton` paints for a variant and toggle/disabled state,
 * read from the component token tree.
 *
 * References:
 * - .agents/skills/material-design/references/components/icon-buttons/specs.md
 * - .agents/skills/material-implementation/source/androidx-material3/IconButton.kt
 * - .agents/skills/material-implementation/source/androidx-material3/tokens/
 *   {Standard,Filled,FilledTonal,Outlined}IconButtonTokens.kt
 */

import type { AnimatedColor, ComponentTokenTree } from '../../foundation/token/component-tokens'
import type { IconButtonInteractionContract, IconButtonTokenContract } from './icon-button-tokens'
import type { IconButtonVariant } from './types'
import { withAlpha } from '../../foundation/style'

/** Which interaction row's content colour paints (`rest` reads the selection's resting row). */
export type IconButtonInteraction = 'rest' | 'hovered' | 'focused' | 'pressed'

export interface IconButtonStateLayerValues {
  color: string
  opacity: number
}

/** The resolved colours; `container` / `outline` `null` = transparent / no border. */
export interface IconButtonColors {
  container: string | null
  content: string
  outline: AnimatedColor | null
  hovered: IconButtonStateLayerValues
  focused: IconButtonStateLayerValues
  pressed: IconButtonStateLayerValues
}

/**
 * The colours of an `IconButton` for a variant and toggle/disabled state, read
 * from the component token tree — the same resolver the component runs. `tokens`
 * is required because a context lookup happens once, in the body. Pure data:
 * call it inside JSX/computed when it must be reactive.
 */
export function iconButtonColors(
  variant: IconButtonVariant,
  state: {
    selected?: boolean
    disabled?: boolean
    /** The live interaction whose `icon.color` row paints (default `rest`). */
    interaction?: IconButtonInteraction
  },
  tokens: ComponentTokenTree<IconButtonTokenContract>,
): IconButtonColors {
  const v = tokens[variant]
  const toggle
    = state.selected === undefined
      ? null
      : state.selected ? v.selected : v.unselected
  const set = toggle ?? v
  const disabled = toggle?.disabled ?? v.disabled
  const off = state.disabled === true
  const interaction = state.interaction ?? 'rest'
  const contentRow = off || interaction === 'rest'
    ? null
    : set[interaction]
  const containerColor = off
    ? disabled.container.color()
    : set.container.color()
  const container
    = containerColor === null
      ? null
      : off
        ? withAlpha(containerColor, disabled.container.opacity())
        : containerColor
  const content = off
    ? withAlpha(disabled.icon.color(), disabled.icon.opacity())
    : contentRow
      ? contentRow.icon.color()
      : set.icon.color()
  const layer = (
    row: ComponentTokenTree<IconButtonInteractionContract>,
  ): IconButtonStateLayerValues => ({
    color: row.stateLayer.color(),
    opacity: row.stateLayer.opacity(),
  })
  return {
    container,
    content,
    outline: off
      ? disabled.outline.color()
      : set.outline.color(),
    hovered: layer(set.hovered),
    focused: layer(set.focused),
    pressed: layer(set.pressed),
  }
}
