/**
 * The FAB family's component tokens: the hub's two namespaces — `md.comp.fab.*`
 * → `comp.fab.*` and `md.comp.extended-fab.*` → `comp.extendedFab.*`.
 *
 * References:
 * - .agents/skills/material-design/references/components/floating-action-button/specs.md
 * - .agents/skills/material-design/references/components/extended-fab/specs.md
 * - .agents/skills/material-3/references/androidx-material3/FloatingActionButton.kt
 * - .agents/skills/material-3/references/androidx-material3/tokens/
 *   {Fab,ExtendedFab}*Tokens.kt
 *
 * NOTE: the API's `variant` names predate the Expressive split: `primary` /
 * `secondary` / `tertiary` are the hub's `*-container` sets, `surface` the
 * baseline set, `*Tone` the plain tone sets. No FAB set publishes disabled
 * rows, so those are the md.sys.state derivations (on-surface @0.12 / @0.38).
 * No `md.comp.extended-fab.surface` set exists either: a labeled surface FAB
 * keeps `comp.fab.surface` and uses its `icon.color` for the label.
 */

import type { TextStyle, ViewStyle } from 'nsh'
import type {
  ComponentDefaults,
  ComponentTokenTree,
  StaticColor,
} from '../../foundation/token/component-tokens'
import type { CornerToken, ElevationLevel, RoleName, TypeRole } from '../../foundation/token/keys'
import type {
  BaseTheme,
  ElevationRow,
} from '../../foundation/token/material-theme'
import { withAlpha } from '../../foundation/style'
import { colorRef, columnsAt, elevationRef, typescaleColumns } from '../../foundation/token/component-refs'
import { derive } from '../../foundation/token/component-tokens'

export const FAB_SPEC_TOKEN_NAME = 'fab'

export const EXTENDED_FAB_TOKEN_NAME = 'extendedFab'

/**
 * The public `size` prop's rows. Icon-only: small 40 / regular 56 / medium 80 /
 * large 96. Labeled: small 56 / medium 80 / large 96, with `regular` and the
 * deprecated `extended` aliasing the 56dp labeled small form.
 */
export type FabSizeToken = 'small' | 'regular' | 'medium' | 'large' | 'extended'

export type FabVariantToken
  = | 'primary'
    | 'secondary'
    | 'tertiary'
    | 'surface'
    | 'primaryTone'
    | 'secondaryTone'
    | 'tertiaryTone'

export type FabColorSetName
  = | 'primary'
    | 'secondary'
    | 'tertiary'
    | 'primaryContainer'
    | 'secondaryContainer'
    | 'tertiaryContainer'
    | 'surface'

/** The API `variant` value → the hub set it means (legacy names keep their tonal meaning). */
export const FAB_COLOR_SET: Record<FabVariantToken, FabColorSetName> = {
  primary: 'primaryContainer',
  secondary: 'secondaryContainer',
  tertiary: 'tertiaryContainer',
  surface: 'surface',
  primaryTone: 'primary',
  secondaryTone: 'secondary',
  tertiaryTone: 'tertiary',
}

export interface FabSpecInteractionTokenContract {
  readonly container: { readonly elevation: ElevationRow }
  readonly stateLayer: { readonly color: StaticColor, readonly opacity: number }
  readonly icon: { readonly color: StaticColor }
}

/**
 * The baseline surface set's focus-indicator rows. `thickness`/`offset` are the
 * sys `null` rows (no pinned snapshot publishes a number), so `null` means "no
 * ring" while a theme assignment is still consumed.
 */
export interface FabSpecFocusIndicatorTokenContract {
  readonly color: StaticColor
  readonly thickness: number | null
  readonly outline: { readonly offset: number | null }
}

export interface FabSpecColorwayTokenContract {
  readonly container: {
    readonly color: StaticColor
    /** Hub `container.shadow-color` (md.sys.color.shadow, the color the elevation strings bake in). */
    readonly shadowColor: StaticColor
    readonly elevation: ElevationRow
  }
  readonly icon: { readonly color: StaticColor }
  readonly hovered: FabSpecInteractionTokenContract
  readonly focused: FabSpecInteractionTokenContract
  readonly pressed: FabSpecInteractionTokenContract
  /** Delta (no hub row): on-surface @0.12 — md.sys.state default. */
  readonly disabledContainer: StaticColor
  /** Delta (no hub row): on-surface @0.38 — md.sys.state default. */
  readonly disabledContent: StaticColor
  /** Only the baseline surface set publishes these rows. */
  readonly focus?: { readonly indicator: FabSpecFocusIndicatorTokenContract }
}

