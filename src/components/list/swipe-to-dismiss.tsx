/**
 * Swipe-to-dismiss around a row: the caller's background slot, the horizontal drag and the
 * fly-off/return settle (androidx SwipeToDismissBox — no md.comp.list set).
 *
 * References:
 * - .agents/skills/material-design/references/components/lists/
 *   {specs,guidelines,accessibility}.md
 * - .agents/skills/material-implementation/source/androidx-material3/
 *   {ListItem,ListItemDefaults,SwipeToDismissBox}.kt
 * - .agents/skills/material-implementation/source/androidx-material3/tokens/ListTokens.kt
 */

import type { ListTokenContract } from './tokens'
import type { SwipeDismissDirection, SwipeToDismissProps } from './types'

import { cleanup, createAnimatedValue, effect, PanResponder, signal, untracked, View } from 'nsh'
import { springTo } from '../../foundation/motion'
import { useCompTokens } from '../../foundation/token/component-tokens'
import { useMaterialTheme } from '../../foundation/token/material-theme'
import { springConfigFrom } from '../../foundation/token/read'
import { listRowPositionContext, listRowScopeContext, swipePressContext } from './context'
import { listItemCornerRadii, listItemPosition } from './shapes'
import { createSwipeSettle } from './swipe-settle'
import { LIST_TOKEN_NAME, LIST_TOKENS } from './tokens'

/** androidx SwipeToDismissBoxDefaults.positionalThreshold. */
const DISMISS_POSITIONAL_THRESHOLD = 56
/**
 * A release this long after the row's last move is at rest, not a fling: nsh's `PanResponder`
 * keeps `vx` at its last sample while the pointer rests before lifting (a 60pt drag, a pause and a
 * release still report the earlier speed), where Android's VelocityTracker — the fling source of
 * androidx's SwipeToDismissBox — reads the last 100ms alone (`VelocityTracker.HORIZON`). Such a
 * release projects its travel alone and launches the settle at velocity 0.
 */
export const SWIPE_VELOCITY_STALE_MS = 100
/**
 * When the row's pan claims a touch inside a scroll view: 10pt along the row activates it, 16pt
 * across fails it (engineering values: the spec publishes none).
 */
const PAN_ACTIVATION = { activeOffsetX: 10, failOffsetY: 16 }
/**
 * A horizontally dominant move this far cancels the row's pending press/long press even before
 * the 10pt pan gate activates: the swipe is already the gesture being made, so a slow drag is not
 * a long press.
 */
const SWIPE_PRESS_CANCEL_SLOP = 4

