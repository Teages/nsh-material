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

import { createAnimatedValue, effect, PanResponder, signal, View } from 'nsh'
import { springTo } from '../../foundation/motion'
import { useCompTokens } from '../../foundation/token/component-tokens'
import { useMaterialTheme } from '../../foundation/token/material-theme'
import { cornerRadiusFrom, springConfigFrom } from '../../foundation/token/read'
import { LIST_TOKEN_NAME, LIST_TOKENS } from './tokens'

/** androidx SwipeToDismissBoxDefaults.positionalThreshold. */
const DISMISS_POSITIONAL_THRESHOLD = 56
/**
 * When the row's pan claims a touch inside a scroll view: 10pt along the row activates it, 16pt
 * across fails it (engineering values: the spec publishes none).
 */
const PAN_ACTIVATION = { activeOffsetX: 10, failOffsetY: 16 }

export function SwipeToDismiss(props: SwipeToDismissProps) {
  const md = useMaterialTheme()
  /** The row frame's rest shape + the list's side spaces (the background slot inherits them). */
  const tokens = useCompTokens<ListTokenContract>(LIST_TOKEN_NAME, LIST_TOKENS)
  const x = createAnimatedValue(0)
  props.offsetRef?.(() => x.getValue())
  const width = signal(0)
  // One settle at a time: a newer settle supersedes the previous spring's callback.
  let settling: SwipeDismissDirection | 'back' | null = null
  const settle = (to: number, velocity: number) => {
    const target: SwipeDismissDirection | 'back'
      = to === 0
        ? 'back'
        : to > 0
          ? 'startToEnd'
          : 'endToStart'
    settling = target
    // defaultSpatial, not fastSpatial: the settle is a NAVIGATION-grade motion, not a press
    // shape-morph — an approximation of androidx's anchoredDraggable fling spring, whose
    // parameters are not in the pinned snapshot.
    void springTo(x, to, {
      velocity,
      ...springConfigFrom(md, 'defaultSpatial'),
    }).then((finished) => {
      if (settling !== target)
        return
      settling = null
      if (finished && target !== 'back')
        props.onDismiss?.(target)
    })
  }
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
    settling = null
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
  let ended = false
  const finishDrag = (reportedDx: number, velocity: number) => {
    if (ended)
      return
    ended = true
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
    const projected = dx + velocity * 0.2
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
      settle(projectedDirection === 'startToEnd'
        ? span
        : -span, velocity)
    }
    else {
      settle(0, velocity)
    }
  }
  // The responder claims only on a horizontally dominant MOVE — reads props at call time, so a
  // disable or a direction change applies to the very next gesture. panActivation lets the scroll
  // view around wait until the drag is clearly horizontal.
  const responder = PanResponder.create({
    onStartShouldSetPanResponder: () => false,
    onMoveShouldSetPanResponder: (_, g) => {
      if (props.disabled || settling)
        return false
      return Math.abs(g.dx) >= 6 && Math.abs(g.dx) > Math.abs(g.dy)
    },
    onPanResponderGrant: () => {
      ended = false
      dragX = 0
      if (settling)
        reset()
    },
    onPanResponderMove: (_, g) => {
      // A disable mid-drag lands the row home on every later move.
      if (props.disabled) {
        dragX = 0
        x.set(0)
        return
      }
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
      if (!props.disabled)
        settle(0, 0)
    },
  })
  return (
    <View
      testID={props.testID}
      // The panHandlers ride the component ROOT — the view a drag NAMES.
      panActivation={{
        ...PAN_ACTIVATION,
        ...props.panActivation,
      }}
      {...responder.panHandlers}
      // The background shares the row's rest frame (the row's own shape still morphs on press).
      style={{
        width: '100%',
        borderRadius: cornerRadiusFrom(md, tokens.listItem.container.expressive.shape(), 0),
        overflow: 'hidden',
      }}
      onLayout={({ bounds: b }) => width.set(b.size.width)}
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
  )
}
