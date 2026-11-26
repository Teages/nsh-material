/**
 * Negative public-surface check: the internal theme MECHANISM must not leak
 * through the public barrel.
 *
 * `token/token-definition` backs the theme core: the definition format and its
 * merge/evaluation helpers (`definitionDefaults`, `extendDefinition`,
 * `CheckDef`, `TokenDefinition`, `DefinitionPatch`) stay internal; the value
 * forms it defines (`derive`, `TokenDefault`, …) are re-exported by
 * `token/component-tokens`.
 *
 * The token vocabulary (`token/keys`) is public and is the contract the
 * baseline data is checked against; the last test pins the color roles of the
 * shipped data to it in both directions.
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

// The vocabulary is public (token/keys).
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
  // The public read path, the vocabulary and the shipped baseline stay available.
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

test('the shipped color data carries exactly the role vocabulary', () => {
  expect(Object.keys(md3.BASELINE_COLOR.light)).toEqual([...md3.ROLE_NAMES])
  expect(Object.keys(md3.BASELINE_COLOR.dark)).toEqual([...md3.ROLE_NAMES])
})
