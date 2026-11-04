/**
 * MD3 BASELINE color scheme — the library's static color values: what
 * `md.sys.color.*` answers when no scope assigns the role.
 *
 * Reference:
 * - .agents/skills/material-3/references/md3-reference-hub/docs/styles/color/
 *   (the baseline role tables; the light/dark static baseline page)
 * - .agents/skills/material-3/references/androidx-material3/tokens/ColorSchemeKeyTokens.kt
 *   and MaterialTheme.kt (lightColorScheme / darkColorScheme)
 *
 * 35 system roles x 2 appearances x 3 contrast levels. `light`/`dark` are the
 * spec's Default contrast; `*Medium`/`*High` are its Medium and High levels
 * (the design-system data behind styles/color/static/baseline, context tags
 * Theme x Contrast — Platform and Audience do not change these values). The
 * values are the published baseline scheme seeded from the official baseline
 * purple #6750a4, and this module is the ONLY source of the library's color
 * values: components read them through the token resolver (`md.sys.color.*`),
 * never from a literal.
 *
 * Three recorded boundaries (re-derive them from the references above when
 * aligning; no line numbers or transcriptions are kept here):
 * - the `fixed` roles (primaryFixed, onPrimaryFixed, …) are not part of the
 *   published baseline scheme, so they are not transcribed at all;
 * - Default-contrast light `on*Container` follows the design-system data
 *   (tone 30), NOT androidx ColorLightTokens.kt's tone 10 (#21005d, #1d192b,
 *   #31111d, #410e0b);
 * - `shadow` is #000000 — the vendored MCU resolves the role as neutral tone 0,
 *   and it is the rgb the elevation CSS strings bake in
 *   (src/color/dynamiccolor/color_spec_2021.ts).
 */

import type { RoleName } from '../../token/keys'

/** The baseline scheme, light appearance, Default contrast. */
export const COLOR_LIGHT = {
  primary: '#6750a4',
  onPrimary: '#ffffff',
  primaryContainer: '#eaddff',
  onPrimaryContainer: '#4f378b',
  secondary: '#625b71',
  onSecondary: '#ffffff',
  secondaryContainer: '#e8def8',
  onSecondaryContainer: '#4a4458',
  tertiary: '#7d5260',
  onTertiary: '#ffffff',
  tertiaryContainer: '#ffd8e4',
  onTertiaryContainer: '#633b48',
  error: '#b3261e',
  onError: '#ffffff',
  errorContainer: '#f9dedc',
  onErrorContainer: '#8c1d18',
  surface: '#fef7ff',
  onSurface: '#1d1b20',
  onSurfaceVariant: '#49454f',
  surfaceVariant: '#e7e0ec',
  surfaceContainerLowest: '#ffffff',
  surfaceContainerLow: '#f7f2fa',
  surfaceContainer: '#f3edf7',
  surfaceContainerHigh: '#ece6f0',
  surfaceContainerHighest: '#e6e0e9',
  surfaceDim: '#ded8e1',
  surfaceBright: '#fef7ff',
  surfaceTint: '#6750a4',
  inverseSurface: '#322f35',
  inverseOnSurface: '#f5eff7',
  inversePrimary: '#d0bcff',
  outline: '#79747e',
  outlineVariant: '#cac4d0',
  scrim: '#000000',
  shadow: '#000000',
} as const satisfies Record<RoleName, string>

/** The baseline scheme, dark appearance, Default contrast. */
export const COLOR_DARK = {
  primary: '#d0bcff',
  onPrimary: '#381e72',
  primaryContainer: '#4f378b',
  onPrimaryContainer: '#eaddff',
  secondary: '#ccc2dc',
  onSecondary: '#332d41',
  secondaryContainer: '#4a4458',
  onSecondaryContainer: '#e8def8',
  tertiary: '#efb8c8',
  onTertiary: '#492532',
  tertiaryContainer: '#633b48',
  onTertiaryContainer: '#ffd8e4',
  error: '#f2b8b5',
  onError: '#601410',
  errorContainer: '#8c1d18',
  onErrorContainer: '#f9dedc',
  surface: '#141218',
  onSurface: '#e6e0e9',
  onSurfaceVariant: '#cac4d0',
  surfaceVariant: '#49454f',
  surfaceContainerLowest: '#0f0d13',
  surfaceContainerLow: '#1d1b20',
  surfaceContainer: '#211f26',
  surfaceContainerHigh: '#2b2930',
  surfaceContainerHighest: '#36343b',
  surfaceDim: '#141218',
  surfaceBright: '#3b383e',
  surfaceTint: '#d0bcff',
  inverseSurface: '#e6e0e9',
  inverseOnSurface: '#322f35',
  inversePrimary: '#6750a4',
  outline: '#938f99',
  outlineVariant: '#49454f',
  scrim: '#000000',
  shadow: '#000000',
} as const satisfies Record<RoleName, string>

