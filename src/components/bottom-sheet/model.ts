/**
 * The bottom sheet owner's read model: the mount and anchor signals, the per-open seed's state and
 * the ONE dismissal path both variants' requests go through. The anchor lives here, not in the
 * surface, so every dismissal request can read it.
 *
 * References:
 * - .agents/skills/material-design/references/components/bottom-sheets/
 *   {specs,guidelines,accessibility,overview}.md
 * - .agents/skills/material-implementation/source/androidx-material3/
 *   {ModalBottomSheet,BottomSheet,SheetDefaults}.kt
 */

import type { BottomSheetProps, SheetAnchor } from './types'

import { Keyboard, signal, windowSize } from 'nsh'
import { sheetModalHasTwoAnchors, sheetPartialCap } from './geometry'

export function createBottomSheetModel(props: BottomSheetProps) {
  const mounted = signal(false)
  /** The anchor state lives HERE so every dismissal REQUEST can read it; the surface re-seeds it per open. */
  const anchor = signal<SheetAnchor>('partial')
  const naturalHeight = signal(0)
  const partialCap = () => sheetPartialCap(windowSize().height)
  // The rule the surface applies too: a sheet with the half anchor skipped has ONE anchor, however tall.
  const twoAnchors = () => sheetModalHasTwoAnchors({
    naturalHeight: naturalHeight(),
    partialCap: partialCap(),
    skipPartiallyExpanded: props.skipPartiallyExpanded,
  })
  /** The anchor a FRESH open starts at: the full height when the half anchor is skipped, else the house half. */
  const initialAnchor = (): SheetAnchor => (props.skipPartiallyExpanded === true
    ? 'expanded'
    : 'partial')

  // One dismissal path for every attempt: the native layer's Escape, Android back and iOS
  // sheet swipe, and the family's own scrim press / drag / handle. `onDismiss` is the gate.
  const dismiss = () => {
    Keyboard.dismiss()
    props.onDismiss?.()
  }

  /** A dismissal REQUEST — androidx's `settleToDismiss`: an EXPANDED two-anchor sheet only collapses. */
  const requestDismiss = () => {
    if (anchor() === 'expanded' && twoAnchors()) {
      anchor.set('partial')
      return
    }
    dismiss()
  }

  /** The modal is the default variant; the inline dock is the explicit `"standard"`. */
  const modal = () => (props.variant ?? 'modal') === 'modal'

  return {
    props,
    mounted,
    anchor,
    initialAnchor,
    naturalHeight,
    requestDismiss,
    modal,
  }
}

export type BottomSheetModel = ReturnType<typeof createBottomSheetModel>
