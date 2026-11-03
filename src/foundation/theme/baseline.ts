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
 *
 * The app chooses the appearance:
 *
 * ```tsx
 * <MaterialThemeProvider
 *   reference={materialRef}
 *   system={colorScheme() === 'dark' ? darkSys : lightSys}
 * >
 * ```
 *
 * The values are the library's design data (../tokens/*.json and the vendored
 * baseline ladder); this module only lays them out at their token paths. Two
 * leaves stay computed so a theme change reaches them: each typescale row's
 * `font` references its `md.ref.typeface` slot (androidx TypeScaleTokens.kt:
 * Display*, Headline* and TitleLarge read Brand, every other role Plain), and
 * each elevation row's `boxShadow` re-tints the baked shadow with
 * `md.sys.color.shadow`.
 */

import type { RefDefinition, SysDefinition, TypescaleRow } from '../material-theme'
import type { SpacingToken } from '../spacing'
import type { CornerToken, ElevationLevel, TypeRole } from '../theme'
import type { ComponentDefaults } from '../token-definition'
import { BASELINE_REF } from '../../color/baseline'
import { BASELINE_COLOR, elevationShadow } from '../theme'
import { derive } from '../token-definition'
import spacing from '../tokens/spacing.json'
import sys from '../tokens/sys.json'

export const materialRef: RefDefinition = {
  palette: BASELINE_REF,
  typeface: { brand: null, plain: null },
}

type TypescaleSet = Readonly<Record<TypeRole, ComponentDefaults<TypescaleRow>>>

function typescaleSet(set: 'baseline' | 'emphasized'): TypescaleSet {
  const out = {} as Record<TypeRole, ComponentDefaults<TypescaleRow>>
  for (const role of Object.keys(sys.type[set]) as TypeRole[]) {
    const row = sys.type[set][role]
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
  for (const row of spacing.tokens) out[row.name as SpacingToken] = row.dp
  return out
}

function elevation(): SysDefinition['elevation'] {
  const out = {} as Record<ElevationLevel, ComponentDefaults<{ dp: number, boxShadow: string | null }>>
  for (const level of Object.keys(sys.elevation.levels) as ElevationLevel[]) {
    const row = sys.elevation.levels[level]
    out[level] = {
      dp: row.dp,
      boxShadow: derive(md => elevationShadow(row.boxShadow, md.sys.color.shadow())),
    }
  }
  return out
}

const springs = sys.motion.spring

/** Everything in the system layer except `color`: one value set in the spec. */
const shared: Omit<SysDefinition, 'color'> = {
  typescale: {
    ...typescaleSet('baseline'),
    emphasized: typescaleSet('emphasized'),
  },
  measurement: measurement(),
  shape: { corner: sys.shape.corner as Readonly<Record<CornerToken, number>> },
  elevation: elevation(),
  state: {
    hover: { stateLayerOpacity: sys.state.stateLayerOpacity.hover },
    focus: { stateLayerOpacity: sys.state.stateLayerOpacity.focus },
    pressed: { stateLayerOpacity: sys.state.stateLayerOpacity.pressed },
    dragged: { stateLayerOpacity: sys.state.stateLayerOpacity.dragged },
    focusIndicator: {
      thickness: sys.state.focusIndicator.thickness,
      outerOffset: sys.state.focusIndicator.outerOffset,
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
    easing: sys.motion.easing,
    duration: sys.motion.duration,
  },
}

/** The baseline system layer, light appearance (default contrast). */
export const lightSys: SysDefinition = { ...shared, color: BASELINE_COLOR.light }

/** The baseline system layer, dark appearance (default contrast). */
export const darkSys: SysDefinition = { ...shared, color: BASELINE_COLOR.dark }