/** The baseline surface set, which additionally publishes the `focus.indicator.*` rows. */
export interface FabSurfaceColorwayTokenContract extends FabSpecColorwayTokenContract {
  readonly focus: { readonly indicator: FabSpecFocusIndicatorTokenContract }
}

export interface FabSpecSizeTokenContract {
  readonly container: {
    readonly height: number
    readonly width: number
    readonly shape: CornerToken
  }
  readonly icon: { readonly size: number }
}

export interface FabSpecTokenContract {
  /** `md.comp.fab.container.*` — the REGULAR 56dp set. */
  readonly container: { height: number, width: number, shape: CornerToken }
  readonly icon: { size: number }
  /** `md.comp.fab.small.*` — the unpublished 40dp set (androidx pinned). */
  readonly small: FabSpecSizeTokenContract
  readonly medium: FabSpecSizeTokenContract
  readonly large: FabSpecSizeTokenContract
  readonly primary: FabSpecColorwayTokenContract
  readonly secondary: FabSpecColorwayTokenContract
  readonly tertiary: FabSpecColorwayTokenContract
  readonly primaryContainer: FabSpecColorwayTokenContract
  readonly secondaryContainer: FabSpecColorwayTokenContract
  readonly tertiaryContainer: FabSpecColorwayTokenContract
  readonly surface: FabSurfaceColorwayTokenContract
}

export interface ExtendedFabInteractionTokenContract {
  readonly container: { readonly elevation: ElevationRow }
  readonly stateLayer: { readonly color: StaticColor, readonly opacity: number }
  readonly labelText: { readonly color: StaticColor }
  readonly icon: { readonly color: StaticColor }
}

export interface ExtendedFabColorwayTokenContract {
  readonly container: {
    readonly color: StaticColor
    /** Hub `container.shadow-color` — see `FabSpecColorwayTokenContract`. */
    readonly shadowColor: StaticColor
    readonly elevation: ElevationRow
  }
  readonly labelText: { readonly color: StaticColor }
  readonly icon: { readonly color: StaticColor }
  readonly hovered: ExtendedFabInteractionTokenContract
  readonly focused: ExtendedFabInteractionTokenContract
  readonly pressed: ExtendedFabInteractionTokenContract
}

export interface ExtendedFabLabelTextTokenContract {
  readonly font: string | null
  readonly size: number
  readonly lineHeight: number
  readonly tracking: number
  readonly weight: NonNullable<TextStyle['fontWeight']>
  /** DERIVED from exactly the five columns above. */
  readonly type: TextStyle
}

export interface ExtendedFabSizeTokenContract {
  readonly container: { readonly height: number, readonly shape: CornerToken }
  readonly icon: { readonly size: number }
  readonly leadingSpace: number
  readonly iconLabelSpace: number
  readonly trailingSpace: number
  readonly labelText: ExtendedFabLabelTextTokenContract
}

export interface ExtendedFabTokenContract {
  readonly small: ExtendedFabSizeTokenContract
  readonly medium: ExtendedFabSizeTokenContract
  readonly large: ExtendedFabSizeTokenContract
  readonly primary: ExtendedFabColorwayTokenContract
  readonly secondary: ExtendedFabColorwayTokenContract
  readonly tertiary: ExtendedFabColorwayTokenContract
  readonly primaryContainer: ExtendedFabColorwayTokenContract
  readonly secondaryContainer: ExtendedFabColorwayTokenContract
  readonly tertiaryContainer: ExtendedFabColorwayTokenContract
}

/** The disabled pair every colorway shares (md.sys.state defaults; see the header). */
const DISABLED_CONTAINER = derive(md => withAlpha(md.sys.color.onSurface(), 0.12))
const DISABLED_CONTENT = derive(md => withAlpha(md.sys.color.onSurface(), 0.38))

const SMALL_LABEL_COLUMNS = columnsAt('small', 'labelText')
const MEDIUM_LABEL_COLUMNS = columnsAt('medium', 'labelText')
const LARGE_LABEL_COLUMNS = columnsAt('large', 'labelText')

/** `label-text` roles: small = title-medium, medium = title-large, large = headline-small. */
const SMALL_LABEL_ROLE: TypeRole = 'titleMedium'
const MEDIUM_LABEL_ROLE: TypeRole = 'titleLarge'
const LARGE_LABEL_ROLE: TypeRole = 'headlineSmall'

