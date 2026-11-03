/**
 * MD3 Expressive playground app — entry point.
 *
 * The app itself (adaptive shell, registry, entries and pages) lives in
 * this directory: `shell.tsx` is the chrome, `registry/` the single source
 * of truth for the index, `entries/` the per-component demo pages and
 * `ui/` the page scaffolding. The repo
 * root's `App.tsx` is a stub that forwards here (the nsh toolchain
 * resolves the app entry next to the root `nsh.json`).
 */

import { mount } from 'nsh'

import { BaselineTheme } from './baseline-theme'
import { App } from './shell'

mount(() => (
  <BaselineTheme>
    <App />
  </BaselineTheme>
))
