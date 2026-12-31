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

import { computed, Keyboard, linkedSignal, untracked, windowSize } from 'nsh'
import { createMountLatch } from '../../foundation/motion'
import { sheetModalHasTwoAnchors, sheetPartialCap } from './geometry'

export function createBottomSheetModel(props: BottomSheetProps) {
  /** The modal is the default variant; the inline dock is the explicit `"standard"`. */
  const modal = () => (props.variant ?? 'modal') === 'modal'
  const mount = createMountLatch(() => modal() && props.open)
  const mounted = mount.mounted
  /**
   * A fresh opening is a mount rising from the unmounted state; a re-open during the exit keeps
   * the same session so the slide reverses from where it sits. Each fresh opening increments the
   * session token through the derived state, and the anchor and measured height re-seed from it.
   */
  const openingState = computed<{ mounted: boolean, session: number }>((prev) => {
    const open = mounted()
    if (prev !== undefined && prev.mounted === open)
      return prev
    return {
      mounted: open,
      session: open
        ? (prev?.session ?? 0) + 1
        : (prev?.session ?? 0),
    }
  })
  const openSession = computed(() => openingState().session)
  /** The anchor a FRESH open starts at: the full height when the half anchor is skipped, else the house half. */
  const initialAnchor = (): SheetAnchor => (props.skipPartiallyExpanded === true
    ? 'expanded'
    : 'partial')
  /** The anchor state lives HERE so every dismissal REQUEST can read it; the surface re-seeds it per open. */
  const anchor = linkedSignal<SheetAnchor>(() => {
    openSession()
    return untracked(initialAnchor)
  })
  const naturalHeight = linkedSignal<number>(() => {
    openSession()
    return 0
  })
  const partialCap = () => sheetPartialCap(windowSize().height)
  // The rule the surface applies too: a sheet with the half anchor skipped has ONE anchor, however tall.
  const twoAnchors = () => sheetModalHasTwoAnchors({
    naturalHeight: naturalHeight(),
    partialCap: partialCap(),
    skipPartiallyExpanded: props.skipPartiallyExpanded,
  })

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

  return {
    props,
    mounted,
    markExited: mount.markExited,
    anchor,
    initialAnchor,
    naturalHeight,
    requestDismiss,
    modal,
  }
}

export type BottomSheetModel = ReturnType<typeof createBottomSheetModel>
