/**
 * The fixtures' theme root: the library's baseline layers, with the system
 * layer following the host appearance. The library never picks an appearance
 * itself, so every fixture mounts under a consumer that does — this is that
 * consumer, and it is deliberately app-shaped code living with the fixtures.
 */

import type { JSX } from 'nsh'

import { colorScheme } from 'nsh'
import { darkSys, lightSys, materialRef, MaterialThemeProvider } from '../../src/index'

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
