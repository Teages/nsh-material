/**
 * The floating toolbar's state machines: the expansion/collapse morph commits, the overflow report
 * and the two scroll behaviours (`exit-always` and `collapse`).
 *
 * References:
 * - .agents/skills/material-design/references/components/toolbars/
 *   {overview,specs,guidelines,accessibility}.md
 * - .agents/skills/material-implementation/source/androidx-material3/FloatingToolbar.kt
 * - .agents/skills/material-implementation/source/androidx-material3/tokens/FloatingToolbarTokens.kt
 */

import type { BaseTheme } from '../../foundation/token/material-theme'
import type { FloatingToolbarModel } from './model'

import { effect, LayoutAnimation } from 'nsh'
import { layoutAnimationAllowed } from '../../foundation/motion'
import { springLayout } from '../../foundation/style'
import { springFrom } from '../../foundation/token/read'
import { MORPH_SPRING_TOKEN } from './data'

/**
 * The exit-always hide travel: androidx moves the toolbar with the scroll, nsh
 * slides it by this HOUSE distance (the docked sibling's 64dp).
 */
export const EXIT_HIDE_DISTANCE = 64

/**
 * The morph's frame spring: AnimatedValue cannot bind width/height, and no
 * create/delete opacity — a fading label would stay readable over the incoming one.
 */
function expandLayoutSpring(md: BaseTheme): import('nsh').LayoutAnimationConfig {
  const { duration, springDamping } = springLayout(springFrom(md, MORPH_SPRING_TOKEN))
  return {
    duration,
    update: { type: 'spring', springDamping },
  }
}

export function bindFloatingToolbarBehaviour(model: FloatingToolbarModel, md: BaseTheme) {
  const { props } = model

  // Announce the frame change in an effect: nsh flushes ops after a turn's JS and
  // a layout-animation command leads its batch, so the commit the caller's signal
  // write produces animates.
  let prevExpanded = false
  let seededExpanded = false
  effect(() => {
    const expanded = model.effectiveExpanded()
    if (!seededExpanded) {
      // Seed from the mount state: mounting never animates.
      seededExpanded = true
      prevExpanded = expanded
      return
    }
    if (expanded === prevExpanded)
      return
    prevExpanded = expanded
    if (layoutAnimationAllowed())
      LayoutAnimation.configureNext(expandLayoutSpring(md))
  })

  // Keyed on the counts so a re-layout with the same fit does not re-fire.
  let prevReport = ''
  effect(() => {
    const visible = model.visibleCount()
    const hidden = props.items.length - visible
    const key = `${model.mode()}:${visible}:${hidden}`
    if (key === prevReport)
      return
    prevReport = key
    props.onOverflowChange?.({ visible, hidden, overflow: model.mode() === 'menu' && hidden > 0 })
  })

  // The scroll behaviours derive their visibility/collapse state from the offset in the
  // model; this effect only reports visibility flips to the caller.
  let lastHidden = false
  effect(() => {
    const next = model.hidden()
    if (next === lastHidden)
      return
    lastHidden = next
    props.onVisibilityChange?.(!next)
  })

  let prevCollapsed = false
  let seededCollapsed = false
  effect(() => {
    const active = model.collapseActive()
    if (!seededCollapsed) {
      seededCollapsed = true
      prevCollapsed = active
      return
    }
    if (active === prevCollapsed)
      return
    prevCollapsed = active
    if (layoutAnimationAllowed())
      LayoutAnimation.configureNext(expandLayoutSpring(md))
  })
}
