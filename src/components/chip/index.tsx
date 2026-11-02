/**
 * MD3 Chip — the four official token sets (md.comp.assist-chip /
 * filter-chip / input-chip / suggestion-chip), rebuilt on the token-data
 * architecture (L1 ./tokens.json + sys.json → L2 ../../foundation/theme.ts → this
 * renderer; ../button/index.tsx is the reference implementation this follows).
 * EVERY hub row is a component token in ./tokens.ts under its own name, in
 * FOUR registration namespaces (`comp.assistChip`, `comp.filterChip`,
 * `comp.inputChip`, `comp.suggestionChip`); the JSON keeps provenance,
 * behavior, the non-token measurements (paddings/targets) and the rows that
 * are transcribed but not applied.
 *
 * ── Where every value comes from (sources cited in the JSON) ───────────
 * - Geometry: one container per set — 32dp at corner-small (8dp), 18dp
 *   icons, label-large labels, all TOKEN rows read below. Padding is
 *   per-side per the hub measurements (non-token data): 16dp at the plain
 *   edges, 8dp on a side that carries an element (icon / check / ✕), 8dp
 *   between elements (the legacy build used a uniform 16px — delta
 *   recorded in the JSON). The 32dp chip lifts to the 48dp target with
 *   hitSlop 8; the ✕ lifts its 18dp glyph to the hub's 48dp close-icon
 *   target with hitSlop 15.
 * - Colors: per-set rows — assist tints on-surface over an
 *   outline-variant outline with a primary icon and on-surface label;
 *   suggestion is the same shape with on-surface-variant content; filter
 *   fills secondary-container when selected (outline width 0) with the
 *   selected label/icon row on-secondary-container and the UNSELECTED
 *   leading icon on PRIMARY (the 2024 leading/trailing token split);
 *   input gained its own selected rows in the hub update (the icon stays
 *   mounted and recolors to primary — no check swap). Each interaction
 *   state owns its label color, icon color and state-layer color+opacity
 *   row, and the renderer reads them for the live interaction.
 * - PRESSED rows are transcribed data: the FILTER set genuinely swaps
 *   them vs hover/focus (unselected pressed ripples on-secondary-
 *   container, selected pressed ripples on-surface-variant — the checkbox
 *   pattern); assist/suggestion/input pressed rows equal their hover/focus
 *   rows.
 * - Elevated form (assist/filter/suggestion — the hub defines no elevated
 *   input set): container surface-container-low, elevation L1 rest / L2
 *   hover / L1 focus / L1 pressed, no outline. Flat chips stay level 0
 *   EXCEPT the selected flat filter chip, whose hover row lifts to L1.
 * - Disabled: on-surface @0.12 containers/outlines (selected containers
 *   fill on-surface @0.12 too), content on-surface @0.38, elevated
 *   shadow dropped (level 0 row + the Button/FAB precedent). The hub keeps
 *   color and opacity on SEPARATE rows; the renderer composes them with
 *   `withAlpha` at the consuming site, so both stay overridable.
 * - `selected` on assist/suggestion has no rows of its own — the legacy
 *   "styles as a selected filter chip" borrow resolves the filterChip
 *   selected/unselected COLORS while keeping the variant's own form ladder
 *   (recorded in the JSON's apiMapping). `selected` on input uses the input
 *   set's own rows.
 * - Unconsumed rows: `dragged.*` (no drag interaction) and `withAvatar.*`
 *   (no avatar slot) — documented in ./tokens.json. `focus.indicator.*` is
 *   WIRED through the native outline channel (`chipFocusIndicator`): the sys
 *   thickness/offset rows are the pinned nulls, so the default draws no ring
 *   and a theme assignment does.
 *
 * ── Single press-feedback strategy (Button precedent) ──────────────────
 * The chip root is the press host: Android draws the native
 * `android.ripple` (the PRESSED row color at the pressed alpha), every
 * other platform renders the ported ./ripple ink clipped by the host's
 * own 8dp-corner frame (overflow hidden). Hover/focus are flat state
 * layers on the element itself (no overlay children). The trailing ✕ is
 * its own innermost press host with the same strategy — presses reach
 * only the innermost pressable, so onDelete never triggers onPress (the
 * components.test fx-chip contract). The hub is SILENT on corner morphing
 * (its shape rows are one static 8dp corner); androidx 37.2.1 adds an
 * opt-in Expressive ladder, applied here through `shapes` for filter and
 * input chips only. The hub still wins the DEFAULT: without `shapes` a
 * chip stays 8dp at every state (see the JSON's shapeMorph block).
 *
 * ── Check motion (recorded in the JSON's motion block) ─────────────────
 * The selected check is resident: it springs in (scale + opacity,
 * SPRING_FAST_EFFECTS, ./motion's "selection pops") and fades out over
 * EXIT_OVERLAY (the §338 exit pairing). With a leading icon the two share
 * one 18dp slot (the icon hard-swaps off while a check-contract variant
 * is selected — filter plus the assist/suggestion borrow; input keeps
 * its icon). Values start from the mount state, so a chip mounted
 * selected doesn't play the entrance.
 *
 * Reactivity note: nsh re-evaluates JSX EXPRESSIONS, not component bodies
 * (the body runs once per mount) — every md.sys.color/props read sits inside a
 * JSX expression or behind a `computed`, so theme, appearance, selection
 * and interaction switches all re-resolve the colors.
 */

import type { JSX, PressEvent, ViewStyle } from 'nsh'
import type { AnimatedColor, ComponentTokenTree } from '../../foundation/component-tokens'

import type { IconName } from '../../foundation/icon'
import type { BaseTheme, ElevationRow } from '../../foundation/material-theme'
import type { CornerToken } from '../../foundation/theme'
import type { AssistChipTokenContract, ChipContainerTokenContract, FilterChipTokenContract, InputChipTokenContract, SuggestionChipTokenContract } from './tokens'
import { computed, createAnimatedValue, effect, platform, reduceMotion, signal, Text, View } from 'nsh'
import { useCompTokens } from '../../foundation/component-tokens'
import { Icon } from '../../foundation/icon'
import { useMaterialTheme } from '../../foundation/material-theme'
import { EXIT_OVERLAY, springPresetFrom } from '../../foundation/motion'
import { createRipple } from '../../foundation/ripple'
import {
  blend,
  cornerRadius,

  hitSlopForTarget,
  spring,
  springFrom,
  springTransition,
  stateLayerOpacityFrom,
  withAlpha,
} from '../../foundation/theme'
import {
  ASSIST_CHIP_TOKEN_NAME,
  ASSIST_CHIP_TOKENS,

  FILTER_CHIP_TOKEN_NAME,
  FILTER_CHIP_TOKENS,

  INPUT_CHIP_TOKEN_NAME,
  INPUT_CHIP_TOKENS,

  SUGGESTION_CHIP_TOKEN_NAME,
  SUGGESTION_CHIP_TOKENS,

} from './tokens'
import data from './tokens.json'

