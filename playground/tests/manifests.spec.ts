/**
 * Manifest shape + baseline-color guard — pure data, no app mount.
 *
 * The library owns every design token itself (src/foundation/theme/tokens/*.ts),
 * so a manifest describes an APP, not a palette, and the token data is the one
 * place a color can live.
 *
 * What this pins:
 * 1. every manifest carries identity only (`name`, `id`, `version`, `build`)
 *    and nothing else. There is one manifest per opened entry directory
 *    because the bundler reads the one NEXT TO the opened entry, so a key
 *    added to one of them would apply to some entries and not others — a
 *    drift the test turns into a red suite;
 * 2. the baseline scheme data (src/foundation/theme/tokens/color.ts) carries the
 *    same roles in both appearances, in the same order, all as hex — the
 *    invariant `RoleName`/`ROLE_NAMES` and the resolver both rely on;
 * 3. that data and `ROLE_NAMES` agree, so the node tree's role inventory is
 *    the data's inventory.
 */

import { BASELINE_COLOR, ROLE_NAMES } from '@teages/native-shell-material'

import { describe, expect, test } from 'vitest'
import rootManifest from '../../nsh.json'
import libraryFixturesManifest from '../../packages/native-shell-material/tests/fixtures/nsh.json'
import playgroundManifest from '../src/nsh.json'
import fixturesManifest from './fixtures/nsh.json'

const MANIFESTS: [label: string, manifest: typeof rootManifest][] = [
  ['nsh.json (root)', rootManifest],
  ['playground/src/nsh.json', playgroundManifest],
  ['playground/tests/fixtures/nsh.json', fixturesManifest],
  ['packages/native-shell-material/tests/fixtures/nsh.json', libraryFixturesManifest],
]

/** The manifest's own keys, whatever its type says. */
const keysOf = (manifest: object): string[] => Object.keys(manifest).sort()

describe('manifests', () => {
  test('carry identity only', () => {
    for (const [label, manifest] of MANIFESTS) {
      expect(`${label}: ${keysOf(manifest).join(',')}`).toBe(
        `${label}: build,id,name,version`,
      )
    }
  })
})

describe('baseline color data', () => {
  const SETS = [
    'light',
    'dark',
    'lightMediumContrast',
    'lightHighContrast',
    'darkMediumContrast',
    'darkHighContrast',
  ] as const

  test('declares the same roles in every appearance and contrast level, in one order', () => {
    const light = Object.keys(BASELINE_COLOR.light)
    for (const set of SETS) expect(`${set}: ${Object.keys(BASELINE_COLOR[set]).join(',')}`).toBe(`${set}: ${light.join(',')}`)
    expect(light.length).toBe(35)
  })

  test('every value is a 6- or 8-digit hex color', () => {
    for (const scheme of SETS.map(set => BASELINE_COLOR[set])) {
      for (const [role, value] of Object.entries(scheme)) {
        expect(`${role}: ${/^#(?:[0-9a-f]{6}|[0-9a-f]{8})$/i.test(value)}`).toBe(`${role}: true`)
      }
    }
  })

  test('ROLE_NAMES is the data\'s own key list', () => {
    expect(ROLE_NAMES.join(',')).toBe(Object.keys(BASELINE_COLOR.light).join(','))
  })

  test('the two appearances are distinct (a copied scheme would hide dark-mode bugs)', () => {
    const identical = Object.keys(BASELINE_COLOR.light).filter(
      role => BASELINE_COLOR.light[role as keyof typeof BASELINE_COLOR.light]
        === BASELINE_COLOR.dark[role as keyof typeof BASELINE_COLOR.dark],
    )
    // `scrim` and `shadow` are the two roles the spec paints the same black
    // in both schemes; any OTHER match means one appearance was copied from
    // the other.
    expect(identical.join(',')).toBe('scrim,shadow')
  })

  test('raising the contrast level raises the contrast of text and outlines on surface', () => {
    const luminance = (hex: string): number => {
      const [r, g, b] = [1, 3, 5].map((i) => {
        const c = Number.parseInt(hex.slice(i, i + 2), 16) / 255
        return c <= 0.03928
          ? c / 12.92
          : ((c + 0.055) / 1.055) ** 2.4
      })
      return 0.2126 * r + 0.7152 * g + 0.0722 * b
    }
    const ratio = (a: string, b: string): number => {
      const [hi, lo] = [
        luminance(a),
        luminance(b),
      ].sort((x, y) => y - x)
      return (hi + 0.05) / (lo + 0.05)
    }
    for (const mode of ['light', 'dark'] as const) {
      const levels = [BASELINE_COLOR[mode], BASELINE_COLOR[`${mode}MediumContrast`], BASELINE_COLOR[`${mode}HighContrast`]]
      for (const role of ['onSurfaceVariant', 'outline', 'outlineVariant'] as const) {
        const [standard, medium, high] = levels.map(set => ratio(set[role], set.surface))
        expect(`${mode} ${role}: ${standard < medium && medium < high}`).toBe(`${mode} ${role}: true`)
      }
    }
  })
})
