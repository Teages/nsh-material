/**
 * The Material baseline theme — the static layers the library ships.
 *
 * - `materialRef`: the reference layer — the published baseline tonal ladder
 *   (seed #6750A4) and the two typeface slots, both `null` (neither pinned
 *   snapshot publishes a family name; androidx TypefaceTokens.kt maps both to
 *   the system sans-serif, which the host's default face already is).
 * - `lightSys` / `darkSys`: the system layer for the two default-contrast
 *   appearances of the spec's baseline static scheme
 *   (styles/color/static/baseline: "includes colors for both light and dark
 *   themes"). Only `color` differs between them; typescale, measurement,
 *   shape, elevation, state and motion have one value set in the spec.
 * - `light|dark` + `MediumContrastSys` / `HighContrastSys`: the same layer at
 *   the spec's Medium and High contrast levels (the baseline color tokens'
 *   Contrast context; see ./tokens/color.ts and its header).
 *
 * The app chooses the appearance and contrast level:
 *
 * ```tsx
 * <MaterialThemeProvider
 *   reference={materialRef}
 *   system={colorScheme() === 'dark' ? darkSys : lightSys}
 * >
 * ```
 *
 * The values are the library's design data (./tokens/*.ts and the vendored
 * baseline ladder), checked against the token vocabulary at their declaration
 * (../token/keys); this module only lays them out at their token paths. Two
 * leaves stay computed so a theme change reaches them: each typescale row's
 * `font` references its `md.ref.typeface` slot (androidx TypeScaleTokens.kt:
 * Display*, Headline* and TitleLarge read Brand, every other role Plain), and
 * each elevation row's `boxShadow` re-tints the baked shadow with
 * `md.sys.color.shadow`. One leaf is `null` on purpose: `sys.shape.corner.full`,
 * the container-relative corner a theme can pin to a number.
 */

import type {
  ElevationLevel,
  RoleName,
  SpacingToken,
  TypeRole,
} from '../token/keys'
import type { RefDefinition, SysDefinition, TypescaleRow } from '../token/material-theme'
import type { ComponentDefaults } from '../token/token-definition'
import { BASELINE_REF } from '../../color/baseline'
import { elevationShadow } from '../style'
import { derive } from '../token/token-definition'
import {
  COLOR_DARK,
  COLOR_DARK_HIGH,
  COLOR_DARK_MEDIUM,
  COLOR_LIGHT,
  COLOR_LIGHT_HIGH,
  COLOR_LIGHT_MEDIUM,
} from './tokens/color'
import { SPACING_SCALE } from './tokens/spacing'
import {
  SYS_CORNER,
  SYS_DURATION,
  SYS_EASING,
  SYS_ELEVATION,
  SYS_SPRING,
  SYS_STATE,
  SYS_TYPESCALE,
} from './tokens/sys'

type RoleColors = Readonly<Record<RoleName, string>>

/**
 * The baseline scheme's 35 color roles, per appearance and contrast level
 * (`light` / `dark` are Default contrast). Each set is declared against the
 * role vocabulary in ./tokens/color, so a missing or extra role is a type
 * error there rather than a silent gap here.
 */
export const BASELINE_COLOR: {
  readonly light: RoleColors
  readonly dark: RoleColors
  readonly lightMediumContrast: RoleColors
  readonly lightHighContrast: RoleColors
  readonly darkMediumContrast: RoleColors
  readonly darkHighContrast: RoleColors
} = {
  light: COLOR_LIGHT,
  dark: COLOR_DARK,
  lightMediumContrast: COLOR_LIGHT_MEDIUM,
  lightHighContrast: COLOR_LIGHT_HIGH,
  darkMediumContrast: COLOR_DARK_MEDIUM,
  darkHighContrast: COLOR_DARK_HIGH,
}

export const materialRef: RefDefinition = {
  palette: BASELINE_REF,
  typeface: { brand: null, plain: null },
}

type TypescaleSet = Readonly<Record<TypeRole, ComponentDefaults<TypescaleRow>>>

