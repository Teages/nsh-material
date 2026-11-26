/**
 * The tab row: the tablist's role and container rows, the scrollable edge spacer, the tab cells, the
 * closing divider, the ONE sliding indicator and the custom indicator layer.
 *
 * References:
 * - .agents/skills/material-design/references/components/tabs/
 *   {specs,guidelines,accessibility}.md
 * - .agents/skills/material-implementation/source/androidx-material3/{Tab,TabRow}.kt
 * - .agents/skills/material-implementation/source/androidx-material3/tokens/
 *   {Primary,Secondary}NavigationTabTokens.kt
 */

import type { TabsIndicator } from './indicator-motion'
import type { TabsModel } from './model'
import { View } from 'nsh'
import { Divider } from '../divider'
import { TabCell } from './cell'
import { tabContainer, tabRowHeight } from './data'
import { TabsIndicatorLayer } from './indicator-layer'
import {
  rowDividerBox,
  scrollEdgeSpacer,
  tabsContainerStyle,
  tabsJustify,
  tabsRowStyle,
} from './layout'
import { TabRowIndicator } from './row-indicator'

export function TabRow(props: {
  model: TabsModel
  indicator: TabsIndicator
}) {
  const m = props.model
  return (
    <View
      role="tablist"
      testID={m.props.testID}
      onLayout={({ bounds: b }) => {
        if (b.size.width > 0)
          m.rowWidth.set(b.size.width)
      }}
      // A PURE container: no press, no label. A labelled non-container view is ONE accessibility
      // element on iOS and hid every tab; nsh also has no aria-controls and no `tabpanel` role.
      class={m.props.class}
      style={[
        tabsRowStyle({
          justify: tabsJustify({
            scrollable: m.scrollable(),
            align: m.props.align ?? 'start',
          }),
          height: tabRowHeight(m.variant(), m.props.items, m.tokens),
        }),
        tabsContainerStyle(tabContainer(m.variant(), m.tokens)),
        m.props.style,
      ]}
    >
      {/* The 52dp leading edge offset of scrollable rows — a spacer INSIDE the scroll
          content so the per-tab origins and the absolute bar share one coordinate space. */}
      {m.scrollable()
        ? (
            <View style={scrollEdgeSpacer()} />
          )
        : null}
      <Each of={m.props.items} key={tab => tab.id}>
        {tab => (
          <TabCell tab={tab} model={m} />
        )}
      </Each>
      {/* The divider closes the row's bottom edge; the bar below paints ON TOP of it. */}
      <Divider
        testID={m.props.testID
          ? `${m.props.testID}-divider`
          : undefined}
        style={rowDividerBox()}
      />
      {/* The ONE sliding indicator (position and width share one spatial spring) —
          suppressed while a custom indicator slot is mounted. */}
      {!m.props.indicator && m.selectedHasLayout()
        ? (
            <TabRowIndicator model={m} indicator={props.indicator} />
          )
        : null}
      {/* The custom indicator slot: an absolute layer FILLING the tablist — the caller's
          element positions itself in row coordinates from TabsIndicatorState. */}
      {m.props.indicator
        ? (
            <TabsIndicatorLayer model={m} />
          )
        : null}
    </View>
  )
}
