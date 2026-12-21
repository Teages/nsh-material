/**
 * Scroll field's pointer layer: the drag that spins the wheel, the row press it must not duplicate and
 * the pressed ink the press paints at its point in the box. It writes the model's signals and asks the
 * wheel to settle where the drag ended.
 *
 * References:
 * - .agents/skills/material-implementation/source/androidx-material3/ScrollField.kt
 * - .agents/skills/material-implementation/source/androidx-material3/Ripple.kt
 */

import type { GestureResponderEvent } from 'nsh'
import type { ScrollFieldModel } from './model'
import type { ScrollFieldWheel } from './wheel'

import { normalizeScrollFieldIndex } from './geometry'

export const DRAG_SLOP = 4

export function createScrollFieldGesture(model: ScrollFieldModel, wheel: ScrollFieldWheel) {
  const { ripple, displayIndex } = model

  // NOTE: a drag release can also trigger a row press. Suppress it until release settles.
  const drag = {
    y: 0,
    index: 0,
    active: false,
    moved: false,
  }
  let pressSuppressed = false
  let rippleOpen = false

  const rippleAt = (x: number, y: number) => {
    if (!model.enabled() || rippleOpen)
      return
    rippleOpen = true
    ripple.touchProps.onPressDown({
      position: { x, y },
      pagePosition: { x, y },
      modifiers: {
        control: false,
        alt: false,
        shift: false,
        platform: false,
        altGraph: false,
      },
      clickCount: 1,
    })
  }
  const rippleEnd = () => {
    if (!rippleOpen)
      return
    rippleOpen = false
    ripple.touchProps.onPressUp()
  }

  const positionAfter = (locationY: number) =>
    drag.index + (drag.y - locationY) / model.itemH()

  /** Follows one pointer position into the displayed index. */
  const followPointer = (locationY: number) => {
    if (!Number.isFinite(locationY))
      return
    const delta = drag.y - locationY
    if (Math.abs(delta) < DRAG_SLOP && !drag.moved)
      return
    drag.moved = true
    pressSuppressed = true
    displayIndex.set(positionAfter(locationY))
  }

  const settleDrag = () => {
    // NOTE: writing the rounded row first would leave the spring with no distance to travel.
    const followed = displayIndex()
    const position = Number.isFinite(followed)
      ? followed
      : model.index()
    displayIndex.set(position)
    const snapped = Math.round(position)
    void wheel.animateScrollToOption(normalizeScrollFieldIndex(snapped, model.count()))
  }

  /** The drag ended (released or terminated): settle the wheel, then let the trailing press through. */
  const endDrag = (e: GestureResponderEvent, releasePoint: boolean) => {
    // A synthetic or coalesced drag can carry its final segment only in the release
    // event: apply it before settling so the last move is never dropped. A cancel
    // has no position of its own and settles on the last followed position.
    if (drag.active && releasePoint)
      followPointer(e.locationY)
    const moved = drag.moved
    drag.active = false
    drag.moved = false
    if (moved)
      settleDrag()
    rippleEnd()
    if (moved) {
      setTimeout(() => {
        pressSuppressed = false
      }, 0)
    }
  }

  const onResponderGrant = (e: GestureResponderEvent) => {
    if (!model.enabled())
      return
    wheel.cancelAnimation()
    model.focusField()
    rippleAt(e.locationX, e.locationY)
    drag.y = e.locationY
    drag.index = displayIndex()
    drag.active = true
    drag.moved = false
    pressSuppressed = false
  }

  const onResponderMove = (e: GestureResponderEvent) => {
    if (!drag.active)
      return
    followPointer(e.locationY)
  }

  return {
    onResponderGrant,
    onResponderMove,
    onResponderRelease: (e: GestureResponderEvent) => endDrag(e, true),
    onResponderTerminate: (e: GestureResponderEvent) => endDrag(e, false),
    rippleAt,
    rippleEnd,
    /** A drag release also fires the row press: the row layer drops that trailing press. */
    pressSuppressed: () => pressSuppressed,
  }
}

export type ScrollFieldGesture = ReturnType<typeof createScrollFieldGesture>