export * from './tokens'

export type ChipVariant = 'assist' | 'filter' | 'input' | 'suggestion'
/**
 * An icon slot: a name from ./icon (sized + colored per the variant's
 * rows) or a caller-built element (caller owns size and color).
 */
export type ChipIcon = IconName | JSX.Element

export interface ChipProps {
  /** Which token set renders (default `"assist"`). */
  variant?: ChipVariant
  /** The chip's text. */
  label: string
  /**
   * Leading icon: a name (recommended — colored per the variant's rows)
   * or an element. A selected filter chip (and the assist/suggestion
   * borrow) swaps this slot for a check; a selected input chip keeps it,
   * recolored per its selected row.
   */
  icon?: ChipIcon
  /**
   * Selection state — filter: the set's selected rows + the check;
   * input: the set's own selected rows; assist/suggestion: the recorded
   * legacy borrow of the filter selected rows.
   */
  selected?: boolean
  /**
   * Elevated-chip look (assist/filter/suggestion only — the hub defines
   * no elevated input set): container surface-container-low, no outline,
   * L1 rest / L2 hover / L1 focus+pressed.
   */
  elevated?: boolean
  /**
   * General trailing icon: a name (rendered at the 18dp token in the
   * variant's trailing-icon color row) or an element (caller owns size and
   * color). The hub's anatomy carries ONE trailing element: input chips
   * REQUIRE it (the remove affordance) and filter chips use it to remove
   * the chip or open a menu (chips/guidelines.md "Trailing icon"); assist
   * and suggestion sets define no trailing rows, so a name there rides the
   * transcribed on-surface-variant legacy row. A slot renders either this
   * (static — the compact-window guidance lets the whole-chip press carry
   * the secondary action) or the interactive ✕ below — `onDelete` wins
   * when both are given.
   */
  trailingIcon?: ChipIcon
  /**
   * Shows a trailing ✕ (48dp target) and calls back when pressed; the
   * innermost-pressable rule keeps it from firing `onPress`.
   */
  onDelete?: () => void
  /** What screen readers read for the delete button (default `"Remove"`). */
  deleteLabel?: string
  /** Blocks presses and applies the disabled rows (on-surface @12%/38%). */
  disabled?: boolean
  /** Press handler (the chip body — assist/filter/suggestion presses). */
  onPress?: (e?: PressEvent) => void
  testID?: string
  /**
   * Layout-only classes for the caller (visual overrides go through
   * `style`, which merges after the component's own styles).
   */
  class?: string
  /**
   * Opt-in corner morphing (filter incl. elevated filter, and input
   * only — assist/suggestion ignore it). Omit it to keep the hub's
   * static 8dp corner at every state.
   */
  shapes?: ChipShapes
  /** Extra style, merged over the component's own (wins). */
  style?: any
}

/** A chip corner: a sys shape token or an explicit point radius. */
export type ChipCorner = CornerToken | 'full' | number

/**
 * The AndroidX `ChipShapes` ladder in nsh's corner terms. `pressedShape`
 * defaults to `selectedShape` (androidx Chip.kt:4220).
 */
export interface ChipShapes {
  shape: ChipCorner
  selectedShape: ChipCorner
  pressedShape?: ChipCorner
}

/**
 * androidx 37.2.1 ChipsTokens defaults: unselected CornerMedium (12dp),
 * selected CornerFull (height/2 = 16dp on the 32dp chip), pressed
 * CornerSmall (8dp). The chip's default with `shapes` omitted remains the
 * hub's static 8dp.
 */
export const CHIP_SHAPES: Required<ChipShapes> = {
  shape: 'medium',
  selectedShape: 'full',
  pressedShape: 'small',
}

/**
 * The interaction a color row resolves for (the flat focus-outline rows
 * differ from rest in every set; hover/pressed keep the rest outline).
 */
export type ChipInteraction = 'rest' | 'hover' | 'focus' | 'pressed'

/**
 * The four component-token trees the renderer binds (one registration
 * namespace per hub set). The resolver takes the bundle so a variant switch
 * re-resolves in the set's own namespace.
 */
export interface ChipTokenTrees {
  assist: ComponentTokenTree<AssistChipTokenContract>
  filter: ComponentTokenTree<FilterChipTokenContract>
  input: ComponentTokenTree<InputChipTokenContract>
  suggestion: ComponentTokenTree<SuggestionChipTokenContract>
}

export interface ChipColorState {
  variant?: ChipVariant
  selected?: boolean
  elevated?: boolean
  disabled?: boolean
  /**
   * The interaction rows to resolve (ignored while disabled — the engine
   * skips hover/focus/active there). Defaults to "rest".
   */
  interaction?: ChipInteraction
}

export interface ChipColors {
  /** The container fill (null = transparent — the flat unselected sets). */
  container: string | null
  /**
   * The outline color (null = no outline — selected/elevated width 0).
   * An animated slot: its sole painted consumer is the View `borderColor`.
   */
  outline: AnimatedColor | null
  outlineWidth: number
  /**
   * The label-text color (an animated slot — the label Text's `color`).
   * Resolved for the live interaction (the hub prints a label row per state).
   */
  label: AnimatedColor
  /** The leading-icon color (also the selected check's color). */
  leadingIcon: string
  /** The trailing-icon color (the ✕). */
  trailingIcon: string
  /** The live interaction's state-layer color + its own opacity row. */
  stateLayer: string
  stateLayerOpacity: number
  /** The pressed (ripple) color — the FILTER set's swapped row. */
  pressedLayer: string
  /** The pressed row's own sys opacity (the ripple/ink alpha). */
  pressedOpacity: number
  /** The live interaction's elevation row (flat or elevated). */
  elevation: ElevationRow
  /**
   * The hover elevation of the resolved form (L2 elevated, L1 on a
   * selected flat filter chip, else L0).
   */
  hoverElevation: ElevationRow
  /** The focus elevation of the resolved form. */
  focusElevation: ElevationRow
}

/**
 * Typed view over the JSON data (JSON values arrive widened to string; the
 * cast documents the schema, which is ours and reviewed by tests). Every hub
 * ROW lives in ./tokens.ts now — the JSON keeps the non-token measurements
 * (paddings/targets), provenance and the rows that are transcribed but not
 * applied.
 */
