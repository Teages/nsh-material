/**
 * Tabs' keyboard input: the arrow/Home/End walk a tablist takes while one of its TABS holds the
 * focus, moving the real focus and selecting as it goes.
 *
 * References:
 * - .agents/skills/material-design/references/components/tabs/
 *   {specs,guidelines,accessibility}.md
 * - .agents/skills/material-implementation/source/androidx-material3/{Tab,TabRow}.kt
 * - .agents/skills/material-implementation/source/androidx-material3/tokens/
 *   {Primary,Secondary}NavigationTabTokens.kt
 */

import type { TabsModel } from './model'
import { cleanup, effect, keymap } from 'nsh'
import { firstEnabledIndex, lastEnabledIndex, selectedIndex, stepIndex } from './geometry'

export function bindTabKeys(model: TabsModel) {
  // Arrow-key navigation while a TAB has keyboard focus (the tablist is not a stop). Bindings
  // are app-global, so they exist only while focusedId is set. The arrows move the real focus
  // to the next tab AND select it; disabled tabs are skipped; Home/End go to the first/last
  // enabled; movement clamps at the ends (no wrap).
  effect(() => {
    if (model.focusedId() === null)
      return
    const disabled = () => model.props.items.map(item => item.disabled === true)
    const jump = (index: number) => {
      const item = model.props.items[index]
      if (item === undefined)
        return
      model.focusTab(item.id)
      model.select(item.id)
    }
    const move = (delta: number) => {
      const items = model.props.items
      if (items.length === 0)
        return
      const from = model.focusedId() ?? model.props.value
      const current = selectedIndex(
        items.map(item => item.id),
        from,
      )
      const next = stepIndex(disabled(), current, delta)
      if (next !== current)
        jump(next)
    }
    const unbind = keymap.bind({
      left: () => move(-1),
      right: () => move(1),
      home: () => jump(firstEnabledIndex(disabled())),
      end: () => jump(lastEnabledIndex(disabled())),
    })
    cleanup(unbind)
  })
}
