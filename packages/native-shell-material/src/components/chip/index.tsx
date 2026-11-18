/**
 * MD3 Chip: the four official token sets (assist / filter / input / suggestion),
 * each its own component-token namespace, with an optional leading icon, a
 * selected check, a trailing ✕ and the opt-in Expressive shape ladder.
 *
 * References:
 * - .agents/skills/material-design/references/components/chips/
 *   {specs,guidelines,overview,accessibility}.md
 * - .agents/skills/material-3/references/androidx-material3/Chip.kt
 * - .agents/skills/material-3/references/androidx-material3/tokens/
 *   {Assist,Filter,Input,Suggestion}ChipTokens.kt
 * - .agents/skills/material-3/references/androidx-material3/tokens/ChipsTokens.kt
 *
 * nsh choices the references leave open:
 * - `selected` on assist/suggestion has no rows of its own: the legacy "styles
 *   as a selected filter chip" borrow reads the filterChip selected/unselected
 *   COLORS while keeping the variant's own flat/elevated form ladder.
 * - The chip root is the press host (native ripple on Android, the ported ink
 *   elsewhere); the trailing ✕ is its own innermost press host, so onDelete
 *   never triggers onPress.
 * - The hub is silent on corner morphing (one static 8dp corner); androidx
 *   37.2.1's opt-in ladder is applied through `shapes` for filter and input
 *   only, and the hub still wins the default.
 * - `dragged.*` rows stay addressable with no consumer (nsh has no drag
 *   interaction). The input chip's `withAvatar.*` rows are consumed by
 *   `Chip.avatar` (below).
 * - The pinned sys focus-indicator thickness/offset are null. The ring still
 *   draws at the specs.md 3dp / 2dp values; a theme that assigns the rows wins.
 * - Web hit-tests the border box, so the press host grows to the 48dp target
 *   and negative margins keep the visual margin box at 32dp.
 *
 * The input chip's avatar: `Chip.avatar` renders the caller's element in the
 * hub's 24dp `with-avatar` slot — full corner (12dp on 24), clipped, disabled
 * at the audited 0.38 alpha, left padding 4dp, 8dp before the label — and
 * takes precedence over `icon` (Chip.kt:1135-1136 "the avatar will take
 * precedence", the shaping/clipping at :1204-1219). The 18dp `icon` row is
 * unchanged for an input chip without an avatar.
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
/**
 * An icon slot: a name from ./icon (sized + colored per the variant's
 * rows) or a caller-built element (caller owns size and color).
 */
