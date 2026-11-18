/**
 * The FAB family's component tokens: the hub's two namespaces — `md.comp.fab.*`
 * → `comp.fab.*` (registration key "fab") and `md.comp.extended-fab.*` →
 * `comp.extendedFab.*` (registration key "extendedFab").
 *
 * References:
 * - .agents/skills/material-design/references/components/floating-action-button/specs.md
 * - .agents/skills/material-design/references/components/extended-fab/specs.md
 * - .agents/skills/material-3/references/androidx-material3/FloatingActionButton.kt
 * - .agents/skills/material-3/references/androidx-material3/tokens/
 *   {Fab,ExtendedFab}*Tokens.kt
 *
 * NAMING (R18): sizes use the hub's vocabulary. Icon-only forms are `small`
 * (40dp, androidx-pinned), `regular` (56dp, `md.comp.fab`'s default set),
 * `medium` (80dp) and `large` (96dp). Labeled forms use the separate
 * `md.comp.extended-fab` size sets: `small` (56dp), `medium` (80dp) and
 * `large` (96dp); `regular` is their 56dp alias because the legacy API used
 * the same `size` prop for both forms. `extended` remains a deprecated alias
 * for the 56dp labeled form, so the former `size="extended"` call sites keep
 * their appearance. The former API `medium` was the 56dp regular FAB: every
 * in-repo `size="medium"` call site was deliberately swept to `regular`
 * (unlabeled) or `small` (labeled); `medium` now means the hub's 80dp size.
 *
 * The API's `variant` prop predates the Expressive color-style split:
 * `primary` / `secondary` / `tertiary` remain aliases for the hub's
 * `*-container` color sets and `surface` the baseline set. The Expressive
 * TONE styles are additive: `primaryTone` / `secondaryTone` / `tertiaryTone`
 * map to the plain `md.comp.fab.{primary,secondary,tertiary}` sets (container
 * = primary/secondary/tertiary, icon = on-*). `FAB_COLOR_SET` is the one
 * mapping. Every color set rests at level3 and keeps a level4 hover elevation.
 * No FAB set publishes disabled rows, so `disabledContainer`/`disabledContent`
 * are the md.sys.state derivations below (on-surface @0.12 / @0.38); the
 * level-0 disabled shadow is the Button precedent. There is no
 * `md.comp.extended-fab.surface` set: a labeled surface FAB keeps
 * `comp.fab.surface` and uses its `icon.color` for the label.
 *
 * Override paths:
 *
 *   md.comp.fab.container.{height,width,shape} / icon.size
 *   md.comp.fab.small.container.{height,width,shape} / small.icon.size
 *   md.comp.fab.medium.container.{height,width,shape} / medium.icon.size
 *   md.comp.fab.large.container.{height,width,shape} / large.icon.size
 *   md.comp.fab.<primary|secondary|tertiary>.
 *       container.{color,shadowColor,elevation} / icon.color
 *       <hovered|focused|pressed>.{container.elevation,stateLayer.{color,opacity},icon.color}
 *   md.comp.fab.<primaryContainer|secondaryContainer|tertiaryContainer|surface>.
 *       container.{color,shadowColor,elevation} / icon.color
 *       <hovered|focused|pressed>.{container.elevation,stateLayer.{color,opacity},icon.color}
 *   md.comp.fab.surface.focus.indicator.{color,thickness,outline.offset}
 *   md.comp.fab.<set>.{disabledContainer,disabledContent}       (delta)
 *   md.comp.extendedFab.<small|medium|large>.container.{height,shape} / icon.size
 *   md.comp.extendedFab.<small|medium|large>.{leadingSpace,iconLabelSpace,trailingSpace}
 *   md.comp.extendedFab.<small|medium|large>.labelText.{font,size,lineHeight,tracking,weight,type}
 *   md.comp.extendedFab.<primary|secondary|tertiary>.
 *       container.{color,shadowColor,elevation} / icon.color / labelText.color
 *       <hovered|focused|pressed>.{container.elevation,stateLayer.{color,opacity},
 *                                  labelText.color,icon.color}
 *   md.comp.extendedFab.<primaryContainer|secondaryContainer|tertiaryContainer>.
 *       container.{color,shadowColor,elevation} / icon.color / labelText.color
 *       <hovered|focused|pressed>.{container.elevation,stateLayer.{color,opacity},
 *                                  labelText.color,icon.color}
 *
 * Every extended `labelText` TYPOGRAPHY row is published as its five column
 * leaves plus the `type` aggregate derived from exactly those columns.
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

/**
 * The hub namespace `md.comp.fab` — the registration key / override address
 * `comp.fab.*`.
 */