function typescaleSet(set: 'baseline' | 'emphasized'): TypescaleSet {
  const out = {} as Record<TypeRole, ComponentDefaults<TypescaleRow>>
  for (const role of Object.keys(SYS_TYPESCALE[set]) as TypeRole[]) {
    const row = SYS_TYPESCALE[set][role]
    const slot = row.fontRole === 'brand'
      ? 'brand'
      : 'plain'
    out[role] = {
      font: md => md.ref.typeface[slot],
      size: row.size,
      lineHeight: row.lineHeight,
      tracking: row.tracking,
      weight: row.weight,
      fontVariationSettings: null,
    }
  }
  return out
}

function measurement(): Readonly<Record<SpacingToken, number>> {
  const out = {} as Record<SpacingToken, number>
  for (const row of SPACING_SCALE) out[row.name] = row.dp
  return out
}

function elevation(): SysDefinition['elevation'] {
  const out = {} as Record<ElevationLevel, ComponentDefaults<{ dp: number, boxShadow: string | null }>>
  for (const level of Object.keys(SYS_ELEVATION) as ElevationLevel[]) {
    const row = SYS_ELEVATION[level]
    out[level] = {
      dp: row.dp,
      boxShadow: derive(md => elevationShadow(row.boxShadow, md.sys.color.shadow())),
    }
  }
  return out
}

const springs = SYS_SPRING

/** Everything in the system layer except `color`: one value set in the spec. */
const shared: Omit<SysDefinition, 'color'> = {
  typescale: {
    ...typescaleSet('baseline'),
    emphasized: typescaleSet('emphasized'),
  },
  measurement: measurement(),
  // `full` is container-relative in the baseline (`null`); the leaf exists so a
  // theme can pin it to a number (`extendSys(sys, { shape: { corner: { full: 20 } } })).
  shape: {
    corner: { ...SYS_CORNER, full: null },
  },
  elevation: elevation(),
  state: {
    hover: { stateLayerOpacity: SYS_STATE.stateLayerOpacity.hover },
    focus: { stateLayerOpacity: SYS_STATE.stateLayerOpacity.focus },
    pressed: { stateLayerOpacity: SYS_STATE.stateLayerOpacity.pressed },
    dragged: { stateLayerOpacity: SYS_STATE.stateLayerOpacity.dragged },
    disabled: { opacity: SYS_STATE.disabledOpacity },
    focusIndicator: {
      thickness: SYS_STATE.focusIndicator.thickness,
      outerOffset: SYS_STATE.focusIndicator.outerOffset,
      innerOffset: SYS_STATE.focusIndicator.innerOffset,
    },
  },
  motion: {
    spring: {
      fast: { spatial: springs.expressive.fastSpatial, effects: springs.expressive.fastEffects },
      default: { spatial: springs.expressive.defaultSpatial, effects: springs.expressive.defaultEffects },
      slow: { spatial: springs.expressive.slowSpatial, effects: springs.expressive.slowEffects },
      standard: {
        fast: { spatial: springs.standard.fastSpatial, effects: springs.standard.fastEffects },
        default: { spatial: springs.standard.defaultSpatial, effects: springs.standard.defaultEffects },
        slow: { spatial: springs.standard.slowSpatial, effects: springs.standard.slowEffects },
      },
    },
    easing: SYS_EASING,
    duration: SYS_DURATION,
  },
}

/** The baseline system layer, light appearance (default contrast). */
export const lightSys: SysDefinition = { ...shared, color: BASELINE_COLOR.light }

/** The baseline system layer, dark appearance (default contrast). */
export const darkSys: SysDefinition = { ...shared, color: BASELINE_COLOR.dark }

/** The baseline system layer, light appearance, medium contrast. */
export const lightMediumContrastSys: SysDefinition = { ...shared, color: BASELINE_COLOR.lightMediumContrast }

/** The baseline system layer, light appearance, high contrast. */
export const lightHighContrastSys: SysDefinition = { ...shared, color: BASELINE_COLOR.lightHighContrast }

/** The baseline system layer, dark appearance, medium contrast. */
export const darkMediumContrastSys: SysDefinition = { ...shared, color: BASELINE_COLOR.darkMediumContrast }

/** The baseline system layer, dark appearance, high contrast. */
export const darkHighContrastSys: SysDefinition = { ...shared, color: BASELINE_COLOR.darkHighContrast }
