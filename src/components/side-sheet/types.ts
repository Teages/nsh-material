/**
 * The Side sheet family's public types: the icon slot, the bottom-action record, the two variants
 * and the props of both docks.
 *
 * References:
 * - .agents/skills/material-design/references/components/side-sheets/
 *   {specs,guidelines,accessibility,overview}.md
 * - .agents/skills/material-implementation/source/androidx-material3/Scrim.kt
 */

import type { Bounds, JSX } from 'nsh'
import type { IconSlot } from '../../foundation/icon-slot'

/** An icon slot: an element rendered as it is, or a constructor the sheet mounts with its reactive size and colour. */
export type SideSheetIcon = IconSlot

/** A bottom action button, rendered as a text button. */
export interface SideSheetAction {
  label: string
  onPress: () => void
  disabled?: boolean
}

export type SideSheetVariant = 'standard' | 'modal'

export interface SideSheetProps {
  open?: boolean
  /** "standard" (inline dock) or "modal" (scrim overlay + slide-in). */
  variant: SideSheetVariant
  /** Scrim tap, the close icon or a native close attempt. Absent = non-dismissible. */
  onDismiss?: () => void
  /** title-large, on-surface-variant. */
  headline?: string
  leadingIcon?: SideSheetIcon
  /** With a handler the leading icon becomes a labelled button that does NOT dismiss. */
  onLeadingPress?: () => void
  /** Default "Back"; only meaningful with `onLeadingPress`. */
  leadingIconLabel?: string
  /** Left-aligned text buttons, rendered and focused in ARRAY order (dismissive first). */
  actions?: SideSheetAction[]
  /** The optional divider above the action row (outline). */
  divider?: boolean
  /** Points; default 256, capped at 400. */
  width?: number
  children?: JSX.Element
  /** The scrim gets `<testID>-scrim`, close `<testID>-close`, actions `-action-<n>`. */
  testID?: string
  /** The header content row's frame, so the icon-insert/remove padding shift is observable. */
  onHeaderLayout?: (e: { bounds: Bounds }) => void
  class?: string
  style?: any
}

/** Props of the mounted modal overlay: the sheet's own plus the unmount report. */
export type SideSheetOverlayProps = SideSheetProps & { onExited: () => void }