function interaction(
  content: RoleName,
  state: 'hover' | 'focus' | 'pressed',
  level: ElevationLevel,
): ComponentDefaults<FabSpecInteractionTokenContract> {
  return {
    container: {
      elevation: elevationRef(level),
    },
    stateLayer: {
      color: colorRef(content),
      opacity: (md: BaseTheme) => md.sys.state[state].stateLayerOpacity,
    },
    icon: {
      color: colorRef(content),
    },
  }
}

/** One `md.comp.fab` color set (hub States: the state layer color is the icon color). */
function colorway(
  container: RoleName,
  content: RoleName,
): ComponentDefaults<FabSpecColorwayTokenContract> {
  return {
    container: {
      color: colorRef(container),
      shadowColor: colorRef('shadow'),
      elevation: elevationRef('level3'),
    },
    icon: {
      color: colorRef(content),
    },
    // The FAB sets keep the hover elevation (L3 → L4); focus/pressed stay L3.
    hovered: interaction(content, 'hover', 'level4'),
    focused: interaction(content, 'focus', 'level3'),
    pressed: interaction(content, 'pressed', 'level3'),
    disabledContainer: DISABLED_CONTAINER,
    disabledContent: DISABLED_CONTENT,
  }
}

function surfaceColorway(): ComponentDefaults<FabSurfaceColorwayTokenContract> {
  return {
    ...colorway('surfaceContainerHigh', 'primary'),
    focus: {
      indicator: {
        color: colorRef('secondary'),
        thickness: (md: BaseTheme) => md.sys.state.focusIndicator.thickness,
        outline: {
          offset: (md: BaseTheme) => md.sys.state.focusIndicator.outerOffset,
        },
      },
    },
  }
}

function extendedInteraction(
  content: RoleName,
  state: 'hover' | 'focus' | 'pressed',
  level: ElevationLevel,
): ComponentDefaults<ExtendedFabInteractionTokenContract> {
  return {
    container: {
      elevation: elevationRef(level),
    },
    stateLayer: {
      color: colorRef(content),
      opacity: (md: BaseTheme) => md.sys.state[state].stateLayerOpacity,
    },
    labelText: {
      color: colorRef(content),
    },
    icon: {
      color: colorRef(content),
    },
  }
}

/** One applied `md.comp.extended-fab.<…-container>` color set (20 rows). */
function extendedColorway(
  container: RoleName,
  content: RoleName,
): ComponentDefaults<ExtendedFabColorwayTokenContract> {
  return {
    container: {
      color: colorRef(container),
      shadowColor: colorRef('shadow'),
      elevation: elevationRef('level3'),
    },
    labelText: {
      color: colorRef(content),
    },
    icon: {
      color: colorRef(content),
    },
    hovered: extendedInteraction(content, 'hover', 'level4'),
    focused: extendedInteraction(content, 'focus', 'level3'),
    pressed: extendedInteraction(content, 'pressed', 'level3'),
  }
}

export const FAB_SPEC_TOKENS: ComponentDefaults<FabSpecTokenContract> = {
  container: { height: 56, width: 56, shape: 'large' },
  icon: { size: 24 },
  // The hub omits a small token set ("still available, but no longer
  // recommended"): 40/40/24 and CornerMedium come from pinned
  // FabSmallTokens.kt, which supplies the shape row the hub never publishes.
  small: {
    container: { height: 40, width: 40, shape: 'medium' },
    icon: { size: 24 },
  },
  // FabMediumTokens.kt has its shape line commented out, so the hub row
  // supplies corner.large-increased (20dp).
  medium: {
    container: { height: 80, width: 80, shape: 'largeIncreased' },
    icon: { size: 28 },
  },
  large: {
    container: { height: 96, width: 96, shape: 'extraLarge' },
    icon: { size: 36 },
  },
  primary: colorway('primary', 'onPrimary'),
  secondary: colorway('secondary', 'onSecondary'),
  tertiary: colorway('tertiary', 'onTertiary'),
  primaryContainer: colorway('primaryContainer', 'onPrimaryContainer'),
  secondaryContainer: colorway('secondaryContainer', 'onSecondaryContainer'),
  tertiaryContainer: colorway('tertiaryContainer', 'onTertiaryContainer'),
  // The baseline style; its icon.color is primary.
  surface: surfaceColorway(),
}

