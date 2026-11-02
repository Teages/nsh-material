/**
 * Fab design data (L1), moved here from ./tokens.json — every key,
 * value and provenance record is preserved, including `$comment` and `source`.
 * The schema below is the data contract: a value edit changes one field, a
 * structural edit fails `nsh check` until the schema says which rows the
 * renderer and its tests may rely on.
 *
 * md.comp.fab.* + md.comp.extended-fab.* — provenance, the recorded hub/androidx deltas, the deprecated + notExposed rows, and the NON-TOKEN engineering measurements/behavior. Every APPLIED design row is a component TOKEN in ./tokens.ts under the hub's own row names: namespace comp.fab.* (registration key 'fab') and comp.extendedFab.* (registration key 'extendedFab'). There is exactly ONE definition per namespace — no compatibility tree, no mirrored size/elevation blocks. Transcribed from the hub components/floating-action-button/specs.md + components/extended-fab/specs.md snapshots (2026-05-18) and cross-checked against the vendored androidx material3 v0_14_0 token files (FloatingActionButton.kt + tokens/Fab*Tokens.kt + ExtendedFab*Tokens.kt; no vendored FabTertiaryContainerTokens.kt or ExtendedFloatingActionButton.kt). The hub wins on conflicts; every androidx delta is recorded in provenance.androidxDeltas, never silently merged.
 *
 * Data only: type-only imports, no theme reads, no functions — the resolver
 * layer (./tokens.ts, ./index.tsx) projects these rows into `md.comp.*`
 * nodes. Plain objects, arrays and scalars keep the file JSON-exportable for
 * the future Rust data migration.
 */

import type { CornerToken, ElevationLevel, TypeRole } from '../../foundation/theme'

/** The shape every row of this family's design data must keep. */
interface FabTokenData {
  $comment: string
  version: number
  source: {
    hub: string
    androidx: string
  }
  provenance: {
    sizes: string
    colorways: string
    extendedColorSets: string
    extendedSizes: string
    elevation: string
    stateLayers: string
    shadowColor: string
    focusIndicator: string
    typography: string
    variantMapping: string
    surfaceLabel: string
    androidxDeltas: string
    disabled: string
  }
  apiMapping: {
    '$comment': string
    'size.medium': string
    'size.large': string
    'size.extended': string
    'labeled.medium+label': string
    'labeled.large+label': string
    'labeled.surface': string
    'collapsed.extended': string
    'colorway.primary': string
    'colorway.secondary / tertiary': string
    'colorway.surface': string
  }
  notExposed: {
    $comment: string
    mediumFab80: {
      source: string
      height: number
      width: number
      iconSize: number
      shape: CornerToken | 'full'
      whyNotExposed: string
    }
    extendedMedium80: {
      source: string
      height: number
      iconSize: number
      shape: CornerToken | 'full'
      leadingSpace: number
      iconLabelSpace: number
      trailingSpace: number
      typeRole: TypeRole
      whyNotExposed: string
    }
    baselineExtendedFab: {
      source: string
      height: number
      iconSize: number
      shape: CornerToken | 'full'
      leadingSpace: number
      iconLabelSpace: number
      trailingSpace: number
      typeRole: TypeRole
      whyNotExposed: string
    }
    plainColorStyles: {
      source: string
      container: string
      content: string
      stateLayer: string
      elevation: string
      whyNotExposed: string
    }
    extendedSurface: {
      source: string
      whyNotExposed: string
    }
    surfaceTintLayer: {
      source: string
      whyNotExposed: string
    }
  }
  behavior: {
    $comment: string
    pressScale: number
    pressScaleSource: string
    pressFeedback: string
    contentStates: string
    elevationTransition: string
    disabledElevation: {
      level: ElevationLevel
      source: string
      shadowDropped: string
    }
    minTouchTarget: string
    extendedAnatomy: string
    textWrap: string
    expandCollapse: string
    animatedFab: string
  }
}

