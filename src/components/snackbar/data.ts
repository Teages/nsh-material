/**
 * Snackbar's pure resolvers over its component tokens: the per-interaction colour set the pill,
 * its action and its close affordance paint.
 *
 * References:
 * - .agents/skills/material-design/references/components/snackbar/
 *   {specs,guidelines,accessibility}.md
 * - .agents/skills/material-implementation/source/androidx-material3/{Snackbar.kt,SnackbarHost.kt}
 * - .agents/skills/material-implementation/source/androidx-material3/tokens/SnackbarTokens.kt
 */

import type { PressedLayer } from '../../foundation/ripple'
import type { AnimatedColor, ComponentTokenTree, StaticColor } from '../../foundation/token/component-tokens'
import type { SnackbarTokenContract } from './tokens'
import { platform } from 'nsh'
import { stateLayerBackground } from '../../foundation/style'

export const IS_ANDROID = platform.os === 'android'

export interface SnackbarColors {
  /** STATIC: the hover/focus composites blend the state layers into it. */
  container: StaticColor
  message: AnimatedColor
  /** The action label for the live interaction (all rows are inverse-primary today). */
  action: AnimatedColor
  /** The press feedback's one layer: the action's pressed row. */
  actionPressed: PressedLayer
  /** Pre-blended hover/focus layers over the container. */
  actionHover: string
  actionFocus: string
  icon: StaticColor
  /** The press feedback's one layer: the icon action's pressed row. */
  iconPressed: PressedLayer
  iconHover: string
  iconFocus: string
}

/** The live interaction whose action/icon content rows paint (all equal rest today). */
export type SnackbarInteraction = 'rest' | 'hover' | 'focus' | 'pressed'

/**
 * The per-state color resolution, read from the caller's bound token tree (call
 * inside JSX or a `computed`). `interaction` selects the content row (default rest).
 */
export function snackbarColors(
  tokens: ComponentTokenTree<SnackbarTokenContract>,
  interaction: SnackbarInteraction = 'rest',
): SnackbarColors {
  const container = tokens.container.color()
  const actionLayer = tokens.action.pressed.stateLayer.color()
  const iconLayer = tokens.icon.pressed.stateLayer.color()
  const actionRow = interaction === 'rest'
    ? null
    : tokens.action[interaction]
  const iconRow = interaction === 'rest'
    ? null
    : tokens.icon[interaction]
  return {
    container,
    message: tokens.supportingText.color(),
    action: actionRow
      ? actionRow.labelText.color()
      : tokens.action.labelText.color(),
    // The per-state opacity rows are token leaves referencing the sys
    // opacities, so a themed override reaches the composite.
    actionPressed: {
      color: actionLayer,
      opacity: tokens.action.pressed.stateLayer.opacity(),
    },
    actionHover: stateLayerBackground(
      container,
      tokens.action.hover.stateLayer.color(),
      tokens.action.hover.stateLayer.opacity(),
    ),
    actionFocus: stateLayerBackground(
      container,
      tokens.action.focus.stateLayer.color(),
      tokens.action.focus.stateLayer.opacity(),
    ),
    icon: iconRow
      ? iconRow.icon.color()
      : tokens.icon.color(),
    iconPressed: {
      color: iconLayer,
      opacity: tokens.icon.pressed.stateLayer.opacity(),
    },
    iconHover: stateLayerBackground(
      container,
      tokens.icon.hover.stateLayer.color(),
      tokens.icon.hover.stateLayer.opacity(),
    ),
    iconFocus: stateLayerBackground(
      container,
      tokens.icon.focus.stateLayer.color(),
      tokens.icon.focus.stateLayer.opacity(),
    ),
  }
}
