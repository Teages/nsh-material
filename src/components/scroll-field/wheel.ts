/**
 * The scroll field's index machine: the clamped imperative requests, the spring that carries the
 * displayed position to the chosen row, and the wrap-aware stop that keeps a walk between the end
 * options from spinning through every row. It writes the model's position signals and reports the
 * committed option through the caller.
 *
 * References:
 * - .agents/skills/material-implementation/source/androidx-material3/ScrollField.kt
 */

import type { BaseTheme } from '../../foundation/token/material-theme'
import type { ScrollFieldModel } from './model'

import { cleanup, effect } from 'nsh'
import { springPresetFrom, springTo } from '../../foundation/motion'
import { normalizeScrollFieldIndex } from './geometry'

export function createScrollFieldWheel(model: ScrollFieldModel, md: BaseTheme) {
  const { props, displayIndex, targetOption, animating, position } = model

  let animationSeq = 0
  let resolveAnimation: ((finished: boolean) => void) | undefined
  let previousValue = model.index()

  const cancelAnimation = () => {
    animationSeq++
    if (resolveAnimation !== undefined) {
      const resolve = resolveAnimation
      resolveAnimation = undefined
      resolve(false)
    }
    animating.set(false)
    void position.stop()
  }

  const clampOption = (option: number) => {
    const n = model.count()
    const raw = Number.isFinite(option)
      ? Math.floor(option)
      : 0
    return Math.min(Math.max(0, raw), n - 1)
  }

  const commit = (next: number) => {
    if (!model.enabled())
      return
    const wrapped = normalizeScrollFieldIndex(next, model.count())
    if (wrapped !== model.index())
      props.onValueChange?.(wrapped)
  }

  // NOTE: a wrap between the end options would otherwise spin through every row.
  const nearestStop = (option: number, from: number) => {
    const n = model.count()
    return option + Math.round((from - option) / n) * n
  }

  effect(() => {
    const current = model.index()
    if (current === previousValue)
      return
    previousValue = current
    if (animating())
      cancelAnimation()
    displayIndex.set(nearestStop(current, displayIndex()))
    targetOption.set(current)
  })
  effect(() => cleanup(cancelAnimation))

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
    animating.set(true)
    targetOption.set(target)
    position.set(from)
    const result = springTo(position, destination, springPresetFrom(md, 'fastSpatial'))
    const sample = async () => {
      if (seq !== animationSeq)
        return
      const current = await position.getValue()
      if (seq !== animationSeq)
        return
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
