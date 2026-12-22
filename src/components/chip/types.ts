/**
 * The Chip family's public surface types: the props and slots of `Chip` and `ChipGroup`, the
 * variant/icon/corner vocabulary and the four token trees the renderer binds.
 *
 * References:
 * - .agents/skills/material-design/references/components/chips/
 *   {specs,guidelines,overview,accessibility}.md
 * - .agents/skills/material-implementation/source/androidx-material3/Chip.kt
 * - .agents/skills/material-implementation/source/androidx-material3/tokens/
 *   {Assist,Filter,Input,Suggestion}ChipTokens.kt
 * - .agents/skills/material-implementation/source/androidx-material3/tokens/ChipsTokens.kt
 */

import type { JSX, PressEvent, ViewRef } from 'nsh'
import type { IconSlot } from '../../foundation/icon-slot'
import type { AnimatedColor, ComponentTokenTree } from '../../foundation/token/component-tokens'
import type { CornerToken } from '../../foundation/token/keys'
import type { ElevationRow } from '../../foundation/token/material-theme'
import type { AssistChipTokenContract, ExpressiveChipTokenContract, FilterChipTokenContract, InputChipTokenContract, SuggestionChipTokenContract } from './tokens'

/**
 * Which visual set the two selectable chips render: the M3 Expressive one (the default) or the M3
 * baseline one (`ChipProps.appearance`).
 */
export type ChipAppearance = 'expressive' | 'baseline'

/** The selection model a `ChipGroup` declares (`ChipGroupProps.selectionMode`). */
export type ChipSelectionMode = 'multiple' | 'single'

/** The selection control a selectable chip reports to assistive technology. */
export type ChipSelectionRole = 'checkbox' | 'radio'

export type ChipVariant = 'assist' | 'filter' | 'input' | 'suggestion'
/** An icon slot: an element rendered as it is, or a constructor the chip mounts with its reactive size and colour. */
export type ChipIcon = IconSlot

/** A chip corner: a sys shape token or an explicit point radius. */
export type ChipCorner = CornerToken | 'full' | number

/** androidx `ChipShapes`: `pressedShape` defaults to `selectedShape` (Chip.kt:4220). */
export interface ChipShapes {
  shape: ChipCorner
  selectedShape: ChipCorner
  pressedShape?: ChipCorner
}

export interface ChipProps {
  /**
   * Which token set renders (default `"assist"`). `assist` and `suggestion` are BASELINE-ONLY: the M3
   * Expressive update gives only filter and input an expressive set and recommends an extra-small
   * button in their place for new designs (overview.md §M3 Expressive update), so they keep their
   * baseline rows under either `appearance`.
   */
  variant?: ChipVariant
  /** The chip's text. */
  label: string
  /** Leading icon: a constructor (sized/coloured by the variant) or an element; a selected chip shows a check. */
  icon?: ChipIcon
  /**
   * The input chip's leading avatar (`with-avatar.*`: 24dp, full corner, clipped, hidden from AT).
   * Takes precedence over `icon`; other variants ignore it — only input publishes those rows.
   */
  avatar?: JSX.Element
  /** Selection: filter adds the rows and a check, input has its own rows, assist/suggestion borrow colours. */
  selected?: boolean
  /**
   * The visual set of the two selectable variants (default `"expressive"`, the M3 Expressive chips).
   * Expressive renders `md.comp.chips.*`: a 12dp unselected corner that morphs to 8dp while pressed
   * (the standard fast-spatial spring) and is fully rounded when selected, a 4dp element gap, an
   * input chip with an avatar fully rounded at rest, and an unselected leading icon on surface
   * variant. `"baseline"` reverts to `md.comp.filterChip.*` / `inputChip.*`: the static 8dp corner
   * and the 8dp gap. A `ChipGroup` hands its own `appearance` down; a chip's explicit prop wins.
   */
  appearance?: ChipAppearance
  /**
   * The role a selectable chip reports (chips/accessibility.md §Labeling elements): a `radio` inside
   * a `<ChipGroup selectionMode="single">`, else a `checkbox`. An explicit value wins over the
   * group's model. A non-selectable chip stays a `button` whatever this says.
   */
  selectionRole?: ChipSelectionRole
  /** Elevated form (assist/filter/suggestion): surface-container-low, no outline, L1 rest / L2 hover. */
  elevated?: boolean
  /**
   * Trailing element: a constructor (18dp, the variant's trailing-icon row) or an element. Input chips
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
  /**
   * The corner ladder of the two selectable variants (androidx `ChipShapes`): it REPLACES the
   * appearance's default — the expressive 12dp → fully-rounded → 8dp morph, the avatar chip's pill
   * included — or, under `"baseline"`, opts into morphing from the static corner.
   */
  shapes?: ChipShapes
  /** Extra style, merged over the component's own (wins). */
  style?: any
}

/** The token trees the renderer binds: the four baseline hub sets, one namespace each, and the expressive set. */
export interface ChipTokenTrees {
  assist: ComponentTokenTree<AssistChipTokenContract>
  filter: ComponentTokenTree<FilterChipTokenContract>
  input: ComponentTokenTree<InputChipTokenContract>
  suggestion: ComponentTokenTree<SuggestionChipTokenContract>
  /**
   * `md.comp.chips.*`: the default appearance of the filter and input chips. Optional so a
   * legacy caller building only the four baseline sets keeps working; the resolvers fall back to
   * the published shape ladder and the baseline focus/colour rows when it is omitted.
   */
  chips?: ComponentTokenTree<ExpressiveChipTokenContract>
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
   * The group's accessible name (`role="group"` / `"radiogroup"`, both container roles: the label
   * names what the screen reader moves into and never collapses the chips). Omit it when a visible
   * label outside already introduces the set.
   */
  label?: string
  /**
   * The selection model the group declares (default `"multiple"`). `"single"` makes every
   * selectable chip a RADIO and the group a `radiogroup` (chips/accessibility.md §Labeling elements:
   * "single-select chips … should use a Radio button role"), and Tab enters on the SELECTED chip,
   * the first when none is (radio-button/accessibility.md §Keyboard navigation). The group itself
   * never selects: each item's `selected`/`onPress` stays the caller's, so a single-select caller
   * deselects the current chip in its own press handler, and the arrows move the focus alone
   * (chips/accessibility.md §Keyboard navigation).
   */
  selectionMode?: ChipSelectionMode
  /** The appearance every chip of the group renders (see `ChipProps.appearance`); an item's own prop wins. */
  appearance?: ChipAppearance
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

/** The interaction a colour row resolves for (only focus swaps the flat outline). */
export type ChipInteraction = 'rest' | 'hover' | 'focus' | 'pressed'

export interface ChipColorState {
  variant?: ChipVariant
  selected?: boolean
  elevated?: boolean
  disabled?: boolean
  /**
   * The interaction rows to resolve (ignored while disabled — the engine skips hover/focus/active).
   */
  interaction?: ChipInteraction
  /** The appearance the selectable variants render (default `"expressive"`); assist/suggestion ignore it. */
  appearance?: ChipAppearance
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
