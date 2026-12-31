/**
 * Snackbar's reactive read model: the open latch and the effects that own the announcement, the
 * auto-dismiss timer and Escape, plus the pill's own signals (the measured line count, the lane
 * width) and the reads they combine with. Every member is a closure over the SAME props object —
 * the component body runs once, so a style expression is where a read becomes a dependency.
 * Placement math stays out: the render layers call `./layout` with these reads.
 *
 * References:
 * - .agents/skills/material-design/references/components/snackbar/
 *   {specs,guidelines,accessibility}.md
 * - .agents/skills/material-implementation/source/androidx-material3/{Snackbar.kt,SnackbarHost.kt}
 * - .agents/skills/material-implementation/source/androidx-material3/tokens/SnackbarTokens.kt
 */

import type { ViewRef } from 'nsh'
import type { ComponentTokenTree } from '../../foundation/token/component-tokens'
import type { SnackbarMotion } from './motion'
import type { SnackbarTokenContract } from './tokens'
import type { SnackbarPillProps, SnackbarProps } from './types'

import { announce, cleanup, computed, effect, Keyboard, keymap, platform, signal } from 'nsh'
import { createMountLatch } from '../../foundation/motion'
import { focusLatestSnackbarAction, registerSnackbarActionFocus } from './action-shortcut'
import { snackbarColors } from './data'
import { snackbarFillsLane } from './placement'
import { snackbarDurationMs } from './timing'

/** The open period's own state: the pill stays mounted past `open` until its exit finishes. */
export function createSnackbarModel(props: SnackbarProps) {
  // Stays mounted until the pill's exit finishes (reported via `onExited`).
  const latch = createMountLatch(() => props.open)
  const mounted = Object.assign(
    () => latch.mounted(),
    {
      set(value: boolean) {
        if (!value)
          latch.markExited()
      },
    },
  )

  // NOTE: the pill is NOT a labelled alert node — a labelled non-container view
  // is an accessibility LEAF on iOS (nsh-platform-ios native_view.rs:228-235)
  // and would hide the controls; `announce` is the polite live-region
  // announcement instead (androidx SnackbarHost.kt:364-372).
  effect(() => {
    if (!props.open)
      return
    if (props.message)
      announce(props.message)
  })

  // One timer per open period; indefinite pills run none.
  effect(() => {
    if (!props.open)
      return
    const ms = snackbarDurationMs(props.duration, props.actionLabel != null)
    if (ms == null)
      return
    const id = setTimeout(() => props.onDismiss?.(), ms)
    cleanup(() => clearTimeout(id))
  })

  // NOTE: `when: "always"` so a focused input cannot swallow Escape.
  effect(() => {
    if (!props.open)
      return
    const unbind = keymap.bind(
      'escape',
      () => {
        Keyboard.dismiss()
        props.onDismiss?.()
      },
      { when: 'always' },
    )
    cleanup(unbind)
  })

  return { mounted }
}

/**
 * The pill's own state: the colour set, the measured line count and lane width, and the ref the
 * Alt+G shortcut focuses. The pill creates the motion handle (it needs the theme) and passes it in.
 */
export function createSnackbarPillModel(
  props: SnackbarPillProps,
  input: {
    tokens: ComponentTokenTree<SnackbarTokenContract>
    /** The entrance/exit handle `./motion` binds. */
    motion: SnackbarMotion
  },
) {
  const { tokens, motion } = input
  const colors = computed(() => snackbarColors(tokens))

  // Every open pill records itself, so the Alt+G jump targets the latest one.
  let actionNode: ViewRef | undefined
  effect(() => {
    if (platform.os !== 'web' || !props.open || props.actionLabel == null)
      return
    const unregister = registerSnackbarActionFocus(() => actionNode?.focus())
    const unbind = keymap.bind(
      'alt+g',
      () => focusLatestSnackbarAction(),
      { when: 'always' },
    )
    cleanup(() => {
      unregister()
      unbind()
    })
  })

  // >1 selects the two-line height row; custom `children` keep the single-line frame.
  const twoLines = signal(false)
  // Compact lanes fill; wider parents hug the text up to ContainerMaxWidth.
  const laneWidth = signal(0)
  const fill = () => snackbarFillsLane(laneWidth())

  return {
    props,
    motion,
    colors,
    twoLines,
    fill,
    /** The pill's laid-out width, which the compact rule reads. */
    setLaneWidth(width: number) {
      if (width !== laneWidth())
        laneWidth.set(width)
    },
    /** The body's laid-out line count, which selects the pill's height row. */
    setLines(lines: number) {
      twoLines.set(lines > 1)
    },
    /** The shortcut's target, written by the action's `ref` callback. */
    actionRef(node: ViewRef) {
      actionNode = node
    },
  }
}
