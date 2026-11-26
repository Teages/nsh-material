/**
 * The playground's theme root: the library's baseline layers, with the system
 * layer following the host appearance. The library never picks an appearance
 * itself, so the catalog app and every fixture mount under this.
 */

import type { JSX } from 'nsh'

import { colorScheme } from 'nsh'
import { darkSys, lightSys, materialRef, MaterialThemeProvider } from 'nsh-material'

export function BaselineTheme(props: { children?: JSX.Element }): JSX.Element {
  return (
    <MaterialThemeProvider
      reference={materialRef}
      system={colorScheme() === 'dark'
        ? darkSys
        : lightSys}
    >
      {props.children}
    </MaterialThemeProvider>
  )
}