interface ChipData {
  geometry: {
    spacing: { edge: number, edgeWithElement: number, between: number }
    chipTarget: { min: number }
    deleteTarget: { min: number }
  }
}

const CHIP = data as unknown as ChipData
const GEOMETRY = CHIP.geometry

/**
 * Shape morphing is a selectable-chip feature: androidx only gives
 * FilterChip/ElevatedFilterChip (variant "filter") and InputChip
 * (variant "input") a `shapes` parameter (Chip.kt:734/1009/1302).
 */
function supportsChipShapes(variant: ChipVariant): boolean {
  return variant === 'filter' || variant === 'input'
}

/**
 * A corner value as a point radius (`"full"` = half the container's
 * smaller side, the existing theme helper).
 */
export function chipCornerRadius(corner: ChipCorner, containerMinSide: number): number {
  return typeof corner === 'number'
    ? corner
    : cornerRadius(corner, containerMinSide)
}

export interface ChipShapeState {
  variant?: ChipVariant
  selected?: boolean
  pressed?: boolean
  shapes?: ChipShapes
}

export interface ChipShapeResolution {
  /** The resolved corner token/radius. */
  corner: ChipCorner
  /** The resolved point radius. */
  radius: number
  /** True when `shapes` applies (a selectable variant with the prop set). */
  morph: boolean
  selected: boolean
  pressed: boolean
}

/**
 * The chip's container geometry rows (`container.{shape,height}`) of one
 * variant's token set. The renderer passes its LIVE tree; tests/fixtures call
 * this with a tree built from the definitions.
 */
export function chipContainer(
  trees: ChipTokenTrees,
  variant: ChipVariant = 'assist',
): ChipContainerTokenContract {
  if (variant === 'filter')
    return trees.filter.container()
  if (variant === 'input')
    return trees.input.container()
  if (variant === 'suggestion')
    return trees.suggestion.container()
  return trees.assist.container()
}

/**
 * The hub's `focus.indicator.*` ring of one variant's set as an nsh OUTLINE —
 * the native channel for a line OUTSIDE the border (the Switch/Carousel/Tabs
 * precedent; never a `borderWidth`, which would eat into the chip's own
 * outline row). The pinned snapshots publish no numeric thickness/offset, so
 * the sys rows read `null` and no ring is drawn — the focus state layer stays
 * the cue. A theme that assigns the two rows gets a real ring here: the
 * channel is wired, not an inert null. Call it inside a JSX style expression
 * so a scope change re-resolves the rows.
 */
export function chipFocusIndicator(trees: ChipTokenTrees, variant: ChipVariant = 'assist'): ViewStyle {
  const indicator = variant === 'filter'
    ? trees.filter.focus.indicator
    : variant === 'input'
      ? trees.input.focus.indicator
      : variant === 'suggestion'
        ? trees.suggestion.focus.indicator
        : trees.assist.focus.indicator
  const thickness = indicator.thickness()
  const offset = indicator.outline.offset()
  if (thickness === null || offset === null)
    return {}
  return {
    outlineWidth: thickness,
    outlineColor: indicator.color(),
    outlineOffset: offset,
    outlineStyle: 'solid',
  }
}

/**
 * The 18dp icon-size row of one variant's set (assist/suggestion/filter print
 * `with-icon.icon.size`; input prints `with-leading-icon.leading-icon.size`).
 */
export function chipIconSize(trees: ChipTokenTrees, variant: ChipVariant = 'assist'): number {
  if (variant === 'filter')
    return trees.filter.withIcon.icon.size()
  if (variant === 'input')
    return trees.input.withLeadingIcon.leadingIcon.size()
  if (variant === 'suggestion')
    return trees.suggestion.withLeadingIcon.leadingIcon.size()
  return trees.assist.withIcon.icon.size()
}

/**
 * Resolve a chip's corner from selection/press, with androidx precedence:
 * pressed > selected > rest (Chip.kt:4275-4282). Variants without a
 * `shapes` overload (assist/suggestion) ignore the prop and keep the
 * hub's static corner (`container.shape`, 8dp). Pure so tests can pin the
 * ladder; `container` is the variant's live `container.{shape,height}` row.
 */
export function chipShape(
  state: ChipShapeState,
  container: ChipContainerTokenContract,
): ChipShapeResolution {
  const height = container.height
  const variant = state.variant ?? 'assist'
  const selected = state.selected ?? false
  const pressed = state.pressed ?? false
  const shapes = supportsChipShapes(variant)
    ? state.shapes
    : undefined
  if (!shapes) {
    const corner = container.shape as ChipCorner
    return {
      corner,
      radius: chipCornerRadius(corner, height),
      morph: false,
      selected,
      pressed,
    }
  }
  const corner = pressed
    ? shapes.pressedShape ?? shapes.selectedShape
    : selected
      ? shapes.selectedShape
      : shapes.shape
  return {
    corner,
    radius: chipCornerRadius(corner, height),
    morph: true,
    selected,
    pressed,
  }
}

/**
 * The container transition for a chip. The default (no `shapes`) keeps
 * the existing fast-effects color/shadow timing. The morph path adds
 * `borderRadius` (nsh's SHAPE transition group) and uses the androidx
 * FastSpatial spring (Chip.kt:3312). Reduced motion zeroes the morph
 * transition duration (the CSS transition does not follow the setting on
 * its own; createMotion does).
 */
export function chipShapeMotion(state: {
  variant?: ChipVariant
  shapes?: ChipShapes
  reducedMotion?: boolean
  /**
   * The reading scope (the Chip passes its `useMaterialTheme()`); omit for
   * the static baseline projection.
   */
  md?: BaseTheme
}): Pick<
  ViewStyle,
  'transitionProperty' | 'transitionDuration' | 'transitionTimingFunction'
> {
  const morph
    = supportsChipShapes(state.variant ?? 'assist') && state.shapes !== undefined
  if (!morph) {
    return {
      transitionProperty: 'backgroundColor, borderColor, boxShadow',
      ...springTransition(state.md
        ? springFrom(state.md, 'fastEffects')
        : spring('fastEffects')),
    }
  }
  return {
    transitionProperty: 'backgroundColor, borderColor, boxShadow, borderRadius',
    ...springTransition(state.md
      ? springFrom(state.md, 'fastSpatial')
      : spring('fastSpatial')),
    ...(state.reducedMotion
      ? { transitionDuration: 0 }
      : {}),
  }
}

/**
 * Android gets its pressed feedback from the native ripple (see the
 * header); other platforms render the ink.
 */
const IS_ANDROID = platform.os === 'android'

/**
 * One resolved row: every channel the renderer consumes, for one
 * variant/selection/interaction/elevation/disabled combination.
 */
