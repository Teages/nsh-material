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
 *   Contrast context; see ./tokens/color.json `source.contrast`).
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
 * The values are the library's design data (./tokens/*.json and the vendored
 * baseline ladder), checked here against the token vocabulary (../token/keys);
 * this module only lays them out at their token paths. Two
 * leaves stay computed so a theme change reaches them: each typescale row's
 * `font` references its `md.ref.typeface` slot (androidx TypeScaleTokens.kt:
 * Display*, Headline* and TitleLarge read Brand, every other role Plain), and
 * each elevation row's `boxShadow` re-tints the baked shadow with
 * `md.sys.color.shadow`.
 */

import type {
  CornerToken,
  DurationToken,
  EasingSet,
  EasingToken,
  ElevationLevel,
  RoleName,
  SpacingToken,
  SpringSpec,
  SpringToken,
  TypeRole,
} from '../token/keys'
import type { RefDefinition, SysDefinition, TypescaleRow } from '../token/material-theme'
import type { ComponentDefaults } from '../token/token-definition'
import { BASELINE_REF } from '../../color/baseline'
import { elevationShadow } from '../style'
import { derive } from '../token/token-definition'
import color from './tokens/color.json'
import spacing from './tokens/spacing.json'
import sys from './tokens/sys.json'

type RoleColors = Readonly<Record<RoleName, string>>

/**
 * The baseline scheme's 35 color roles, per appearance and contrast level
 * (`light` / `dark` are Default contrast). The JSON is checked against the
 * role vocabulary (../token/keys) here: a role it lacks is a type error.
 */
export const BASELINE_COLOR: {
  readonly light: RoleColors
  readonly dark: RoleColors
  readonly lightMediumContrast: RoleColors
  readonly lightHighContrast: RoleColors
  readonly darkMediumContrast: RoleColors
  readonly darkHighContrast: RoleColors
} = color

interface TypescaleData {
  readonly fontRole: string
  readonly size: number
  readonly lineHeight: number
  readonly tracking: number
  readonly weight: number
}

/** The sys design data, checked against the token vocabulary. */
const SYS: {
  readonly type: Readonly<Record<'baseline' | 'emphasized', Readonly<Record<TypeRole, TypescaleData>>>>
  readonly shape: { readonly corner: Readonly<Record<CornerToken, number>> }
  readonly elevation: {
    readonly levels: Readonly<Record<ElevationLevel, { readonly dp: number, readonly boxShadow: string | null }>>
  }
  readonly state: {
    readonly stateLayerOpacity: Readonly<Record<'hover' | 'focus' | 'pressed' | 'dragged', number>>
    readonly focusIndicator: { readonly thickness: number | null, readonly outerOffset: number | null }
  }
  readonly motion: {
    readonly spring: Readonly<Record<'expressive' | 'standard', Readonly<Record<SpringToken, SpringSpec>>>>
    readonly easing: Readonly<Record<EasingToken, EasingSet>>
    readonly duration: Readonly<Record<DurationToken, number>>
  }
} = sys

const SPACING: { readonly tokens: readonly { readonly name: string, readonly dp: number }[] } = spacing

export const materialRef: RefDefinition = {
  palette: BASELINE_REF,
  typeface: { brand: null, plain: null },
}

type TypescaleSet = Readonly<Record<TypeRole, ComponentDefaults<TypescaleRow>>>

function typescaleSet(set: 'baseline' | 'emphasized'): TypescaleSet {
  const out = {} as Record<TypeRole, ComponentDefaults<TypescaleRow>>
  for (const role of Object.keys(SYS.type[set]) as TypeRole[]) {
    const row = SYS.type[set][role]
    const slot = row.fontRole === 'brand'
      ? 'brand'
      : 'plain'
    out[role] = {
      font: md => md.ref.typeface[slot],
      size: row.size,
      lineHeight: row.lineHeight,
      tracking: row.tracking,
      weight: row.weight,
    }
  }
  return out
}

function measurement(): Readonly<Record<SpacingToken, number>> {
  const out = {} as Record<SpacingToken, number>
  for (const row of SPACING.tokens) out[row.name as SpacingToken] = row.dp
  return out
}

function elevation(): SysDefinition['elevation'] {
  const out = {} as Record<ElevationLevel, ComponentDefaults<{ dp: number, boxShadow: string | null }>>
  for (const level of Object.keys(SYS.elevation.levels) as ElevationLevel[]) {
    const row = SYS.elevation.levels[level]
    out[level] = {
      dp: row.dp,
      boxShadow: derive(md => elevationShadow(row.boxShadow, md.sys.color.shadow())),
    }
  }
  return out
}

const springs = SYS.motion.spring

/** Everything in the system layer except `color`: one value set in the spec. */
const shared: Omit<SysDefinition, 'color'> = {
  typescale: {
    ...typescaleSet('baseline'),
    emphasized: typescaleSet('emphasized'),
  },
  measurement: measurement(),
  shape: { corner: SYS.shape.corner },
  elevation: elevation(),
  state: {
    hover: { stateLayerOpacity: SYS.state.stateLayerOpacity.hover },
    focus: { stateLayerOpacity: SYS.state.stateLayerOpacity.focus },
    pressed: { stateLayerOpacity: SYS.state.stateLayerOpacity.pressed },
    dragged: { stateLayerOpacity: SYS.state.stateLayerOpacity.dragged },
    focusIndicator: {
      thickness: SYS.state.focusIndicator.thickness,
      outerOffset: SYS.state.focusIndicator.outerOffset,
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
    easing: SYS.motion.easing,
    duration: SYS.motion.duration,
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
