/**
 * Test fixture for tests/components/tabs/tabs.test.tsx — what the tabs
 * playground cannot hold: the caller's badge slots (their elements, counts and
 * the names composed into the tab's one label) and a row to read the reduced
 * motion contract from. The prop combinations are driven through the playground
 * (tests/components/tabs/tabs-playground.test.tsx).
 *
 * Colours and typography are DECLARED in the component's `tokens.ts` and
 * resolved by the token suite; this fixture renders behavior only (no probe
 * Texts). Painted pixels are `tools/screenshots/`'s to show, not asserted.
 */

import { mount, Scroll, signal, Text, View } from 'nsh'
import { Badge, badgeAnnouncement, Tabs } from '../../src/index'
import { testIcon } from '../icon-helper'
import { BaselineTheme } from './test-theme'

function DemoApp() {
  const iconRow = signal('home')
  const badgeRow = signal('mail')

  return (
    <View style={{ flex: 1, backgroundColor: '#ffffff' }}>
      <Scroll style={{ flex: 1 }}>
        <View style={{ flexDirection: 'column', padding: 16, rowGap: 10 }}>
          {/* Behavior captions (press a tab → the caption tracks it) */}
          <Text testID="status-icon" style={{ fontSize: 14, lineHeight: 20, color: '#000000' }}>
            {`icon: ${iconRow()}`}
          </Text>
          <Text testID="status-badge" style={{ fontSize: 14, lineHeight: 20, color: '#000000' }}>
            {`badge: ${badgeRow()}`}
          </Text>

          {/* Primary with icons — the 64dp icon-and-label row height; the
            real label spans ride this row. */}
          <Tabs
            items={[
              {
                id: 'home',
                label: 'Home',
                icon: testIcon('home'),
              },
              {
                id: 'favorites',
                label: 'Favorites',
                icon: testIcon('favorite'),
              },
              {
                id: 'profile',
                label: 'Profile',
                icon: testIcon('person'),
              },
            ]}
            value={iconRow()}
            onChange={id => iconRow.set(id)}
            testID="tb"
          />

          {/* Badge slots: stacked anchor (over the icon's corner) and the
            iconless inline anchor; the counts are real spans. Each badge's
            SPOKEN text is composed into the tab's one label after its
            destination (badges/accessibility.md §Labeling elements) via the
            badge family's announcement helper; a count-0 badge draws nothing
            and adds nothing. */}
          <Tabs
            items={[
              {
                id: 'mail',
                label: 'Mail',
                icon: testIcon('mail'),
                badge: <Badge count={3} pin />,
                badgeLabel: badgeAnnouncement({ count: 3 }),
              },
              {
                id: 'alerts',
                label: 'Alerts',
                icon: testIcon('bell'),
                badge: <Badge dot pin />,
                badgeLabel: badgeAnnouncement({ dot: true }),
              },
              {
                id: 'inbox',
                label: 'Inbox',
                badge: <Badge count={2} />,
                badgeLabel: badgeAnnouncement({ count: 2 }),
              },
              {
                id: 'drafts',
                label: 'Drafts',
                badge: <Badge count={0} />,
                badgeLabel: badgeAnnouncement({ count: 0 }),
              },
            ]}
            value={badgeRow()}
            onChange={id => badgeRow.set(id)}
            testID="tb2"
          />
        </View>
      </Scroll>
    </View>
  )
}

mount(() => (
  <BaselineTheme>
    <DemoApp />
  </BaselineTheme>
))
