/**
 * MD3 chips: assist, filter, input and suggestion, each its own `md.comp.*` token namespace.
 *
 * References:
 * - .agents/skills/material-design/references/components/chips/
 *   {specs,guidelines,overview,accessibility}.md
 * - .agents/skills/material-3/references/androidx-material3/Chip.kt
 * - .agents/skills/material-3/references/androidx-material3/tokens/
 *   {Assist,Filter,Input,Suggestion}ChipTokens.kt
 * - .agents/skills/material-3/references/androidx-material3/tokens/ChipsTokens.kt
 */

import type { JSX, PressEvent, ViewRef, ViewStyle } from 'nsh'
import type { IconSource } from '../../foundation/icon'

import type { AnimatedColor, ComponentTokenTree } from '../../foundation/token/component-tokens'
import type { CornerToken } from '../../foundation/token/keys'
import type { BaseTheme, ElevationRow } from '../../foundation/token/material-theme'
import type { AssistChipTokenContract, ChipContainerTokenContract, FilterChipTokenContract, InputChipTokenContract, SuggestionChipTokenContract } from './tokens'
import { cleanup, computed, createAnimatedValue, effect, keymap, platform, reduceMotion, signal, Text, View } from 'nsh'
import { Icon, iconData, iconName, isIconSource } from '../../foundation/icon'
import { exitOverlayFrom, springPresetFrom, springTo, timingTo } from '../../foundation/motion'
import { createRipple } from '../../foundation/ripple'
import { rovingFocus } from '../../foundation/roving-focus'
import { blend, hitSlopForTarget, springTransition, withAlpha } from '../../foundation/style'
import { useCompTokens } from '../../foundation/token/component-tokens'
import { useMaterialTheme } from '../../foundation/token/material-theme'
import { bezierFrom, cornerRadiusFrom, springFrom, stateLayerOpacityFrom } from '../../foundation/token/read'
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

export * from './tokens'

export type ChipVariant = 'assist' | 'filter' | 'input' | 'suggestion'
/** An icon slot: a name from ./icon (sized and coloured by the chip) or a caller element. */
export type ChipIcon = IconSource | JSX.Element

export interface ChipProps {
  /** Which token set renders (default `"assist"`). */
  variant?: ChipVariant
  /** The chip's text. */
  label: string
  /** Leading icon: a name (sized/coloured by the variant) or an element; a selected chip shows a check. */
  icon?: ChipIcon
  /**
   * The input chip's leading avatar (`with-avatar.*`: 24dp, full corner, clipped, hidden from AT).
   * Takes precedence over `icon`; other variants ignore it — only input publishes those rows.
   */
  avatar?: JSX.Element
  /** Selection: filter adds the rows and a check, input has its own rows, assist/suggestion borrow colours. */
  selected?: boolean
  /** Elevated form (assist/filter/suggestion): surface-container-low, no outline, L1 rest / L2 hover. */
  elevated?: boolean
  /**
   * Trailing element: a name (18dp, the variant's trailing-icon row) or an element. Input chips
   * require one and filter chips use it to remove or open a menu; `onDelete` wins when both are set.
   */
  trailingIcon?: ChipIcon
  /** Shows a trailing ✕ (48dp target) that calls back; it sits in its own press host, off `onPress`. */
  onDelete?: () => void
  /** The remove action's accessible name; default "Remove {label}". */
  deleteLabel?: string
  /** Blocks presses and applies the disabled rows (on-surface @12%/38%). */
  disabled?: boolean
  /** Press handler (the chip body — assist/filter/suggestion presses). */
  onPress?: (e?: PressEvent) => void
  /** The chip body's ref (focus it programmatically, or the channel `ChipGroup` roves through). */
  ref?: ViewRef | ((node: ViewRef) => void)
  /** Overrides the body's Tab stop; `ChipGroup` passes true for its one active chip and false for the rest. */
  focusable?: boolean
  /** The chip body gained/lost the keyboard focus (composed by `ChipGroup`). */
  onFocus?: () => void
  onBlur?: () => void
  testID?: string
  /** Layout-only classes; visual overrides go through `style`, which merges last. */
  class?: string
  /** Opt-in corner morphing (filter and input only); omit it for the hub's static 8dp corner. */
  shapes?: ChipShapes
  /** Extra style, merged over the component's own (wins). */
  style?: any
}

/** A chip corner: a sys shape token or an explicit point radius. */
export type ChipCorner = CornerToken | 'full' | number

/** androidx `ChipShapes`: `pressedShape` defaults to `selectedShape` (Chip.kt:4220). */
export interface ChipShapes {
  shape: ChipCorner
  selectedShape: ChipCorner
  pressedShape?: ChipCorner
}

