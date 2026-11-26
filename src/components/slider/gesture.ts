/**
 * Slider's pointer layer: the pan responder's claim rules, the measure-then-seek tap path and the
 * range thumb's press pin. It writes the model's signals and reports through the caller.
 *
 * References:
 * - .agents/skills/material-design/references/components/sliders/{specs,guidelines}.md
 * - .agents/skills/material-implementation/source/androidx-material3/Slider.kt
 */

import type { SliderModel } from './model'
import type { SliderEnd } from './types'

import { PanResponder } from 'nsh'
import { sliderClampStep, sliderValueAt } from './geometry'

export function createSliderGesture(model: SliderModel) {
  const { props } = model
  // Gesture geometry: measured once per drag on grant, then reused by every move.
  let originX = 0
  let width = 0
  let originY = 0
  let height = 0
  const axisLen = () => (model.vertical()
    ? height
    : width)

  /** Records a fresh measure (the origin/size the moves are mapped against). */
  const applyMeasure = (m: { pagePosition: { x: number, y: number }, bounds: { size: { width: number, height: number } } }) => {
    originX = m.pagePosition.x
    width = m.bounds.size.width
    originY = m.pagePosition.y
    height = m.bounds.size.height
  }

  /** `sliderValueAt`'s axis inputs (the range and the direction flip). */
  const axis = () => ({
    ...model.range(),
    vertical: model.vertical(),
    minAtTop: model.minAtTop(),
  })

  /** In range mode, the end whose handle is NEAREST `xInView` (needs the measured width). */
  const nearestEnd = (xInView: number): SliderEnd => {
    const d0 = Math.abs(xInView - model.frac0() * width)
    const d1 = Math.abs(xInView - model.frac1() * width)
    return d0 <= d1
      ? 0
      : 1
  }

  /** Maps a position along the active axis to a value (mirrored on a bottom-to-top track). */
  const valueAt = (posInView: number) => sliderValueAt(posInView, axisLen(), axis())

  /** The claim/tap moment: picks the nearest end (held for the gesture) and reports the value. */
  const seek = (posInView: number) => {
    if (props.disabled || axisLen() <= 0)
      return
    const next = sliderClampStep(valueAt(posInView), model.range(), props.step)
    const grabbed = model.isRange()
      ? nearestEnd(posInView)
      : 0
    model.dragEnd.set(grabbed)
    if (model.activeEnd() !== grabbed)
      model.activeEnd.set(grabbed)
    model.applyEnd(grabbed, next)
  }

  const moveGrabbedEnd = (posInView: number) => {
    if (props.disabled || axisLen() <= 0)
      return
    model.applyEnd(
      model.dragEnd(),
      sliderClampStep(valueAt(posInView), model.range(), props.step),
    )
  }

  /**
   * NOTE: the grab is decided synchronously whenever the geometry is known — a pan move can
   * be dispatched between the grant and the async measure and would run on the previous
   * gesture's `dragEnd`; the measure then only refreshes the origin/size.
   */
  const measureAndSeekAt = (page: { x: number, y: number }) => {
    const known = axisLen() > 0
    if (known) {
      seek(model.vertical()
        ? page.y - originY
        : page.x - originX)
    }
    void model.trackHost.node?.measure().then((m) => {
      if (!m)
        return
      applyMeasure(m)
      if (!known) {
        seek(model.vertical()
          ? page.y - originY
          : page.x - originX)
      }
    })
  }

  /** Records which range thumb the pointer is over, without seeking (Pressed narrows it). */
  const pinPressedEnd = (page: { x: number, y: number }) => {
    const pick = () => {
      if (!model.isRange() || axisLen() <= 0)
        return
      const pos = model.vertical()
        ? page.y - originY
        : page.x - originX
      const end = nearestEnd(pos)
      model.dragEnd.set(end)
      if (model.activeEnd() !== end)
        model.activeEnd.set(end)
    }
    if (axisLen() > 0)
      pick()
    void model.trackHost.node?.measure().then((m) => {
      if (!m || !model.pressed())
        return
      applyMeasure(m)
      pick()
    })
  }

  const responder = PanResponder.create({
    // NOTE: claim on move, never on touch-down, so a scroll that begins on the slider keeps
    // the touch; the vertical transpose claims on vertical intent.
    onStartShouldSetPanResponder: () => false,
    onMoveShouldSetPanResponder: (_, g) => {
      if (props.disabled)
        return false
      return model.vertical()
        ? Math.abs(g.dy) >= 6 && Math.abs(g.dy) > Math.abs(g.dx)
        : Math.abs(g.dx) >= 6 && Math.abs(g.dx) > Math.abs(g.dy)
    },
    onPanResponderGrant: (e) => {
      model.dragging.set(true)
      measureAndSeekAt({ x: e.pageX, y: e.pageY })
    },
    onPanResponderMove: (_, g) => {
      if (axisLen() > 0) {
        moveGrabbedEnd(model.vertical()
          ? g.y0 + g.dy - originY
          : g.x0 + g.dx - originX)
      }
    },
    onPanResponderRelease: () => model.dragging.set(false),
    onPanResponderTerminate: () => model.dragging.set(false),
  })

  return { responder, measureAndSeekAt, pinPressedEnd }
}