interface ChipResolvedRow extends ChipColors {}

/**
 * The elevated/flat elevation triplet of the two non-selectable sets (their
 * interaction rows keep the same flat level and the elevated ladder).
 */
function plainElevations(
  t: ComponentTokenTree<AssistChipTokenContract> | ComponentTokenTree<SuggestionChipTokenContract>,
  elevated: boolean,
  interaction: ChipInteraction,
): { elevation: ElevationRow, hoverElevation: ElevationRow, focusElevation: ElevationRow } {
  const flat = t.flat.container.elevation()
  if (!elevated)
    return { elevation: flat, hoverElevation: flat, focusElevation: flat }
  const rest = t.elevated.container.elevation()
  const hover = t.elevated.hover.container.elevation()
  const focus = t.elevated.focus.container.elevation()
  const pressed = t.elevated.pressed.container.elevation()
  const current
    = interaction === 'hover'
      ? hover
      : interaction === 'focus'
        ? focus
        : interaction === 'pressed'
          ? pressed
          : rest
  return { elevation: current, hoverElevation: hover, focusElevation: focus }
}

/**
 * `md.comp.assistChip.*` colors for one state (the four namespace trees share
 * the row NAMES but not the structure — filter/input are selection-split).
 */
function assistRows(
  t: ComponentTokenTree<AssistChipTokenContract>,
  interaction: ChipInteraction,
  elevated: boolean,
  disabled: boolean,
): ChipResolvedRow {
  const state
    = interaction === 'hover'
      ? t.hover
      : interaction === 'focus'
        ? t.focus
        : interaction === 'pressed'
          ? t.pressed
          : null
  const iconRow
    = interaction === 'hover'
      ? t.withIcon.hover
      : interaction === 'focus'
        ? t.withIcon.focus
        : interaction === 'pressed'
          ? t.withIcon.pressed
          : null
  const layerRow = state ?? t.hover
  const elevations = plainElevations(t, elevated, interaction)
  if (disabled) {
    // The hub keeps color + opacity on separate rows; compose them here so an
    // override of either leaf re-resolves.
    const disabledElevation = elevated
      ? t.elevated.disabled.container.elevation()
      : t.flat.container.elevation()
    return {
      // The ELEVATED form's disabled container is its own on-surface @0.12
      // row; the flat set has no disabled container row (transparent).
      container: elevated
        ? withAlpha(t.elevated.disabled.container.color(), t.elevated.disabled.container.opacity())
        : null,
      outline: withAlpha(t.flat.disabled.outline.color(), t.flat.disabled.outline.opacity()),
      outlineWidth: t.flat.outline.width(),
      label: withAlpha(t.disabled.labelText.color(), t.disabled.labelText.opacity()),
      leadingIcon: withAlpha(t.withIcon.disabled.icon.color(), t.withIcon.disabled.icon.opacity()),
      trailingIcon: withAlpha(
        t.withTrailingIcon.disabled.trailingIcon.color(),
        t.withTrailingIcon.disabled.trailingIcon.opacity(),
      ),
      // Unused while disabled (the engine skips hover/focus/active); the
      // enabled same-selection rows, reported for completeness.
      stateLayer: layerRow.stateLayer.color(),
      stateLayerOpacity: layerRow.stateLayer.opacity(),
      pressedLayer: t.pressed.stateLayer.color(),
      pressedOpacity: t.pressed.stateLayer.opacity(),
      elevation: disabledElevation,
      hoverElevation: disabledElevation,
      focusElevation: disabledElevation,
    }
  }
  return {
    container: elevated
      ? t.elevated.container.color()
      : null,
    // Only the FOCUS row swaps the outline color in the flat sets.
    outline: interaction === 'focus'
      ? t.flat.focus.outline.color()
      : t.flat.outline.color(),
    outlineWidth: t.flat.outline.width(),
    // Every interaction owns its label color row.
    label: state
      ? state.labelText.color()
      : t.labelText.color(),
    // The icon rows carry the same per-interaction split.
    leadingIcon: iconRow
      ? iconRow.icon.color()
      : t.withIcon.icon.color(),
    trailingIcon: t.withTrailingIcon.trailingIcon.color(),
    stateLayer: layerRow.stateLayer.color(),
    stateLayerOpacity: layerRow.stateLayer.opacity(),
    // The pressed row is the ripple/ink input (its own color AND opacity).
    pressedLayer: t.pressed.stateLayer.color(),
    pressedOpacity: t.pressed.stateLayer.opacity(),
    ...elevations,
  }
}

/**
 * `md.comp.suggestionChip.*` colors for one state (assist's shape with the
 * hub's `with-leading-icon.leading-icon.*` slot names).
 */
function suggestionRows(
  t: ComponentTokenTree<SuggestionChipTokenContract>,
  interaction: ChipInteraction,
  elevated: boolean,
  disabled: boolean,
): ChipResolvedRow {
  const state
    = interaction === 'hover'
      ? t.hover
      : interaction === 'focus'
        ? t.focus
        : interaction === 'pressed'
          ? t.pressed
          : null
  const iconRow
    = interaction === 'hover'
      ? t.withLeadingIcon.hover
      : interaction === 'focus'
        ? t.withLeadingIcon.focus
        : interaction === 'pressed'
          ? t.withLeadingIcon.pressed
          : null
  const layerRow = state ?? t.hover
  const elevations = plainElevations(t, elevated, interaction)
  if (disabled) {
    const disabledElevation = elevated
      ? t.elevated.disabled.container.elevation()
      : t.flat.container.elevation()
    return {
      container: elevated
        ? withAlpha(t.elevated.disabled.container.color(), t.elevated.disabled.container.opacity())
        : null,
      outline: withAlpha(t.flat.disabled.outline.color(), t.flat.disabled.outline.opacity()),
      outlineWidth: t.flat.outline.width(),
      label: withAlpha(t.disabled.labelText.color(), t.disabled.labelText.opacity()),
      leadingIcon: withAlpha(
        t.withLeadingIcon.disabled.leadingIcon.color(),
        t.withLeadingIcon.disabled.leadingIcon.opacity(),
      ),
      trailingIcon: withAlpha(
        t.withTrailingIcon.disabled.trailingIcon.color(),
        t.withTrailingIcon.disabled.trailingIcon.opacity(),
      ),
      stateLayer: layerRow.stateLayer.color(),
      stateLayerOpacity: layerRow.stateLayer.opacity(),
      pressedLayer: t.pressed.stateLayer.color(),
      pressedOpacity: t.pressed.stateLayer.opacity(),
      elevation: disabledElevation,
      hoverElevation: disabledElevation,
      focusElevation: disabledElevation,
    }
  }
  return {
    container: elevated
      ? t.elevated.container.color()
      : null,
    outline: interaction === 'focus'
      ? t.flat.focus.outline.color()
      : t.flat.outline.color(),
    outlineWidth: t.flat.outline.width(),
    label: state
      ? state.labelText.color()
      : t.labelText.color(),
    leadingIcon: iconRow
      ? iconRow.leadingIcon.color()
      : t.withLeadingIcon.leadingIcon.color(),
    trailingIcon: t.withTrailingIcon.trailingIcon.color(),
    stateLayer: layerRow.stateLayer.color(),
    stateLayerOpacity: layerRow.stateLayer.opacity(),
    pressedLayer: t.pressed.stateLayer.color(),
    pressedOpacity: t.pressed.stateLayer.opacity(),
    ...elevations,
  }
}