/** androidx's ChipsTokens ladder: 12dp unselected, full when selected, 8dp pressed. */
export const CHIP_SHAPES: Required<ChipShapes> = {
  shape: 'medium',
  selectedShape: 'full',
  pressedShape: 'small',
}

/** The interaction a colour row resolves for (only focus swaps the flat outline). */
export type ChipInteraction = 'rest' | 'hover' | 'focus' | 'pressed'

/** The four token trees the renderer binds, one namespace per hub set. */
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
   * The interaction rows to resolve (ignored while disabled — the engine skips hover/focus/active).
   */
  interaction?: ChipInteraction
}

export interface ChipColors {
  /** The container fill (null = transparent — the flat unselected sets). */
  container: string | null
  /** The outline colour (null = no outline: selected and elevated width 0); painted via `borderColor`. */
  outline: AnimatedColor | null
  outlineWidth: number
  /** The label colour for the live interaction. */
  label: AnimatedColor
  /** The leading-icon color (also the selected check's color). */
  leadingIcon: string
  /** The trailing-icon color (the ✕). */
  trailingIcon: string
  /** The live interaction's state-layer color + its own opacity row. */
  stateLayer: string
  stateLayerOpacity: number
  /** The pressed (ripple) colour — the FILTER set's swapped row. */
  pressedLayer: string
  /** The pressed row's own sys opacity (the ripple/ink alpha). */
  pressedOpacity: number
  /** The live interaction's elevation row (flat or elevated). */
  elevation: ElevationRow
  /** The hover elevation of the resolved form. */
  hoverElevation: ElevationRow
  /** The focus elevation of the resolved form. */
  focusElevation: ElevationRow
}

/** The hub Measurements-table paddings (not token rows). */
const PADDING_EDGE = 16
const PADDING_EDGE_WITH_ELEMENT = 8
/** The hub's input-chip "Left padding for avatar 4dp". */
const PADDING_EDGE_WITH_AVATAR = 4
const PADDING_BETWEEN = 8
/** The hub Input-chip row: "Target size for close icon: Min 48dp". */
const DELETE_TARGET = 48

/** androidx gives only filter and input a `shapes` parameter (Chip.kt:734/1009/1302). */
function supportsChipShapes(variant: ChipVariant): boolean {
  return variant === 'filter' || variant === 'input'
}

/** A corner value as a point radius (`"full"` = half the container's smaller side). */
export function chipCornerRadius(md: BaseTheme, corner: ChipCorner, containerMinSide: number): number {
  return typeof corner === 'number'
    ? corner
    : cornerRadiusFrom(md, corner, containerMinSide)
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

/** The variant's `container.{shape,height}` rows. */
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

/** specs.md Focused: 3dp secondary, 2dp outside — the fallback while the pinned sys rows are null. */
const FOCUS_RING_THICKNESS = 3
const FOCUS_RING_OFFSET = 2

/**
 * The set's `focus.indicator.*` ring as an nsh OUTLINE — the channel for a line outside the border
 * (a `borderWidth` would eat into the chip's own outline row). Thickness and offset fall back to the
 * specs.md 3dp / 2dp while the pinned sys values are null; a theme that assigns them wins.
 */
export function chipFocusIndicator(trees: ChipTokenTrees, variant: ChipVariant = 'assist'): ViewStyle {
  const indicator = variant === 'filter'
    ? trees.filter.focus.indicator
    : variant === 'input'
      ? trees.input.focus.indicator
      : variant === 'suggestion'
        ? trees.suggestion.focus.indicator
        : trees.assist.focus.indicator
  const thickness = indicator.thickness() ?? FOCUS_RING_THICKNESS
  const offset = indicator.outline.offset() ?? FOCUS_RING_OFFSET
  if (thickness <= 0)
    return {}
  return {
    outlineWidth: thickness,
    outlineColor: indicator.color(),
    outlineOffset: offset,
    outlineStyle: 'solid',
  }
}

/** The 18dp icon-size row (input spells it `with-leading-icon.leading-icon.size`). */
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
 * A chip's corner from selection/press (androidx precedence: pressed > selected > rest,
 * Chip.kt:4275-4282). Assist/suggestion have no `shapes` overload and keep the hub's corner.
 */
export function chipShape(
  md: BaseTheme,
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
      radius: chipCornerRadius(md, corner, height),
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
    radius: chipCornerRadius(md, corner, height),
    morph: true,
    selected,
    pressed,
  }
}

/**
 * The container transition. The morph path adds `borderRadius` (nsh's SHAPE group) with androidx's
 * FastSpatial spring (Chip.kt:3312); reduced motion zeroes its duration — a CSS transition does
 * not follow the setting on its own.
 */
export function chipShapeMotion(state: {
  variant?: ChipVariant
  shapes?: ChipShapes
  reducedMotion?: boolean
  /** The reading scope (the Chip passes its `useMaterialTheme()`). */
  md: BaseTheme
}): Pick<
  ViewStyle,
  'transitionProperty' | 'transitionDuration' | 'transitionTimingFunction'
