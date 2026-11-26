/**
 * The Side sheet's read model: the open/modal reads, the capped width, the testID sub-addresses and
 * the family's one dismissal path — plus, for the mounted overlay, the main animation handles and
 * the close node. Every member is a closure over the SAME props object — the component body runs
 * once, so a style expression is where a read becomes a dependency. Placement math stays out: each
 * render layer calls `./layout` and `./data` with these reads.
 *
 * References:
 * - .agents/skills/material-design/references/components/side-sheets/
 *   {specs,guidelines,accessibility}.md
 * - .agents/skills/material-implementation/source/androidx-material3/Scrim.kt
 */

import type { ViewRef } from 'nsh'
import type { ComponentTokenTree } from '../../foundation/token/component-tokens'
import type { BaseTheme } from '../../foundation/token/material-theme'
import type { SideSheetTokenContract } from './tokens'
import type { SideSheetOverlayProps, SideSheetProps } from './types'

import { Keyboard, signal } from 'nsh'
import { sideSheetWidth } from './geometry'
import { createSideSheetPanelMotion, createSideSheetScrimMotion } from './motion'

export function createSideSheetModel(
  props: SideSheetProps,
  tokens: ComponentTokenTree<SideSheetTokenContract>,
  md: BaseTheme,
) {
  const open = () => props.open ?? true
  const modal = () => props.variant === 'modal'
  /**
   * docked.container.width; the token width is the default the caller's `width` prop overrides
   * (both capped at MAX_WIDTH).
   */
  const width = () => sideSheetWidth(props.width, tokens.docked.container.width())
  /** The family's testID sub-addresses (`-scrim`, `-close`, `-action-<n>`); absent without a caller testID. */
  const id = (suffix: string) => props.testID
    ? `${props.testID}-${suffix}`
    : undefined
  /** The one dismissal path: drop the keyboard, then report. An absent `onDismiss` refuses. */
  const dismiss = () => {
    Keyboard.dismiss()
    props.onDismiss?.()
  }
  // One gate for the native layer and the scrim; `onDismiss` absent = non-dismissible.
  const requestDismiss = () => {
    if (!open())
      return
    dismiss()
  }
  return {
    props,
    tokens,
    md,
    open,
    modal,
    width,
    id,
    dismiss,
    requestDismiss,
  }
}

export type SideSheetModel = ReturnType<typeof createSideSheetModel>

/** The stops the focus trap wraps between: the header's controls and the action row, written by their refs. */
export interface SideSheetFocusNodes {
  leading?: ViewRef
  close?: ViewRef
  /** Indexed by action, so a disabled row keeps its slot. */
  actions: Array<ViewRef | undefined>
}

/**
 * The mounted overlay's model: the surface reads plus the panel's entrance handle (built from the
 * width the overlay mounted with), the scrim's fade, the close node the open pass focuses and the
 * unmount report.
 */
export function createSideSheetOverlayModel(
  props: SideSheetOverlayProps,
  input: {
    tokens: ComponentTokenTree<SideSheetTokenContract>
    md: BaseTheme
  },
) {
  const base = createSideSheetModel(props, input.tokens, input.md)
  return {
    ...base,
    panel: createSideSheetPanelMotion(input.md, base.width()),
    scrim: createSideSheetScrimMotion(input.md),
    closeNode: signal<ViewRef | undefined>(undefined),
    onExited: () => props.onExited(),
  }
}

export type SideSheetOverlayModel = ReturnType<typeof createSideSheetOverlayModel>