/** The baseline scheme, light appearance, Medium contrast. */
export const COLOR_LIGHT_MEDIUM = {
  primary: '#4f378b',
  onPrimary: '#ffffff',
  primaryContainer: '#6750a4',
  onPrimaryContainer: '#ffffff',
  secondary: '#4a4458',
  onSecondary: '#ffffff',
  secondaryContainer: '#625b71',
  onSecondaryContainer: '#ffffff',
  tertiary: '#633b48',
  onTertiary: '#ffffff',
  tertiaryContainer: '#7d5260',
  onTertiaryContainer: '#ffffff',
  error: '#8c1d18',
  onError: '#ffffff',
  errorContainer: '#b3261e',
  onErrorContainer: '#ffffff',
  surface: '#fef7ff',
  onSurface: '#000000',
  onSurfaceVariant: '#322f37',
  surfaceVariant: '#e7e0ec',
  surfaceContainerLowest: '#ffffff',
  surfaceContainerLow: '#f7f2fa',
  surfaceContainer: '#f3edf7',
  surfaceContainerHigh: '#ece6f0',
  surfaceContainerHighest: '#e6e0e9',
  surfaceDim: '#ded8e1',
  surfaceBright: '#fef7ff',
  surfaceTint: '#4f378b',
  inverseSurface: '#322f35',
  inverseOnSurface: '#ffffff',
  inversePrimary: '#d0bcff',
  outline: '#49454f',
  outlineVariant: '#79747e',
  scrim: '#000000',
  shadow: '#000000',
} as const satisfies Record<RoleName, string>

/** The baseline scheme, light appearance, High contrast. */
export const COLOR_LIGHT_HIGH = {
  primary: '#381e72',
  onPrimary: '#ffffff',
  primaryContainer: '#4f378b',
  onPrimaryContainer: '#ffffff',
  secondary: '#332d41',
  onSecondary: '#ffffff',
  secondaryContainer: '#4a4458',
  onSecondaryContainer: '#ffffff',
  tertiary: '#492532',
  onTertiary: '#ffffff',
  tertiaryContainer: '#633b48',
  onTertiaryContainer: '#ffffff',
  error: '#601410',
  onError: '#ffffff',
  errorContainer: '#8c1d18',
  onErrorContainer: '#ffffff',
  surface: '#fef7ff',
  onSurface: '#000000',
  onSurfaceVariant: '#000000',
  surfaceVariant: '#e7e0ec',
  surfaceContainerLowest: '#ffffff',
  surfaceContainerLow: '#f7f2fa',
  surfaceContainer: '#f3edf7',
  surfaceContainerHigh: '#ece6f0',
  surfaceContainerHighest: '#e6e0e9',
  surfaceDim: '#ded8e1',
  surfaceBright: '#fef7ff',
  surfaceTint: '#381e72',
  inverseSurface: '#322f35',
  inverseOnSurface: '#ffffff',
  inversePrimary: '#d0bcff',
  outline: '#322f37',
  outlineVariant: '#49454f',
  scrim: '#000000',
  shadow: '#000000',
} as const satisfies Record<RoleName, string>

/** The baseline scheme, dark appearance, Medium contrast. */
export const COLOR_DARK_MEDIUM = {
  primary: '#eaddff',
  onPrimary: '#21005d',
  primaryContainer: '#9a82db',
  onPrimaryContainer: '#000000',
  secondary: '#e8def8',
  onSecondary: '#1d192b',
  secondaryContainer: '#958da5',
  onSecondaryContainer: '#000000',
  tertiary: '#ffd8e4',
  onTertiary: '#31111d',
  tertiaryContainer: '#b58392',
  onTertiaryContainer: '#000000',
  error: '#f9dedc',
  onError: '#410e0b',
  errorContainer: '#e46962',
  onErrorContainer: '#000000',
  surface: '#141218',
  onSurface: '#ffffff',
  onSurfaceVariant: '#e7e0ec',
  surfaceVariant: '#49454f',
  surfaceContainerLowest: '#0f0d13',
  surfaceContainerLow: '#1d1b20',
  surfaceContainer: '#211f26',
  surfaceContainerHigh: '#2b2930',
  surfaceContainerHighest: '#36343b',
  surfaceDim: '#141218',
  surfaceBright: '#3b383e',
  surfaceTint: '#eaddff',
  inverseSurface: '#e6e0e9',
  inverseOnSurface: '#1d1b20',
  inversePrimary: '#4f378b',
  outline: '#aea9b4',
  outlineVariant: '#938f99',
  scrim: '#000000',
  shadow: '#000000',
} as const satisfies Record<RoleName, string>

/** The baseline scheme, dark appearance, High contrast. */
export const COLOR_DARK_HIGH = {
  primary: '#f6edff',
  onPrimary: '#000000',
  primaryContainer: '#d0bcff',
  onPrimaryContainer: '#000000',
  secondary: '#f6edff',
  onSecondary: '#000000',
  secondaryContainer: '#ccc2dc',
  onSecondaryContainer: '#000000',
  tertiary: '#ffecf1',
  onTertiary: '#000000',
  tertiaryContainer: '#efb8c8',
  onTertiaryContainer: '#000000',
  error: '#fceeee',
  onError: '#000000',
  errorContainer: '#f2b8b5',
  onErrorContainer: '#000000',
  surface: '#141218',
  onSurface: '#ffffff',
  onSurfaceVariant: '#ffffff',
  surfaceVariant: '#49454f',
  surfaceContainerLowest: '#0f0d13',
  surfaceContainerLow: '#1d1b20',
  surfaceContainer: '#211f26',
  surfaceContainerHigh: '#2b2930',
  surfaceContainerHighest: '#36343b',
  surfaceDim: '#141218',
  surfaceBright: '#3b383e',
  surfaceTint: '#f6edff',
  inverseSurface: '#e6e0e9',
  inverseOnSurface: '#000000',
  inversePrimary: '#381e72',
  outline: '#f5eefa',
  outlineVariant: '#cac4d0',
  scrim: '#000000',
  shadow: '#000000',
} as const satisfies Record<RoleName, string>