> {
  const morph
    = supportsChipShapes(state.variant ?? 'assist') && state.shapes !== undefined
  if (!morph) {
    return {
      transitionProperty: 'backgroundColor, borderColor, boxShadow',
      ...springTransition(springFrom(state.md, 'fastEffects'), bezierFrom(state.md, 'standard')),
    }
  }
  return {
    transitionProperty: 'backgroundColor, borderColor, boxShadow, borderRadius',
    ...springTransition(springFrom(state.md, 'fastSpatial'), bezierFrom(state.md, 'standard')),
    ...(state.reducedMotion
      ? { transitionDuration: 0 }
      : {}),
  }
}

/** Android takes its pressed feedback from the native ripple; the ported ink renders elsewhere. */
const IS_ANDROID = platform.os === 'android'
/** Web hit-tests the border box; `hitSlop` never grows `elementFromPoint`. */
const IS_WEB = platform.os === 'web'

/** The 1dp outline belongs to the flat container; elevated draws no stroke. */
function paintedOutline(
  elevated: boolean,
  outline: AnimatedColor | null,
  outlineWidth: number,
): { outline: AnimatedColor | null, outlineWidth: number } {
  return elevated
    ? { outline: null, outlineWidth: 0 }
    : { outline, outlineWidth }
}

/** One resolved row: every channel the renderer consumes. */
interface ChipResolvedRow extends ChipColors {}

/** The elevation triplet of a non-selectable set (flat keeps one level, elevated steps). */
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

/** `md.comp.assistChip.*` for one state (the four sets share row NAMES, not structure). */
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
    // The hub keeps colour and opacity on separate rows; compose them so an override of either re-resolves.
    return {
      // The elevated form has its own disabled container row; the flat set has none (transparent).
      container: elevated
        ? withAlpha(t.elevated.disabled.container.color(), t.elevated.disabled.container.opacity())
        : null,
      ...paintedOutline(
        elevated,
        withAlpha(t.flat.disabled.outline.color(), t.flat.disabled.outline.opacity()),
        t.flat.outline.width(),
      ),
      label: withAlpha(t.disabled.labelText.color(), t.disabled.labelText.opacity()),
      leadingIcon: withAlpha(t.withIcon.disabled.icon.color(), t.withIcon.disabled.icon.opacity()),
      trailingIcon: withAlpha(
        t.withTrailingIcon.disabled.trailingIcon.color(),
        t.withTrailingIcon.disabled.trailingIcon.opacity(),
      ),
      // Unused while disabled (the engine skips hover/focus/active): the enabled rows, for completeness.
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
    // Only the focus row swaps the flat outline colour; elevated draws no stroke.
    ...paintedOutline(
      elevated,
      interaction === 'focus'
        ? t.flat.focus.outline.color()
        : t.flat.outline.color(),
      t.flat.outline.width(),
    ),
    // Every interaction owns its label colour row.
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
    // The pressed row is the ripple/ink input (its own colour AND opacity).
    pressedLayer: t.pressed.stateLayer.color(),
    pressedOpacity: t.pressed.stateLayer.opacity(),
    ...elevations,
  }
}

/** `md.comp.suggestionChip.*` for one state (assist's shape with the `with-leading-icon.*` names). */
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
      ...paintedOutline(
        elevated,
        withAlpha(t.flat.disabled.outline.color(), t.flat.disabled.outline.opacity()),
        t.flat.outline.width(),
      ),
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
    ...paintedOutline(
      elevated,
      interaction === 'focus'
        ? t.flat.focus.outline.color()
        : t.flat.outline.color(),
      t.flat.outline.width(),
    ),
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

/** `md.comp.filterChip.*` for one state (the selection split plus the SWAPPED pressed pair). */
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
      // A disabled SELECTED flat chip fills instead of drawing its width-0 border.
      ...paintedOutline(
        elevated,
        selected
          ? null
          : withAlpha(t.flat.disabled.unselected.outline.color(), t.flat.disabled.unselected.outline.opacity()),
        selected
          ? t.flat.selected.outline.width()
          : t.flat.unselected.outline.width(),
      ),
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
    // Only the unselected flat side draws a border; elevated and the selected row draw none.
    ...paintedOutline(
      elevated,
      selected
        ? null
        : interaction === 'focus'
          ? t.flat.unselected.focus.outline.color()
          : t.flat.unselected.outline.color(),
      selected
        ? t.flat.selected.outline.width()
        : t.flat.unselected.outline.width(),
    ),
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