export const FAB_SPEC_TOKEN_NAME = 'fab'

/** The hub namespace `md.comp.extended-fab` → `comp.extendedFab.*`. */
export const EXTENDED_FAB_TOKEN_NAME = 'extendedFab'

/**
 * The public `size` prop's rows. Icon-only: small 40 / regular 56 / medium
 * 80 / large 96. Labeled (`md.comp.extended-fab`): small 56 / medium 80 /
 * large 96; `regular` aliases the 56dp labeled small form. `extended` is the
 * deprecated 56dp labeled alias (former API name).
 */
export type FabSizeToken = 'small' | 'regular' | 'medium' | 'large' | 'extended'

/** The public `variant` prop's values (legacy container aliases + tone styles). */
export type FabVariantToken
  = | 'primary'
    | 'secondary'
    | 'tertiary'
    | 'surface'
    | 'primaryTone'
    | 'secondaryTone'
    | 'tertiaryTone'

/**
 * The hub's color-set ids under both namespaces (`md.comp.fab.<id>` /
 * `md.comp.extended-fab.<id>`, camelCased): the three plain Expressive tone
 * sets, their `*-container` tonal sets, and the baseline surface set.
 */
export type FabColorSetName
  = | 'primary'
    | 'secondary'
    | 'tertiary'
    | 'primaryContainer'
    | 'secondaryContainer'
    | 'tertiaryContainer'
    | 'surface'

/**
 * The API `variant` value → the hub set it means. The legacy names keep
 * their tonal-container meaning; the additive `*Tone` names select the plain
 * Expressive tone sets (hub `md.comp.fab.primary` etc.).
 */
export const FAB_COLOR_SET: Record<FabVariantToken, FabColorSetName> = {
  primary: 'primaryContainer',
  secondary: 'secondaryContainer',
  tertiary: 'tertiaryContainer',
  surface: 'surface',
  primaryTone: 'primary',
  secondaryTone: 'secondary',
  tertiaryTone: 'tertiary',
}

/**
 * One FAB interaction row (`hovered` / `focused` / `pressed` in the
 * `md.comp.fab.*` sets): the state's container elevation, its state layer and
 * the state's icon color, each its own row.
 */
export interface FabSpecInteractionTokenContract {
  readonly container: { readonly elevation: ElevationRow }
  readonly stateLayer: { readonly color: StaticColor, readonly opacity: number }
  readonly icon: { readonly color: StaticColor }
}

/**
 * The baseline surface set's focus-indicator rows. `thickness`/`offset` are
 * the sys `null` rows (neither pinned snapshot publishes a number), so a read
 * of `null` means "no ring" while a theme assignment is still consumed.
 */
export interface FabSpecFocusIndicatorTokenContract {
  readonly color: StaticColor
  readonly thickness: number | null
  readonly outline: { readonly offset: number | null }
}