/**
 * `md.comp.filterChip.*` colors for one state (the selection split plus the
 * SWAPPED pressed pair).
 */
function filterRows(
  t: ComponentTokenTree<FilterChipTokenContract>,
  selected: boolean,
  interaction: ChipInteraction,
  elevated: boolean,
  disabled: boolean,
): ChipResolvedRow {
  const sel = selected ? t.selected : t.unselected
  const state
    = interaction === 'hover'
      ? sel.hover
      : interaction === 'focus'
        ? sel.focus
        : interaction === 'pressed'
          ? sel.pressed
          : null
  const leadState
    = interaction === 'hover'
      ? t.withLeadingIcon.hover
      : interaction === 'focus'
        ? t.withLeadingIcon.focus
        : interaction === 'pressed'
          ? t.withLeadingIcon.pressed
          : null
  const trailState
    = interaction === 'hover'
      ? t.withTrailingIcon.hover
      : interaction === 'focus'
        ? t.withTrailingIcon.focus
        : interaction === 'pressed'
          ? t.withTrailingIcon.pressed
          : null
  const selectionKey = selected ? 'selected' : 'unselected'
  const leading = leadState
    ? leadState[selectionKey].leadingIcon.color()
    : (selected ? t.withLeadingIcon.selected : t.withLeadingIcon.unselected).leadingIcon.color()
  const trailing = trailState
    ? trailState[selectionKey].trailingIcon.color()
    : (selected ? t.withTrailingIcon.selected : t.withTrailingIcon.unselected).trailingIcon.color()
  const layerRow = state ?? sel.hover
  if (disabled) {
    const disabledElevation = elevated
      ? t.elevated.disabled.container.elevation()
      : t.flat.container.elevation()
    return {
      container: elevated
        ? withAlpha(t.elevated.disabled.container.color(), t.elevated.disabled.container.opacity())
        : selected
          ? withAlpha(t.flat.disabled.selected.container.color(), t.flat.disabled.selected.container.opacity())
          : null,
      // A disabled SELECTED flat chip fills (on-surface @0.12) instead of
      // drawing its width-0 border.
      outline: selected
        ? null
        : withAlpha(t.flat.disabled.unselected.outline.color(), t.flat.disabled.unselected.outline.opacity()),
      outlineWidth: selected
        ? t.flat.selected.outline.width()
        : t.flat.unselected.outline.width(),
      label: withAlpha(t.disabled.labelText.color(), t.disabled.labelText.opacity()),
      leadingIcon: withAlpha(t.withLeadingIcon.disabled.leadingIcon.color(), t.withLeadingIcon.disabled.leadingIcon.opacity()),
      trailingIcon: withAlpha(
        t.withTrailingIcon.disabled.trailingIcon.color(),
        t.withTrailingIcon.disabled.trailingIcon.opacity(),
      ),
      stateLayer: layerRow.stateLayer.color(),
      stateLayerOpacity: layerRow.stateLayer.opacity(),
      pressedLayer: sel.pressed.stateLayer.color(),
      pressedOpacity: sel.pressed.stateLayer.opacity(),
      elevation: disabledElevation,
      hoverElevation: disabledElevation,
      focusElevation: disabledElevation,
    }
  }
  const flatElevation
    = interaction === 'hover'
      ? selected
        ? t.flat.selected.hover.container.elevation()
        : t.flat.unselected.hover.container.elevation()
      : interaction === 'focus'
        ? selected
          ? t.flat.selected.focus.container.elevation()
          : t.flat.unselected.focus.container.elevation()
        : interaction === 'pressed'
          ? selected
            ? t.flat.selected.pressed.container.elevation()
            : t.flat.unselected.pressed.container.elevation()
          : t.flat.container.elevation()
  const elevatedElevation
    = interaction === 'hover'
      ? t.elevated.hover.container.elevation()
      : interaction === 'focus'
        ? t.elevated.focus.container.elevation()
        : interaction === 'pressed'
          ? t.elevated.pressed.container.elevation()
          : t.elevated.container.elevation()
  return {
    container: elevated
      ? selected
        ? t.elevated.selected.container.color()
        : t.elevated.unselected.container.color()
      : selected
        ? t.flat.selected.container.color()
        : null,
    // Only the unselected side draws a border; the selected row's width is 0.
    outline: selected
      ? null
      : interaction === 'focus'
        ? t.flat.unselected.focus.outline.color()
        : t.flat.unselected.outline.color(),
    outlineWidth: selected
      ? t.flat.selected.outline.width()
      : t.flat.unselected.outline.width(),
    label: state
      ? state.labelText.color()
      : sel.labelText.color(),
    leadingIcon: leading,
    trailingIcon: trailing,
    stateLayer: layerRow.stateLayer.color(),
    stateLayerOpacity: layerRow.stateLayer.opacity(),
    pressedLayer: sel.pressed.stateLayer.color(),
    pressedOpacity: sel.pressed.stateLayer.opacity(),
    elevation: elevated ? elevatedElevation : flatElevation,
    hoverElevation: elevated
      ? t.elevated.hover.container.elevation()
      : selected
        ? t.flat.selected.hover.container.elevation()
        : t.flat.unselected.hover.container.elevation(),
    focusElevation: elevated
      ? t.elevated.focus.container.elevation()
      : selected
        ? t.flat.selected.focus.container.elevation()
        : t.flat.unselected.focus.container.elevation(),
  }
}

/**
 * `md.comp.inputChip.*` colors for one state (its own selected/unselected
 * rows; NO elevated set and NO pressed swap).
 */
