/**
 * The side sheet action theme projection: the sheet's own `docked.action.*` rows scoped onto the
 * hosted text Button, over the caller's theme.
 *
 * References:
 * - .agents/skills/material-design/references/components/side-sheets/specs.md
 * - .agents/skills/material-3/references/androidx-material3/Scrim.kt
 */

import type { JSX } from 'nsh'
import type { ThemeSource } from '../../foundation/token/material-theme'
import type { SideSheetActionTokens } from './data'

import { extendComponents } from '../../foundation/theme/extend'
import { MaterialThemeProvider } from '../../foundation/token/material-theme'
import { textActionThemeOverrides } from '../button'
import { sideSheetActionTheme } from './data'

/**
 * The action rows projected into the hosted text Buttons' nested scope
 * (../button/action-theme.ts); no second button renderer.
 */
export function SideSheetActionTheme(props: {
  source: ThemeSource
  action: SideSheetActionTokens
  children: JSX.Element
}) {
  return (
    <MaterialThemeProvider
      reference={props.source.reference()}
      system={props.source.system()}
      components={extendComponents(
        props.source.components(),
        textActionThemeOverrides(sideSheetActionTheme(props.action)),
      )}
    >
      {props.children}
    </MaterialThemeProvider>
  )
}