/** One `md.comp.fab.<primary|secondary|tertiary|…-container|surface>` color set (16 applied rows). */
export interface FabSpecColorwayTokenContract {
  readonly container: {
    readonly color: StaticColor
    /**
     * Hub `container.shadow-color` (md.sys.color.shadow — neutral tone 0,
     * #000000, the color the elevation strings bake in).
     */
    readonly shadowColor: StaticColor
    readonly elevation: ElevationRow
  }
  /** `md.comp.fab.*.icon.color` — the Icon's Canvas paint. */
  readonly icon: { readonly color: StaticColor }
  readonly hovered: FabSpecInteractionTokenContract
  readonly focused: FabSpecInteractionTokenContract
  readonly pressed: FabSpecInteractionTokenContract
  /** Delta (no hub row): on-surface @0.12 — md.sys.state default. */
  readonly disabledContainer: StaticColor
  /** Delta (no hub row): on-surface @0.38 — md.sys.state default. */
  readonly disabledContent: StaticColor
  /**
   * Only the baseline surface set publishes these rows (see
   * `FabSurfaceColorwayTokenContract`).
   */
  readonly focus?: { readonly indicator: FabSpecFocusIndicatorTokenContract }
}

/**
 * The baseline surface set, which additionally publishes the
 * `focus.indicator.*` rows (the \*-container sets publish none, and the plain
 * primary/secondary/tertiary sets mark theirs [Deprecated]).
 */
export interface FabSurfaceColorwayTokenContract extends FabSpecColorwayTokenContract {
  readonly focus: { readonly indicator: FabSpecFocusIndicatorTokenContract }
}

/** One icon-only size set's LENGTH + SHAPE rows. */
export interface FabSpecSizeTokenContract {
  readonly container: {
    readonly height: number
    readonly width: number
    readonly shape: CornerToken
  }
  readonly icon: { readonly size: number }
}

/** `md.comp.fab.*` — the FAB family's public value contract. */
export interface FabSpecTokenContract {
  /** `md.comp.fab.container.*` — the REGULAR 56dp set. */
  readonly container: { height: number, width: number, shape: CornerToken }
  readonly icon: { size: number }
  /** `md.comp.fab.small.*` — the unpublished 40dp set (androidx pinned). */
  readonly small: FabSpecSizeTokenContract
  /** `md.comp.fab.medium.*` — the 80dp set. */
  readonly medium: FabSpecSizeTokenContract
  /** `md.comp.fab.large.*` — the 96dp set. */
  readonly large: FabSpecSizeTokenContract
  readonly primary: FabSpecColorwayTokenContract
  readonly secondary: FabSpecColorwayTokenContract
  readonly tertiary: FabSpecColorwayTokenContract
  readonly primaryContainer: FabSpecColorwayTokenContract
  readonly secondaryContainer: FabSpecColorwayTokenContract
  readonly tertiaryContainer: FabSpecColorwayTokenContract
  readonly surface: FabSurfaceColorwayTokenContract
}

/**
 * One extended `md.comp.extended-fab.*` interaction row: the state's
 * container elevation, state layer and the label/icon content colors.
 */
export interface ExtendedFabInteractionTokenContract {
  readonly container: { readonly elevation: ElevationRow }
  readonly stateLayer: { readonly color: StaticColor, readonly opacity: number }
  readonly labelText: { readonly color: StaticColor }
  readonly icon: { readonly color: StaticColor }
}

/** One applied `md.comp.extended-fab.<…-container>` color set (20 rows). */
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

/**
 * The extended `label-text` TYPOGRAPHY row: five columns + the derived
 * aggregate.
 */
export interface ExtendedFabLabelTextTokenContract {
  readonly font: string | null
  readonly size: number
  readonly lineHeight: number
  readonly tracking: number
  readonly weight: NonNullable<TextStyle['fontWeight']>
  /** DERIVED from exactly the five columns above. */
  readonly type: TextStyle
}

/**
 * One `md.comp.extended-fab.<size>.*` set. The container HUGS its content —
 * the hub publishes no width row.
 */
