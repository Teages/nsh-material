/**
 * The tab cell's inline indicator: the fallback bar the ACTIVE tab carries until the selected tab
 * reports its first layout. A render helper, not a component — its guard reads the selection, so it
 * must re-run with the cell's JSX expression.
 *
 * References:
 * - .agents/skills/material-design/references/components/tabs/
 *   {specs,guidelines,accessibility}.md
 * - .agents/skills/material-implementation/source/androidx-material3/{Tab,TabRow}.kt
 * - .agents/skills/material-implementation/source/androidx-material3/tokens/
 *   {Primary,Secondary}NavigationTabTokens.kt
 */

import type { JSX } from 'nsh'
import type { TabsModel } from './model'
import type { TabItem } from './types'
import { View } from 'nsh'
import { tabIndicatorColor, tabIndicatorHeight, tabIndicatorShape } from './data'
import { inlineIndicatorBox } from './layout'

export function renderTabInlineIndicator(input: {
  model: TabsModel
  tab: () => TabItem
  /** The cell's own test id; the fallback bar is `<cell testID>-indicator`. */
  testID: string
}): JSX.Element | null {
  const { model, tab, testID } = input
  // The inline indicator fallback: until the selected tab reports its first layout, the active
  // tab carries the bar itself. Suppressed while a custom indicator slot is mounted.
  if (!model.isActive(tab().id) || model.selectedHasLayout() || model.customIndicator())
    return null
  return (
    <View
      testID={`${testID}-indicator`}
      style={inlineIndicatorBox({
        variant: model.variant(),
        height: tabIndicatorHeight(model.variant(), model.tokens),
        radius: tabIndicatorShape(model.variant(), model.tokens),
        color: tabIndicatorColor(model.variant(), model.tokens),
      })}
    />
  )
}