function inputRows(
  t: ComponentTokenTree<InputChipTokenContract>,
  selected: boolean,
  interaction: ChipInteraction,
  disabled: boolean,
): ChipResolvedRow {
  const sel = selected ? t.selected : t.unselected
  const state
    = interaction === 'hover'
      ? sel.hover
      : interaction === 'focus'
        ? sel.focus
        : interaction === 'pressed'
          ? sel.pressed
          : null
  const leadState
    = interaction === 'hover'
      ? t.withLeadingIcon.hover
      : interaction === 'focus'
        ? t.withLeadingIcon.focus
        : interaction === 'pressed'
          ? t.withLeadingIcon.pressed
          : null
  const trailState
    = interaction === 'hover'
      ? t.withTrailingIcon.hover
      : interaction === 'focus'
        ? t.withTrailingIcon.focus
        : interaction === 'pressed'
          ? t.withTrailingIcon.pressed
          : null
  const selectionKey = selected ? 'selected' : 'unselected'
  const leading = leadState
    ? leadState[selectionKey].leadingIcon.color()
    : (selected ? t.withLeadingIcon.selected : t.withLeadingIcon.unselected).leadingIcon.color()
  const trailing = trailState
    ? trailState[selectionKey].trailingIcon.color()
    : (selected ? t.withTrailingIcon.selected : t.withTrailingIcon.unselected).trailingIcon.color()
  const layerRow = state ?? sel.hover
  const elevation = t.container.elevation()
  if (disabled) {
    return {
      container: selected
        ? withAlpha(t.disabled.selected.container.color(), t.disabled.selected.container.opacity())
        : null,
      outline: selected
        ? null
        : withAlpha(t.disabled.unselected.outline.color(), t.disabled.unselected.outline.opacity()),
      outlineWidth: selected
        ? t.selected.outline.width()
        : t.unselected.outline.width(),
      label: withAlpha(t.disabled.labelText.color(), t.disabled.labelText.opacity()),
      leadingIcon: withAlpha(t.disabled.leadingIcon.color(), t.disabled.leadingIcon.opacity()),
      trailingIcon: withAlpha(t.disabled.trailingIcon.color(), t.disabled.trailingIcon.opacity()),
      stateLayer: layerRow.stateLayer.color(),
      stateLayerOpacity: layerRow.stateLayer.opacity(),
      pressedLayer: sel.pressed.stateLayer.color(),
      pressedOpacity: sel.pressed.stateLayer.opacity(),
      elevation,
      hoverElevation: elevation,
      focusElevation: elevation,
    }
  }
  return {
    container: selected
      ? t.selected.container.color()
      : null,
    outline: selected
      ? null
      : interaction === 'focus'
        ? t.unselected.focus.outline.color()
        : t.unselected.outline.color(),
    outlineWidth: selected
      ? t.selected.outline.width()
      : t.unselected.outline.width(),
    label: state
      ? state.labelText.color()
      : sel.labelText.color(),
    leadingIcon: leading,
    trailingIcon: trailing,
    stateLayer: layerRow.stateLayer.color(),
    stateLayerOpacity: layerRow.stateLayer.opacity(),
    pressedLayer: sel.pressed.stateLayer.color(),
    pressedOpacity: sel.pressed.stateLayer.opacity(),
    elevation,
    hoverElevation: elevation,
    focusElevation: elevation,
  }
}

/**
 * The colors of a Chip for a variant/selection/elevation/disabled/
 * interaction state, resolved through the component token trees (null =
 * transparent / no outline). Exported because the headless tests can only read
 * TEXT spans (spanStyle) and the chip's containers/layers are View-drawn — the
 * fixture binds probe Texts to this same resolver (the label IS a real span,
 * so label colors assert on the component too). The rows come from the four
 * component-token namespaces, bound once by the component; the token reads are
 * tracked, so call it inside JSX/computed when it must be reactive.
 */
export function chipColors(state: ChipColorState, trees: ChipTokenTrees): ChipColors {
  const variant = state.variant ?? 'assist'
  const selected = state.selected ?? false
  const elevated = state.elevated === true && variant !== 'input'
  const disabled = state.disabled === true
  const interaction: ChipInteraction = state.interaction ?? 'rest'
  if (variant === 'filter') {
    return filterRows(trees.filter, selected, interaction, elevated, disabled)
  }
  if (variant === 'input') {
    return inputRows(trees.input, selected, interaction, disabled)
  }
  if (variant === 'suggestion') {
    if (selected) {
      // The recorded borrow: the filterChip selected COLORS, the suggestion
      // set's own form ladder.
      const borrowed = filterRows(trees.filter, true, interaction, elevated, disabled)
      return disabled
        ? borrowed
        : {
            ...borrowed,
            ...plainElevations(trees.suggestion, elevated, interaction),
          }
    }
    return suggestionRows(trees.suggestion, interaction, elevated, disabled)
  }
  if (selected) {
    const borrowed = filterRows(trees.filter, true, interaction, elevated, disabled)
    return disabled
      ? borrowed
      : {
          ...borrowed,
          ...plainElevations(trees.assist, elevated, interaction),
        }
  }
  return assistRows(trees.assist, interaction, elevated, disabled)
}

/**
 * Whether a selection check replaces the leading slot: the filter set's
 * contract plus the assist/suggestion borrow — the input set keeps its
 * icon when selected (its selected.leading-icon row recolors it).
 */
function hasCheckContract(variant: ChipVariant): boolean {
  return variant !== 'input'
}

/**
 * The MD3 chip: a 32dp corner-small container with a label-large label,
 * an optional leading icon (check when selected per the set's contract),
 * an optional trailing element (the interactive ✕ or a general static
 * icon), the single ripple press strategy and the hub's
 * per-state rows.
 *
 * Reactivity + press feedback: identical to Button (see its notes) —
 * colors resolve in a `computed`/JSX, hover/focus are flat state layers
 * on the element, the PRESSED indication is the ink (Android native
 * ripple, ported ink elsewhere), and the host's own rounded frame clips
 * it. Corner morphing is opt-in through `shapes`; without it the hub's
 * static 8dp corner applies at every state.
 */
