/**
 * MD3 system tokens (`md.sys.*`) — every foundation except the color VALUES,
 * which live in ./color (35 roles x light/dark x contrast level).
 *
 * References:
 * - .agents/skills/material-design/references/styles/ (shape, typography,
 *   elevation, motion) and references/foundations/interaction/states/ under
 *   that skill
 * - .agents/skills/material-implementation/source/androidx-material3/tokens/
 *   TypeScaleTokens.kt, ElevationTokens.kt, StateTokens.kt,
 *   ExpressiveMotionTokens.kt, StandardMotionTokens.kt
 *
 * The androidx token files carry their own VERSION header — re-read it when
 * aligning instead of trusting a copy here.
 */

import type {
  CornerToken,
  DurationToken,
  EasingSet,
  EasingToken,
  ElevationLevel,
  SpringSpec,
  SpringToken,
  TypeRole,
  TypeSet,
} from '../../token/keys'

/** One typescale row. */
interface TypescaleRowData {
  readonly size: number
  readonly lineHeight: number
  readonly tracking: number
  readonly weight: number
  /**
   * The ref slot the row resolves its family through
   * (`md.ref.typeface.<fontRole>`): Display*, Headline* and TitleLarge read
   * `brand`, every other role `plain`.
   */
  readonly fontRole: 'brand' | 'plain'
}

/** One elevation row: the dp level and the CSS shadow it paints. */
interface ElevationRow {
  readonly dp: number
  readonly boxShadow: string | null
}

/**
 * The nine NUMERIC corner radii (`md.sys.shape.corner.<corner>`). Two more
 * corners exist outside this table because they are not fixed numbers:
 * `full` is container-relative (half the container's smaller side) and
 * `none` is the square 0dp corner. Both are still theme rows a theme can
 * replace (`Shapes.kt` takes `full` and `none` as constructor arguments):
 * `none` lives here as `0`, and `full` is laid out as `null` in ../baseline
 * (null = container-relative) for `cornerRadiusFrom` to resolve.
 */
export const SYS_CORNER = {
  none: 0,
  extraSmall: 4,
  small: 8,
  medium: 12,
  large: 16,
  largeIncreased: 20,
  extraLarge: 28,
  extraLargeIncreased: 32,
  extraExtraLarge: 48,
} as const satisfies Record<CornerToken, number>

/**
 * The two typescale sets (`md.sys.typescale.<set>.<role>`). The hub snapshot
 * publishes no numeric type table, so the numbers are androidx
 * TypeScaleTokens.kt's.
 */
