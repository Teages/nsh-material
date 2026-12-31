/**
 * The scroll field's index machine: the clamped imperative requests, the spring that carries the
 * displayed position to the chosen row, and the wrap-aware stop that keeps a walk between the end
 * options from spinning through every row. It writes the model's position signals and reports the
 * committed option through the caller.
 *
 * References:
 * - .agents/skills/material-implementation/source/androidx-material3/ScrollField.kt
 */

import type { ScrollFieldModel } from './model'

import { cleanup, effect } from 'nsh'
import { springTo } from '../../foundation/motion'
import { clampScrollFieldPosition, scrollFieldIndexOf, scrollFieldNearestStop } from './geometry'

export function createScrollFieldWheel(model: ScrollFieldModel) {
  const { props, displayIndex, targetOption, animating, position } = model

  let animationSeq = 0
  let resolveAnimation: ((finished: boolean) => void) | undefined
  let animationActive = false

  /** Stops the imperative spring and invalidates its callbacks; writes no signal. */
  const stopAnimation = () => {
    animationSeq++
    animationActive = false
    if (resolveAnimation !== undefined) {
      const resolve = resolveAnimation
      resolveAnimation = undefined
      resolve(false)
    }
    void position.stop()
  }
  const cancelAnimation = () => {
    stopAnimation()
    animating.set(false)
  }

  const clampOption = (option: number) => {
    const raw = Number.isFinite(option)
      ? Math.floor(option)
      : 0
    return clampScrollFieldPosition(raw, model.count())
  }

  const commit = (next: number) => {
    if (!model.enabled())
      return
    const resolved = scrollFieldIndexOf(next, model.count(), model.looping())
    if (resolved !== model.index())
      props.onValueChange?.(resolved)
  }

  // NOTE: a wrap between the end options would otherwise spin through every row. A finite list
  // has no wrap: its option sits where it is.
  const nearestStop = (option: number, from: number) =>
    scrollFieldNearestStop(option, from, model.count(), model.looping())

  // An external committed-value or looping change cancels any in-flight spring; the derived
  // display/target/animating signals reset themselves through the model's epoch. This effect only
  // stops the imperative animation (no signal write).
  let lastIndex = model.index()
  let lastLooping = model.looping()
  effect(() => {
    const current = model.index()
    const looping = model.looping()
    if (current === lastIndex && looping === lastLooping)
      return
    const indexChanged = current !== lastIndex
    const loopingChanged = looping !== lastLooping
    lastIndex = current
    lastLooping = looping
    if (animationActive && (indexChanged || (!looping && loopingChanged)))
      stopAnimation()
  })
  effect(() => cleanup(stopAnimation))

  // NOTE: a rejected change would otherwise leave the wheel on an uncommitted option.
  const resetIfUncommitted = (target: number) => {
    setTimeout(() => {
      if (!animating() && model.index() !== target) {
        displayIndex.set(nearestStop(model.index(), displayIndex()))
        targetOption.set(model.index())
      }
    }, 0)
  }

  const scrollToOption = (option: number) => {
    if (!model.enabled())
      return
    cancelAnimation()
    const target = clampOption(option)
    displayIndex.set(target)
    targetOption.set(target)
    commit(target)
    resetIfUncommitted(target)
  }

  const animateScrollToOption = (option: number): Promise<boolean> => {
    if (!model.enabled())
      return Promise.resolve(false)
    const target = clampOption(option)
    cancelAnimation()
    const from = displayIndex()
    const destination = nearestStop(target, from)
    if (Math.abs(destination - from) < 0.0001) {
      displayIndex.set(destination)
      targetOption.set(target)
      commit(target)
      resetIfUncommitted(target)
      return Promise.resolve(true)
    }
    const seq = ++animationSeq
    const startIndex = model.index()
    const startLooping = model.looping()
    animationActive = true
    animating.set(true)
    targetOption.set(target)
    position.set(from)
    const result = springTo(position, destination, model.selectionSpring())
    const sample = async () => {
      if (seq !== animationSeq)
        return
      const current = await position.getValue()
      if (
        seq !== animationSeq
        || model.index() !== startIndex
        || model.looping() !== startLooping
      ) {
        return
      }
      displayIndex.set(current)
      if (animating())
        setTimeout(sample, 16)
    }
    void sample()
    return new Promise<boolean>((resolve) => {
      resolveAnimation = resolve
      void result.then(({ finished }) => {
        if (seq !== animationSeq)
          return
        animationActive = false
        animating.set(false)
        resolveAnimation = undefined
        if (!finished) {
          displayIndex.set(model.index())
          targetOption.set(model.index())
          resolve(false)
          return
        }
        displayIndex.set(destination)
        targetOption.set(target)
        commit(target)
        resetIfUncommitted(target)
        resolve(true)
      })
    })
  }

  return { cancelAnimation, scrollToOption, animateScrollToOption }
}

export type ScrollFieldWheel = ReturnType<typeof createScrollFieldWheel>