/** `md.comp.inputChip.*` for one state (its own selected/unselected rows; no elevated set). */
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
 * The colours of a Chip for a variant/selection/elevation/disabled/interaction state (null =
 * transparent / no outline), with the reads tracked: call it inside JSX/computed to stay reactive.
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
      // The recorded borrow: filterChip's selected COLOURS with the family's own form ladder.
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

/** Whether a selection check replaces the leading slot (the input chip keeps its recoloured icon). */
function hasCheckContract(variant: ChipVariant): boolean {
  return variant !== 'input'
}

/** The MD3 chip: a 32dp container with a label, a leading icon or check and an optional trailing element. */
export function Chip(props: ChipProps) {
  const md = useMaterialTheme()
  const ripple = createRipple()
  const deleteRipple = createRipple()

  // Props can change after mount: read them through functions in JSX/computed, never freeze them.
  const variant = () => props.variant ?? 'assist'
  const elevated = () => props.elevated === true && variant() !== 'input'
  const selected = () => props.selected ?? false

  // Selection-check motion: resident, springs in on select (fast effects), fades out over the exit
  // pairing; a chip mounted already selected does not play the entrance.
  const checkScale = createAnimatedValue(props.selected ? 1 : 0)
  const checkOpacity = createAnimatedValue(props.selected ? 1 : 0)
  effect(() => {
    if (props.selected) {
      void springTo(checkScale, 1, springPresetFrom(md, 'fastEffects'))
      checkOpacity.spring(1, springPresetFrom(md, 'fastEffects'))
    }
    else {
      void timingTo(checkScale, 0, exitOverlayFrom(md))
      checkOpacity.timing(0, exitOverlayFrom(md))
    }
  })

  // The flat focus-outline rows read these (a child view cannot carry the host's state styles);
  // the state LAYERS stay on StateStyleProps.
  const hovered = signal(false)
  const focused = signal(false)
  const pressed = signal(false)
  const deleteHovered = signal(false)
  const deleteFocused = signal(false)

  // One namespace per hub set: an unregistered chip still renders from the defaults.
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

  const container = () => chipContainer(trees, variant())
  const iconSize = () => chipIconSize(trees, variant())

  // The variant's label typography aggregate (derived from its five column rows).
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

  // Every colour the renderer touches, folded into one reactive read.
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

  const shape = () =>
    chipShape(
      md,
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
   * The flat layer composite for hover/focus: a null container gets the layer colour at alpha, an
   * opaque one a pre-blended background.
   */
  const layerBackground = (alpha: number): string => {
    const c = colors()
    return c.container === null
      ? withAlpha(c.stateLayer, alpha)
      : blend(c.container, c.stateLayer, alpha)
  }

  /** The ripple/ink colour: the pressed row's colour at ITS OWN opacity row (both stay overridable). */
  const pressedInk = () => withAlpha(colors().pressedLayer, colors().pressedOpacity)

  // The input chip's avatar: input only, taking precedence over `icon`.
  const inputAvatar = () => variant() === 'input'
    ? props.avatar
    : undefined
  const avatarSize = () => inputTokens.withAvatar.avatar.size()
  const avatarRadius = () => chipCornerRadius(
    md,
    inputTokens.withAvatar.avatar.shape(),
    avatarSize(),
  )
  const avatarOpacity = () => props.disabled === true
    ? inputTokens.withAvatar.disabled.avatar.opacity()
    : 1

  // Leading-element presence decides the edge padding; a selected check counts (the avatar has 4dp).
  const hasLeading = () => inputAvatar() !== undefined
    || props.icon !== undefined
    || (hasCheckContract(variant()) && selected())
  const hasTrailing = () => props.onDelete !== undefined || props.trailingIcon !== undefined

  // A name is sized and coloured by the variant; a caller element is rendered untouched.
  const trailElement = () =>
    isIconSource(props.trailingIcon)
      ? (
          <Icon
            name={iconName(props.trailingIcon)}
            icon={iconData(props.trailingIcon)}
            size={iconSize()}
            color={colors().trailingIcon}
          />
        )
      : (
          props.trailingIcon
        )

  const leadElement = () =>
    isIconSource(props.icon)
      ? (
          <Icon name={iconName(props.icon)} icon={iconData(props.icon)} size={iconSize()} color={colors().leadingIcon} />
        )
      : (
          props.icon
        )

  const deleteTargetHitSlop = hitSlopForTarget(
    iconSize(),
    iconSize(),
    DELETE_TARGET,
  )

  // The one-vs-two action split (chips/accessibility.md): a remove-only chip is ONE focusable element
  // (the whole chip removes, the ✕ is visual); select/remove are TWO. A pressable parent is an a11y
  // leaf on iOS, so the remove button is a SIBLING of the chip body when both exist.
  const removeOnly = () => props.onDelete !== undefined && props.onPress === undefined
  const twoActions = () => props.onDelete !== undefined && props.onPress !== undefined
  const rootPress = () => {
    if (props.onPress !== undefined)
      return props.onPress
    if (removeOnly())
      return props.onDelete
    return undefined
  }
  const selectableRole = () => (variant() === 'filter' || variant() === 'input')
    && (props.onPress !== undefined
      || (props.disabled === true && props.onDelete === undefined))
  const removeLabel = () => props.deleteLabel ?? `Remove ${props.label}`
  /**
   * chips/accessibility.md: "Backspace or Delete | Removes currently focused input chip". A chip body
   * is a View and nsh has no per-view key handler (`onKeyPress` is Input-only), so the key path is the
   * app-wide `keymap`, bound only while THIS chip holds the focus — and `when` keeps the keys off an
   * editing field (KeyBindingOptions.when). `repeat: false` = one removal per press.
   */
  effect(() => {
    if (!focused()
      || variant() !== 'input'
      || props.onDelete === undefined
      || props.disabled === true) {
      return
    }
    const remove = () => props.onDelete?.()
    const unbind = keymap.bind(
      { backspace: remove, delete: remove },
      { repeat: false },
    )
    cleanup(unbind)
  })
  const rootLabel = () => {
    if (selectableRole())
      return props.label
    if (removeOnly())
      return removeLabel()
    return rootPress() !== undefined
      ? props.label
      : undefined
  }

  /** The remove-only ✕: visual only, the chip body owns the action. */
  const deleteGlyph = () => (
    <View
      testID={props.testID
        ? `${props.testID}-delete`
        : undefined}
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      style={{
        width: iconSize(),
        height: iconSize(),
        borderRadius: iconSize() / 2,
        alignItems: 'center',
        justifyContent: 'center',
      }}
    >
      <Icon name="close" size={iconSize()} color={colors().trailingIcon} />
    </View>
  )

  /**
   * Web grows the border box to the 48dp target (`elementFromPoint` ignores hitSlop); the outset is
   * the slop a native chip already applies.
   */
  const outset = () => IS_WEB
    ? (hitSlopForTarget(container().height, container().height) ?? 0)
    : 0
  const contentPadLeft = () => inputAvatar() !== undefined
    ? PADDING_EDGE_WITH_AVATAR
    : hasLeading()
      ? PADDING_EDGE_WITH_ELEMENT
      : PADDING_EDGE
  const contentPadRight = () => twoActions()
    ? PADDING_EDGE_WITH_ELEMENT + iconSize() + PADDING_BETWEEN
    : hasTrailing()
      ? PADDING_EDGE_WITH_ELEMENT
      : PADDING_EDGE
  /** The remove glyph's extra hit box on web (18dp icon → 48dp target). */
  const deleteOutset = () => IS_WEB
    ? (DELETE_TARGET - iconSize()) / 2
    : 0

  /** The separate remove action when the chip also has a body action. */
  const deleteAction = () => {
    const glyph = iconSize()
    const slop = deleteOutset()
    const layer = (state: 'hover' | 'focus') =>
      withAlpha(colors().trailingIcon, stateLayerOpacityFrom(md, state))
    return (
      <View
        role="button"
        disabled={props.disabled}
        onPress={props.disabled
          ? undefined
          : () => props.onDelete?.()}
        accessibilityLabel={removeLabel()}
        testID={props.testID
          ? `${props.testID}-delete`
          : undefined}
        hitSlop={IS_WEB
          ? undefined
          : deleteTargetHitSlop}
        onTouchStart={(e) => {
          if (props.disabled)
            return
          if (!IS_WEB) {
            deleteRipple.touchProps.onTouchStart(e)
            return
          }
          deleteRipple.touchProps.onTouchStart({
            ...e,
            locationX: e.locationX - slop,
            locationY: e.locationY - slop,
          })
        }}
        onPressDown={(e) => {
          if (props.disabled)
            return
          if (!IS_WEB) {
            deleteRipple.touchProps.onPressDown(e)
            return
          }
          deleteRipple.touchProps.onPressDown({
            ...e,
            position: e.position
              ? { x: e.position.x - slop, y: e.position.y - slop }
              : e.position,
          })
        }}
        onPressUp={deleteRipple.touchProps.onPressUp}
        onLayout={IS_WEB
          ? undefined
          : deleteRipple.touchProps.onLayout}
        onMouseEnter={() => {
          if (!props.disabled)
            deleteHovered.set(true)
        }}
        onMouseLeave={() => {
          deleteHovered.set(false)
        }}
        onFocus={() => {
          if (!props.disabled)
            deleteFocused.set(true)
        }}
        onBlur={() => {
          deleteFocused.set(false)
        }}
        android={{
          ripple: {
            color: withAlpha(colors().trailingIcon, stateLayerOpacityFrom(md, 'pressed')),
            foreground: true,
          },
        }}
        style={IS_WEB
          ? {
              position: 'absolute',
              top: (container().height - glyph) / 2 - slop,
              right: PADDING_EDGE_WITH_ELEMENT - slop,
              width: DELETE_TARGET,
              height: DELETE_TARGET,
              alignItems: 'center',
              justifyContent: 'center',
            }
          : {
              position: 'absolute',
              top: (container().height - glyph) / 2,
              right: PADDING_EDGE_WITH_ELEMENT,
              width: glyph,
              height: glyph,
              borderRadius: glyph / 2,
              alignItems: 'center',
              justifyContent: 'center',
              overflow: 'hidden',
            }}
        hoverStyle={IS_WEB
          ? undefined
          : {
              backgroundColor: layer('hover'),
            }}
        focusStyle={IS_WEB
          ? undefined
          : {
              backgroundColor: layer('focus'),
            }}
      >
        {IS_WEB
          ? (
              <View
                onLayout={deleteRipple.touchProps.onLayout}
                style={{
                  width: glyph,
                  height: glyph,
                  borderRadius: glyph / 2,
                  alignItems: 'center',
                  justifyContent: 'center',
                  overflow: 'hidden',
                  pointerEvents: 'none',
                  backgroundColor: deleteFocused()
                    ? layer('focus')
                    : deleteHovered()
                      ? layer('hover')
                      : undefined,
                }}
              >
                {IS_ANDROID
                  ? null
                  : deleteRipple.ink(colors().trailingIcon)}
                <Icon name="close" size={glyph} color={colors().trailingIcon} />
              </View>
            )
          : (
              <>
                {IS_ANDROID
                  ? null
                  : deleteRipple.ink(colors().trailingIcon)}
                <Icon name="close" size={glyph} color={colors().trailingIcon} />
              </>
            )}
      </View>
    )
  }

  const chip = (
    <View
      testID={props.testID}
      // Spread, never `ref={props.ref}`: the compiler writes a ref value back into the read-only props proxy.
      {...(props.ref
        ? { ref: props.ref }
        : {})}
      // The native default when omitted: a pressable body is a Tab stop.
      focusable={props.focusable}
      role={selectableRole()
        ? 'checkbox'
        : rootPress()
          ? 'button'
          : undefined}
      disabled={props.disabled}
      accessibilityLabel={rootLabel()}
      accessibilityState={selectableRole()
        ? {
            checked: selected(),
          }
        : undefined}
      onPress={props.disabled
        ? undefined
        : rootPress()}
      hitSlop={IS_WEB
        ? undefined
        : hitSlopForTarget(container().height, container().height)}
      onTouchStart={(e) => {
        if (!props.disabled && rootPress()) {
          if (!IS_WEB) {
            ripple.touchProps.onTouchStart(e)
            return
          }
          const o = outset()
          ripple.touchProps.onTouchStart({
            ...e,
            locationX: e.locationX - o,
            locationY: e.locationY - o,
          })
        }
      }}
      onMouseLeave={() => {
        hovered.set(false)
      }}
      onMouseEnter={() => {
        if (!props.disabled && rootPress())
          hovered.set(true)
      }}
      onFocus={() => {
        if (!props.disabled) {
          focused.set(true)
          props.onFocus?.()
        }
      }}
      onBlur={() => {
        focused.set(false)
        props.onBlur?.()
      }}
      onPressDown={(e) => {
        if (!props.disabled && rootPress()) {
          pressed.set(true)
          if (!IS_WEB) {
            ripple.touchProps.onPressDown(e)
            return
          }
          const o = outset()
          ripple.touchProps.onPressDown({
            ...e,
            position: e.position
              ? { x: e.position.x - o, y: e.position.y - o }
              : e.position,
          })
        }
      }}
      onPressUp={() => {
        pressed.set(false)
        if (rootPress())
          ripple.touchProps.onPressUp()
      }}
      onLayout={IS_WEB
        ? undefined
        : ripple.touchProps.onLayout}
      android={
        rootPress()
          ? {
              ripple: {
                // The set's pressed row at its own pressed alpha (the filter set's row is the swapped one).
                color: pressedInk(),
                foreground: true,
              },
            }
          : undefined
      }
      class={props.class}
      style={IS_WEB
        ? (() => {
            const o = outset()
            return {
              // Border box is the 48dp target; negative margins keep the margin box on the visual chip.
              height: container().height + o * 2,
              marginTop: -o,
              marginRight: -o,
              marginBottom: -o,
              marginLeft: -o,
              paddingTop: o,
              paddingBottom: o,
              paddingLeft: contentPadLeft() + o,
              paddingRight: contentPadRight() + o,
              flexDirection: 'row' as const,
              alignItems: 'center' as const,
              columnGap: PADDING_BETWEEN,
              alignSelf: 'flex-start' as const,
              position: 'relative' as const,
              // The spec ring is drawn on the visual face, not this hit box.
              outlineStyle: 'none' as const,
            }
          })()
        : [
            {
              height: container().height,
              paddingLeft: contentPadLeft(),
              paddingRight: contentPadRight(),
              borderRadius: shape().radius,
              borderWidth: colors().outline
                ? colors().outlineWidth
                : 0,
              borderColor: colors().outline ?? undefined,
              backgroundColor: colors().container ?? undefined,
              boxShadow: colors().elevation.boxShadow ?? undefined,
              flexDirection: 'row' as const,
              alignItems: 'center' as const,
              columnGap: PADDING_BETWEEN,
              alignSelf: 'flex-start' as const,
              ...shapeMotion(),
              // Clips the non-Android ink to the chip's rounded frame.
              overflow: 'hidden' as const,
            },
            props.style,
          ]}
      hoverStyle={IS_WEB
        ? undefined
        : {
            // `colors()` resolves the hover interaction here (its own opacity and elevation row).
            backgroundColor: layerBackground(colors().stateLayerOpacity),
            boxShadow: colors().hoverElevation.boxShadow ?? undefined,
          }}
      focusStyle={IS_WEB
        ? undefined
        : {
            // Focus wins over hover, so `colors()` resolves the focus rows here.
            backgroundColor: layerBackground(colors().stateLayerOpacity),
            boxShadow: colors().focusElevation.boxShadow ?? undefined,
          }}
      // The ring is the KEYBOARD cue (the focus layer above stays on `focus:`); on the web the root is
      // the hit box, so the visual face below paints it from the row's `focused` signal.
      focusVisibleStyle={IS_WEB
        ? undefined
        : chipFocusIndicator(trees, variant())}
      disabledStyle={elevated()
        ? { boxShadow: 'none' }
        : {}}
    >
      {IS_WEB
        ? (
            <>
              <View
                onLayout={ripple.touchProps.onLayout}
                style={[
                  (() => {
                    const o = outset()
                    const showLayer = !props.disabled && !pressed() && (focused() || hovered())
                    return {
                      position: 'absolute' as const,
                      top: o,
                      right: o,
                      bottom: o,
                      left: o,
                      borderRadius: shape().radius,
                      borderWidth: colors().outline
                        ? colors().outlineWidth
                        : 0,
                      borderColor: colors().outline ?? undefined,
                      backgroundColor: showLayer
                        ? layerBackground(colors().stateLayerOpacity)
                        : colors().container ?? undefined,
                      boxShadow: props.disabled && elevated()
                        ? 'none'
                        : focused()
                          ? colors().focusElevation.boxShadow ?? undefined
                          : hovered()
                            ? colors().hoverElevation.boxShadow ?? undefined
                            : colors().elevation.boxShadow ?? undefined,
                      overflow: 'hidden' as const,
                      pointerEvents: 'none' as const,
                      ...shapeMotion(),
                    }
                  })(),
                  props.style,
                ]}
              >
                {IS_ANDROID || !rootPress()
                  ? null
                  : ripple.ink(pressedInk())}
              </View>
              {focused() && !props.disabled
                ? (
                    <View
                      style={{
                        position: 'absolute',
                        top: outset(),
                        right: outset(),
                        bottom: outset(),
                        left: outset(),
                        borderRadius: shape().radius,
                        pointerEvents: 'none',
                        // A projected frame, not a stop: it cannot carry `focusVisibleStyle`, so the
                        // row's `focused` gate stands in (on the web `onFocus` IS the keyboard's focus).
                        ...chipFocusIndicator(trees, variant()),
                      }}
                    />
                  )
                : null}
            </>
          )
        : (
      /* The pressed ink (non-Android), clipped by this view's own rounded frame. */
            IS_ANDROID || !rootPress()
              ? null
              : ripple.ink(pressedInk())
          )}
      {/* One 18dp leading slot: a selected check-contract chip swaps the icon for the springing check,
          while the input chip keeps (and recolours) its own icon. */}
      {inputAvatar() !== undefined
        ? (
      /* The avatar's 24dp full-corner slot, clipped and hidden from AT ("Image / Icon within chip: Hide
         image"); it takes precedence over `icon`, so that branch is not mounted. */
            <View
              testID={props.testID
                ? `${props.testID}-avatar`
                : undefined}
              accessibilityElementsHidden
              importantForAccessibility="no-hide-descendants"
              style={{
                width: avatarSize(),
                height: avatarSize(),
                borderRadius: avatarRadius(),
                overflow: 'hidden',
                flexShrink: 0,
                alignItems: 'center',
                justifyContent: 'center',
                opacity: avatarOpacity(),
              }}
            >
              {props.avatar}
            </View>
          )
        : props.icon
          ? (
              <View
                accessibilityElementsHidden
                importantForAccessibility="no-hide-descendants"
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
                    accessibilityElementsHidden
                    importantForAccessibility="no-hide-descendants"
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
                <View
                  accessibilityElementsHidden
                  importantForAccessibility="no-hide-descendants"
                  style={{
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
        ? (twoActions()
            ? null
            : deleteGlyph())
        : props.trailingIcon !== undefined
          ? (
        // Static at the 18dp token: the guidelines' compact-window ruling keeps the secondary action
        // on the whole-chip press, so the slot marks the affordance without an inner press host.
              <View
                accessibilityElementsHidden
                importantForAccessibility="no-hide-descendants"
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

  if (!twoActions())
    return chip

  // Two focusable elements: the chip body and this remove button as its SIBLING (a pressable parent
  // is an a11y leaf on iOS, so a nested button would be unreachable); the wrapper is not accessible.
  return (
    <View style={{ position: 'relative', alignSelf: 'flex-start' }}>
      {chip}
      {deleteAction()}
    </View>
  )
}

/**
 * One chip of a `ChipGroup`: the Chip's props plus a stable key. The group owns the item's focus
 * channel (`ref`, `focusable`, `onFocus`/`onBlur`), so those come from the group.
 */
export interface ChipGroupItem extends ChipProps {
  /** A stable key for the row (fallback: the label). */
  id?: string
}

export interface ChipGroupProps {
  /** The chips, in focus order. */
  items: ChipGroupItem[]
  /**
   * The group's accessible name (`role="group"`: a container role on iOS, so the label does not
   * collapse the chips). Omit it when a visible label outside already introduces the set.
   */
  label?: string
  /** The arrow axis: "horizontal" (default: Left/Right) or "vertical" (Up/Down). */
  orientation?: 'horizontal' | 'vertical'
  /**
   * Move past the ends (default false). The accessibility page's arrow row says nothing about wrapping
   * and the pinned Compose chips use the standard traversal, so the default does not wrap.
   */
  wrap?: boolean
  /** Test id of the group wrapper; the chips carry their own. */
  testID?: string
  /** Layout-only classes for the caller (visual overrides go through `style`). */
  class?: string
  /** Extra style, merged over the group's own (wins). */
  style?: any
}

/** The hub's "Padding between elements 8dp" as the group's default gap. */
const CHIP_GROUP_GAP = 8

/** A group of chips with ONE Tab stop: the arrow keys move focus and the group never selects. */
export function ChipGroup(props: ChipGroupProps) {
  const orientation = () => props.orientation ?? 'horizontal'
  const roving = rovingFocus({
    count: () => props.items.length,
    orientation: orientation(),
    wrap: props.wrap ?? false,
    disabled: index => props.items[index]?.disabled === true,
  })
  /**
   * NOTE: web drops keyboard focus onto the body when a stop loses `focusable`, so refocus after the
   * commit; a handoff blur (active already moved) must not end the session.
   */
  const nodes: (ViewRef | undefined)[] = []
  let keyboardInside = false
  effect(() => {
    const index = roving.active()
    if (!IS_WEB || !keyboardInside || index < 0)
      return
    const node = nodes[index]
    if (node === undefined)
      return
    const timer = setTimeout(() => {
      if (!keyboardInside || roving.active() !== index)
        return
      node.focus()
    }, 0)
    cleanup(() => clearTimeout(timer))
  })
  return (
    <View
      role="group"
      accessibilityLabel={props.label}
      testID={props.testID}
      class={props.class}
      style={[
        {
          flexDirection: orientation() === 'vertical'
            ? 'column'
            : 'row',
          // accessibility.md §Horizontal overflow: the group wraps; a caller can override with `style`.
          flexWrap: 'wrap',
          alignItems: 'center',
          columnGap: CHIP_GROUP_GAP,
          rowGap: CHIP_GROUP_GAP,
        },
        props.style,
      ]}
    >
      <Each of={props.items} key={item => item.id ?? item.label}>
        {(itemAccessor, index) => {
          const item = itemAccessor
          const { id: _key, ...config } = item()
          const rovingItem = roving.itemProps(index())
          const callerRef = config.ref
          return (
            <Chip
              {...config}
              ref={(node) => {
                nodes[index()] = node
                rovingItem.ref(node)
                if (typeof callerRef === 'function')
                  callerRef(node)
              }}
              focusable={roving.isStop(index())}
              onFocus={() => {
                keyboardInside = true
                rovingItem.onFocus()
                item().onFocus?.()
              }}
              onBlur={() => {
                if (roving.active() !== index())
                  return
                keyboardInside = false
                rovingItem.onBlur()
                item().onBlur?.()
              }}
            />
          )
        }}
      </Each>
    </View>
  )
}
