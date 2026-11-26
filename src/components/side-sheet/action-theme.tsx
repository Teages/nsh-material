/**
 * The side sheet action theme projection: the sheet's own `docked.action.*` rows scoped onto the
 * hosted text Button, over the caller's theme.
 *
 * References:
 * - .agents/skills/material-design/references/components/side-sheets/specs.md
 * - .agents/skills/material-implementation/source/androidx-material3/Scrim.kt
 */

import type { JSX } from 'nsh'
import type { ThemeSource } from '../../foundation/token/material-theme'
import type { SideSheetActionTokens } from './data'

import { TextActionThemeScope } from '../button/action-scope'
import { sideSheetActionTheme } from './data'

/**
 * The action rows projected into the hosted text Buttons' nested scope
 * (../button/action-scope.tsx); no second button renderer.
 */
export function SideSheetActionTheme(props: {
  source: ThemeSource
  action: SideSheetActionTokens
  children: JSX.Element
}) {
  return (
    <TextActionThemeScope source={props.source} rows={sideSheetActionTheme(props.action)}>
      {props.children}
    </TextActionThemeScope>
  )
}