export const EXTENDED_FAB_TOKENS: ComponentDefaults<ExtendedFabTokenContract> = {
  small: {
    container: { height: 56, shape: 'large' },
    icon: { size: 24 },
    leadingSpace: 16,
    iconLabelSpace: 8,
    trailingSpace: 16,
    labelText: typescaleColumns(SMALL_LABEL_ROLE, SMALL_LABEL_COLUMNS),
  },
  // ExtendedFabMediumTokens.kt has its shape line commented out, so the hub row
  // supplies it; androidx's icon-label space is 16 while the page publishes 12,
  // and the page wins.
  medium: {
    container: { height: 80, shape: 'largeIncreased' },
    icon: { size: 28 },
    leadingSpace: 26,
    iconLabelSpace: 12,
    trailingSpace: 26,
    labelText: typescaleColumns(MEDIUM_LABEL_ROLE, MEDIUM_LABEL_COLUMNS),
  },
  large: {
    container: { height: 96, shape: 'extraLarge' },
    icon: { size: 36 },
    leadingSpace: 28,
    iconLabelSpace: 16,
    trailingSpace: 28,
    labelText: typescaleColumns(LARGE_LABEL_ROLE, LARGE_LABEL_COLUMNS),
  },
  primary: extendedColorway('primary', 'onPrimary'),
  secondary: extendedColorway('secondary', 'onSecondary'),
  tertiary: extendedColorway('tertiary', 'onTertiary'),
  primaryContainer: extendedColorway('primaryContainer', 'onPrimaryContainer'),
  secondaryContainer: extendedColorway('secondaryContainer', 'onSecondaryContainer'),
  tertiaryContainer: extendedColorway('tertiaryContainer', 'onTertiaryContainer'),
}

/**
 * The resolved geometry + label style of one rendered form: a LABELED form uses
 * the `md.comp.extended-fab` size sets, an icon-only form `md.comp.fab`'s own.
 */
export interface FabMetrics {
  readonly height: number
  /** `null` = the labeled container hugs its content (no width row). */
  readonly width: number | null
  readonly iconSize: number
  readonly shape: CornerToken
  readonly leadingSpace: number | null
  readonly iconLabelSpace: number | null
  readonly trailingSpace: number | null
  /** The extended `label-text.type` aggregate; `null` for icon-only forms. */
  readonly type: TextStyle | null
}

export function fabMetrics(
  fab: ComponentTokenTree<FabSpecTokenContract>,
  extended: ComponentTokenTree<ExtendedFabTokenContract>,
  size: FabSizeToken,
  labeled: boolean,
): FabMetrics {
  if (labeled) {
    const row = size === 'large'
      ? extended.large
      : size === 'medium'
        ? extended.medium
        : extended.small
    return {
      height: row.container.height(),
      width: null,
      iconSize: row.icon.size(),
      shape: row.container.shape(),
      leadingSpace: row.leadingSpace(),
      iconLabelSpace: row.iconLabelSpace(),
      trailingSpace: row.trailingSpace(),
      type: row.labelText.type(),
    }
  }
  const row = size === 'small'
    ? fab.small
    : size === 'medium'
      ? fab.medium
      : size === 'large'
        ? fab.large
        : fab
  return {
    height: row.container.height(),
    width: row.container.width(),
    iconSize: row.icon.size(),
    shape: row.container.shape(),
    leadingSpace: null,
    iconLabelSpace: null,
    trailingSpace: null,
    type: null,
  }
}

/**
 * The extended size row a controlled expand/collapse morphs. AndroidX's
 * `*ExtendedFabMinimumWidth` is that row's container height, so the collapsed
 * form is a square of the same height.
 */
function extendedMorphRow(
  extended: ComponentTokenTree<ExtendedFabTokenContract>,
  size: FabSizeToken,
) {
  return size === 'large'
    ? extended.large
    : size === 'medium'
      ? extended.medium
      : extended.small
}

/**
 * Geometry of a controlled extended FAB: expanded hugs its content, collapsed is
 * the square of that row's height with the same padding.
 */
export function extendedMorphMetrics(
  extended: ComponentTokenTree<ExtendedFabTokenContract>,
  size: FabSizeToken,
  expanded: boolean,
): FabMetrics {
  const row = extendedMorphRow(extended, size)
  return {
    height: row.container.height(),
    width: expanded
      ? null
      : row.container.height(),
    iconSize: row.icon.size(),
    shape: row.container.shape(),
    leadingSpace: row.leadingSpace(),
    iconLabelSpace: row.iconLabelSpace(),
    trailingSpace: row.trailingSpace(),
    type: row.labelText.type(),
  }
}