export function SwipeToDismiss(props: SwipeToDismissProps) {
  const md = useMaterialTheme()
  /** The row frame's rest shape + the list's side spaces (the background slot inherits them). */
  const tokens = useCompTokens<ListTokenContract>(LIST_TOKEN_NAME, LIST_TOKENS)
  // One list slot is shared by the wrapper and the row inside it, so the two render the same
  // positional shape and count once in the list's positional registry.
  const inheritedPosition = listRowPositionContext()
  const rowScope = listRowScopeContext()
  const ownedPosition = inheritedPosition === undefined && rowScope !== undefined
    ? rowScope.register({ defer: true })
    : undefined
  if (ownedPosition !== undefined) {
    // The registration itself is plain (tree order preserved); sync the scope's signals after
    // the component bodies finish, outside the body and the effect's tracking scope.
    effect(() => {
      untracked(ownedPosition.sync)
    })
    cleanup(ownedPosition.dispose)
  }
  const rowPosition = inheritedPosition ?? ownedPosition
  const shapePosition = () => rowPosition === undefined
    ? undefined
    : listItemPosition(rowPosition.index(), rowPosition.count())
  const x = createAnimatedValue(0)
  props.offsetRef?.(() => x.getValue())
  // The row's press/long press is cancelled as soon as the touch is a horizontal swipe, before
  // the pan gate claims it (a slow drag otherwise reaches the long-press delay first).
  const pressingCancelled = signal(false)
  let touchStart: { x: number, y: number } | null = null
  let pressResetTimer: ReturnType<typeof setTimeout> | undefined
  const clearPressReset = () => {
    if (pressResetTimer !== undefined) {
      clearTimeout(pressResetTimer)
      pressResetTimer = undefined
    }
  }
  cleanup(clearPressReset)
  const endTouch = () => {
    touchStart = null
    clearPressReset()
    // The press events of this gesture follow its touch end in the same turn; reset after them.
    pressResetTimer = setTimeout(() => {
      pressResetTimer = undefined
      pressingCancelled.set(false)
    }, 0)
  }
  const width = signal(0)
  // One settle at a time, and only the spring that lands reports the dismissal (./swipe-settle).
  // defaultSpatial, not fastSpatial: the settle is a NAVIGATION-grade motion, not a press
  // shape-morph — an approximation of androidx's anchoredDraggable fling spring, whose
  // parameters are not in the pinned snapshot.
  const settle = createSwipeSettle(props, (to, velocity) =>
    springTo(x, to, {
      velocity,
      ...springConfigFrom(md, 'defaultSpatial'),
    }))
  /** The dismiss travel: the caller's (a number, or of the row's laid-out width), else androidx's 56dp. */
  const threshold = () => {
    const spec = props.threshold
    if (spec === undefined)
      return DISMISS_POSITIONAL_THRESHOLD
    return typeof spec === 'function'
      ? spec(width())
      : spec
  }
  /** Lands the row at rest at once, retiring any pending settle. */
  const reset = () => {
    settle.reset()
    x.set(0)
  }
  // Disabling mid-gesture: a granted drag keeps receiving moves, so every later move restores.
  effect(() => {
    if (!props.disabled)
      return
    reset()
  })
  // The last move's dx: a release on web can report dx 0, which left the row half-open.
  let dragX = 0
  // When the row last moved (the grant, then every move that moved it): the release velocity is
  // the one of THAT moment, so a pointer that rested before lifting releases at rest.
  let lastMoveAt = 0
  let ended = false
  const finishDrag = (reportedDx: number, velocity: number) => {
    if (ended)
      return
    ended = true
    const rested = lastMoveAt > 0 && Date.now() - lastMoveAt >= SWIPE_VELOCITY_STALE_MS
    lastMoveAt = 0
    // The stale `vx` is no fling: the projection and the settle spring read a velocity of 0.
    const release = rested
      ? 0
      : velocity
    if (props.disabled) {
      reset()
      dragX = 0
      return
    }
    const dx = reportedDx !== 0
      ? reportedDx
      : dragX
    dragX = 0
    // vx is points/s; the projection and the spring velocity share the unit.
    const projected = dx + release * 0.2
    const projectedDirection: SwipeDismissDirection | null
      = projected > 0
        ? 'startToEnd'
        : projected < 0
          ? 'endToStart'
          : null
    const direction = props.direction ?? 'either'
    const allowed
      = projectedDirection != null
        && (direction === 'either' || direction === projectedDirection)
    if (allowed && Math.abs(projected) >= threshold()) {
      const span
        = width() > 0
          ? width() + DISMISS_POSITIONAL_THRESHOLD
          : 1200
      settle.settle(projectedDirection === 'startToEnd'
        ? span
        : -span, release)
    }
    else {
      settle.settle(0, release)
    }
  }
  // The responder claims only on a horizontally dominant MOVE — reads props at call time, so a
  // disable or a direction change applies to the very next gesture. panActivation lets the scroll
  // view around wait until the drag is clearly horizontal.
  const responder = PanResponder.create({
    onStartShouldSetPanResponder: () => false,
    onMoveShouldSetPanResponder: (_, g) => {
      if (props.disabled || settle.isSettling())
        return false
      return Math.abs(g.dx) >= 6 && Math.abs(g.dx) > Math.abs(g.dy)
    },
    onPanResponderGrant: () => {
      ended = false
      dragX = 0
      lastMoveAt = Date.now()
      if (!props.disabled)
        pressingCancelled.set(true)
      if (settle.isSettling())
        reset()
    },
    onPanResponderMove: (_, g) => {
      // A disable mid-drag lands the row home on every later move.
      if (props.disabled) {
        dragX = 0
        x.set(0)
        return
      }
      // A move that moved the row renews its release velocity; one that left it where it was does not.
      if (g.dx !== dragX)
        lastMoveAt = Date.now()
      dragX = g.dx
      x.set(g.dx)
    },
    onPanResponderRelease: (_, g) => {
      finishDrag(g.dx, g.vx)
    },
    onPanResponderEnd: (_, g) => {
      finishDrag(g.dx, g.vx)
    },
    // The system took the touch (a scroll claimed it): spring home. A release that already
    // settled must not be pulled back by a later end.
    onPanResponderTerminate: () => {
      if (ended)
        return
      ended = true
      dragX = 0
      lastMoveAt = 0
      if (!props.disabled)
        settle.settle(0, 0)
    },
  })
  return (
    <swipePressContext.Provider value={{
      pressingCancelled: () => pressingCancelled(),
    }}
    >
      <listRowPositionContext.Provider value={rowPosition}>
        <View
          testID={props.testID}
          // The panHandlers ride the component ROOT — the view a drag NAMES.
          panActivation={{
            ...PAN_ACTIVATION,
            ...props.panActivation,
          }}
          {...responder.panHandlers}
          onTouchStartCapture={(e) => {
            if (touchStart !== null)
              return
            clearPressReset()
            touchStart = { x: e.pageX, y: e.pageY }
            pressingCancelled.set(false)
          }}
          onTouchMoveCapture={(e) => {
            if (props.disabled || touchStart === null)
              return
            const dx = e.pageX - touchStart.x
            const dy = e.pageY - touchStart.y
            if (!pressingCancelled() && Math.abs(dx) >= SWIPE_PRESS_CANCEL_SLOP && Math.abs(dx) > Math.abs(dy))
              pressingCancelled.set(true)
          }}
          onTouchEndCapture={(e) => {
            if (e.touches.length === 0)
              endTouch()
          }}
          onTouchCancelCapture={(e) => {
            if (e.touches.length === 0)
              endTouch()
          }}
          // The background shares the row's rest frame (the row's own shape still morphs on press).
          style={{
            width: '100%',
            ...listItemCornerRadii({
              position: shapePosition(),
            }, tokens, md),
            overflow: 'hidden',
          }}
          onLayout={({ bounds: b }) => {
            ownedPosition?.reportLayout(b.origin.y)
            width.set(b.size.width)
          }}
        >
          <If when={props.background != null}>
            <View
              style={{
                pointerEvents: 'none',
                position: 'absolute',
                top: 0,
                left: 0,
                right: 0,
                bottom: 0,
                flexDirection: 'row',
                alignItems: 'center',
                // The reveal side follows the dismissal: swiping toward the end (positive x)
                // exposes the leading side, and vice versa.
                justifyContent:
                (props.direction ?? 'either') === 'startToEnd'
                  ? 'flex-start'
                  : 'flex-end',
                paddingLeft: tokens.listItem.leadingSpace(),
                paddingRight: tokens.listItem.trailingSpace(),
              }}
            >
              {props.background}
            </View>
          </If>
          <View style={{
            transform: [
              { translateX: x },
            ],
          }}
          >
            {props.children}
          </View>
        </View>
      </listRowPositionContext.Provider>
    </swipePressContext.Provider>
  )
}