export const SYS_TYPESCALE = {
  baseline: {
    displayLarge: {
      size: 57,
      lineHeight: 64,
      weight: 400,
      tracking: -0.25,
      fontRole: 'brand',
    },
    displayMedium: {
      size: 45,
      lineHeight: 52,
      weight: 400,
      tracking: 0,
      fontRole: 'brand',
    },
    displaySmall: {
      size: 36,
      lineHeight: 44,
      weight: 400,
      tracking: 0,
      fontRole: 'brand',
    },
    headlineLarge: {
      size: 32,
      lineHeight: 40,
      weight: 400,
      tracking: 0,
      fontRole: 'brand',
    },
    headlineMedium: {
      size: 28,
      lineHeight: 36,
      weight: 400,
      tracking: 0,
      fontRole: 'brand',
    },
    headlineSmall: {
      size: 24,
      lineHeight: 32,
      weight: 400,
      tracking: 0,
      fontRole: 'brand',
    },
    titleLarge: {
      size: 22,
      lineHeight: 28,
      weight: 400,
      tracking: 0,
      fontRole: 'brand',
    },
    titleMedium: {
      size: 16,
      lineHeight: 24,
      weight: 500,
      tracking: 0.15,
      fontRole: 'plain',
    },
    titleSmall: {
      size: 14,
      lineHeight: 20,
      weight: 500,
      tracking: 0.1,
      fontRole: 'plain',
    },
    bodyLarge: {
      size: 16,
      lineHeight: 24,
      weight: 400,
      tracking: 0.5,
      fontRole: 'plain',
    },
    bodyMedium: {
      size: 14,
      lineHeight: 20,
      weight: 400,
      tracking: 0.25,
      fontRole: 'plain',
    },
    bodySmall: {
      size: 12,
      lineHeight: 16,
      weight: 400,
      tracking: 0.4,
      fontRole: 'plain',
    },
    labelLarge: {
      size: 14,
      lineHeight: 20,
      weight: 500,
      tracking: 0.1,
      fontRole: 'plain',
    },
    labelMedium: {
      size: 12,
      lineHeight: 16,
      weight: 500,
      tracking: 0.5,
      fontRole: 'plain',
    },
    labelSmall: {
      size: 11,
      lineHeight: 16,
      weight: 500,
      tracking: 0.5,
      fontRole: 'plain',
    },
  },
  emphasized: {
    displayLarge: {
      size: 57,
      lineHeight: 64,
      weight: 500,
      tracking: -0.25,
      fontRole: 'brand',
    },
    displayMedium: {
      size: 45,
      lineHeight: 52,
      weight: 500,
      tracking: 0,
      fontRole: 'brand',
    },
    displaySmall: {
      size: 36,
      lineHeight: 44,
      weight: 500,
      tracking: 0,
      fontRole: 'brand',
    },
    headlineLarge: {
      size: 32,
      lineHeight: 40,
      weight: 500,
      tracking: 0,
      fontRole: 'brand',
    },
    headlineMedium: {
      size: 28,
      lineHeight: 36,
      weight: 500,
      tracking: 0,
      fontRole: 'brand',
    },
    headlineSmall: {
      size: 24,
      lineHeight: 32,
      weight: 500,
      tracking: 0,
      fontRole: 'brand',
    },
    titleLarge: {
      size: 22,
      lineHeight: 28,
      weight: 500,
      tracking: 0,
      fontRole: 'brand',
    },
    titleMedium: {
      size: 16,
      lineHeight: 24,
      weight: 700,
      tracking: 0.15,
      fontRole: 'plain',
    },
    titleSmall: {
      size: 14,
      lineHeight: 20,
      weight: 700,
      tracking: 0.1,
      fontRole: 'plain',
    },
    bodyLarge: {
      size: 16,
      lineHeight: 24,
      weight: 500,
      tracking: 0.5,
      fontRole: 'plain',
    },
    bodyMedium: {
      size: 14,
      lineHeight: 20,
      weight: 500,
      tracking: 0.25,
      fontRole: 'plain',
    },
    bodySmall: {
      size: 12,
      lineHeight: 16,
      weight: 500,
      tracking: 0.4,
      fontRole: 'plain',
    },
    labelLarge: {
      size: 14,
      lineHeight: 20,
      weight: 700,
      tracking: 0.1,
      fontRole: 'plain',
    },
    labelMedium: {
      size: 12,
      lineHeight: 16,
      weight: 700,
      tracking: 0.5,
      fontRole: 'plain',
    },
    labelSmall: {
      size: 11,
      lineHeight: 16,
      weight: 700,
      tracking: 0.5,
      fontRole: 'plain',
    },
  },
} as const satisfies Record<TypeSet, Record<TypeRole, TypescaleRowData>>

/**
 * Elevation (`md.sys.elevation.level*`). The dp levels are hub and androidx
 * (identical); the hub publishes dp only, so the boxShadow CSS strings are the
 * official md.sys.elevation strings transcribed from the removed hub mirror's
 * table, with the spec's Shadow rgb (#000000) and the per-layer alpha baked in.
 * ../style re-tints them from `md.sys.color.shadow` so the role reaches every
 * elevation draw.
 */
export const SYS_ELEVATION = {
  level0: {
    dp: 0,
    boxShadow: null,
  },
  level1: {
    dp: 1,
    boxShadow: '0 1px 2px rgba(0,0,0,0.30), 0 1px 3px 1px rgba(0,0,0,0.15)',
  },
  level2: {
    dp: 3,
    boxShadow: '0 1px 2px rgba(0,0,0,0.30), 0 2px 6px 2px rgba(0,0,0,0.15)',
  },
  level3: {
    dp: 6,
    boxShadow: '0 4px 8px 3px rgba(0,0,0,0.15), 0 1px 3px rgba(0,0,0,0.30)',
  },
  level4: {
    dp: 8,
    boxShadow: '0 6px 10px 4px rgba(0,0,0,0.15), 0 2px 3px rgba(0,0,0,0.30)',
  },
  level5: {
    dp: 12,
    boxShadow: '0 8px 12px 6px rgba(0,0,0,0.15), 0 4px 4px rgba(0,0,0,0.30)',
  },
} as const satisfies Record<ElevationLevel, ElevationRow>

