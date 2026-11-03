/**
 * Test fixture for tests/components/tabs/tabs.test.tsx — mirrors the other playground
 * component fixtures: the rebuilt Tabs across the two hub variants (primary /
 * secondary), the label-only vs icon-and-label row heights, the scrollable row,
 * the leading-icon composition (androidx LeadingIconTab), badge slots, per-item
 * disabled and the interaction machinery.
 *
 * EVIDENCE BOUNDARY (same approach as playground/fixtures/navigation-bar.tsx
 *): the headless API reads TEXT spans only, and the row's indicator,
 * divider, container and icons are Views/Canvas — every color assertion
 * therefore runs through resolver probes bound to the component's own
 * `tabColors` RESOLVER — the fixture binds the two trees
 * (`PRIMARY_NAVIGATION_TAB_TOKENS` / `SECONDARY_NAVIGATION_TAB_TOKENS`) in its
 * body and passes them in, the same required shape Tabs passes. That verifies the
 * resolver's VALUES and REACTIVITY, not
 * that the real nodes visually render those colors. The LABEL spans of the real rows
 * ARE readable — their color/size/weight assertions run on the real components.
 * Probes are queried as `id:<probeID> >> text:<probeID>` (a bare top-level Text
 * testID registers no span range — only nested texts do) and carry every
 * resolved value as the probe text's COLOR — the headless engine does not
 * populate span backgroundColor (verified dead mechanism). Behavior
 * (selection, gating) runs on the REAL components below. The sections sit in ONE
 * outer vertical Scroll (the navigation-drawer/search-view fixture precedent):
 * the headless 390×844 viewport resolves selectors only on screen or inside
 * scrollable content, and the probe wall + seven tab rows exceed the fold.
 * Nothing opens upward, so the scroll-clip fixture rule does not apply (the
 * tabs' own Scroll is horizontal and clips nothing above a content origin).
 */

import type {
  AnimatedColor,
  PrimaryNavigationTabTokenContract,
  SecondaryNavigationTabTokenContract,
} from '@teages/native-shell-material'

import {
  Badge,
  PRIMARY_NAVIGATION_TAB_TOKENS,
  SECONDARY_NAVIGATION_TAB_TOKENS,
  tabColors,
  Tabs,
  TABS_TOKEN_NAMES,
  useCompTokens,
  withAlpha,
} from '@teages/native-shell-material'
import { mount, Scroll, signal, Text, View } from 'nsh'
import { BaselineTheme } from '../../src/baseline-theme'

/**
 * The two trees `Tabs` binds (md.comp.primaryNavigationTab.* /
 * md.comp.secondaryNavigationTab.*) — built here in the body exactly as the
 * component does, so the probes resolve through the same registrations.
 */
function tabsTokenTrees() {
  return {
    primary: useCompTokens<PrimaryNavigationTabTokenContract>(
      TABS_TOKEN_NAMES.primary,
      PRIMARY_NAVIGATION_TAB_TOKENS,
    ),
    secondary: useCompTokens<SecondaryNavigationTabTokenContract>(
      TABS_TOKEN_NAMES.secondary,
      SECONDARY_NAVIGATION_TAB_TOKENS,
    ),
  }
}

/**
 * A text probe for one resolved color (spanStyle reads it via
 * `id:<id> >> text:<id>`); the resolved value rides the COLOR (see the header —
 * span backgroundColor is a dead mechanism headlessly). The animated leaves
 * (indicator) resolve to plain strings under the fixture theme; the closing
 * divider is the standalone component, probed in the divider suite.
 */
function Probe(props: { id: string, color: AnimatedColor }) {
  return (
    <View testID={props.id}>
      <Text style={{ fontSize: 12, lineHeight: 16, color: props.color }}>{props.id}</Text>
    </View>
  )
}