export type ChipIcon = IconSource | JSX.Element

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
   * The input chip's leading avatar — the hub's `md.comp.input-chip
   * .with-avatar.*` slot (24dp, full corner = 12dp radius, clipped;
   * disabled at 0.38). The caller supplies the element (an image/initials);
   * the family sizes and clips it and hides it from assistive tech (the
   * hub's "Image / Icon within chip: Hide image" row). Takes precedence over
   * `icon` when both are given (Chip.kt:1135-1136 "the avatar will take
   * precedence"). Other variants ignore it — the hub publishes with-avatar
   * rows for the input chip only.
   */
  avatar?: JSX.Element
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
  /**
   * What screen readers read for the remove action; default
   * `"Remove {label}"` (chips/accessibility.md's remove row).
   */
  deleteLabel?: string
  /** Blocks presses and applies the disabled rows (on-surface @12%/38%). */
  disabled?: boolean
  /** Press handler (the chip body — assist/filter/suggestion presses). */
  onPress?: (e?: PressEvent) => void
  /**
   * The chip body's native ref — for focusing it programmatically, and the
   * channel `ChipGroup` uses to rove the keyboard focus. The two-action
   * variant's ref is the chip body (the remove action is a sibling element).
   */
  ref?: ViewRef | ((node: ViewRef) => void)
  /**
   * Overrides the body's Tab-stop status. Omit it for the native default (a
   * pressable chip is a Tab stop, a handler-less one is not); `ChipGroup`
   * passes `true` for its one active chip and `false` for the rest so the
   * group is one stop.
   */
  focusable?: boolean
  /** The chip body gained/lost the keyboard focus (composed by `ChipGroup`). */
  onFocus?: () => void
  onBlur?: () => void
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

/** The hub Measurements-table paddings (not token rows). */
const PADDING_EDGE = 16
const PADDING_EDGE_WITH_ELEMENT = 8
/** The hub's input-chip measurement "Left padding for avatar 4dp". */
const PADDING_EDGE_WITH_AVATAR = 4
const PADDING_BETWEEN = 8
/** The hub Input-chip row: "Target size for close icon: Min 48dp". */
const DELETE_TARGET = 48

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
 * smaller side). `md` is the theme bound in the caller's body — the corner
 * token is read from it, so a shape override reaches the chip.
 */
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
 * specs.md Focused › Focus indicator: 3dp secondary, 2dp outside the chip.
 * The pinned `md.sys.state.focusIndicator` rows are null, so these are the
 * fallback when a theme has not assigned the token.
 */
const FOCUS_RING_THICKNESS = 3
const FOCUS_RING_OFFSET = 2

/**
 * The hub's `focus.indicator.*` ring of one variant's set as an nsh OUTLINE —
 * the native channel for a line OUTSIDE the border (never a `borderWidth`,
 * which would eat into the chip's own outline row). Thickness and offset fall
 * back to the specs.md 3dp / 2dp rows while the pinned sys values are null; a
 * theme that assigns the tokens wins. A non-positive thickness draws nothing.
 * Call it inside a JSX style expression so a scope change re-resolves the rows.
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
 * ladder; `md` is the theme bound in the caller's body (the corner token is
 * read from it) and `container` is the variant's live
 * `container.{shape,height}` row.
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

/**
 * Android gets its pressed feedback from the native ripple (see the
 * header); other platforms render the ink.
 */
const IS_ANDROID = platform.os === 'android'
/** Web hit-tests the border box; `hitSlop` never grows `elementFromPoint`. */
const IS_WEB = platform.os === 'web'

/**
 * The 1dp outline row belongs to the flat container. Elevated is
 * surface-container-low plus elevation and draws no stroke.
 */
function paintedOutline(
  elevated: boolean,
  outline: AnimatedColor | null,
  outlineWidth: number,
): { outline: AnimatedColor | null, outlineWidth: number } {
  return elevated
    ? { outline: null, outlineWidth: 0 }
    : { outline, outlineWidth }
}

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
    // Elevated draws no stroke (surface-container-low + elevation).
    ...paintedOutline(
      elevated,
      interaction === 'focus'
        ? t.flat.focus.outline.color()
        : t.flat.outline.color(),
      t.flat.outline.width(),
    ),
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
      // drawing its width-0 border. Elevated draws no stroke.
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
    // Only the unselected flat side draws a border; elevated and the
    // selected row's width-0 border draw none.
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
  // on select (fast effects), fades out over the exit pairing; created
  // once per chip from the mount state (a chip mounted selected doesn't
  // play the entrance — animation.md §Animated values).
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

  // Interaction signals feeding the flat focus-outline rows (a child view
  // cannot carry the host's state styles — the checkbox precedent). The
  // state LAYERS stay on StateStyleProps (native, no JS).
  const hovered = signal(false)
  const focused = signal(false)
  const pressed = signal(false)
  const deleteHovered = signal(false)
  const deleteFocused = signal(false)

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

  /**
   * The input chip's avatar (md.comp.input-chip.with-avatar.*): the input
   * variant only; it takes precedence over `icon` (Chip.kt:1135-1136) and is
   * drawn at the hub's 24dp / full-corner slot, clipped, with the audited
   * disabled alpha. The caller owns the element; the family owns the slot.
   */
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

  // Leading-element presence decides the edge padding (the hub's "left/right
  // padding with icon"; the avatar has its own 4dp row); a selected check
  // counts.
  const hasLeading = () => inputAvatar() !== undefined
    || props.icon !== undefined
    || (hasCheckContract(variant()) && selected())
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

  /**
   * Renders the leading icon slot per the icon contract (name → sized +
   * colored Icon per the variant rows; element → untouched).
   */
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

  // The chip's one-vs-two action split (chips/accessibility.md): a chip with
  // only remove is ONE focusable element (the whole chip removes; the ✕ is
  // visual), while select/remove are TWO (the body and a "Remove {label}"
  // button). A pressable parent is an accessibility leaf on iOS, so the remove
  // button is a SIBLING of the chip body, not a child, when both exist.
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
   * chips/accessibility.md keyboard table: "Backspace or Delete | Removes
   * currently focused input chip". A chip body is a View and nsh has no
   * per-view key handler (`onKeyPress` is Input-only), so the key path is the
   * app-wide `keymap`, bound ONLY while THIS removable input chip holds the
   * keyboard focus (`focused` is the body's own focus signal). Two gates
   * follow: the effect's `focused()` check unbinds when any other element
   * takes the focus, and `keymap`'s default `when` never fires Backspace/
   * Delete while an editing field uses the key (KeyBindingOptions.when).
   * `repeat: false` = one removal per key press, exactly the row's action;
   * the handler is the same `onDelete` the ✕/remove-only body calls.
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

  /** The remove-only ✕: visual only; the chip body owns the action. */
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
   * Web grows the border box to the 48dp target (`elementFromPoint` ignores
   * hitSlop). The outset is the slop a native chip already applies.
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
      // Spread, never `ref={props.ref}`: the compiler writes a ref value that
      // is neither a signal nor a function back into `props`, and a props
      // object (a spread/merge proxy) is read-only — the write throws.
      {...(props.ref
        ? { ref: props.ref }
        : {})}
      // The native default (a pressable body is a Tab stop) when omitted;
      // ChipGroup forces its one active chip on and the others off.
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
                // The set's PRESSED row at its own pressed alpha (the filter
                // set's row is the swapped one).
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
              // Border box is the 48dp target; negative margins keep the
              // margin box on the 32dp visual chip.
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
              // The live interaction's elevation ROW (dp + nsh boxShadow).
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
            // `colors()` resolves the HOVER interaction here, so this is the hover
            // row's own opacity (and the elevated hover elevation row).
            backgroundColor: layerBackground(colors().stateLayerOpacity),
            boxShadow: colors().hoverElevation.boxShadow ?? undefined,
          }}
      focusStyle={IS_WEB
        ? undefined
        : {
            // `colors()` resolves the FOCUS interaction here (focus wins over
            // hover), so this is the focus row's own opacity + elevation.
            backgroundColor: layerBackground(colors().stateLayerOpacity),
            boxShadow: colors().focusElevation.boxShadow ?? undefined,
          }}
      // specs.md focus indicator: 3dp secondary, 2dp outside the chip — the
      // KEYBOARD cue (the focus layer above stays on `focus:`). On the web the
      // ring follows the visual face instead (the root is the hit box), so the
      // frame below paints it from the row's `focused` signal, which the web
      // player reports for the keyboard's focus only.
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
                        // A projected frame, not a stop: it cannot carry
                        // `focusVisibleStyle`, so the row's `focused` gate stands
                        // in for it (on the web `onFocus` IS the keyboard's
                        // focus; a click presses without focusing).
                        ...chipFocusIndicator(trees, variant()),
                      }}
                    />
                  )
                : null}
            </>
          )
        : (
      /* The pressed ink (non-Android): clipped by this view's own rounded
         frame (overflow:hidden above); color = the set's pressed row. */
            IS_ANDROID || !rootPress()
              ? null
              : ripple.ink(pressedInk())
          )}
      {/* Leading slot: with an `icon` the icon and the check share one
          18dp slot (the icon hard-swaps off while a check-contract variant
          is selected; the resident check layer springs in over it). The
          input chip keeps its icon when selected (its selected row
          recolors it — no check). Without an `icon` the check occupies
          the slot only while selected (its entrance still plays — the
          layer mounts reading the 0 value, then the effect springs it). */}
      {inputAvatar() !== undefined
        ? (
      /* The input chip's avatar (md.comp.input-chip.with-avatar.*): the
         24dp full-corner slot, clipped, hidden from assistive tech (the
         hub's "Image / Icon within chip: Hide image" row). It takes
         precedence over `icon` (Chip.kt:1135-1136), so the icon branch below
         is not mounted when an avatar is present. */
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
        // The general trailing slot: static at the 18dp token — the
        // guidelines' compact-window ruling keeps the secondary action on
        // the whole-chip press (no inner press host), the slot just marks
        // the affordance and rides the variant's trailing-icon color row.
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

  // Two focusable elements: the chip body (checkbox/button) and this remove
  // button as its SIBLING. A pressable parent is an a11y leaf on iOS, so a
  // nested remove button would be unreachable; the wrapper is not accessible.
  return (
    <View style={{ position: 'relative', alignSelf: 'flex-start' }}>
      {chip}
      {deleteAction()}
    </View>
  )
}

/**
 * One chip of a `ChipGroup`: the Chip's props plus an optional stable key
 * (`id`; the label is the fallback). The group owns the item's focus channel
 * (its `ref`, `focusable` and the composed `onFocus`/`onBlur`), so those
 * fields are taken from the group there.
 */
export interface ChipGroupItem extends ChipProps {
  /** A stable key for the row (fallback: the label). */
  id?: string
}

export interface ChipGroupProps {
  /** The chips, in focus order. */
  items: ChipGroupItem[]
  /**
   * The group's accessible name (`role="group"`; a container role on iOS, so
   * the label does not collapse the chips). Omit it when a visible label
   * outside the group already introduces the set (the hub's "Add a label
   * before the chip group" guidance).
   */
  label?: string
  /**
   * The arrow axis: "horizontal" (default — Left/Right, the chip row) or
   * "vertical" (Up/Down, a column).
   */
  orientation?: 'horizontal' | 'vertical'
  /**
   * Move past the ends (default false). The chips accessibility page's
   * "Arrows | Moves focus between chips" row has no wrap clause (the
   * radio-button page's row says "Wraps focus …"), and the pinned Compose
   * chips have no custom arrow handler — the standard focus traversal does
   * not wrap. Pass true for a group that follows the radio-like convention.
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

/**
 * A group of chips with ONE Tab stop (foundation/roving-focus): the arrow keys
 * move the keyboard focus between the enabled chips, Home/End reach the ends,
 * and a disabled chip is skipped. The chips keep their own roles, names,
 * activation (Space/Enter presses the focused chip) and the two-action split;
 * the group is focus-only — it never selects. A STANDALONE `Chip` outside a
 * group keeps its own Tab stop and behavior.
 *
 * References:
 * - .agents/skills/material-design/references/components/chips/
 *   accessibility.md §Keyboard navigation ("Arrows | Moves focus between
 *   chips"; "Tab | Moves focus to enabled chip or chip group"); the wrap
 *   default follows this row's silence and the pinned traversal (see the
 *   `wrap` prop).
 * - .agents/skills/material-3/references/androidx-material3/Chip.kt
 *   (`ChipGroupSingleLineSample` / `ChipGroupReflowSample` are laid out by a
 *   Row/FlowRow; androidx publishes no ChipGroup focus component, so the
 *   group is this family's wrapper).
 */
export function ChipGroup(props: ChipGroupProps) {
  const orientation = () => props.orientation ?? 'horizontal'
  const roving = rovingFocus({
    count: () => props.items.length,
    orientation: orientation(),
    wrap: props.wrap ?? false,
    disabled: index => props.items[index]?.disabled === true,
  })
  /**
   * Web drops keyboard focus onto the body when a stop loses `focusable`
   * (`focus()` no-ops until the next stop's tabIndex is 0). Refocus after
   * the commit. A handoff blur (active already moved) must not end the
   * session, or the keymap unbinds before the next arrow.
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
          // The hub's reflow method (accessibility.md §Horizontal overflow):
          // the group wraps; a caller can override with `style`.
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
