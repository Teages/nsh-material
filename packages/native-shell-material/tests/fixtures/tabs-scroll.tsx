/**
 * Scroll-into-view fixture for `tests/components/tabs/tabs.spec.tsx`: a
 * scrollable row wider than the viewport, with the real horizontal offset
 * surfaced through the component's observational `onScroll`.
 */

import { mount, signal, Text, View } from 'nsh'
import { Tabs } from '../../src/index'
import { BaselineTheme } from './test-theme'

const selected = signal('overview')
const offset = signal(0)

const items = [
  { id: 'overview', label: 'Overview' },
  { id: 'activity', label: 'Activity' },
  { id: 'messages', label: 'Messages' },
  { id: 'settings', label: 'Settings' },
  { id: 'archive', label: 'Archive' },
  { id: 'reports', label: 'Reports' },
  { id: 'members', label: 'Members' },
  { id: 'billing', label: 'Billing' },
]

function TabsScrollScreen() {
  return (
    <View style={{ padding: 16, rowGap: 12, backgroundColor: '#ffffff' }}>
      <Tabs
        scrollable
        items={items}
        value={selected()}
        onChange={id => selected.set(id)}
        onScroll={x => offset.set(x)}
        testID="tsb"
      />
      <Text testID="tsb-status" style={{ fontSize: 14, lineHeight: 20, color: '#000000' }}>
        {`selected: ${selected()} scroll: ${Math.round(offset())}`}
      </Text>
    </View>
  )
}

mount(() => (
  <BaselineTheme>
    <TabsScrollScreen />
  </BaselineTheme>
))
