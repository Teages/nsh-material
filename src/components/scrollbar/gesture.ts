/**
 * The interactive scrollbar's pointer state machine: the hover over the track and over the
 * thumb, the press a thumb takes, the drag it follows and the jump a track press asks for. It
 * keeps signals the render reads (the thumb's colour row, whether the bar is held visible) and
 * reports through the caller; the bookkeeping is pure over ./pointer's math. The event adapters
 * at the bottom only turn nsh events into numbers.
 *
 * References:
 * - .agents/skills/material-implementation/source/androidx-material3/InteractiveScrollbar.kt
 *   (`onPointerEvent`, `handleDownEvent`, `processThumbDragMove`, `jumpToTrackPosition`,
 *   `releasePointerAndInteractions`, `updateThumbHover`)
 */

import type { GestureResponderEvent, MouseEvent, TouchProps } from 'nsh'
import type { ScrollbarThumbGeometry } from './geometry'
import type { ScrollbarPoint } from './pointer'
import type { ScrollbarThumbInteraction } from './types'

import { signal } from 'nsh'
import {
  scrollbarIsOnThumb,
  scrollbarOffsetForFraction,
  scrollbarThumbDragFraction,
  scrollbarThumbGrabOffset,
  scrollbarTrackJumpFraction,
  scrollbarTrackLocalDistance,
  scrollbarTrackLocalPosition,
  scrollbarTrackLocalToViewport,
  scrollbarTrackPosition,
} from './pointer'

export interface ScrollbarGestureOptions {
  /** The thumb geometry in the viewport frame, or `null` while the content fits. */
  geometry: () => ScrollbarThumbGeometry | null
  /** The content's extent along the scroll axis, in points. */
  contentSize: () => number
  /** The viewport's extent along the scroll axis, in points. */
  viewportSize: () => number
  /**
   * Whether the bar takes a press at all: a hidden or disabled bar declines, so the touch
   * goes on to the content (androidx ignores a touch on a bar faded to alpha 0).
   */
  pressable: () => boolean
  /** Scrolls the content to `offset` points along the axis. */
  onScrollTo?: (offset: number) => void
  /** Reports each change of the thumb's interaction. */
  onThumbInteractionChange?: (interaction: ScrollbarThumbInteraction) => void
}

