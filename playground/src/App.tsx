/**
 * MD3 Expressive playground app — entry point.
 *
 * The app source lives in this directory (`playground/src/`): `shell.tsx` is
 * the chrome, `registry/` the single source of truth for the index,
 * `entries/` the per-component demo pages and `ui/` the page scaffolding.
 * `nsh.json` sits beside this file because the bundler reads the manifest
 * next to the opened entry. The repo root's `App.tsx` is a stub that
 * forwards here (the nsh toolchain resolves the app entry next to the root
 * `nsh.json`), and the tests that open this entry live in `../tests/`.
 */

import { mount } from 'nsh'

import { BaselineTheme } from './baseline-theme'
import { App } from './shell'

mount(() => (
  <BaselineTheme>
    <App />
  </BaselineTheme>
))
