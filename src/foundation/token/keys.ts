/**
 * The token VOCABULARY: every key the `md.ref` / `md.sys` trees are addressed
 * by, spelled as the hub prints it.
 *
 * These are the contract, not a reading of the data: a theme layer is checked
 * AGAINST them (../theme/tokens declares its tables `satisfies` these types, so
 * a key the data lacks fails the type check), and nothing here imports a
 * value. Adding a role or a scale step starts here.
 */

/** The 35 system color roles (`md.sys.color.*`), in the hub's order. */
export const ROLE_NAMES = [
  'primary',
  'onPrimary',
  'primaryContainer',
  'onPrimaryContainer',
  'secondary',
  'onSecondary',
  'secondaryContainer',
  'onSecondaryContainer',
  'tertiary',
  'onTertiary',
  'tertiaryContainer',
  'onTertiaryContainer',
  'error',
  'onError',
  'errorContainer',
  'onErrorContainer',
  'surface',
  'onSurface',
  'onSurfaceVariant',
  'surfaceVariant',
  'surfaceContainerLowest',
  'surfaceContainerLow',
  'surfaceContainer',
  'surfaceContainerHigh',
  'surfaceContainerHighest',
  'surfaceDim',
  'surfaceBright',
  'surfaceTint',
  'inverseSurface',
  'inverseOnSurface',
  'inversePrimary',
  'outline',
  'outlineVariant',
  'scrim',
  'shadow',
] as const

/** A system color role (`md.sys.color.<role>`). */
export type RoleName = (typeof ROLE_NAMES)[number]

/** The tones a reference palette is published at (`md.ref.palette.*`). */
export const REF_TONES = [
  0,
  10,
  20,
  30,
  40,
  50,
  60,
  70,
  80,
  90,
  95,
  99,
  100,
] as const

/** One published reference tone. */
export type RefTone = (typeof REF_TONES)[number]

/** The reference palettes (`md.ref.palette.<name><tone>`). */
export type RefPalette = 'primary' | 'secondary' | 'tertiary' | 'neutral' | 'neutralVariant' | 'error'

/** A reference-token key, spelled like the MD3 token (`primary40`). */
export type RefKey = `${RefPalette}${RefTone}`

/** Shape corner tokens (`md.sys.shape.corner.*`); `full` is container-relative. */
export type CornerToken
  = | 'none'
    | 'extraSmall'
    | 'small'
    | 'medium'
    | 'large'
    | 'largeIncreased'
    | 'extraLarge'
    | 'extraLargeIncreased'
    | 'extraExtraLarge'

/** Elevation levels (`md.sys.elevation.level*`). */
export type ElevationLevel = 'level0' | 'level1' | 'level2' | 'level3' | 'level4' | 'level5'

/** Typescale roles (`md.sys.typescale.<role>`). */
export type TypeRole
  = | 'displayLarge'
    | 'displayMedium'
    | 'displaySmall'
    | 'headlineLarge'
    | 'headlineMedium'
    | 'headlineSmall'
    | 'titleLarge'
    | 'titleMedium'
    | 'titleSmall'
    | 'bodyLarge'
    | 'bodyMedium'
    | 'bodySmall'
    | 'labelLarge'
    | 'labelMedium'
    | 'labelSmall'

/** The two type-style sets of the M3 scale. */
export type TypeSet = 'baseline' | 'emphasized'

/**
 * The system spacing tokens (`md.sys.measurement.<name>`): the 0x base, the
 * 1x..9x multiples of 8dp, and the nested quarter steps between them
 * (0.25x/0.5x/0.75x/1.25x/1.5x/1.75x/2.5x/4.5x) — `MeasurementTokens.kt`'s
 * 18 rows.
 */
export type SpacingToken
  = | 'space0'
    | 'space25'
    | 'space50'
    | 'space75'
    | 'space100'
    | 'space125'
    | 'space150'
    | 'space175'
    | 'space200'
    | 'space250'
    | 'space300'
    | 'space400'
    | 'space450'
    | 'space500'
    | 'space600'
    | 'space700'
    | 'space800'
    | 'space900'

/** A spring from the motion physics system (mass normalized to 1). */
export interface SpringSpec {
  stiffness: number
  /** The androidx damping FRACTION ζ (0..1), not nsh's damping coefficient. */
  damping: number
}

/** The androidx spring names, shared by both motion schemes. */
export type SpringToken
  = | 'fastSpatial'
    | 'defaultSpatial'
    | 'slowSpatial'
    | 'fastEffects'
    | 'defaultEffects'
    | 'slowEffects'

/** The hub's two easing sets (`md.sys.motion.easing.<set>`). */
export type EasingToken = 'standard' | 'emphasized'

/**
 * One easing set: the base curve plus the two direction rows.
 *
 * SOURCE MAPPING: the hub's base path is `md.sys.motion.easing.<set>` itself
 * (with `.decelerate`/`.accelerate` as its siblings). A token node is either
 * a callable value or a group of sibling tokens, so it cannot be both; nsh
 * therefore projects the set as three leaves and carries the hub's base curve
 * in the LOCAL `easing.<set>.base` value channel. That `base` key is an nsh
 * adaptation, NOT a hub token path; `bezierFrom(md, "<set>")` is the ergonomic
 * bridge to the hub spelling.
 */
export interface EasingSet {
  readonly base: readonly number[]
  readonly decelerate: readonly number[]
  readonly accelerate: readonly number[]
}

/**
 * A hub easing path: the set's base curve (`standard`) or one of its
 * direction rows (`standard.decelerate`).
 */
export type EasingPath = EasingToken | `${EasingToken}.decelerate` | `${EasingToken}.accelerate`

/** Duration tokens (`md.sys.motion.duration.*`). */
export type DurationToken
  = | 'short1'
    | 'short2'
    | 'short3'
    | 'short4'
    | 'medium1'
    | 'medium2'
    | 'medium3'
    | 'medium4'
    | 'long1'
    | 'long2'
    | 'long3'
    | 'long4'
    | 'extraLong1'
    | 'extraLong2'
    | 'extraLong3'
    | 'extraLong4'