export function createScrollbarGesture(opts: ScrollbarGestureOptions) {
  /** The pointer is over the track's box. */
  const hovering = signal(false)
  /** The pointer's last on-track position while it is over the track. */
  const hoverOnTrack = signal<number | null>(null)
  /** A pointer is captured — a thumb press or a track press — until it lifts or is cancelled. */
  const captured = signal(false)
  /** The captured pointer went down on the thumb. */
  const pressed = signal(false)
  /** The captured pointer drags the thumb. */
  const dragged = signal(false)
  // The grab bookkeeping serves one gesture at a time, so it is plain closure state.
  /** How far the pointer sits from the thumb's start edge, held while dragging. */
  let grabOffset = 0
  /** Where a track press landed: the move that finds the thumb under it starts the drag. */
  let trackPressOnTrack: number | null = null

  /** Whether the pointer rests on the thumb (re-checked as the thumb scrolls: `refreshHover`). */
  const onThumb = () => {
    const at = hoverOnTrack()
    const geometry = opts.geometry()
    return hovering() && !captured() && at !== null && geometry !== null
      && scrollbarIsOnThumb(geometry, at)
  }

  /** The thumb's interaction: a drag over a press over a hover over idle. */
  const interaction = (): ScrollbarThumbInteraction =>
    dragged()
      ? 'drag'
      : pressed()
        ? 'press'
        : onThumb()
          ? 'hover'
          : 'idle'

  /**
   * The bar is held visible while the pointer hovers it or a press holds it. A pointer over a
   * bar that went away (the content came to fit) holds nothing.
   */
  const held = () => captured() || (hovering() && opts.geometry() !== null)

  let reported: ScrollbarThumbInteraction = 'idle'
  const report = () => {
    const next = interaction()
    if (next !== reported) {
      reported = next
      opts.onThumbInteractionChange?.(next)
    }
  }

  const scrollTo = (geometry: ScrollbarThumbGeometry, fraction: number) =>
    opts.onScrollTo?.(scrollbarOffsetForFraction(fraction, opts.contentSize(), opts.viewportSize()))

  /** The pointer moved to `point` in the viewport frame (`null`: it is gone). */
  const hoverMove = (point: ScrollbarPoint | null) => {
    const geometry = opts.geometry()
    const at = geometry === null || point === null
      ? null
      : scrollbarTrackPosition(geometry, point)
    const next = at !== null
    if (next !== hovering())
      hovering.set(next)
    if (at !== hoverOnTrack())
      hoverOnTrack.set(at)
    report()
  }

  /** The same for a pointer over the track's own box (the hit surface's coordinates). */
  const hoverMoveOnTrack = (x: number, y: number) => {
    const geometry = opts.geometry()
    hoverMove(geometry === null
      ? null
      : scrollbarTrackLocalToViewport(geometry, x, y))
  }

  /** The pointer left the view that reported it. */
  const hoverLeave = () => {
    if (hovering())
      hovering.set(false)
    if (hoverOnTrack() !== null)
      hoverOnTrack.set(null)
    report()
  }

  /**
   * Re-reports the thumb under a stationary pointer once the geometry changed (the content
   * scrolled under it, or came to fit the viewport). It writes no state, so a host may call it
   * from an effect that tracks the geometry.
   */
  const refreshHover = () => {
    if (hovering())
      report()
  }

  /** The geometry a press at `onTrack` (null: off the track) acts on, or null when the bar declines it. */
  const pressGeometry = (onTrack: number | null): ScrollbarThumbGeometry | null => {
    const geometry = onTrack === null
      ? null
      : opts.geometry()
    return geometry !== null && opts.pressable()
      ? geometry
      : null
  }

  /** Whether a press landing at `onTrack` is the bar's to take. */
  const canPress = (onTrack: number | null) => pressGeometry(onTrack) !== null

  /** A pointer went down on the track: on the thumb it grabs it, elsewhere it jumps there. */
  const down = (onTrack: number | null): boolean => {
    const geometry = onTrack === null
      ? null
      : pressGeometry(onTrack)
    if (onTrack === null || geometry === null)
      return false
    captured.set(true)
    if (scrollbarIsOnThumb(geometry, onTrack)) {
      pressed.set(true)
      grabOffset = scrollbarThumbGrabOffset(geometry, onTrack)
      trackPressOnTrack = null
    }
    else {
      trackPressOnTrack = onTrack
      scrollTo(geometry, scrollbarTrackJumpFraction(geometry, onTrack))
    }
    report()
    return true
  }

  /**
   * The captured pointer moved to `onTrack`. A press that began on the track becomes a drag
   * only once its jump put the thumb under the pressed point; a thumb press drags at once.
   */
  const move = (onTrack: number) => {
    if (!captured())
      return
    const geometry = opts.geometry()
    if (geometry === null)
      return
    // A thumb press drags from its first move; a track press only from the point its thumb reached.
    const pressAt = pressed()
      ? null
      : trackPressOnTrack
    if (!pressed() && !dragged() && (pressAt === null || !scrollbarIsOnThumb(geometry, pressAt)))
      return
    if (!dragged()) {
      // A track press grabs the thumb where its jump really landed (it may have clamped at an end).
      if (pressAt !== null)
        grabOffset = scrollbarThumbGrabOffset(geometry, pressAt)
      dragged.set(true)
    }
    scrollTo(geometry, scrollbarThumbDragFraction(geometry, onTrack, grabOffset))
    report()
  }

  const release = (isCancelled: boolean) => {
    const wasCaptured = captured()
    pressed.set(false)
    dragged.set(false)
    captured.set(false)
    grabOffset = 0
    trackPressOnTrack = null
    // A cancelled pointer (the system took the touch) drops the track hover too.
    if (isCancelled) {
      hovering.set(false)
      hoverOnTrack.set(null)
    }
    if (wasCaptured)
      report()
  }

  /** The captured pointer lifted. */
  const up = () => release(false)
  /** The system took the captured pointer (a scroll around the bar, a cancelled touch). */
  const cancel = () => release(true)

  /**
   * The track's responder props (the track is the hit surface, so `locationX`/`locationY`
   * are its own coordinates). The grant returns `true` and the termination is refused, so a
   * native scroll or pan AROUND the bar cannot take the touch mid-drag.
   */
  const responderProps: TouchProps = {
    onStartShouldSetResponder: (e: GestureResponderEvent) => {
      const geometry = opts.geometry()
      return geometry !== null
        && canPress(scrollbarTrackLocalPosition(geometry, e.locationX, e.locationY))
    },
    onResponderGrant: (e: GestureResponderEvent) => {
      const geometry = opts.geometry()
      return geometry !== null
        && down(scrollbarTrackLocalPosition(geometry, e.locationX, e.locationY))
    },
    onResponderMove: (e: GestureResponderEvent) => {
      const geometry = opts.geometry()
      if (geometry !== null)
        move(scrollbarTrackLocalDistance(geometry, e.locationX, e.locationY))
    },
    onResponderRelease: up,
    onResponderTerminate: cancel,
    onResponderTerminationRequest: () => false,
  }

  /** The mouse handlers of the track itself: `position` is in its own coordinates. */
  const trackHoverProps = {
    onMouseEnter: (e: MouseEvent) => hoverMoveOnTrack(e.position.x, e.position.y),
    onMouseMove: (e: MouseEvent) => hoverMoveOnTrack(e.position.x, e.position.y),
    onMouseLeave: hoverLeave,
  }

  /** The mouse handlers of a view that coincides with the viewport (the scroll area's frame). */
  const viewportHoverProps = {
    onMouseEnter: (e: MouseEvent) => hoverMove(e.position),
    onMouseMove: (e: MouseEvent) => hoverMove(e.position),
    onMouseLeave: hoverLeave,
  }

  /** Whether the bar takes presses at all right now (a hidden or disabled bar is no hit target). */
  const takesPresses = () => opts.pressable() && opts.geometry() !== null

  return {
    hovering,
    captured,
    pressed,
    dragged,
    interaction,
    held,
    takesPresses,
    hoverMove,
    hoverLeave,
    refreshHover,
    canPress,
    down,
    move,
    up,
    cancel,
    responderProps,
    trackHoverProps,
    viewportHoverProps,
  }
}

export type ScrollbarGesture = ReturnType<typeof createScrollbarGesture>