export function Chip(props: ChipProps) {
  const md = useMaterialTheme()
  const ripple = createRipple()
  const deleteRipple = createRipple()

  // Props can change after mount — read them through functions inside
  // JSX/computed, never freeze them in body-level consts.
  const variant = () => props.variant ?? 'assist'
  const elevated = () => props.elevated === true && variant() !== 'input'
  const selected = () => props.selected ?? false

  // Selection-check motion (radio.tsx dot precedent): resident, springs in
  // on select (SPRING_FAST_EFFECTS), fades out over EXIT_OVERLAY; created
  // once per chip from the mount state (a chip mounted selected doesn't
  // play the entrance — animation.md §Animated values).
  const checkScale = createAnimatedValue(props.selected ? 1 : 0)
  const checkOpacity = createAnimatedValue(props.selected ? 1 : 0)
  effect(() => {
    if (props.selected) {
      checkScale.spring(1, springPresetFrom(md, 'fastEffects'))
      checkOpacity.spring(1, springPresetFrom(md, 'fastEffects'))
    }
    else {
      checkScale.timing(0, EXIT_OVERLAY)
      checkOpacity.timing(0, EXIT_OVERLAY)
    }
  })

  // Interaction signals feeding the flat focus-outline rows (a child view
  // cannot carry the host's state styles — the checkbox precedent). The
  // state LAYERS stay on StateStyleProps (native, no JS).
  const hovered = signal(false)
  const focused = signal(false)
  const pressed = signal(false)

  /**
   * The chip's four component-token namespaces (md.comp.assistChip.* /
   * filterChip / inputChip / suggestionChip), bound to the nearest theme — an
   * UNREGISTERED chip still renders because the defaults live in the
   * definitions.
   */
  const assistTokens = useCompTokens<AssistChipTokenContract>(
    ASSIST_CHIP_TOKEN_NAME,
    ASSIST_CHIP_TOKENS,
  )
  const filterTokens = useCompTokens<FilterChipTokenContract>(
    FILTER_CHIP_TOKEN_NAME,
    FILTER_CHIP_TOKENS,
  )
  const inputTokens = useCompTokens<InputChipTokenContract>(INPUT_CHIP_TOKEN_NAME, INPUT_CHIP_TOKENS)
  const suggestionTokens = useCompTokens<SuggestionChipTokenContract>(
    SUGGESTION_CHIP_TOKEN_NAME,
    SUGGESTION_CHIP_TOKENS,
  )
  const trees: ChipTokenTrees = {
    assist: assistTokens,
    filter: filterTokens,
    input: inputTokens,
    suggestion: suggestionTokens,
  }

  /**
   * The variant's own container rows (height + corner) and icon-size row —
   * read inside JSX expressions so a theme override re-resolves them.
   */
  const container = () => chipContainer(trees, variant())
  const iconSize = () => chipIconSize(trees, variant())

  /**
   * The variant's label TYPOGRAPHY aggregate (derived from its five column
   * rows, so a column override reaches the real Text).
   */
  const labelType = () => {
    const v = variant()
    if (v === 'filter')
      return filterTokens.labelText.type()
    if (v === 'input')
      return inputTokens.labelText.type()
    if (v === 'suggestion')
      return suggestionTokens.labelText.type()
    return assistTokens.labelText.type()
  }

  // Every color the renderer touches, folded into one reactive read.
  const colors = computed(() =>
    chipColors(
      {
        variant: variant(),
        selected: props.selected,
        elevated: elevated(),
        disabled: props.disabled,
        interaction: pressed()
          ? 'pressed'
          : focused()
            ? 'focus'
            : hovered()
              ? 'hover'
              : 'rest',
      },
      trees,
    ),
  )

  /** Resolve the corner + transition from the live selection/press state. */
  const shape = () =>
    chipShape(
      {
        variant: variant(),
        selected: selected(),
        pressed: pressed(),
        shapes: props.shapes,
      },
      container(),
    )
  const shapeMotion = () =>
    chipShapeMotion({
      variant: variant(),
      shapes: props.shapes,
      reducedMotion: reduceMotion(),
      md,
    })

  /**
   * The flat state-layer composite for hover/focus (theme helper: a null
   * container gets the layer color at alpha, an opaque one a pre-blended
   * background). Reactive through `colors()`.
   */
  const layerBackground = (alpha: number): string => {
    const c = colors()
    return c.container === null
      ? withAlpha(c.stateLayer, alpha)
      : blend(c.container, c.stateLayer, alpha)
  }

  /**
   * The pressed ripple/ink color: the pressed row's color at ITS OWN opacity
   * row (the hub prints both, so both stay overridable).
   */
  const pressedInk = () => withAlpha(colors().pressedLayer, colors().pressedOpacity)

  // Leading-element presence decides the 8dp edge padding (the hub's
  // "left/right padding with icon"); a selected check counts.
  const hasLeading = () => props.icon !== undefined || (hasCheckContract(variant()) && selected())
  // Trailing-element presence decides the 8dp edge padding (the hub's
  // "left/right padding with icon"); the delete ✕ and the general
  // trailing icon share the one slot (onDelete wins — see the prop docs).
  const hasTrailing = () => props.onDelete !== undefined || props.trailingIcon !== undefined

  /**
   * Renders the trailing icon slot per the icon contract (name → sized +
   * colored Icon per the variant rows; element → untouched). Only mounted
   * when `onDelete` is absent — the ✕ button owns the slot then.
   */
  const trailElement = () =>
    typeof props.trailingIcon === 'string'
      ? (
          <Icon
            name={props.trailingIcon as IconName}
            size={iconSize()}
            color={colors().trailingIcon}
          />
        )
      : (
          props.trailingIcon
        )

  /**
   * Renders the leading icon slot per the icon contract (name → sized +
   * colored Icon per the variant rows; element → untouched).
   */
  const leadElement = () =>
    typeof props.icon === 'string'
      ? (
          <Icon name={props.icon as IconName} size={iconSize()} color={colors().leadingIcon} />
        )
      : (
          props.icon
        )

  const deleteTargetHitSlop = hitSlopForTarget(
    iconSize(),
    iconSize(),
    GEOMETRY.deleteTarget.min,
  )

  return (
    <View
      testID={props.testID}
      role={props.onPress ? 'button' : undefined}
      disabled={props.disabled}
      accessibilityState={
        props.variant === 'filter' && props.onPress
          ? { selected: props.selected }
          : undefined
      }
      onPress={props.disabled ? undefined : props.onPress}
      hitSlop={hitSlopForTarget(container().height, container().height)}
      onTouchStart={(e) => {
        if (!props.disabled && props.onPress)
          ripple.touchProps.onTouchStart(e)
      }}
      onHoverMove={props.onPress ? ripple.touchProps.onHoverMove : undefined}
      onHoverOut={() => {
        hovered.set(false)
        if (props.onPress)
          ripple.touchProps.onHoverOut()
      }}
      onHoverIn={() => {
        if (!props.disabled && props.onPress)
          hovered.set(true)
      }}
      onFocus={() => {
        if (!props.disabled)
          focused.set(true)
      }}
      onBlur={() => {
        focused.set(false)
      }}
      onPressDown={() => {
        if (!props.disabled && props.onPress) {
          pressed.set(true)
          ripple.touchProps.onPressDown()
        }
      }}
      onPressUp={() => {
        pressed.set(false)
        if (props.onPress)
          ripple.touchProps.onPressUp()
      }}
      onLayout={ripple.touchProps.onLayout}
      android={
        props.onPress
          ? {
              ripple: {
                // The set's PRESSED row at its own pressed alpha (the filter
                // set's row is the swapped one).
                color: pressedInk(),
                foreground: true,
              },
            }
          : undefined
      }
      class={props.class}
      style={[
        {
          height: container().height,
          paddingLeft: hasLeading()
            ? GEOMETRY.spacing.edgeWithElement
            : GEOMETRY.spacing.edge,
          paddingRight: hasTrailing()
            ? GEOMETRY.spacing.edgeWithElement
            : GEOMETRY.spacing.edge,
          borderRadius: shape().radius,
          borderWidth: colors().outline
            ? colors().outlineWidth
            : 0,
          borderColor: colors().outline ?? undefined,
          backgroundColor: colors().container ?? undefined,
          // The live interaction's elevation ROW (dp + nsh boxShadow).
          boxShadow: colors().elevation.boxShadow ?? undefined,
          flexDirection: 'row',
          alignItems: 'center',
          columnGap: GEOMETRY.spacing.between,
          alignSelf: 'flex-start',
          ...shapeMotion(),
          // Clips the non-Android ink to the chip's rounded frame.
          overflow: 'hidden',
        },
        props.style,
      ]}
      hoverStyle={{
        // `colors()` resolves the HOVER interaction here, so this is the hover
        // row's own opacity (and the elevated hover elevation row).
        backgroundColor: layerBackground(colors().stateLayerOpacity),
        boxShadow: colors().hoverElevation.boxShadow ?? undefined,
      }}
      focusStyle={{
        // `colors()` resolves the FOCUS interaction here (focus wins over
        // hover), so this is the focus row's own opacity + elevation.
        backgroundColor: layerBackground(colors().stateLayerOpacity),
        boxShadow: colors().focusElevation.boxShadow ?? undefined,
        // The hub's focus.indicator.* ring on the native outline channel
        // ({} while the sys thickness/offset rows are the pinned nulls).
        ...chipFocusIndicator(trees, variant()),
      }}
      disabledStyle={elevated()
        ? { boxShadow: 'none' }
        : {}}
    >
      {/* The pressed ink (non-Android): clipped by this view's own rounded
          frame (overflow:hidden above); color = the set's pressed row. */}
      {IS_ANDROID || !props.onPress
        ? null
        : ripple.ink(pressedInk())}
      {/* Leading slot: with an `icon` the icon and the check share one
          18dp slot (the icon hard-swaps off while a check-contract variant
          is selected; the resident check layer springs in over it). The
          input chip keeps its icon when selected (its selected row
          recolors it — no check). Without an `icon` the check occupies
          the slot only while selected (its entrance still plays — the
          layer mounts reading the 0 value, then the effect springs it). */}
      {props.icon
        ? (
            <View
              style={{
                position: 'relative',
                minWidth: iconSize(),
                minHeight: iconSize(),
                flexShrink: 0,
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              <If when={!(hasCheckContract(variant()) && selected())}>{leadElement()}</If>
              <If when={hasCheckContract(variant())}>
                <View
                  style={{
                    position: 'absolute',
                    top: 0,
                    left: 0,
                    right: 0,
                    bottom: 0,
                    alignItems: 'center',
                    justifyContent: 'center',
                    opacity: checkOpacity,
                    transform: [
                      { scale: checkScale },
                    ],
                  }}
                >
                  <Icon name="check" size={iconSize()} color={colors().leadingIcon} />
                </View>
              </If>
            </View>
          )
        : (
            <If when={hasCheckContract(variant()) && selected()}>
              <View style={{
                opacity: checkOpacity,
                transform: [
                  { scale: checkScale },
                ],
              }}
              >
                <Icon name="check" size={iconSize()} color={colors().leadingIcon} />
              </View>
            </If>
          )}
      <Text style={[
        labelType(),
        { color: colors().label },
      ]}
      >{props.label}
      </Text>
      {props.onDelete
        ? (
            <View
              role="button"
              disabled={props.disabled}
              onPress={props.disabled
                ? undefined
                : () => props.onDelete?.()}
              accessibilityLabel={props.deleteLabel ?? 'Remove'}
              testID={props.testID
                ? `${props.testID}-delete`
                : undefined}
              hitSlop={deleteTargetHitSlop}
              onTouchStart={(e) => {
                if (!props.disabled)
                  deleteRipple.touchProps.onTouchStart(e)
              }}
              onHoverMove={deleteRipple.touchProps.onHoverMove}
              onHoverOut={deleteRipple.touchProps.onHoverOut}
              onPressDown={() => {
                if (!props.disabled)
                  deleteRipple.touchProps.onPressDown()
              }}
              onPressUp={deleteRipple.touchProps.onPressUp}
              onLayout={deleteRipple.touchProps.onLayout}
              android={{
                ripple: {
                  color: withAlpha(colors().trailingIcon, stateLayerOpacityFrom(md, 'pressed')),
                  foreground: true,
                },
              }}
              style={[
                {
                  width: iconSize(),
                  height: iconSize(),
                  borderRadius: iconSize() / 2,
                  alignItems: 'center',
                  justifyContent: 'center',
                  overflow: 'hidden',
                },
              ]}
              hoverStyle={{
                backgroundColor: withAlpha(colors().trailingIcon, stateLayerOpacityFrom(md, 'hover')),
              }}
              focusStyle={{
                backgroundColor: withAlpha(colors().trailingIcon, stateLayerOpacityFrom(md, 'focus')),
              }}
            >
              {/* The pressed ink (non-Android): clipped by this view's own
              circular frame; color = the trailing-icon row. */}
              {IS_ANDROID
                ? null
                : deleteRipple.ink(colors().trailingIcon)}
              <Icon name="close" size={iconSize()} color={colors().trailingIcon} />
            </View>
          )
        : props.trailingIcon !== undefined
          ? (
        // The general trailing slot: static at the 18dp token — the
        // guidelines' compact-window ruling keeps the secondary action on
        // the whole-chip press (no inner press host), the slot just marks
        // the affordance and rides the variant's trailing-icon color row.
              <View
                testID={props.testID
                  ? `${props.testID}-trailing`
                  : undefined}
                style={{
                  width: iconSize(),
                  height: iconSize(),
                  alignItems: 'center',
                  justifyContent: 'center',
                  flexShrink: 0,
                }}
              >
                {trailElement()}
              </View>
            )
          : null}
    </View>
  )
}
