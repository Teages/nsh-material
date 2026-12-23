/**
 * The navigation bar's caller badge channel: a `badge` element, the name
 * `badgeLabel`/`badgeAnnouncement` composes for it, and the clarified
 * `accessibilityLabel` — the half the playground's item presets leave out
 * (they carry the family-drawn `badgeValue`). Driven by
 * tests/components/navigation-bar/navigation-bar.test.tsx.
 */

import { mount, signal, Text, View } from 'nsh'
import {
  Badge,
  badgeAnnouncement,
  NavigationBar,
} from '../../src/index'
import { testIcon } from '../icon-helper'
import { BaselineTheme } from './test-theme'

function DemoApp() {
  const badges = signal('updates')

  return (
    <View style={{ flex: 1, backgroundColor: '#ffffff' }}>
      <View style={{
        flex: 1,
        justifyContent: 'center',
        padding: 16,
        rowGap: 8,
      }}
      >
        <Text testID="status-badges" style={{ fontSize: 14, lineHeight: 20, color: '#000000' }}>
          {`badges: ${badges()}`}
        </Text>
      </View>

      {/* Badge announcements (badges/accessibility.md §Labeling elements:
          the badge reads AFTER the destination) and the unread rule
          ("the badge gets hidden once it's selected"): a count badge joins
          the item's name, a dot badge announces "New notification", a badge
          that draws nothing contributes nothing, and an ambiguous label's
          clarified name replaces it. The spoken text comes from
          `badgeAnnouncement`, so the count is derived once. (The hub's unread
          "hidden once selected" rule stays with the caller — the badge is its
          element; see the item type's UNIMPLEMENTED note.) */}
      <NavigationBar
        items={[
          {
            id: 'messages',
            label: 'Messages',
            icon: testIcon('mail'),
            badge: <Badge count={7} pin />,
            badgeLabel: badgeAnnouncement({ count: 7 }),
          },
          {
            id: 'updates',
            label: 'Updates',
            icon: testIcon('bell'),
            badge: <Badge dot pin />,
            badgeLabel: badgeAnnouncement({ dot: true }),
          },
          {
            id: 'library',
            label: 'Library',
            icon: testIcon('star'),
            accessibilityLabel: 'Music library',
            badge: <Badge count={0} pin />,
            badgeLabel: badgeAnnouncement({ count: 0 }),
          },
        ]}
        value={badges()}
        onChange={id => badges.set(id)}
        testID="nba"
      />
    </View>
  )
}

mount(() => (
  <BaselineTheme>
    <DemoApp />
  </BaselineTheme>
))
