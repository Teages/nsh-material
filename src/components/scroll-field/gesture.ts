/**
 * Scroll field's pointer layer: the drag that spins the wheel, the fling a fast release carries, the
 * row press it must not duplicate and the pressed ink the press paints at its point in the box. It
 * writes the model's signals and asks the wheel to settle where the drag ended.
 *
 * References:
 * - .agents/skills/material-implementation/source/androidx-material3/ScrollField.kt
 * - .agents/skills/material-implementation/source/androidx-material3/Ripple.kt
 */

import type { GestureResponderEvent } from 'nsh'
import type { ScrollFieldModel } from './model'
import type { ScrollFieldWheel } from './wheel'

import { clampScrollFieldPosition, scrollFieldIndexOf, scrollFieldReleaseTarget } from './geometry'

export const DRAG_SLOP = 4

/** The release's speed is read over this many milliseconds before the finger lifted. */
const VELOCITY_WINDOW_MS = 100

interface DragSample {
  y: number
  /** The event's `timestamp`, in milliseconds (NaN when the platform reported none). */
  t: number
  /** When the event reached the responder, for a platform whose event timestamps stand still. */
  wall: number
}

export function createScrollFieldGesture(model: ScrollFieldModel, wheel: ScrollFieldWheel) {
  const { ripple, displayIndex } = model

  // NOTE: a drag release can also trigger a row press. Suppress it until release settles.
  const drag = {
    y: 0,
    index: 0,
    active: false,
    moved: false,
    /** Where the finger went, over the last moments before it lifted. */
    samples: [] as DragSample[],
  }
  let pressSuppressed = false
  let rippleOpen = false
  /**
   * Where the finger went down, before the platform activates the pan and grants the responder:
   * the grant event carries the position at activation, so the drag keeps the travel it already
   * covered from here.
   */
  let touchDownY: number | undefined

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

  /** Notes where the finger is, keeping only the window a release reads its speed from. */
  const sample = (e: GestureResponderEvent) => {
    const wall = Date.now()
    const t = Number.isFinite(e.timestamp)
      ? e.timestamp
      : Number.NaN
    drag.samples.push({ y: e.locationY, t, wall })
    // Only the moments just before a lift count: a pointer that rested there lifts at rest.
    drag.samples = drag.samples.filter(point =>
      (Number.isNaN(point.t) || Number.isNaN(t) || point.t >= t - VELOCITY_WINDOW_MS)
      && point.wall >= wall - VELOCITY_WINDOW_MS)
  }

  /**
   * The finger's speed in rows per second when it lifted, positive when it moved up (advancing the
   * wheel); 0 when the platform reported no time for the move, or the finger rested before lifting.
   */
  const releaseVelocity = () => {
    const points = drag.samples
    const first = points[0]
    const last = points[points.length - 1]
    if (first === undefined || last === undefined)
      return 0
    const byEvent = last.t - first.t
    const span = byEvent > 0
      ? byEvent
      : last.wall - first.wall
    if (!(span > 0))
      return 0
    return (first.y - last.y) / span * 1000 / model.itemH()
  }

  /** Follows one pointer position into the displayed index. */
  const followPointer = (e: GestureResponderEvent) => {
    if (!Number.isFinite(e.locationY))
      return
    sample(e)
    const delta = drag.y - e.locationY
    if (Math.abs(delta) < DRAG_SLOP && !drag.moved)
      return
    drag.moved = true
    pressSuppressed = true
    const position = positionAfter(e.locationY)
    // A finite list stops at its ends: the wheel tracks the finger only as far as its last option.
    displayIndex.set(model.looping()
      ? position
      : clampScrollFieldPosition(position, model.count()))
  }

  /** `fling`: a release carries its speed; a cancel settles where the finger was last followed. */
  const settleDrag = (fling: boolean) => {
    // NOTE: writing the rounded row first would leave the spring with no distance to travel.
    const followed = displayIndex()
    const position = Number.isFinite(followed)
      ? followed
      : model.index()
    displayIndex.set(position)
    // The row under the finger, plus what a fast release carries past it.
    const target = scrollFieldReleaseTarget(
      position,
      fling
        ? releaseVelocity()
        : 0,
      model.flingItems(),
    )
    void wheel.animateScrollToOption(
      scrollFieldIndexOf(target, model.count(), model.looping()),
    )
  }

  /** The drag ended (released or terminated): settle the wheel, then let the trailing press through. */
  const endDrag = (e: GestureResponderEvent, releasePoint: boolean) => {
    // A synthetic or coalesced drag can carry its final segment only in the release
    // event: apply it before settling so the last move is never dropped. A cancel
    // has no position of its own and settles on the last followed position.
    if (drag.active && releasePoint)
      followPointer(e)
    const moved = drag.moved
    drag.active = false
    drag.moved = false
    if (moved)
      settleDrag(releasePoint)
    rippleEnd()
    if (moved) {
      setTimeout(() => {
        pressSuppressed = false
      }, 0)
    }
  }

  /** Notes where the touch went down, so a pan activation grant keeps the travel before it. */
  const onTouchStart = (e: GestureResponderEvent) => {
    if (!model.enabled() || !Number.isFinite(e.locationY))
      return
    touchDownY = e.locationY
  }

  const onResponderGrant = (e: GestureResponderEvent) => {
    if (!model.enabled())
      return
    wheel.cancelAnimation()
    model.focusField()
    rippleAt(e.locationX, e.locationY)
    drag.y = touchDownY ?? e.locationY
    touchDownY = undefined
    drag.index = displayIndex()
    drag.active = true
    drag.moved = false
    drag.samples = []
    pressSuppressed = false
  }

  const onResponderMove = (e: GestureResponderEvent) => {
    if (!drag.active)
      return
    followPointer(e)
  }

  return {
    onTouchStart,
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
