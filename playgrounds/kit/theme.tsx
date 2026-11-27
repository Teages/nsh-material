/**
 * The playground's theme root: the library's baseline layers, following the
 * platform's appearance.
 */

import type { JSX } from 'nsh'

import { colorScheme } from 'nsh'
import { darkSys, lightSys, materialRef, MaterialThemeProvider } from 'nsh-material'

export function ThemeRoot(props: { children?: JSX.Element }): JSX.Element {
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
