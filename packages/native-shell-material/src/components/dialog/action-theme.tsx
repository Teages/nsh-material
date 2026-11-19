/**
 * The dialog action theme projection: the host's own `action.*` rows scoped onto the hosted text
 * Button, over the caller's theme.
 *
 * References:
 * - .agents/skills/material-design/references/components/dialogs/specs.md
 * - .agents/skills/material-3/references/androidx-material3/AlertDialog.kt
 */

import type { JSX } from 'nsh'
import type { ThemeSource } from '../../foundation/token/material-theme'
import type { DialogActionTokens } from './data'

import { extendComponents } from '../../foundation/theme/extend'
import { MaterialThemeProvider } from '../../foundation/token/material-theme'
import { textActionThemeOverrides } from '../button'
import { dialogActionTheme } from './data'

/**
 * The action rows projected into the hosted text Buttons' nested scope
 * (../button/action-theme.ts); no second button renderer.
 */
export function DialogActionTheme(props: {
  source: ThemeSource
  action: DialogActionTokens
  children: JSX.Element
}) {
  return (
    <MaterialThemeProvider
      reference={props.source.reference()}
      system={props.source.system()}
      components={extendComponents(props.source.components(), textActionThemeOverrides(
        dialogActionTheme(props.action),
        { size: 'sm' },
      ))}
    >
      {props.children}
    </MaterialThemeProvider>
  )
}
