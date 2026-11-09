/**
 * Colours and typography are DECLARED in the component's `tokens.ts` and
 * resolved by the token suite; this fixture renders behavior only (no probe
 * Texts). Painted pixels stay with `tools/catalog-visual.mts`.
 *
 * Colours and typography are DECLARED in the component's `tokens.ts` and
 * resolved by the token suite; this fixture renders behavior only (no probe
 * Texts). Painted pixels stay with `tools/catalog-visual.mts`.
 */

import { mount, signal, Text, View } from 'nsh'
import {
  Badge,
  badgeAnnouncement,
  NavigationBar,
} from '../../src/index'
import { BaselineTheme } from './test-theme'

/**
 * A text probe for one resolved color (spanStyle reads it via
 * `id:<id> >> text:<id>`); the resolved value rides the COLOR (see the header —
 * span backgroundColor is a dead mechanism headlessly). The probe Text's
 * `color` is an animatable slot, so an AnimatedNode override flows through
 * the probe exactly as through the real items.
 */
function DemoApp() {
  const value = signal('home')
  const five = signal('one')
  const horizontal = signal('inbox')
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
        {/* Behavior captions (press an item → the caption tracks it) */}
        <Text testID="status-main" style={{ fontSize: 14, lineHeight: 20, color: '#000000' }}>
          {`main: ${value()}`}
        </Text>
        <Text testID="status-five" style={{ fontSize: 14, lineHeight: 20, color: '#000000' }}>
          {`five: ${five()}`}
        </Text>
        <Text testID="status-horizontal" style={{ fontSize: 14, lineHeight: 20, color: '#000000' }}>
          {`horizontal: ${horizontal()}`}
        </Text>
        <Text testID="status-badges" style={{ fontSize: 14, lineHeight: 20, color: '#000000' }}>
          {`badges: ${badges()}`}
        </Text>

        {/* Resolver probes — enabled states (see the header's evidence
            boundary): the flexible set's colors. */}

        {/* Resolver probes — the START-icon (horizontal) item's label:
            androidx selectedTextColorStartIconPosition resolves a selected
            start label to the ACTIVE ICON color (on-secondary-container). */}

        {/* Resolver probes — the disabled treatment (androidx: the
            inactive content colors at 0.38, indicator undimmed even on a
            selected disabled item) */}
      </View>

      {/* The primary fixture: 4 destinations, the active icon pair on
          "Favorites", real selection */}
      <NavigationBar
        items={[
          { id: 'home', label: 'Home', icon: 'home' },
          { id: 'search', label: 'Search', icon: 'search' },
          {
            id: 'favorites',
            label: 'Favorites',
            icon: 'favorite',
            activeIcon: 'star',
          },
          { id: 'alerts', label: 'Alerts', icon: 'bell' },
        ]}
        value={value()}
        onChange={id => value.set(id)}
        testID="nb"
      />

      {/* Five destinations (the hub's maximum): a badge slot, an
          alwaysShowLabel=false item and a disabled item. */}
      <NavigationBar
        items={[
          { id: 'one', label: 'One', icon: 'home' },
          { id: 'two', label: 'Two', icon: 'search' },
          {
            id: 'three',
            label: 'Three',
            icon: 'mail',
            badge: <Badge count={3} pin />,
          },
          {
            id: 'four',
            label: 'Four',
            icon: 'star',
            alwaysShowLabel: false,
          },
          {
            id: 'five',
            label: 'Five',
            icon: 'settings',
            disabled: true,
          },
        ]}
        value={five()}
        onChange={id => five.set(id)}
        testID="nb5"
      />

      {/* The short bar with HORIZONTAL items (md.comp.nav-bar.item
          .horizontal.*) on the centered arrangement: 4 destinations → the
          group spans 70% of the bar. The active icon pair rides on
          "Saved"; start items always show labels (the default). */}
      <NavigationBar
        items={[
          {
            id: 'inbox',
            label: 'Inbox',
            icon: 'mail',
            iconPosition: 'start',
          },
          {
            id: 'saved',
            label: 'Saved',
            icon: 'favorite',
            iconPosition: 'start',
            activeIcon: 'star',
          },
          {
            id: 'trips',
            label: 'Trips',
            icon: 'event',
            iconPosition: 'start',
            // The ShortNavigationBarItem contract overrides it: start-icon
            // items always display their label (ShortNavigationBar.kt:222-223).
            alwaysShowLabel: false,
          },
          {
            id: 'profile',
            label: 'Profile',
            icon: 'person',
            iconPosition: 'start',
          },
        ]}
        arrangement="centered"
        value={horizontal()}
        onChange={id => horizontal.set(id)}
        testID="nbh"
      />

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
            icon: 'mail',
            badge: <Badge count={7} pin />,
            badgeLabel: badgeAnnouncement({ count: 7 }),
          },
          {
            id: 'updates',
            label: 'Updates',
            icon: 'bell',
            badge: <Badge dot pin />,
            badgeLabel: badgeAnnouncement({ dot: true }),
          },
          {
            id: 'library',
            label: 'Library',
            icon: 'star',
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
