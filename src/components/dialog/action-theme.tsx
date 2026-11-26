/**
 * The dialog action theme projection: the host's own `action.*` rows scoped onto the hosted text
 * Button, over the caller's theme.
 *
 * References:
 * - .agents/skills/material-design/references/components/dialogs/specs.md
 * - .agents/skills/material-implementation/source/androidx-material3/AlertDialog.kt
 */

import type { JSX } from 'nsh'
import type { ThemeSource } from '../../foundation/token/material-theme'
import type { DialogActionTokens } from './data'

import { TextActionThemeScope } from '../button/action-scope'
import { dialogActionTheme } from './data'

/**
 * The action rows projected into the hosted text Buttons' nested scope
 * (../button/action-scope.tsx); no second button renderer.
 */
export function DialogActionTheme(props: {
  source: ThemeSource
  action: DialogActionTokens
  children: JSX.Element
}) {
  return (
    <TextActionThemeScope source={props.source} rows={dialogActionTheme(props.action)}>
      {props.children}
    </TextActionThemeScope>
  )
}
