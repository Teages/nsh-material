/**
 * The modal surface's read model: the scrim fade, the rest offset and the live drag, the measured
 * height, the entrance stretch and the first layout's entrance. Placement stays out — `./layout`
 * owns the boxes and `./gesture` the pan, both over these reads.
 *
 * References:
 * - .agents/skills/material-design/references/components/bottom-sheets/
 *   {specs,guidelines,accessibility,overview}.md
 * - .agents/skills/material-implementation/source/androidx-material3/
 *   {ModalBottomSheet,SheetDefaults}.kt
 */

import type { BaseTheme } from '../../foundation/token/material-theme'
import type { SheetAnchor, SheetSurfaceProps } from './types'

import {
  createAnimatedValue,
  effect,
  reduceMotion,
  signal,
  windowSize,
} from 'nsh'
import {
  counterStretched,
  createSpringFade,
  exitOverlayFrom,
  springPresetFrom,
  springTo,
  timingTo,
} from '../../foundation/motion'
import {
  sheetAnchorOffset,
  sheetModalAnchors,
  sheetModalHasTwoAnchors,
  sheetPartialCap,
} from './geometry'
import { SHEET_MIN_PARK } from './layout'

export function createSheetSurfaceModel(props: SheetSurfaceProps, md: BaseTheme) {
  // The scrim: one opacity spring on the default-effects token (NOT the enter/exit screen
  // pairings, which snap an opacity).
  const scrim = createSpringFade('defaultEffects', md)

  const y = createAnimatedValue(SHEET_MIN_PARK)

  // Exit bookkeeping: `seq` invalidates stale exits — only the LATEST exit may report the unmount.
  const seq = { n: 0 }

  // The sheet's laid-out height: the drag threshold's denominator, the entrance/exit park and
  // the entrance stretch's mapping.
  const sheetHeight = signal(0)
  const hasHandle = () => props.dragHandle !== false

  // The anchors: `partial` is the 50% cap the sheet opens at, `expanded` its natural content
  // height under the house 80% cap — one anchor alone when `skipPartiallyExpanded` drops the
  // half (the owner's `requestDismiss` reads the same rule). The STATE lives with the owner so
  // `requestDismiss` can read it.
  const anchor = props.anchor
  const naturalHeight = props.naturalHeight
  // (The per-open seed lives in the owner's open session: an effect here ran after the first
  // layout and clobbered the measurement.)
  const partialCap = () => sheetPartialCap(windowSize().height)
  const twoAnchors = () => sheetModalHasTwoAnchors({
    naturalHeight: naturalHeight(),
    partialCap: partialCap(),
    skipPartiallyExpanded: props.skipPartiallyExpanded,
  })
  const anchors = () => sheetModalAnchors({
    naturalHeight: naturalHeight(),
    partialCap: partialCap(),
    twoAnchors: twoAnchors(),
  })
  const baseFor = (target: SheetAnchor) => sheetAnchorOffset(target, anchors())
  const dragY = createAnimatedValue(0)
  /**
   * The rest offset's last/known value: `AnimatedValue` has no synchronous getter, so every write
   * to `y` mirrors its target here and a pan start refreshes it. A plain mirror, not a signal: no
   * render reads it (an effect syncing its own animation target cannot write a signal).
   */
  let restValue = 0
  const restMirror = Object.assign(() => restValue, {
    set: (value: number) => {
      restValue = value
    },
  })
  const dragging = signal(false)
  /** The visual translate = the anchor's rest offset + the live drag, clamped into `[expanded, hidden]`. */
  const appliedOffset = () => {
    // A LOWER clamp at 0 and an effectively unbounded upper side: the node's ranges are static.
    return y.add(dragY).interpolate({
      inputRange: [0, 1e6],
      outputRange: [0, 1e6],
    })
  }

  const requestDismiss = () => props.onRequestDismiss()

  const entered = signal(false)

  const setRest = (target: number, velocityY?: number) => {
    restMirror.set(target)
    void springTo(y, target, {
      ...springPresetFrom(md, 'defaultSpatial'),
      ...(velocityY === undefined
        ? {}
        : { velocity: velocityY }),
    })
  }
  const settleOffset = (velocityY?: number) => springTo(dragY, 0, {
    ...springPresetFrom(md, 'defaultSpatial'),
    ...(velocityY === undefined
      ? {}
      : { velocity: velocityY }),
  })

  /** The card's first layout: records its height and enters from the measured park. */
  const enterFromLayout = (measured: number) => {
    sheetHeight.set(measured)
    naturalHeight.set(measured)
    if (!entered()) {
      entered.set(true)
      if (!props.open)
        return
      const rest = anchor() === 'partial'
        ? sheetAnchorOffset('partial', anchors())
        : 0
      y.set(reduceMotion()
        ? rest
        : measured)
      restMirror.set(rest)
      void springTo(y, rest, springPresetFrom(md, 'defaultSpatial'))
    }
  }

  const handlePress = () => {
    if (props.onHandlePress) {
      props.onHandlePress()
      return
    }
    if (!twoAnchors()) {
      requestDismiss()
      return
    }
    const next = anchor() === 'partial'
      ? 'expanded'
      : 'partial'
    anchor.set(next)
    setRest(baseFor(next))
  }

  /**
   * The REST offset follows its anchor's base. Two things move that base: an anchor switch the
   * surface did not make itself (the owner's `requestDismiss`), and DYNAMIC CONTENT (a later
   * layout changes the sheet height, which moves the partial anchor).
   */
  effect(() => {
    const target = baseFor(anchor())
    if (!props.open || !entered() || dragging())
      return
    if (Math.abs(target - restMirror()) > 0.5)
      setRest(target)
  })

  effect(() => {
    if (props.open) {
      seq.n++
      scrim.fadeIn() // re-targets an in-flight exit smoothly (one spring)
      if (entered())
        setRest(baseFor(anchor()))
      return
    }
    const s = seq.n
    // The exit parks at least as deep as the entrance did: a fixed short park would unmount a
    // tall sheet while part of it is still on screen.
    const park = Math.max(SHEET_MIN_PARK, anchors().hidden)
    void (async () => {
      await Promise.all([
        timingTo(y, park, exitOverlayFrom(md)),
        scrim.fadeOut(),
      ])
      if (s === seq.n && !props.open)
        props.onExited()
    })()
  })

  // The entrance stretch (androidx SheetDefaults.verticalScaleUp/Down): the spatial spring
  // overshoots PAST the rest, and a plain translate would lift the card's bottom off the screen
  // edge. Stretch the card DOWN from its top edge by the overflow and shrink the inner column.
  const entranceScales = () => {
    const restHeight = sheetHeight()
    if (restHeight <= 0)
      return { surface: 1, content: 1 }
    const overflow = y.mul(-1).interpolate({
      inputRange: [0, restHeight],
      outputRange: [0, restHeight],
    })
    return counterStretched(overflow, restHeight)
  }

  return {
    scrim,
    y,
    dragY,
    hasHandle,
    anchor,
    anchors,
    baseFor,
    restMirror,
    dragging,
    appliedOffset,
    requestDismiss,
    settleOffset,
    handlePress,
    enterFromLayout,
    entranceScales,
  }
}

export type SheetSurfaceModel = ReturnType<typeof createSheetSurfaceModel>