/**
 * The six springs of each motion scheme (`md.sys.motion.spring`). The
 * expressive scheme is the GM3 default; `damping` is the androidx damping
 * FRACTION, not nsh's damping coefficient.
 */
export const SYS_SPRING = {
  expressive: {
    defaultSpatial: {
      stiffness: 380,
      damping: 0.8,
    },
    fastSpatial: {
      stiffness: 800,
      damping: 0.6,
    },
    slowSpatial: {
      stiffness: 200,
      damping: 0.8,
    },
    defaultEffects: {
      stiffness: 1600,
      damping: 1,
    },
    fastEffects: {
      stiffness: 3800,
      damping: 1,
    },
    slowEffects: {
      stiffness: 800,
      damping: 1,
    },
  },
  standard: {
    defaultSpatial: {
      stiffness: 700,
      damping: 0.9,
    },
    fastSpatial: {
      stiffness: 1400,
      damping: 0.9,
    },
    slowSpatial: {
      stiffness: 300,
      damping: 0.9,
    },
    defaultEffects: {
      stiffness: 1600,
      damping: 1,
    },
    fastEffects: {
      stiffness: 3800,
      damping: 1,
    },
    slowEffects: {
      stiffness: 800,
      damping: 1,
    },
  },
} as const satisfies Record<'expressive' | 'standard', Record<SpringToken, SpringSpec>>

/**
 * The two easing sets (`md.sys.motion.easing`). `base` is the local value
 * channel for the hub's own `<set>` path (see `EasingSet` in ../token/keys).
 * The official emphasized curve is a two-segment path with no single CSS
 * bezier, so `emphasized.decelerate`/`.accelerate` are the practical rows.
 */
export const SYS_EASING = {
  standard: {
    base: [0.2, 0, 0, 1],
    decelerate: [0, 0, 0, 1],
    accelerate: [0.3, 0, 1, 1],
  },
  emphasized: {
    base: [0.2, 0, 0, 1],
    decelerate: [0.05, 0.7, 0.1, 1],
    accelerate: [0.3, 0, 0.8, 0.15],
  },
} as const satisfies Record<EasingToken, EasingSet>

/** The 16 duration tokens (`md.sys.motion.duration.*`), in ms. */
export const SYS_DURATION = {
  short1: 50,
  short2: 100,
  short3: 150,
  short4: 200,
  medium1: 250,
  medium2: 300,
  medium3: 350,
  medium4: 400,
  long1: 450,
  long2: 500,
  long3: 550,
  long4: 600,
  extraLong1: 700,
  extraLong2: 800,
  extraLong3: 900,
  extraLong4: 1000,
} as const satisfies Record<DurationToken, number>

/**
 * State layers (`md.sys.state.*`): the four interaction opacities, the one
 * shared disabled opacity and the keyboard focus indicator
 * (`md.sys.state.focus-indicator.*`), the values every hub set that names them
 * prints: 3dp thick, 2dp outside the bounds (`outerOffset`), or 3dp inset
 * (`innerOffset`) where a set's row names `focus-indicator.inner-offset`.
 */
export const SYS_STATE = {
  stateLayerOpacity: {
    hover: 0.08,
    focus: 0.1,
    pressed: 0.1,
    dragged: 0.16,
  },
  /**
   * `StateLayerTokens.kt`'s `DisabledOpacity`: the ONE value every disabled
   * component layer composes (container, label, icon at 38%). It is not under
   * `stateLayerOpacity` because a disabled layer is not a state layer over
   * content — it is the content itself, dimmed.
   */
  disabledOpacity: 0.38,
  focusIndicator: {
    thickness: 3,
    outerOffset: 2,
    innerOffset: -3,
  },
} as const satisfies {
  readonly stateLayerOpacity: Record<'hover' | 'focus' | 'pressed' | 'dragged', number>
  readonly disabledOpacity: number
  readonly focusIndicator: {
    readonly thickness: number | null
    readonly outerOffset: number | null
    readonly innerOffset: number | null
  }
}

/** The interactive target (`hitSlopForTarget` in ../style lifts views to it). */
export const SYS_A11Y = {
  minTouchTarget: 48,
} as const satisfies { readonly minTouchTarget: number }
