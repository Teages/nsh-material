/**
 * Negative public-surface check: the internal theme MECHANISM must not leak
 * through the public barrel.
 *
 * Two internal foundation modules back the theme core:
 * - `./token-definition` — the definition format and its merge/evaluation
 *   helpers (`definitionDefaults`, `extendDefinition`, `CheckDef`,
 *   `TokenDefinition`, `DefinitionPatch`). The value forms it defines
 *   (`derive`, `TokenDefault`, …) are re-exported by `./component-tokens`;
 * - `./theme-resolve` — the static color baseline. Only its three values are
 *   public, through `./theme`: `RoleName`, `ROLE_NAMES`, `BASELINE_COLOR`.
 *
 * The type aliases are the compile-time gate: each `@ts-expect-error` fails
 * (TS2578, unused directive) if the symbol becomes exported again. The test
 * body is the runtime gate on the barrel's own namespace object.
 */

import { expect, test } from 'nsh/test'

import * as md3 from '../../src/index'

// @ts-expect-error definitionDefaults is internal (token-definition), not a barrel export
type _DefinitionDefaults = typeof md3.definitionDefaults
// @ts-expect-error extendDefinition is internal (token-definition), not a barrel export
type _ExtendDefinition = typeof md3.extendDefinition
// @ts-expect-error CheckDef is internal (token-definition), not a barrel export
type _CheckDef = md3.CheckDef
// @ts-expect-error TokenDefinition is internal (token-definition), not a barrel export
type _TokenDefinition = md3.TokenDefinition
// @ts-expect-error DefinitionPatch is internal (token-definition), not a barrel export
type _DefinitionPatch = md3.DefinitionPatch
// The removed scope machinery stays gone: a re-introduced alias is a signal.
// @ts-expect-error ThemeScopeNode was removed with the scope chain
type _ThemeScopeNode = md3.ThemeScopeNode
// @ts-expect-error ThemeOverrides was removed with the scope chain
type _ThemeOverrides = md3.ThemeOverrides
// @ts-expect-error ColorSchemeScope was removed with the scope chain
type _ColorSchemeScope = md3.ColorSchemeScope

// The one type theme-resolve publishes IS public (through ./theme).
const role: md3.RoleName = 'primary'
void role

test('internal theme mechanism is not a public barrel export', () => {
  for (const name of [
    'definitionDefaults',
    'extendDefinition',
    'isRecord',
    'isDerive',
    'roleIn',
    'roleAtScope',
    'refAtScope',
    'cornerAtScope',
    'asColor',
    'baseThemeFor',
    'themeScope',
    'overrideScope',
    'ThemeScopeNode',
    'ThemeOverrides',
    'ColorSchemeScope',
  ]) {
    expect(name in md3).toBe(false)
  }
  // The public read path/inventory stays available — including the values
  // theme-resolve holds (re-exported through ./theme, not through the
  // internal module).
  for (const name of [
    'useMaterialTheme',
    'useMaterialThemeSource',
    'MaterialThemeProvider',
    'createThemeSource',
    'themeOf',
    'materialRef',
    'lightSys',
    'darkSys',
    'extendRef',
    'extendSys',
    'extendComponents',
    'schemeTheme',
    'derive',
    'ROLE_NAMES',
    'BASELINE_COLOR',
  ]) {
    expect(name in md3).toBe(true)
  }
})