export interface ExtendedFabSizeTokenContract {
  readonly container: { readonly height: number, readonly shape: CornerToken }
  readonly icon: { readonly size: number }
  readonly leadingSpace: number
  readonly iconLabelSpace: number
  readonly trailingSpace: number
  readonly labelText: ExtendedFabLabelTextTokenContract
}

/**
 * `md.comp.extended-fab.*` — the labeled form's public value contract (the
 * three size sets, the three plain TONE sets and the three TONAL container
 * sets).
 */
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

/**
 * The disabled pair every colorway shares (md.sys.state defaults; no disabled
 * rows exist in any hub FAB/extended-fab set — see the header).
 */
const DISABLED_CONTAINER = derive(md => withAlpha(md.sys.color.onSurface(), 0.12))
const DISABLED_CONTENT = derive(md => withAlpha(md.sys.color.onSurface(), 0.38))

const SMALL_LABEL_COLUMNS = columnsAt('small', 'labelText')
const MEDIUM_LABEL_COLUMNS = columnsAt('medium', 'labelText')
const LARGE_LABEL_COLUMNS = columnsAt('large', 'labelText')

/**
 * `md.comp.extended-fab.small.label-text = md.sys.typescale.title-medium`,
 * `md.comp.extended-fab.medium.label-text = title-large`,
 * `md.comp.extended-fab.large.label-text = headline-small` (hub rows; the
 * vendored androidx per-size token files publish no typography).
 */
const SMALL_LABEL_ROLE: TypeRole = 'titleMedium'
const MEDIUM_LABEL_ROLE: TypeRole = 'titleLarge'
const LARGE_LABEL_ROLE: TypeRole = 'headlineSmall'

/**
 * One `md.comp.fab` interaction row: the state's elevation + state layer +
 * icon color (hub rows; the icon color equals the state layer color).
 */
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

/**
 * One `md.comp.fab` color set. `container` is the hub's container ROLE,
 * `content` the matching on-* role — `icon.color` and every
 * `state-layer.color` are the same role in a FAB set (hub States: "the state
 * layer color is the same as the icon color").
 */
