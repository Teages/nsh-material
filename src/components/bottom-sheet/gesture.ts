/**
 * The bottom sheet's pointer layer: the modal card's pan (with the pinned release rule) and the
 * standard dock's touch/pan. Both write their model's drag signals and report anchor changes.
 *
 * References:
 * - .agents/skills/material-design/references/components/bottom-sheets/{specs,guidelines}.md
 * - .agents/skills/material-implementation/source/androidx-material3/
 *   {ModalBottomSheet,BottomSheet,SheetDefaults}.kt
 * - androidx compose foundation `AnchoredDraggable.kt` at the pinned commit (not vendored):
 *   `computeTarget` ~1485-1525, `closestAnchor` ~1633-1650
 */

import type { GestureResponderEvent, PanEvent } from 'nsh'
import type { DockModel } from './dock-model'
import type { SheetSurfaceModel } from './surface-model'
import type { SheetAnchor } from './types'

import { bottomSheetDragTarget } from './geometry'

export function createSheetSurfaceGesture(model: SheetSurfaceModel) {
  /** A pan START takes the sheet over from whatever the rest spring was doing (`y.stop()` freezes it). */
  const panStart = () => {
    model.dragging.set(true)
    model.dragY.set(0)
    void model.y.stop().then(({ value }) => model.restMirror.set(value))
  }

  /**
   * Switches the resting anchor after a DRAG: the rest SNAPS onto the new anchor's base and the
   * live drag absorbs the distance to the released visual offset, then springs to 0. The snap is
   * required — a pan start freezes the rest with `y.stop()`, so springing the rest to `newBase`
   * would paint a `f − newBase` jump.
   */
  const setAnchor = (next: SheetAnchor, released: number, velocityY?: number) => {
    const visual = model.restMirror() + released
    const newBase = model.baseFor(next)
    if (next !== model.anchor())
      model.anchor.set(next)
    model.y.set(newBase)
    model.restMirror.set(newBase)
    model.dragY.set(visual - newBase)
    void model.settleOffset(velocityY)
  }

  const panEnd = (e: PanEvent) => {
    const released = e.value?.y ?? 0
    if (e.cancelled) {
      model.dragging.set(false)
      void model.settleOffset(e.velocity.y)
      return
    }
    const target = bottomSheetDragTarget({
      anchors: model.anchors(),
      current: model.anchor(),
      offset: model.restMirror() + released,
      velocityY: e.velocity.y,
    })
    if (target === 'dismiss') {
      // Fold the released drag into `y` before clearing `dragY` so the exit (or a
      // refused-dismiss settle back to rest) starts from where the pointer let go,
      // never snapping back to the resting anchor for a frame.
      const visual = Math.max(0, model.restMirror() + released)
      model.y.set(visual)
      model.restMirror.set(visual)
      model.dragY.set(0)
      model.requestDismiss()
      model.dragging.set(false)
      return
    }
    model.dragging.set(false)
    if (target !== 'settle')
      setAnchor(target, released, e.velocity.y)
    else
      setAnchor(model.anchor(), released, e.velocity.y) // settle onto the current anchor
  }

  return { panStart, panEnd }
}

/** The dock's own drag: a lift signal for the live frame and the same pinned release rule. */
export function createDockGesture(model: DockModel) {
  let touchStartY = 0
  const trackTouch = (pageY: number, moving: boolean) => {
    if (!model.twoAnchors() || !Number.isFinite(pageY))
      return
    if (!moving) {
      touchStartY = pageY
      return
    }
    model.lift.set(touchStartY - pageY)
  }

  const panStart = () => model.dragY.set(0)
  const panEnd = (e: PanEvent) => {
    const y = e.value?.y
    model.dragY.set(0)
    model.lift.set(0)
    if (e.cancelled || !model.twoAnchors())
      return
    const target = bottomSheetDragTarget({
      anchors: model.dragAnchors(),
      current: model.isExpanded()
        ? 'expanded'
        : 'partial',
      offset: model.currentOffset() + (y ?? 0),
      velocityY: e.velocity.y,
    })
    if (target === 'expanded')
      model.askExpanded(true)
    else if (target === 'partial')
      model.askExpanded(false)
  }

  const touchStart = (e: GestureResponderEvent) => trackTouch(e.pageY, false)
  const touchMove = (e: GestureResponderEvent) => trackTouch(e.pageY, true)
  const touchEnd = () => model.lift.set(0)

  return {
    panStart,
    panEnd,
    touchStart,
    touchMove,
    touchEnd,
  }
}