/** `fab` design data — values transcribed with their sources in the records below. */
export const FAB_TOKEN_DATA = {
  $comment: 'md.comp.fab.* + md.comp.extended-fab.* — provenance, the recorded hub/androidx deltas, the deprecated + notExposed rows, and the NON-TOKEN engineering measurements/behavior. Every APPLIED design row is a component TOKEN in ./tokens.ts under the hub\'s own row names: namespace comp.fab.* (registration key \'fab\') and comp.extendedFab.* (registration key \'extendedFab\'). There is exactly ONE definition per namespace — no compatibility tree, no mirrored size/elevation blocks. Transcribed from the hub components/floating-action-button/specs.md + components/extended-fab/specs.md snapshots (2026-05-18) and cross-checked against the vendored androidx material3 v0_14_0 token files (FloatingActionButton.kt + tokens/Fab*Tokens.kt + ExtendedFab*Tokens.kt; no vendored FabTertiaryContainerTokens.kt or ExtendedFloatingActionButton.kt). The hub wins on conflicts; every androidx delta is recorded in provenance.androidxDeltas, never silently merged.',
  version: 3,
  source: {
    hub: 'md3-reference-hub docs/components/floating-action-button/specs.md — md.comp.fab (regular, 4 rows), md.comp.fab.small (deprecated 4), md.comp.fab.medium (4), md.comp.fab.large (4), md.comp.fab.(primary-container|secondary-container|tertiary-container) (16 rows each), md.comp.fab.(primary|secondary|tertiary) (35 rows each, NEW plain styles — not exposed), md.comp.fab.surface (29); docs/components/extended-fab/specs.md — md.comp.extended-fab.(small|medium|large) (7 rows each), md.comp.extended-fab (baseline, 7), md.comp.extended-fab.(primary-container|secondary-container|tertiary-container) (20 rows each), md.comp.extended-fab.(primary|secondary|tertiary) (46 each), md.comp.extended-fab.surface (38), md.comp.extended-fab.branded (34)',
    androidx: 'androidx-material3 (pinned snapshot fee45fa4) FloatingActionButton.kt + tokens/FabBaselineTokens.kt, FabSmallTokens.kt, FabMediumTokens.kt, FabLargeTokens.kt, FabPrimaryContainerTokens.kt, FabSecondaryContainerTokens.kt, ExtendedFabSmallTokens.kt, ExtendedFabMediumTokens.kt, ExtendedFabLargeTokens.kt, ExtendedFabPrimaryTokens.kt — all v0_14_0 generated files; there is NO vendored FabTertiaryContainerTokens.kt and no ExtendedFloatingActionButton.kt, so the tertiary color set is validated against the identical-row primary/secondary sets and the hub table, and the per-size label typography comes from the hub rows (the vendored token files publish none — ExtendedFabPrimaryTokens.LabelTextFont = label-large belongs to the not-exposed baseline/plain set)',
  },
  provenance: {
    sizes: 'md.comp.fab.container.{height,width,shape} = 56dp / 56dp / md.sys.shape.corner.large; md.comp.fab.icon.size = 24dp; md.comp.fab.large.container.{height,width,shape} = 96dp / 96dp / corner.extra-large and large.icon.size = 36dp. androidx FloatingActionButtonDefaults.size()/FabBaselineTokens/FabLargeTokens agree on the container rows. The hub\'s deprecated md.comp.fab.small (40dp) set is not published; the token paths live at comp.fab.{container,icon,large}.*.',
    colorways: 'md.comp.fab.<primary-container|secondary-container|tertiary-container>.container.{color,shadow-color,elevation} + icon.color (4 enabled rows each) and <hovered|focused|pressed>.{container.elevation,state-layer.color,state-layer.opacity,icon.color} (4 per state → 16 applied rows); md.comp.fab.surface carries the same shape plus the focus-indicator rows. Paths: comp.fab.<primaryContainer|secondaryContainer|tertiaryContainer|surface>.*. androidx FabPrimaryContainerTokens/FabSecondaryContainerTokens agree on every row (ContainerColor, ContainerElevation Level3, HoveredContainerElevation Level4, Focused/PressedContainerElevation Level3, the three per-state icon colors equal to the rest icon color); no tertiary token file is vendored (the hub\'s identical-row table applies).',
    extendedColorSets: 'md.comp.extended-fab.<primary-container|secondary-container|tertiary-container>.* are a SEPARATE namespace/set family (path comp.extendedFab.<set>.*): container.{color,shadow-color,elevation} + label-text.color + icon.color (5 enabled rows) and <hovered|focused|pressed>.{container.elevation,state-layer.color,state-layer.opacity,label-text.color,icon.color} (5 per state → 20 rows). The labeled Fab reads its container/icon/label colors from THESE rows through fabColorSources (an extended-set override cannot leak into an icon-only FAB and vice versa).',
    extendedSizes: 'md.comp.extended-fab.small.* = 56dp, corner.large, icon 24dp, leading/icon-label/trailing 16/8/16, label-text md.sys.typescale.title-medium; md.comp.extended-fab.large.* = 96dp, corner.extra-large, icon 36dp, 28/16/28, label-text headline-small. The extended size sets publish NO container.width — the container hugs its content (hub extended-FAB guidelines: avoid wrapping/truncating the label). Paths: comp.extendedFab.{small,large}.*.',
    elevation: 'md.comp.fab.*.container.elevation = md.sys.elevation.level3 (rest); <hovered>.container.elevation = level4; <focused>/<pressed>.container.elevation = level3 — identical in all four fab sets and all three extended sets (androidx elevation() Level3 rest / Level4 hover agree). The FAB sets KEEP the hover elevation, unlike the button sets where the hub marked it obsolete.',
    stateLayers: 'Each set publishes per-state rows: <hovered|focused|pressed>.state-layer.{color,opacity}; the color equals the set\'s icon color in every FAB/extended set (hub States: \'the state layer color is the same as the icon color\'), the opacity references md.sys.state.<hover|focus|pressed>.state-layer-opacity (0.08 / 0.10 / 0.10). The pressed row IS the native ripple\'s color+alpha and the ported ink\'s color. The per-state CONTENT rows (comp.fab.<set>.<state>.icon.color and the extended sets\' <state>.icon.color / <state>.label-text.color) are CONSUMED: the renderer folds hover/focus/press into signals and paints the Icon/label from the matching row (host state styles cannot restyle a child, so the signal is what reaches the row).',
    shadowColor: 'Every applied color set publishes container.shadow-color = md.sys.color.shadow in the hub. The leaf references md.sys.color.shadow — a real role in the 35-role baseline scheme (neutral tone 0, #000000, the value the elevation strings bake in). The leaf is CONSUMED by the renderer through shadowWithColor(boxShadow, shadowColor) (the snackbar/menu channel): a themed shadow color repaints the shadow instead of being a dead node. Same for the extended sets.',
    focusIndicator: 'Only the baseline md.comp.fab.surface set publishes non-deprecated focus.indicator rows: color = md.sys.color.secondary, thickness = md.sys.state.focus-indicator.thickness, outline.offset = md.sys.state.focus-indicator.outer-offset. Both sys rows are published by NEITHER pinned snapshot: they stay addressable nulls (no ring by default; a theme assignment is consumed through fabFocusIndicator). The plain primary/secondary/tertiary sets mark theirs [Deprecated]; the *-container and extended sets publish none.',
    typography: 'The extended label-text TYPOGRAPHY row is published as its five COLUMN rows (font/size/line-height/tracking/weight referencing md.sys.typescale.<role>.<field>) plus the `type` aggregate DERIVED from exactly those columns (textStyleFromColumns). extended-fab.small = title-medium (16/24, w500); extended-fab.large = headline-small (24/32, w400).',
    variantMapping: 'The API `variant` prop predates the Expressive rename and maps through FAB_COLOR_SET: primary→primaryContainer, secondary→secondaryContainer, tertiary→tertiaryContainer, surface→surface. No fake comp.fab.primary/secondary/tertiary set is exposed (the hub\'s plain 35-row color styles are notExposed; their names collide with the legacy API names).',
    surfaceLabel: 'There is NO md.comp.extended-fab.surface set. The labeled surface form therefore keeps the comp.fab.surface colors (container/icon) and, having no extended label-text row, uses its icon.color as the label color — an explicit delta, not an invented comp.extendedFab.surface set. Recorded in apiMapping[\'labeled.surface\'].',
    androidxDeltas: 'The vendored androidx v0_14_0 token files disagree with the hub on THREE per-size rows; the hub wins and the applied values are the hub\'s, never silently merged: (1) tokens/FabLargeTokens.kt IconSize = 32dp and tokens/ExtendedFabLargeTokens.kt IconSize = 32dp vs the hub\'s md.comp.fab.large.icon.size = md.comp.extended-fab.large.icon.size = 36dp; (2) ExtendedFabLargeTokens.IconLabelSpace = 20dp vs the hub\'s md.comp.extended-fab.large.icon-label-space = 16dp; (3) ExtendedFabMediumTokens.IconLabelSpace = 16dp vs the hub\'s extended-fab.medium.icon-label-space = 12dp (the 80dp set is notExposed either way). FabMediumTokens / ExtendedFabMediumTokens also comment out ShapeKeyTokens.CornerLargeIncreased with a TODO — the hub\'s md.sys.shape.corner.large-increased is used. Every color/elevation row agrees: FabPrimaryContainerTokens/FabSecondaryContainerTokens ContainerColor, ContainerElevation Level3, HoveredContainerElevation Level4, Focused/PressedContainerElevation Level3 and the three per-state icon colors (identical to the rest icon color).',
    disabled: 'No FAB or extended-fab set publishes disabled rows, and hub accessibility says \'Don\'t disable the FAB. If the action represented in the FAB is unavailable, the FAB shouldn\'t appear.\' The `disabled` prop survives for API compatibility (fab-menu): comp.fab.<set>.disabledContainer = on-surface @0.12 and disabledContent = on-surface @0.38, the md.sys.state defaults (derivations in ./tokens.ts). The extended sets publish no disabled rows, so the labeled form reads the same comp.fab.<set> delta. The level-0 disabled shadow is the Button elevated precedent, recorded in behavior.disabledElevation.',
  },
  apiMapping: {
    '$comment': 'The hub\'s Expressive update renamed primary→primary-container and re-laddered the sizes (regular 56 / medium 80 / large 96; small deprecated). The component API keeps its legacy VARIANT names (primary/secondary/tertiary mean the hub\'s *-container sets); these entries pin what each API value means. The token paths themselves use the hub\'s row names (comp.fab.* / comp.extendedFab.*) — see ./tokens.ts.',
    'size.medium': 'md.comp.fab (the regular/default 56dp FAB — the hub\'s \'FAB\' variant IS the API\'s medium; the hub\'s 80dp set md.comp.fab.medium is notExposed)',
    'size.large': 'md.comp.fab.large',
    'size.extended': 'md.comp.extended-fab.small — the 56dp labeled form (the API has no 80dp slot for extended-fab.medium)',
    'labeled.medium+label': 'md.comp.extended-fab.small — the smallest official labeled form is 56dp (there is no 40dp extended set)',
    'labeled.large+label': 'md.comp.extended-fab.large',
    'labeled.surface': 'md.comp.fab.surface — the hub publishes no md.comp.extended-fab.surface set, so a labeled surface FAB keeps the fab surface colors; with no extended label-text row its icon.color is the label color (recorded delta)',
    'collapsed.extended': 'md.comp.fab (the regular 56dp row) — androidx\'s baseline pair: a collapsed ExtendedFloatingActionButton uses FabBaselineTokens.ContainerWidth',
    'colorway.primary': 'md.comp.fab.primary-container — the hub\'s DEFAULT color style (\'Primary container & On primary container (default)\'). The API\'s \'primary\' name predates the hub\'s rename of primary→primary-container, so it keeps meaning the container colorway',
    'colorway.secondary / tertiary': 'md.comp.fab.(secondary|tertiary)-container — same reasoning as primary',
    'colorway.surface': 'md.comp.fab.surface — hub: baseline color style, \'Not recommended with expressive FABs\'; kept for backward compatibility',
  },
  notExposed: {
    $comment: 'Official token sets/rows transcribed for completeness with no slot in the backward-compatible API or no consumer — exposing them is a separate API decision. Each entry records the reason.',
    mediumFab80: {
      source: 'md.comp.fab.medium.* — the NEW Expressive medium FAB (guidelines: \'Medium FAB (most recommended)\')',
      height: 80,
      width: 80,
      iconSize: 28,
      shape: 'largeIncreased',
      whyNotExposed: 'the API\'s `medium` predates the Expressive ladder and means the regular 56dp FAB; adding an 80dp slot would change every existing size="medium" caller',
    },
    extendedMedium80: {
      source: 'md.comp.extended-fab.medium.* (the vendored ExtendedFabMediumTokens.kt v0_14_0 agrees on 80dp/28dp icon/26/26 spaces but publishes IconLabelSpace 16dp vs the hub\'s 12dp — see provenance.androidxDeltas)',
      height: 80,
      iconSize: 28,
      shape: 'largeIncreased',
      leadingSpace: 26,
      iconLabelSpace: 12,
      trailingSpace: 26,
      typeRole: 'titleLarge',
      whyNotExposed: 'no API size resolves to an 80dp labeled form (size="medium" + label uses extended-fab.small 56dp, size="large" + label uses extended-fab.large 96dp)',
    },
    baselineExtendedFab: {
      source: 'md.comp.extended-fab (Extended FAB - Size - Baseline — \'For baseline extended FABs. For expressive, use the small extended FAB token set md.comp.extended-fab.small instead.\'; the vendored ExtendedFabPrimaryTokens.kt v0_103 publishes the same 56dp/corner-large/label-large shape)',
      height: 56,
      iconSize: 24,
      shape: 'large',
      leadingSpace: 16,
      iconLabelSpace: 12,
      trailingSpace: 20,
      typeRole: 'labelLarge',
      whyNotExposed: 'the hub directs expressive consumers to md.comp.extended-fab.small, which is what the API\'s `extended`/label forms apply (12/20 gap vs 8/16 spaces would change the current geometry); recorded with values, not applied',
    },
    plainColorStyles: {
      source: 'md.comp.fab.(primary|secondary|tertiary) + md.comp.extended-fab.(primary|secondary|tertiary) — NEW Expressive color styles (hub color section: \'New primary, secondary, and tertiary color styles were created to match the corresponding color roles\')',
      container: 'md.sys.color.(primary|secondary|tertiary)',
      content: 'md.sys.color.on-(primary|secondary|tertiary)',
      stateLayer: 'same on-* color (hub FAB states: \'the state layer color is the same as the icon color\')',
      elevation: 'level3 rest / level4 hover / level3 focus / level3 pressed (identical shape to the *-container sets)',
      whyNotExposed: 'the API\'s \'primary/secondary/tertiary\' names are taken by the container colorways (the hub\'s renamed defaults); one name carrying both meanings would break every existing caller',
    },
    extendedSurface: {
      source: 'the hub publishes NO md.comp.extended-fab.surface set (the extended-fab sets are primary-container / secondary-container / tertiary-container, plus the baseline/plain sets)',
      whyNotExposed: 'no such hub set exists to transcribe; the labeled surface form keeps the comp.fab.surface colors (see provenance.surfaceLabel). Inventing comp.extendedFab.surface would be a fake spec row.',
    },
    surfaceTintLayer: {
      source: 'md.comp.fab.surface.container.surface-tint-layer.color / md.comp.extended-fab.surface.container.surface-tint-layer.color = md.sys.color.surface-tint',
      whyNotExposed: 'hub-deprecated (\'Deprecated as part of the update from opacity based surfaces to tonal surfaces … please use the desired surface role directly as the container color\') — the container role is used directly',
    },
  },
  behavior: {
    $comment: 'NOT token rows — the renderer\'s motion/feedback decisions and the recorded deltas.',
    pressScale: 0.97,
    pressScaleSource: 'NOT a hub token — the previous build\'s Expressive press squash (scale 0.97, fast spatial spring, ./motion the scoped fastSpatial spring (md.sys.motion.spring.fast.spatial)), kept for parity. The FAB token sets define NO pressed shape, so unlike Button there is no corner morph. Read by ./index.tsx (Fab + AnimatedFab) and by fab-menu.',
    pressFeedback: 'single ripple strategy (./ripple header): Android native android.ripple at the pressed state-layer row\'s own alpha (comp.fab.<set>.pressed.stateLayer.opacity); the ported ink on every other platform; hover/focus state layers on every platform blend at their own state-layer.opacity rows',
    contentStates: 'the content color is state-driven: the renderer tracks hover/focus/press signals and paints the Icon/label from comp.fab.<set>.<state>.icon.color (icon-only) or the extended set\'s <state>.icon.color + <state>.label-text.color (labeled). All defaults equal the rest color, so the states are visually identical unless a theme overrides a row (nsh host state styles cannot restyle a child, which is why the signal exists).',
    elevationTransition: 'the rest L3 → hover L4 box-shadow transition approximates the fast.effects spring via theme.ts springTransition (documented approximation, not a transcribed token)',
    disabledElevation: {
      level: 'level0',
      source: 'NOT a hub token — the Button comp-set precedent (the elevated button drops to level0 when disabled). The renderer sets boxShadow: \'none\' directly; recorded so the deviation stays explicit.',
      shadowDropped: 'boxShadow: \'none\' in the disabled style (Fab) / the same in AnimatedFab\'s canvas (no shadow at all)',
    },
    minTouchTarget: 'md.sys a11y 48dp (sys.json) — smaller FABs lift via hitSlop',
    extendedAnatomy: 'hub extended-FAB guidelines: the icon is OPTIONAL on an extended FAB, and an extended FAB cannot show an icon WITHOUT a label; the container hugs the content (no fixed width — the extended size sets publish no width row). The API keeps `icon` optional for backward compatibility.',
    textWrap: 'hub extended-FAB guidelines: avoid wrapping or truncating the label; the container grows with the text',
    expandCollapse: 'the controlled `expanded` prop springs the width/padding (FastSpatial projection: damping 0.9 / 250 ms) and fades the label on the create/delete opacity phases (FastEffects) — one LayoutAnimation config, the floating-toolbar expandMorph mapping (AnimatedValue cannot bind width)',
    animatedFab: 'the hub FABs page\'s \'Animated\' example (the Expressive shape morph): the circle ↔ official 9-sided cookie silhouette on the shared 72-vertex grid (../loading-indicator/tokens.json officialSequence, construction src/foundation/tokens/material-shapes.json, verbatim androidx MaterialShapes.kt), drawn on a Canvas with no shadow and no state layers (CanvasProperties has no shadowOffset; the View state layers/ink need a rounded frame). Press feedback is the morph plus the shared press squash.',
  },
} satisfies FabTokenData
