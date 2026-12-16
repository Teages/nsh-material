/**
 * The bottom sheet's props: the surface shared by both variants and the modal layer's own
 * anchor inputs.
 *
 * References:
 * - .agents/skills/material-design/references/components/bottom-sheets/
 *   {specs,guidelines,accessibility,overview}.md
 * - .agents/skills/material-implementation/source/androidx-material3/
 *   {ModalBottomSheet,BottomSheet,SheetDefaults}.kt
 */

import type { JSX, Signal } from 'nsh'

export type BottomSheetVariant = 'modal' | 'standard'

/** The two preset anchors the modal settles between (androidx PartiallyExpanded / Expanded). */
export type SheetAnchor = 'partial' | 'expanded'

export interface BottomSheetProps {
  /** Modal: whether the sheet shows. Standard: ignored (gate it by rendering). */
  open: boolean
  /** `"modal"` (default): scrim overlay + docked sheet with dismissal. `"standard"`: inline dock. */
  variant?: BottomSheetVariant
  /** Modal: called on a scrim tap, Escape, a drag past the threshold, or the handle press. */
  onDismiss?: () => void
  /** Show the drag handle (default true — the hub marks it optional). */
  dragHandle?: boolean
  /** The drag handle's screen-reader label (default "Drag handle"). */
  accessibilityLabel?: string
  /** Overrides the handle press (default: modal dismisses or cycles anchors; standard toggles). */
  onHandlePress?: () => void
  /** STANDARD only: the dock's collapsed (peek) height (androidx `sheetPeekHeight`, default 56dp). */
  peekHeight?: number
  /** STANDARD only: the controlled anchor — `true` expanded, `false` collapsed. */
  expanded?: boolean
  /** STANDARD only: a handle press or drag asked for the other anchor. */
  onExpandedChange?: (expanded: boolean) => void
  /**
   * MODAL only: no half-height anchor (androidx `skipPartiallyExpanded`). The sheet opens at its
   * full height, and every dismissal request — Escape, the scrim, the handle, a drag — closes
   * it instead of first collapsing it to the house 50% position (guidelines §Visibility, which
   * the caller opts out of here).
   */
  skipPartiallyExpanded?: boolean
  /**
   * MODAL only: the card's height cap, in points or a share of the window (the house 80% when
   * omitted). Taller content scrolls inside it.
   */
  maxHeight?: number | `${number}%`
  /** The sheet's content, laid out below the drag handle (and the `header`). */
  children?: JSX.Element
  /** Pinned below the drag handle and above the scrolling body; it never scrolls with the body. */
  header?: JSX.Element
  /** Pinned below the scrolling body (the modal card keeps it above the home indicator). */
  footer?: JSX.Element
  /**
   * Whether the body scrolls (default `true`). `false` renders the content in a plain view: for
   * content that fits, or that brings its own scroller.
   */
  scrollable?: boolean
  /** The parts get `<testID>-scrim` (modal), `-handle`, `-header`, `-body` and `-footer`. */
  testID?: string
  /** Extra classes for the sheet card, merged after the component's own. */
  class?: string
  /** Style passthrough for the sheet card. */
  style?: any
}

/** The modal surface's props: the caller's props plus the owner's per-open anchor state. */
export type SheetSurfaceProps = BottomSheetProps & {
  /** The owner's anchor state — read by every dismissal request, written by the surface's drags. */
  anchor: Signal<SheetAnchor>
  /** The card's measured height (the partial anchor's denominator, shared with the owner). */
  naturalHeight: Signal<number>
  /** A dismissal request the surface raises (the scrim, a drag, the handle). */
  onRequestDismiss: () => void
  /** The exit finished; the owner unmounts the surface then. */
  onExited: () => void
}