export interface FabStateAccessors {
  readonly container: { readonly elevation: () => ElevationRow }
  readonly stateLayer: { readonly color: () => StaticColor, readonly opacity: () => number }
  readonly icon: { readonly color: () => StaticColor }
  readonly label: { readonly color: () => StaticColor }
}

export interface FabColorAccessors {
  readonly container: {
    readonly color: () => StaticColor
    readonly shadowColor: () => StaticColor
    readonly elevation: () => ElevationRow
  }
  readonly icon: { readonly color: () => StaticColor }
  readonly label: { readonly color: () => StaticColor }
  readonly hovered: FabStateAccessors
  readonly focused: FabStateAccessors
  readonly pressed: FabStateAccessors
  readonly disabledContainer: () => StaticColor
  readonly disabledContent: () => StaticColor
  /** The baseline surface set's focus indicator (the only set publishing it). */
  readonly focus: { readonly indicator: FabFocusIndicatorAccessors }
}

export interface FabFocusIndicatorAccessors {
  readonly color: () => StaticColor | undefined
  readonly thickness: () => number | null | undefined
  readonly outline: { readonly offset: () => number | null | undefined }
}

/**
 * The color rows one rendered form reads: an ICON-ONLY form `md.comp.fab.<set>`,
 * a LABELED form the separate `md.comp.extended-fab.<set>` rows, so an override
 * cannot leak between the two. The labeled surface form keeps `comp.fab.surface`.
 */
export function fabColorSources(
  fab: ComponentTokenTree<FabSpecTokenContract>,
  extended: ComponentTokenTree<ExtendedFabTokenContract> | null,
  variant: FabVariantToken,
  labeled: boolean,
): FabColorAccessors {
  const setName = FAB_COLOR_SET[variant]
  const base = fab[setName]
  const ext
    = labeled && setName !== 'surface' && extended !== null
      ? extended[setName]
      : null
  const container = ext === null
    ? base.container
    : ext.container
  const icon = ext === null
    ? base.icon
    : ext.icon
  const label = ext === null
    ? base.icon
    : ext.labelText
  const state = (name: 'hovered' | 'focused' | 'pressed'): FabStateAccessors => {
    if (ext === null) {
      const row = base[name]
      return {
        container: {
          elevation: () => row.container.elevation(),
        },
        stateLayer: {
          color: () => row.stateLayer.color(),
          opacity: () => row.stateLayer.opacity(),
        },
        icon: {
          color: () => row.icon.color(),
        },
        label: {
          color: () => row.icon.color(),
        },
      }
    }
    const row = ext[name]
    return {
      container: {
        elevation: () => row.container.elevation(),
      },
      stateLayer: {
        color: () => row.stateLayer.color(),
        opacity: () => row.stateLayer.opacity(),
      },
      icon: {
        color: () => row.icon.color(),
      },
      label: {
        color: () => row.labelText.color(),
      },
    }
  }
  return {
    container: {
      color: () => container.color(),
      shadowColor: () => container.shadowColor(),
      elevation: () => container.elevation(),
    },
    icon: {
      color: () => icon.color(),
    },
    label: {
      color: () => label.color(),
    },
    hovered: state('hovered'),
    focused: state('focused'),
    pressed: state('pressed'),
    disabledContainer: () => base.disabledContainer(),
    disabledContent: () => base.disabledContent(),
    focus: { indicator: base.focus.indicator },
  }
}

/**
 * The focus style of the hub's `focus.indicator.*` rows: no ring while the sys
 * thickness/offset rows stay `null` (no pinned snapshot publishes a number).
 */
export function fabFocusIndicator(indicator: {
  readonly color: () => StaticColor | undefined
  readonly thickness: () => number | null | undefined
  readonly outline: { readonly offset: () => number | null | undefined }
}): ViewStyle {
  const thickness = indicator.thickness()
  const offset = indicator.outline.offset()
  if (
    thickness === null
    || thickness === undefined
    || offset === null
    || offset === undefined
  ) {
    return {}
  }
  return {
    outlineWidth: thickness,
    outlineColor: indicator.color(),
    outlineOffset: offset,
    outlineStyle: 'solid',
  }
}
