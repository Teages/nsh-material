/**
 * The docked toolbar's scroll-exit behaviour: `scrollBehavior: "exit-always"` hides the bar on a
 * growing offset, re-enters it on a shrinking one and reports every flip.
 *
 * References:
 * - .agents/skills/material-design/references/components/toolbars/
 *   {specs,guidelines,accessibility}.md
 * - .agents/skills/material-implementation/source/androidx-material3/AppBar.kt
 *   (FlexibleBottomAppBar, BottomAppBarDefaults)
 */

import type { DockedToolbarModel } from './model'

import { effect } from 'nsh'

/**
 * androidx moves the bar with the scroll and snaps it on
 * BottomAppBarDefaults.snapAnimationSpec (FastSpatial); nsh hides it on a
 * scroll-direction change instead, by this distance on that spring.
 */
export const EXIT_HIDE_DISTANCE = 64

export function bindDockedToolbarScrollExit(model: DockedToolbarModel) {
  const { props, hidden } = model
  // A growing offset (content scrolling down) hides the bar, a shrinking one re-enters.
  let prevOffset = props.scrollOffset ?? 0
  effect(() => {
    const behavior = props.scrollBehavior ?? 'fixed'
    const offset = props.scrollOffset ?? 0
    if (behavior !== 'exit-always') {
      prevOffset = offset
      if (hidden()) {
        hidden.set(false)
        props.onVisibilityChange?.(true)
      }
      return
    }
    const delta = offset - prevOffset
    prevOffset = offset
    if (Math.abs(delta) < 0.5)
      return
    if (delta > 0 && offset > 0) {
      if (!hidden()) {
        hidden.set(true)
        props.onVisibilityChange?.(false)
      }
    }
    else if (delta < 0) {
      if (hidden()) {
        hidden.set(false)
        props.onVisibilityChange?.(true)
      }
    }
  })
}
