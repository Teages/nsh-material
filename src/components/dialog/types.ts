/**
 * The Dialog family's public types: the two variants' props, the action record and the icon slot,
 * plus the mounted surfaces' props (the caller's own and the unmount report).
 *
 * References:
 * - .agents/skills/material-design/references/components/dialogs/
 *   {specs,guidelines,accessibility}.md
 * - .agents/skills/material-implementation/source/androidx-material3/AlertDialog.kt
 * - .agents/skills/material-implementation/source/androidx-material3/tokens/{Dialog,Scrim}Tokens.kt
 */

import type { Bounds, JSX, ViewRef } from 'nsh'
import type { IconSlot } from '../../foundation/icon-slot'

// accessibility.md "Labeling elements": a basic dialog is an alertdialog named
// by its headline (nsh has no aria-labelledby); a full-screen dialog is a task
// surface, so it takes the dialog role with the same label.

/** An icon slot: an element rendered as it is, or a constructor the dialog mounts with its reactive size and colour. */
export type DialogIcon = IconSlot

/** A dialog action button, rendered as a text button. */
export interface DialogAction {
  label: string
  /** Called when pressed (close the dialog yourself). */
  onPress: () => void
  /** Hub: confirming actions may disable; dismissive actions never do. */
  disabled?: boolean
}

export interface DialogProps {
  open: boolean
  /** Scrim press, Escape, back or swipe. Omitted = attempts refused. */
  onDismiss?: () => void
  /** The FIRST interactive element (a function is read at open); default: first action, else card. */
  initialFocus?: ViewRef | (() => ViewRef | undefined)
  /** Returns keyboard focus to the trigger after the dialog finishes closing. */
  returnFocus?: () => void
  /** An icon slot (the withIcon.icon tokens) or an element, centered above the headline. */
  icon?: DialogIcon
  /** Headline-small; optional in the hub, and labels the dialog for AT. */
  headline?: string
  /** Body content, rendered inside the supporting-text-styled `<Text>`. */
  children?: JSX.Element
  /** A form slot rendered as a plain view, NOT inside the body `<Text>`. */
  form?: JSX.Element
  /** The hub's optional divider above the actions; only when actions exist. */
  divider?: boolean
  onDividerLayout?: (e: { bounds: Bounds }) => void
  /** The primary action (rightmost). */
  confirm?: DialogAction
  /** The cancel action, left of `confirm`. */
  dismiss?: DialogAction
  testID?: string
  class?: string
  style?: any
}

export interface FullScreenDialogProps {
  open: boolean
  /** The close icon, Escape, back or swipe. Omitted = attempts refused (no scrim here). */
  onDismiss?: () => void
  /** Defaults to the header's close button; a function is read at open. */
  initialFocus?: ViewRef | (() => ViewRef | undefined)
  /** Returns keyboard focus to the trigger after the dialog finishes closing. */
  returnFocus?: () => void
  /** Header title-large (optional in the hub); long titles belong in the content. */
  headline?: string
  /** A plain view below the header, NOT inside a styled `<Text>`; sibling spacing is the caller's. */
  children?: JSX.Element
  /**
   * The header's end-side text action (e.g. Save). The hub wants it never
   * disabled and never opening a second dialog; `DialogAction` is reused for
   * API symmetry, so that is the caller's to honour.
   */
  confirm?: DialogAction
  /** The optional divider under the header. */
  divider?: boolean
  /** Reports the actual divider rule's frame. */
  onDividerLayout?: (e: { bounds: Bounds }) => void
  testID?: string
  class?: string
  style?: any
}

/** Props of the mounted dialog surface: the dialog's own plus the unmount report. */
export type DialogOverlayProps = DialogProps & { onExited: () => void }

/** Props of the mounted full-screen surface: the dialog's own plus the unmount report. */
export type FullScreenSurfaceProps = FullScreenDialogProps & { onExited: () => void }
