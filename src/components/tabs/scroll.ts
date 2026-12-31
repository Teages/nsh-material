/**
 * Tabs' scroll-into-view: the row that brings a focused or newly selected tab into the scrollable
 * viewport's visible range, and the watch that requests it on a controlled value change.
 *
 * References:
 * - .agents/skills/material-design/references/components/tabs/
 *   {specs,guidelines,accessibility}.md
 * - .agents/skills/material-implementation/source/androidx-material3/{Tab,TabRow}.kt
 * - .agents/skills/material-implementation/source/androidx-material3/tokens/
 *   {Primary,Secondary}NavigationTabTokens.kt
 */

import type { TabsModel } from './model'
import { effect, reduceMotion } from 'nsh'
import { scrollIntoViewTarget } from './geometry'

export function bindTabScrollIntoView(model: TabsModel) {
  // A controlled value change (not only a press/arrow) also brings the newly selected tab into view.
  let lastSelected = model.props.value
  // Minimal scroll-into-view: once the requested tab and the viewport are measured, move only
  // when the tab's frame is outside the visible range. Centering is deliberately not attempted.
  effect(() => {
    const selected = model.props.value
    if (selected !== lastSelected) {
      lastSelected = selected
      if (model.scrollable())
        model.pendingScroll.id = selected
    }
    // Tracks the handler-driven request epoch so focus/selection requests re-run this pass.
    model.scrollRequest()
    if (!model.scrollable())
      return
    const id = model.pendingScroll.id
    if (id === null)
      return
    const bounds = model.layouts()[id]
    const viewport = model.viewportWidth()
    if (bounds === undefined || viewport <= 0)
      return
    const current = model.scrollX()
    const target = scrollIntoViewTarget({
      left: bounds.origin.x,
      right: bounds.origin.x + bounds.size.width,
      current,
      viewport,
    })
    if (target !== current) {
      model.scrollHost.node?.scrollTo({
        x: Math.max(0, target),
        animated: !reduceMotion(),
      })
    }
    model.pendingScroll.id = null
  })
}