function colorway(
  container: RoleName,
  content: RoleName,
): ComponentDefaults<FabSpecColorwayTokenContract> {
  return {
    container: {
      color: colorRef(container),
      // Hub container.shadow-color = md.sys.color.shadow; scrim is the
      // recorded role substitute (see the header).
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

/**
 * The baseline surface set, which additionally publishes the focus-indicator
 * rows (see the header).
 */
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

/** One `md.comp.extended-fab` interaction row (label AND icon content). */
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

/**
 * `md.comp.fab.*` — the FAB family's token definitions, checked against the
 * contract above.
 */
export const FAB_SPEC_TOKENS: ComponentDefaults<FabSpecTokenContract> = {
  // md.comp.fab.container.{height,width,shape} = 56dp / 56dp / corner.large.
  container: { height: 56, width: 56, shape: 'large' },
  // md.comp.fab.icon.size = 24dp.
  icon: { size: 24 },
  // The hub omits a small token set ("The small FAB is still available, but
  // no longer recommended"). Height/width/icon and the shape come from
  // pinned FabSmallTokens.kt: 40/40/24 and CornerMedium (12dp). The hub
  // publishes no small shape row, so androidx supplies it.
  small: {
    container: { height: 40, width: 40, shape: 'medium' },
    icon: { size: 24 },
  },
  // md.comp.fab.medium.container.{height,width,shape} / medium.icon.size =
  // 80 / 80 / corner.large-increased (20dp) / 28; FabMediumTokens.kt has its
  // shape line commented out, so the hub row supplies it.
  medium: {
    container: { height: 80, width: 80, shape: 'largeIncreased' },
    icon: { size: 28 },
  },
  // md.comp.fab.large.container.{height,width,shape} / large.icon.size.
  large: {
    container: { height: 96, width: 96, shape: 'extraLarge' },
    icon: { size: 36 },
  },
  // md.comp.fab.primary.* — the Expressive plain TONE style.
  primary: colorway('primary', 'onPrimary'),
  // md.comp.fab.secondary.*
  secondary: colorway('secondary', 'onSecondary'),
  // md.comp.fab.tertiary.*
  tertiary: colorway('tertiary', 'onTertiary'),
  // md.comp.fab.primary-container.* — the hub's tonal default color style.
  primaryContainer: colorway('primaryContainer', 'onPrimaryContainer'),
  // md.comp.fab.secondary-container.*
  secondaryContainer: colorway('secondaryContainer', 'onSecondaryContainer'),
  // md.comp.fab.tertiary-container.*
  tertiaryContainer: colorway('tertiaryContainer', 'onTertiaryContainer'),
  // md.comp.fab.surface.* — baseline style; icon.color = primary.
  surface: surfaceColorway(),
}

/**
 * `md.comp.extended-fab.*` — the labeled form's token definitions (the three
 * size sets + the three tone and three tonal color sets).
 */
export const EXTENDED_FAB_TOKENS: ComponentDefaults<ExtendedFabTokenContract> = {
  // md.comp.extended-fab.small.* = 56dp, corner.large, icon 24, 16/8/16,
  // label-text title-medium.
  small: {
    container: { height: 56, shape: 'large' },
    icon: { size: 24 },
    leadingSpace: 16,
    iconLabelSpace: 8,
    trailingSpace: 16,
    labelText: typescaleColumns(SMALL_LABEL_ROLE, SMALL_LABEL_COLUMNS),
  },
  // md.comp.extended-fab.medium.* = 80dp, corner.large-increased (20dp),
  // icon 28, 26/12/26, label-text title-large. ExtendedFabMediumTokens.kt has
  // its shape line commented out, so the hub row supplies it; androidx's
  // icon-label space is 16 while the page publishes 12, and the page wins.
  medium: {
    container: { height: 80, shape: 'largeIncreased' },
    icon: { size: 28 },
    leadingSpace: 26,
    iconLabelSpace: 12,
    trailingSpace: 26,
    labelText: typescaleColumns(MEDIUM_LABEL_ROLE, MEDIUM_LABEL_COLUMNS),
  },
  // md.comp.extended-fab.large.* = 96dp, corner.extra-large, icon 36, 28/16/28,
  // label-text headline-small.
  large: {
    container: { height: 96, shape: 'extraLarge' },
    icon: { size: 36 },
    leadingSpace: 28,
    iconLabelSpace: 16,
    trailingSpace: 28,
    labelText: typescaleColumns(LARGE_LABEL_ROLE, LARGE_LABEL_COLUMNS),
  },
  // md.comp.extended-fab.<primary|secondary|tertiary>.* — plain TONE styles.
  primary: extendedColorway('primary', 'onPrimary'),
  secondary: extendedColorway('secondary', 'onSecondary'),
  tertiary: extendedColorway('tertiary', 'onTertiary'),
  // md.comp.extended-fab.<primary-container|secondary-container|tertiary-container>.*
  primaryContainer: extendedColorway('primaryContainer', 'onPrimaryContainer'),
  secondaryContainer: extendedColorway('secondaryContainer', 'onSecondaryContainer'),
  tertiaryContainer: extendedColorway('tertiaryContainer', 'onTertiaryContainer'),
}

/**
 * The resolved geometry + label style of one rendered form — the single
 * derivation both `Fab` and the tests read. A LABELED form uses the
 * `md.comp.extended-fab` size sets (56dp `small`, 80dp `medium`, 96dp
 * `large`, with `regular`/`extended` aliasing the 56dp labeled form); an
 * icon-only form uses `md.comp.fab`'s own sets (40/56/80/96), with
 * `extended` collapsing to the REGULAR 56dp row. A controlled expand/collapse
 * does not use that icon-only row: [[extendedMorphMetrics]] keeps the
 * extended tier's height (small 56, not the deprecated 40dp small FAB).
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

/**
 * Resolves one form's metrics through the component token trees (the
 * `listItemColors` resolver pattern: read it inside a `computed` where it must
 * be reactive).
 */
export function fabMetrics(
  fab: ComponentTokenTree<FabSpecTokenContract>,
  extended: ComponentTokenTree<ExtendedFabTokenContract>,
  size: FabSizeToken,
  labeled: boolean,
): FabMetrics {
  if (labeled) {
    // `regular`/`extended` are the 56dp labeled alias (legacy names).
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
 * The extended size row a controlled expand/collapse morphs (`regular` and
 * `extended` alias small). AndroidX `Small/Medium/LargeExtendedFabMinimumWidth`
 * is that row's container height, so the collapsed form is a square of the
 * same height — the hub's "same height as the FAB" — not `md.comp.fab.small`
 * (40dp, no longer recommended).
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
 * Geometry of a controlled extended FAB. Expanded hugs its content on the
 * extended size row; collapsed is the square of that row's height, with the
 * same padding so the icon stays put while the width springs and the label
 * fades. `type` stays on the collapsed row so the fading label keeps its
 * typography until it unmounts.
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

/**
 * One interaction row's accessors (a uniform view over the two namespaces'
 * differently-shaped state rows).
 */
export interface FabStateAccessors {
  readonly container: { readonly elevation: () => ElevationRow }
  readonly stateLayer: { readonly color: () => StaticColor, readonly opacity: () => number }
  readonly icon: { readonly color: () => StaticColor }
  readonly label: { readonly color: () => StaticColor }
}

/** The color accessors one rendered FAB form reads — `fabColorSources`. */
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

/**
 * One focus-indicator row's accessors (the values are sys `null`s unless a
 * theme assigns them).
 */
export interface FabFocusIndicatorAccessors {
  readonly color: () => StaticColor | undefined
  readonly thickness: () => number | null | undefined
  readonly outline: { readonly offset: () => number | null | undefined }
}

/**
 * The color rows one rendered form reads.
 *
 * An ICON-ONLY form reads `md.comp.fab.<set>` (the API `variant` mapped through
 * `FAB_COLOR_SET`). A LABELED form reads the SEPARATE
 * `md.comp.extended-fab.<set>` color rows (container/icon/label), so an
 * extended-set override cannot leak into the icon-only form and vice versa. The
 * hub publishes NO `md.comp.extended-fab.surface` set, so the labeled surface
 * form keeps the `comp.fab.surface` colors and its `icon.color` doubles as the
 * label color (recorded delta).
 *
 * `disabledContainer`/`disabledContent` always come from the `comp.fab.<set>`
 * tree: they are the recorded md.sys.state DELTA (no disabled rows exist in
 * either hub namespace), not a hub row of either set.
 *
 * The per-state `icon`/`label` accessors exist so the renderer's hover/focus/
 * pressed signals reach the hub's per-state content rows instead of leaving
 * them as dead leaves.
 */
export function fabColorSources(
  fab: ComponentTokenTree<FabSpecTokenContract>,
  extended: ComponentTokenTree<ExtendedFabTokenContract> | null,
  variant: FabVariantToken,
  labeled: boolean,
): FabColorAccessors {
  const setName = FAB_COLOR_SET[variant]
  const base = fab[setName]
  // No md.comp.extended-fab.surface set exists: the labeled surface form keeps
  // the fab surface colors (recorded delta).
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
 * The focus style of the hub's `focus.indicator.*` rows: no ring while the
 * sys thickness/offset rows stay `null` (the pinned snapshots publish no
 * numbers), the assigned rows otherwise. Only the baseline `surface` colorway
 * publishes the group, so the other colorways resolve to `{}` unless a theme
 * assigns one.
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
