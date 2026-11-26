/**
 * `buttonColors`: the colours a `Button` paints for a variant and toggle/disabled state, read from
 * the component token tree, plus the container background its state layers composite into.
 *
 * References:
 * - .agents/skills/material-design/references/components/buttons/specs.md
 * - .agents/skills/material-implementation/source/androidx-material3/ToggleButton.kt
 * - .agents/skills/material-implementation/source/androidx-material3/tokens/
 *   {Filled,FilledTonal,Elevated,Outlined,Text}ButtonTokens.kt
 */

import type { AnimatedColor, ComponentTokenTree } from '../../foundation/token/component-tokens'
import type { ElevationRow } from '../../foundation/token/material-theme'
import type {
  ButtonDisabledContract,
  ButtonStateSetContract,
  ButtonToggleStateContract,
  ButtonTokenContract,
} from './tokens'
import type { ButtonVariant } from './types'
import { stateLayerBackground, withAlpha } from '../../foundation/style'

/** Which interaction row's content colours paint (`rest` reads the selection's resting row). */
export type ButtonInteraction = 'rest' | 'hovered' | 'focused' | 'pressed'

export interface ButtonStateLayer {
  color: string
  opacity: number
}

/** The resolved colours; `container` / `outline` `null` = transparent / no border. */
export interface ButtonColors {
  container: string | null
  labelText: string
  icon: string
  outline: AnimatedColor | null
  elevation: ElevationRow
  hovered: ButtonStateLayer
  focused: ButtonStateLayer
  pressed: ButtonStateLayer
}

/**
 * The colours of a `Button` for a variant and toggle/disabled state, read from
 * the component token tree — the same resolver the component runs and the same
 * paths a theme's `useTheme().comp.button.*` reads. Pure data: call it inside
 * JSX/computed when it must be reactive.
 */
export function buttonColors(
  variant: ButtonVariant,
  state: {
    selected?: boolean
    disabled?: boolean
    /** The live interaction whose label/icon rows paint (default `rest`). */
    interaction?: ButtonInteraction
  },
  tokens: ComponentTokenTree<ButtonTokenContract>,
): ButtonColors {
  const v = tokens[variant]
  const engaged = state.selected !== undefined && v.toggle.on()
  const toggleSet: ComponentTokenTree<ButtonToggleStateContract> | null = engaged
    ? state.selected === true
      ? v.selected
      : v.unselected
    : null
  const set: ComponentTokenTree<ButtonStateSetContract> = toggleSet ?? v
  const disabled: ComponentTokenTree<ButtonDisabledContract>
    = toggleSet === null
      ? v.disabled
      : toggleSet.disabled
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
  const labelText = off
    ? withAlpha(disabled.labelText.color(), disabled.labelText.opacity())
    : contentRow
      ? contentRow.labelText.color()
      : set.labelText.color()
  const icon = off
    ? withAlpha(disabled.icon.color(), disabled.icon.opacity())
    : contentRow
      ? contentRow.icon.color()
      : set.icon.color()
  const outline = off
    ? disabled.outline.color()
    : set.outline.color()
  const layer = (row: typeof set.hovered): ButtonStateLayer => ({
    color: row.stateLayer.color(),
    opacity: row.stateLayer.opacity(),
  })
  return {
    container,
    labelText,
    icon,
    outline,
    elevation: off
      ? disabled.container.elevation()
      : set.container.elevation(),
    hovered: layer(set.hovered),
    focused: layer(set.focused),
    pressed: layer(set.pressed),
  }
}

/**
 * The resting container background: the hover/focus state layer composited over the container
 * while the pointer is on the button.
 *
 * NOTE: on the web a transparent container paints no `focusStyle` fill, so the
 * resting background composites the hover/focus layer itself.
 */
export function buttonContainerBackground(
  colors: ButtonColors,
  state: { disabled?: boolean, loading?: boolean, pressed: boolean, focused: boolean, hovered: boolean },
): string | undefined {
  if (!state.disabled && !state.loading && !state.pressed) {
    if (state.focused)
      return stateLayerBackground(colors.container, colors.focused.color, colors.focused.opacity)
    if (state.hovered)
      return stateLayerBackground(colors.container, colors.hovered.color, colors.hovered.opacity)
  }
  return colors.container ?? undefined
}
