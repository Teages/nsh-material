/**
 * Dialog's resolver over its action token rows: the `action.*` projection the hosted text Button
 * paints, for the card's action row and the full-screen header's action alike.
 *
 * References:
 * - .agents/skills/material-design/references/components/dialogs/specs.md
 * - .agents/skills/material-implementation/source/androidx-material3/tokens/DialogTokens.kt
 */

import type { ComponentTokenTree } from '../../foundation/token/component-tokens'
import type { TextActionTheme } from '../button'
import type { DialogTokenContract } from './tokens'

/** The action row's node tree, as either dialog set resolves it (`action` / `header.action`). */
export type DialogActionTokens = ComponentTokenTree<DialogTokenContract>['action']

/** One action group's rows: the label typography/colour plus the three interaction states. */
export function dialogActionTheme(action: DialogActionTokens): TextActionTheme {
  return {
    label: {
      color: action.labelText.color(),
      type: action.labelText.type(),
    },
    hover: {
      labelText: {
        color: action.hover.labelText.color(),
      },
      stateLayer: {
        color: action.hover.stateLayer.color(),
        opacity: action.hover.stateLayer.opacity(),
      },
    },
    focus: {
      labelText: {
        color: action.focus.labelText.color(),
      },
      stateLayer: {
        color: action.focus.stateLayer.color(),
        opacity: action.focus.stateLayer.opacity(),
      },
    },
    pressed: {
      labelText: {
        color: action.pressed.labelText.color(),
      },
      stateLayer: {
        color: action.pressed.stateLayer.color(),
        opacity: action.pressed.stateLayer.opacity(),
      },
    },
  }
}
