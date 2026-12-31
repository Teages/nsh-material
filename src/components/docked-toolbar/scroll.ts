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
  // The visibility itself is derived from the offset in the model; this effect only
  // reports flips to the caller.
  let lastHidden = false
  effect(() => {
    const next = hidden()
    if (next === lastHidden)
      return
    lastHidden = next
    props.onVisibilityChange?.(!next)
  })
}
