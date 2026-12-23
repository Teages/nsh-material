/**
 * The list family's public prop types: the grouping surface, the row's anatomy/state surface, the
 * expand group and the swipe-to-dismiss wrapper.
 *
 * References:
 * - .agents/skills/material-design/references/components/lists/
 *   {specs,guidelines,accessibility}.md
 * - .agents/skills/material-implementation/source/androidx-material3/
 *   {ListItem,ListItemDefaults,SwipeToDismissBox}.kt
 * - .agents/skills/material-implementation/source/androidx-material3/tokens/ListTokens.kt
 */

import type { JSX, PressEvent, ViewRef } from 'nsh'
import type { IconSlot } from '../../foundation/icon-slot'

/** An icon slot: an element rendered as it is, or a constructor mounted with the list's reactive 20dp size and the state's icon colour. */
export type ListItemSlot = IconSlot

/** The selection model a list declares. */
export type ListSelectionMode = 'single' | 'multiple'

/** One supplementary trailing action of a multi-action row: its own press host and accessible name. */
export interface ListItemAction {
  /** The action's spoken name ("Archive", "Delete") — its icon is decorative. */
  accessibilityLabel: string
  /** The visible slot: a constructor (sized and coloured by the action) or a caller element. */
  content: ListItemSlot
  onPress?: () => void
  disabled?: boolean
  testID?: string
  /** Receives the action's own node: the anchor a `<Menu>` hangs from, or a focus or measure handle. */
  ref?: (node: ViewRef) => void
  /** Reports `accessibilityState.expanded` (the action opens a surface: a menu, a sheet). */
  expanded?: boolean
}

export interface ListProps {
  /** The rows (usually `ListItem`s, dividers between them). */
  children?: JSX.Element
  /** Visual style: `"standard"` (default), `"segmented"` (2dp row gaps) or `"baseline"` (square rows). */
  variant?: 'standard' | 'segmented' | 'baseline'
  /** `"single"` makes each pressable row a radio in a `radiogroup`, `"multiple"` a checkbox in a named group. */
  selectionMode?: ListSelectionMode
  /**
   * The container's accessible name (e.g. "Choose a bread"). PLATFORM LIMIT(iOS):
   * `radiogroup` and `list` are not container roles there, so a labelled one
   * would swallow the rows.
   */
  accessibilityLabel?: string
  /** Layout-only classes for the caller (visual overrides go through `style`). */
  class?: string
  /** Extra style, merged over the component's own (wins). */
  style?: any
  testID?: string
}

export interface ListItemProps {
  /** The primary text (label-text: body-large). */
  headline: string
  /** The secondary text (body-medium, one line ellipsized); makes the row two-line (72dp). */
  supporting?: string
  /** Small text above the headline (label-small); with `supporting` the row is three-line (88dp). */
  overline?: string
  /** Leading slot: a constructor (drawn at the expressive 20dp in the row's icon colour) or a caller element. */
  leading?: ListItemSlot
  /** Trailing slot: a constructor (drawn at 20dp in the row's icon colour) or a caller element. */
  trailing?: ListItemSlot
  /** Trailing meta text (label-small, e.g. a timestamp), left of `trailing`. */
  trailingText?: string
  /** Makes the row pressable (an implied button — the only rows that ripple). */
  onPress?: (e?: PressEvent) => void
  /** A press held for the long-press delay; the selection-mode semantics it serves are the caller's. */
  onLongPress?: (e?: PressEvent) => void
  /** Reports accessibilityState.expanded (expandable rows; visual state stays the caller's). */
  expanded?: boolean
  /** Blocks presses and dims the content (0.38). */
  disabled?: boolean
  /** Fills the container secondary-container and recolors all content on-secondary-container. */
  selected?: boolean
  /**
   * The row is being dragged. VISUAL ONLY — the caller tracks its own drag and
   * reorders its data. Expressive/segmented rows take the ReorderListTokens
   * fill, 16dp shape and level-4 elevation; baseline rows keep the hub's dragged
   * rows and level-4 elevation. Disabled rows never drag.
   */
  dragged?: boolean
  /** Each action renders as its own labelled button, so the row stops being one accessibility element. */
  actions?: ListItemAction[]
  /** Layout-only classes for the caller (visual overrides go through `style`). */
  class?: string
  /** Extra style, merged over the component's own (wins). */
  style?: any
  testID?: string
}

/** A folder-like expandable group (md.comp.list.expand): the `children` rows reveal/collapse. */
export interface ListExpandGroupProps {
  /** The header row's primary text. */
  headline: string
  /** The header row's secondary text. */
  supporting?: string
  /** The header row's leading slot. */
  leading?: ListItemSlot
  /** The rows revealed when expanded. */
  children?: JSX.Element
  /** Controlled expanded state; leave off for internal state. */
  expanded?: boolean
  /** Reported on every toggle (after the internal state flips). */
  onExpandedChange?: (expanded: boolean) => void
  /** Layout-only classes for the caller. */
  class?: string
  /** Extra style, merged over the component's own (wins). */
  style?: any
  testID?: string
}

/** The directions of a swipe dismissal (androidx SwipeToDismissBoxValue). */
export type SwipeDismissDirection = 'startToEnd' | 'endToStart'

/**
 * Swipe-to-dismiss around a row (androidx SwipeToDismissBox — no md.comp.list set): the caller's
 * `background` slot sits behind the row and a horizontal drag slides the row over it. The gesture
 * claims only on a horizontally dominant move (≥6pt, |dx|>|dy|), so a row inside a vertical scroll
 * view still scrolls; a release past the `threshold` (56dp by default) springs the row off and reports
 * `onDismiss`.
 */
export interface SwipeToDismissProps {
  /** The row (a `ListItem`). */
  children: JSX.Element
  /** The element revealed behind the row while it slides (androidx's backgroundContent slot). */
  background?: JSX.Element
  /** Reported when the fly-off spring lands; remove the row. */
  onDismiss?: (direction: SwipeDismissDirection) => void
  /** Which swipes dismiss (androidx enableDismissFromStartToEnd / EndToStart; default both). */
  direction?: SwipeDismissDirection | 'either'
  /** Blocks the gesture entirely (androidx gesturesEnabled); anything in flight lands at rest. */
  disabled?: boolean
  /**
   * How far the projected release must travel to dismiss, in points or as a function of the row's
   * laid-out width (androidx `positionalThreshold`; default 56).
   */
  threshold?: number | ((width: number) => number)
  /**
   * When the row's pan claims a touch inside a scroll view (nsh `panActivation`): the horizontal
   * travel that activates it and the vertical travel that fails it. Default `{ activeOffsetX: 10,
   * failOffsetY: 16 }`; a partial object keeps the other default.
   */
  panActivation?: { activeOffsetX?: number, failOffsetY?: number }
  /** Diagnostic: called once at mount with a reader of the row's live pan offset in points. */
  offsetRef?: (read: () => Promise<number>) => void
  testID?: string
}
