/**
 * Test fixture for tests/components/tabs/tabs.test.tsx — mirrors the other
 * component fixtures: the rebuilt Tabs across the two hub variants (primary /
 * secondary), the label-only vs icon-and-label row heights, the scrollable row,
 * the leading-icon composition (androidx LeadingIconTab), badge slots, per-item
 * disabled and the interaction machinery.
 *
 * Colours and typography are DECLARED in the component's `tokens.ts` and
 * resolved by the token suite; this fixture renders behavior only (no probe
 * Texts). Painted pixels are `screenshots/`'s to show, not asserted.
 */

import { mount, Scroll, signal, Text, View } from 'nsh'
import {
  Badge,
  badgeAnnouncement,
  Tabs,
} from '../../src/index'
import { BaselineTheme } from './test-theme'

/**
 * A text probe for one resolved color (spanStyle reads it via
 * `id:<id> >> text:<id>`); the resolved value rides the COLOR (see the header —
 * span backgroundColor is a dead mechanism headlessly). The animated leaves
 * (indicator) resolve to plain strings under the fixture theme; the closing
 * divider is the standalone component, probed in the divider suite.
 */
/**
 * The custom indicator's pill (fixture-local, color-free behavior evidence):
 * the two mount paths carry distinct ids so the suite pins WHICH branch ran.
 */
function Pill(props: { testID: string, left?: number, width?: number, flex?: number }) {
  return (
    <View
      testID={props.testID}
      style={{
        height: 4,
        borderRadius: 999,
        backgroundColor: '#000000',
        ...(props.flex !== undefined
          ? { flex: props.flex }
          : {
              position: 'absolute',
              bottom: 0,
              left: props.left,
              width: props.width,
            }),
      }}
    />
  )
}

