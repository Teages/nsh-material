/**
 * `TextActionThemeScope`: a host family's action rows as the nested theme scope its text action
 * Buttons read (`./action-theme.ts` projects them onto `comp.button.text.*`).
 *
 * References:
 * - .agents/skills/material-design/references/components/dialogs/specs.md
 * - .agents/skills/material-design/references/components/side-sheets/specs.md
 */

import type { JSX } from 'nsh'
import type { ThemeSource } from '../../foundation/token/material-theme'
import type { TextActionTheme } from './action-theme'

import { extendComponents } from '../../foundation/theme/extend'
import { MaterialThemeProvider } from '../../foundation/token/material-theme'
import { textActionThemeOverrides } from './action-theme'

/** The host's rows over the caller's theme, in the scope its text action Buttons read. */
export function TextActionThemeScope(props: {
  /** The caller's theme, which the projection extends. */
  source: ThemeSource
  /** The host family's resolved action row (`TextActionTheme`). */
  rows: TextActionTheme
  children: JSX.Element
}) {
  return (
    <MaterialThemeProvider
      reference={props.source.reference()}
      system={props.source.system()}
      components={extendComponents(props.source.components(), textActionThemeOverrides(props.rows))}
    >
      {props.children}
    </MaterialThemeProvider>
  )
}
