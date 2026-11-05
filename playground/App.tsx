/**
 * MD3 Expressive playground app — entry point.
 *
 * This directory is the app root: `nsh.json` sits beside this file because
 * the bundler reads the manifest next to the opened entry. The app source
 * lives in `src/` (`shell.tsx` is the chrome, `registry/` the single source
 * of truth for the index, `entries/` the per-component demo pages and `ui/`
 * the page scaffolding), and the tests that open this entry
 * (`open('./App.tsx')`) live in `tests/`.
 */

import { mount } from 'nsh'

import { BaselineTheme } from './src/baseline-theme'
import { App } from './src/shell'

mount(() => (
  <BaselineTheme>
    <App />
  </BaselineTheme>
))