function DemoApp() {
  const iconRow = signal('home')
  const textRow = signal('one')
  const secondaryRow = signal('overview')
  const scrollRow = signal('chocolate')
  const leadingRow = signal('map')
  const badgeRow = signal('mail')
  const customRow = signal('favorites')
  const gate = signal('enabled-tab')

  return (
    <View style={{ flex: 1, backgroundColor: '#ffffff' }}>
      <Scroll style={{ flex: 1 }}>
        <View style={{ flexDirection: 'column', padding: 16, rowGap: 10 }}>
          {/* Resolver probes — the primary set's enabled rows (see the
            header's evidence boundary). */}
          {/* State layers: active primary / inactive on-surface; the
            PRESSED row is primary in BOTH states (the swapped pressed
            pair) — ripple = pressed layer at the pressed alpha. */}
          {/* The state-layer OPACITY tokens (`<state>.stateLayer.opacity`):
            spanStyle reads colors only, so the resolved opacity is encoded
            through `withAlpha(layer, opacity)` — the same composite the
            hover background and the ripple use. */}
          {/* The interaction content rows: the inactive tab darkens to
            on-surface under ANY interaction; the active stays primary. */}
          {/* The secondary set: on-surface active content (the spec change),
            one on-surface layer set for both states. */}
          {/* The disabled projection (no hub rows): the state's rest
            content colors at md.sys 0.38, indicator undimmed. */}

          {/* Behavior captions (press a tab → the caption tracks it) */}
          <Text testID="status-icon" style={{ fontSize: 14, lineHeight: 20, color: '#000000' }}>
            {`icon: ${iconRow()}`}
          </Text>
          <Text testID="status-text" style={{ fontSize: 14, lineHeight: 20, color: '#000000' }}>
            {`text: ${textRow()}`}
          </Text>
          <Text testID="status-secondary" style={{ fontSize: 14, lineHeight: 20, color: '#000000' }}>
            {`secondary: ${secondaryRow()}`}
          </Text>
          <Text testID="status-scroll" style={{ fontSize: 14, lineHeight: 20, color: '#000000' }}>
            {`scroll: ${scrollRow()}`}
          </Text>
          <Text testID="status-leading" style={{ fontSize: 14, lineHeight: 20, color: '#000000' }}>
            {`leading: ${leadingRow()}`}
          </Text>
          <Text testID="status-badge" style={{ fontSize: 14, lineHeight: 20, color: '#000000' }}>
            {`badge: ${badgeRow()}`}
          </Text>
          <Text testID="status-gate" style={{ fontSize: 14, lineHeight: 20, color: '#000000' }}>
            {`gate: ${gate()}`}
          </Text>
          <Text testID="status-custom" style={{ fontSize: 14, lineHeight: 20, color: '#000000' }}>
            {`custom: ${customRow()}`}
          </Text>

          {/* Primary with icons — the 64dp icon-and-label row height; the
            real label spans ride this row. */}
          <Tabs
            items={[
              { id: 'home', label: 'Home', icon: 'home' },
              { id: 'favorites', label: 'Favorites', icon: 'favorite' },
              { id: 'profile', label: 'Profile', icon: 'person' },
            ]}
            value={iconRow()}
            onChange={id => iconRow.set(id)}
            testID="tb"
          />

          {/* Primary text-only — the 48dp row height. */}
          <Tabs
            items={[
              { id: 'one', label: 'One' },
              { id: 'two', label: 'Two' },
              { id: 'three', label: 'Three' },
            ]}
            value={textRow()}
            onChange={id => textRow.set(id)}
            testID="tt"
          />

          {/* Secondary — on-surface active content; a real span row. */}
          <Tabs
            variant="secondary"
            items={[
              { id: 'overview', label: 'Overview' },
              { id: 'specs', label: 'Specs' },
              { id: 'reviews', label: 'Reviews' },
            ]}
            value={secondaryRow()}
            onChange={id => secondaryRow.set(id)}
            testID="ts"
          />

          {/* Scrollable — content-width tabs behind the 52dp edge offset. */}
          <Tabs
            scrollable
            items={[
              { id: 'chocolate', label: 'Chocolate' },
              { id: 'vanilla', label: 'Vanilla' },
              { id: 'strawberry', label: 'Strawberry' },
              { id: 'pistachio', label: 'Pistachio' },
            ]}
            value={scrollRow()}
            onChange={id => scrollRow.set(id)}
            testID="tsc"
          />

          {/* Leading-icon composition (androidx LeadingIconTab). */}
          <Tabs
            items={[
              {
                id: 'map',
                label: 'Map',
                icon: 'search',
                iconPosition: 'leading',
              },
              {
                id: 'list',
                label: 'List',
                icon: 'settings',
                iconPosition: 'leading',
              },
            ]}
            value={leadingRow()}
            onChange={id => leadingRow.set(id)}
            testID="tl"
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
                icon: 'mail',
                badge: <Badge count={3} pin />,
                badgeLabel: badgeAnnouncement({ count: 3 }),
              },
              {
                id: 'alerts',
                label: 'Alerts',
                icon: 'bell',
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

          {/* Custom indicator slot (androidx `indicator`): the caller's pill
            replaces the default bar; the measured branch runs once the row
            reports its first layout, and the pre-layout fallback stays off. */}
          <Tabs
            items={[
              { id: 'favorites', label: 'Favorites' },
              { id: 'music', label: 'Music' },
              { id: 'playlists', label: 'Playlists' },
            ]}
            value={customRow()}
            onChange={id => customRow.set(id)}
            testID="tc"
            indicator={({ selectedIndex, tabPositions }) => {
              const pos = tabPositions.find(p => p.id === customRow())
              if (pos !== undefined) {
                return (
                  <Pill
                    testID="tc-indicator"
                    left={pos.x + pos.width / 4}
                    width={pos.width / 2}
                  />
                )
              }
              // Unmeasured first frame: distribute by slot so the marker
              // still renders (the recorded pre-layout branch).
              return (
                <View
                  style={{
                    position: 'absolute',
                    bottom: 0,
                    left: 0,
                    right: 0,
                    height: 4,
                    flexDirection: 'row',
                  }}
                >
                  <View style={{ flex: selectedIndex }} />
                  <Pill testID="tc-indicator-fallback" flex={1} />
                  <View style={{ flex: 2 - selectedIndex }} />
                </View>
              )
            }}
          />

          {/* Disabled gating: the ENABLED item of the SAME row is the
            positive control (checkbox false-pass precedent). */}
          <Tabs
            items={[
              { id: 'enabled-tab', label: 'Enabled' },
              { id: 'locked', label: 'Locked', disabled: true },
            ]}
            value={gate()}
            onChange={id => gate.set(id)}
            testID="tg"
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
