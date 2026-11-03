/**
 * Test fixture for tests/components/navigation-bar/navigation-bar.test.tsx — mirrors the other
 * playground component fixtures: the rebuilt NavigationBar across selection, the
 * active icon pair, labels, badges, per-item disabled/alwaysShowLabel and the
 * interaction machinery. The short-bar wave adds the horizontal-item
 * (iconPosition "start") bar on the centered arrangement and its resolver
 * probes.
 *
 * EVIDENCE BOUNDARY (same approach as playground/fixtures/checkbox.tsx): the
 * headless API reads TEXT spans only, and the bar's pill, container and icons
 * are Views/Canvas — every color assertion therefore runs through resolver
 * probes bound to the component's own `navigationBarItemColors` RESOLVER. That
 * verifies the resolver's VALUES and REACTIVITY, not that the real nodes
 * visually render those colors. The LABEL spans of the real bars ARE readable — their
 * color/size/weight assertions run on the real components. Probes are queried as
 * `id:<probeID> >> text:<probeID>` (a bare top-level Text testID registers no
 * span range — only nested texts do) and carry every resolved value as the probe
 * text's COLOR — the headless engine does not populate span backgroundColor
 * (verified dead mechanism). Behavior (selection, gating, label
 * visibility) runs on the REAL components below. No Scroll anywhere — nothing
 * opens upward, so the scroll-clip fixture rule does not apply.
 */

import type { AnimatedColor, NavigationBarTokenContract } from '@teages/native-shell-material'

import {
  Badge,
  NAVIGATION_BAR_TOKEN_NAME,
  NAVIGATION_BAR_TOKENS,
  NavigationBar,
  navigationBarItemColors,
  useCompTokens,
} from '@teages/native-shell-material'
import { mount, signal, Text, View } from 'nsh'
import { BaselineTheme } from '../../src/baseline-theme'

/**
 * A text probe for one resolved color (spanStyle reads it via
 * `id:<id> >> text:<id>`); the resolved value rides the COLOR (see the header —
 * span backgroundColor is a dead mechanism headlessly). The probe Text's
 * `color` is an animatable slot, so an AnimatedNode override flows through
 * the probe exactly as through the real items.
 */
function Probe(props: { id: string, color: AnimatedColor }) {
  return (
    <View testID={props.id}>
      <Text style={{ fontSize: 12, lineHeight: 16, color: props.color }}>{props.id}</Text>
    </View>
  )
}

function DemoApp() {
  // The bar's own token tree, bound in this fixture body exactly as the
  // component binds it (the probes then read the same resolved values).
  const tokens = useCompTokens<NavigationBarTokenContract>(
    NAVIGATION_BAR_TOKEN_NAME,
    NAVIGATION_BAR_TOKENS,
  )
  const itemColors = (state: Parameters<typeof navigationBarItemColors>[0]) =>
    navigationBarItemColors(state, tokens)
  const value = signal('home')
  const five = signal('one')
  const horizontal = signal('inbox')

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

        {/* Resolver probes — enabled states (see the header's evidence
            boundary): the flexible set's colors. */}
        <Probe id="probe-active-indicator" color={itemColors({ selected: true }).indicator} />
        <Probe id="probe-active-icon" color={itemColors({ selected: true }).icon} />
        <Probe id="probe-active-label" color={itemColors({ selected: true }).label} />
        <Probe id="probe-inactive-icon" color={itemColors({ selected: false }).icon} />
        <Probe id="probe-inactive-label" color={itemColors({ selected: false }).label} />
        <Probe id="probe-state-layer" color={itemColors({ selected: true }).stateLayer} />
        <Probe id="probe-ripple" color={itemColors({ selected: true }).ripple} />
        <Probe
          id="probe-hover-background"
          color={itemColors({ selected: true }).hoverBackground}
        />
        <Probe
          id="probe-focus-background"
          color={itemColors({ selected: true }).focusBackground}
        />

        {/* Resolver probes — the START-icon (horizontal) item's label:
            androidx selectedTextColorStartIconPosition resolves a selected
            start label to the ACTIVE ICON color (on-secondary-container). */}
        <Probe
          id="probe-start-active-label"
          color={itemColors({ selected: true, iconPositionStart: true }).label}
        />
        <Probe
          id="probe-start-inactive-label"
          color={itemColors({ selected: false, iconPositionStart: true }).label}
        />

        {/* Resolver probes — the disabled treatment (androidx: the
            inactive content colors at 0.38, indicator undimmed even on a
            selected disabled item) */}
        <Probe id="probe-disabled-icon" color={itemColors({ selected: false, disabled: true }).icon} />
        <Probe id="probe-disabled-label" color={itemColors({ selected: false, disabled: true }).label} />
        <Probe
          id="probe-disabled-selected-indicator"
          color={itemColors({ selected: true, disabled: true }).indicator}
        />
        <Probe
          id="probe-disabled-selected-icon"
          color={itemColors({ selected: true, disabled: true }).icon}
        />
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
            badge: <Badge count={3} />,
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
    </View>
  )
}

mount(() => (
  <BaselineTheme>
    <DemoApp />
  </BaselineTheme>
))