function DemoApp() {
  // The two component token trees the probes resolve through: bound here in
  // the body (a context read belongs in a component body) and passed to the
  // exported resolver — exactly what Tabs itself does.
  const tokens = tabsTokenTrees()
  const colors = (
    variant: 'primary' | 'secondary',
    state: { selected?: boolean, disabled?: boolean, interaction?: 'rest' | 'hover' | 'focus' | 'pressed' },
  ) => tabColors(variant, state, tokens)
  const iconRow = signal('home')
  const textRow = signal('one')
  const secondaryRow = signal('overview')
  const scrollRow = signal('chocolate')
  const leadingRow = signal('map')
  const badgeRow = signal('mail')
  const gate = signal('enabled-tab')

  return (
    <View style={{ flex: 1, backgroundColor: '#ffffff' }}>
      <Scroll style={{ flex: 1 }}>
        <View style={{ flexDirection: 'column', padding: 16, rowGap: 10 }}>
          {/* Resolver probes — the primary set's enabled rows (see the
            header's evidence boundary). */}
          <Probe id="probe-p-active-label" color={colors('primary', { selected: true }).label} />
          <Probe id="probe-p-inactive-label" color={colors('primary', { selected: false }).label} />
          <Probe id="probe-p-active-icon" color={colors('primary', { selected: true }).icon} />
          <Probe id="probe-p-inactive-icon" color={colors('primary', { selected: false }).icon} />
          <Probe id="probe-p-indicator" color={colors('primary', { selected: true }).indicator} />
          {/* State layers: active primary / inactive on-surface; the
            PRESSED row is primary in BOTH states (the swapped pressed
            pair) — ripple = pressed layer at the pressed alpha. */}
          <Probe
            id="probe-p-state-layer-active"
            color={colors('primary', { selected: true }).stateLayer}
          />
          <Probe
            id="probe-p-state-layer-inactive"
            color={colors('primary', { selected: false }).stateLayer}
          />
          <Probe
            id="probe-p-pressed-layer"
            color={colors('primary', { selected: false }).pressedLayer}
          />
          <Probe id="probe-p-ripple-active" color={colors('primary', { selected: true }).ripple} />
          <Probe
            id="probe-p-ripple-inactive"
            color={colors('primary', { selected: false }).ripple}
          />
          <Probe
            id="probe-p-hover-background-active"
            color={colors('primary', { selected: true }).hoverBackground}
          />
          <Probe
            id="probe-p-hover-background-inactive"
            color={colors('primary', { selected: false }).hoverBackground}
          />
          <Probe
            id="probe-p-focus-background-active"
            color={colors('primary', { selected: true }).focusBackground}
          />
          {/* The state-layer OPACITY tokens (`<state>.stateLayer.opacity`):
            spanStyle reads colors only, so the resolved opacity is encoded
            through `withAlpha(layer, opacity)` — the same composite the
            hover background and the ripple use. */}
          <Probe
            id="probe-p-hover-opacity"
            color={withAlpha(
              colors('primary', { selected: true }).stateLayer,
              colors('primary', { selected: true }).stateLayerOpacity,
            )}
          />
          <Probe
            id="probe-p-pressed-opacity"
            color={withAlpha(
              colors('primary', { selected: true }).pressedLayer,
              colors('primary', { selected: true }).pressedOpacity,
            )}
          />
          {/* The interaction content rows: the inactive tab darkens to
            on-surface under ANY interaction; the active stays primary. */}
          <Probe
            id="probe-p-inactive-hover-label"
            color={colors('primary', { selected: false, interaction: 'hover' }).label}
          />
          <Probe
            id="probe-p-inactive-focus-label"
            color={colors('primary', { selected: false, interaction: 'focus' }).label}
          />
          <Probe
            id="probe-p-inactive-pressed-label"
            color={colors('primary', { selected: false, interaction: 'pressed' }).label}
          />
          <Probe
            id="probe-p-active-pressed-label"
            color={colors('primary', { selected: true, interaction: 'pressed' }).label}
          />
          <Probe
            id="probe-p-inactive-hover-background"
            color={colors('primary', { selected: false, interaction: 'hover' }).hoverBackground}
          />
          {/* The secondary set: on-surface active content (the spec change),
            one on-surface layer set for both states. */}
          <Probe id="probe-sec-active-label" color={colors('secondary', { selected: true }).label} />
          <Probe
            id="probe-sec-inactive-label"
            color={colors('secondary', { selected: false }).label}
          />
          <Probe id="probe-sec-active-icon" color={colors('secondary', { selected: true }).icon} />
          <Probe id="probe-sec-state-layer" color={colors('secondary', { selected: true }).stateLayer} />
          <Probe id="probe-sec-pressed-layer" color={colors('secondary', { selected: true }).pressedLayer} />
          <Probe id="probe-sec-ripple" color={colors('secondary', { selected: true }).ripple} />
          <Probe
            id="probe-sec-hover-background"
            color={colors('secondary', { selected: true }).hoverBackground}
          />
          {/* The disabled projection (no hub rows): the state's rest
            content colors at md.sys 0.38, indicator undimmed. */}
          <Probe
            id="probe-disabled-label"
            color={colors('primary', { selected: false, disabled: true }).label}
          />
          <Probe
            id="probe-disabled-active-label"
            color={colors('primary', { selected: true, disabled: true }).label}
          />
          <Probe
            id="probe-disabled-indicator"
            color={colors('primary', { selected: true, disabled: true }).indicator}
          />
          <Probe
            id="probe-disabled-sec-label"
            color={colors('secondary', { selected: true, disabled: true }).label}
          />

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
            panelId="panel-icon"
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
            iconless inline anchor; the counts are real spans. */}
          <Tabs
            items={[
              {
                id: 'mail',
                label: 'Mail',
                icon: 'mail',
                badge: <Badge count={3} />,
              },
              {
                id: 'alerts',
                label: 'Alerts',
                icon: 'bell',
                badge: <Badge dot />,
              },
              { id: 'inbox', label: 'Inbox', badge: <Badge count={2} /> },
            ]}
            value={badgeRow()}
            onChange={id => badgeRow.set(id)}
            testID="tb2"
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
