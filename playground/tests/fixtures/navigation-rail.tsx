/**
 * Test fixture for tests/components/navigation-rail/navigation-rail.test.tsx — a screen exercising the
 * rebuilt navigation rail across collapsed (narrow/wide, header, center
 * alignment, label fade) and expanded (standard/modal) variants, plus probe
 * Texts bound to navigationRailItemColors (icons and indicators draw on
 * Canvas/Views, unreadable by spanStyle). Lives in playground/.
 */

import type { AnimatedColor, NavigationRailItem, NavigationRailOrientation, NavigationRailTokenContract } from '@teages/native-shell-material'
import type { JSX } from 'nsh'

import { Fab, NAVIGATION_RAIL_TOKEN_NAME, NAVIGATION_RAIL_TOKENS, NavigationRail, navigationRailItemColors, useCompTokens } from '@teages/native-shell-material'
import { mount, Scroll, signal, Text, View } from 'nsh'
import { BaselineTheme } from '../../src/baseline-theme'

const ITEMS: NavigationRailItem[] = [
  // activeIcon exercises the filled/outlined pair fallback (no filled
  // variants exist in the procedural stroke set — check-circle stands in).
  { id: 'inbox', label: 'Inbox', icon: 'mail' },
  {
    id: 'starred',
    label: 'Starred',
    icon: 'star',
    activeIcon: 'check-circle',
  },
  { id: 'settings', label: 'Settings', icon: 'settings' },
]
const IDS = ITEMS.map(i => i.id)

function Caption(props: { children: string }) {
  return <Text style={{ fontSize: 14, lineHeight: 20, color: '#000000' }}>{props.children}</Text>
}

/** Press counter Text for one destination of one section. */
function Count(props: { id: string, counts: () => Record<string, number> }) {
  return (
    <Text testID={`c-${props.id}`} style={{ fontSize: 14, lineHeight: 20, color: '#000000' }}>
      {props.counts()[props.id] ?? 0}
    </Text>
  )
}

/**
 * Probe Texts bound to the colors resolver (light-scheme pins; the real
 * rail spans cover the reactive theme-switch assertions).
 */
function ProbeRow(props: { id: string, selected: boolean, orientation: NavigationRailOrientation }) {
  // The rail's own token tree, bound as the rail binds it.
  const tokens = useCompTokens<NavigationRailTokenContract>(
    NAVIGATION_RAIL_TOKEN_NAME,
    NAVIGATION_RAIL_TOKENS,
  )
  const c = () =>
    navigationRailItemColors({ selected: props.selected, orientation: props.orientation }, tokens)
  // The probe Text's `color` is an animatable slot, so an AnimatedNode
  // override flows through the probe exactly as through the real items.
  const probe = (slot: string, color: () => AnimatedColor): JSX.Element => (
    <View testID={`p-${props.id}-${slot}`}>
      <Text style={{
        fontSize: 14,
        lineHeight: 20,
        color: color(),
      }}
      >
        {`p-${props.id}-${slot}`}
      </Text>
    </View>
  )
  return (
    <View style={{ flexDirection: 'row', columnGap: 8 }}>
      {probe('icon', () => c().icon)}
      {probe('label', () => c().label)}
      {probe('indicator', () => c().indicator)}
      {probe('state', () => c().stateLayer)}
      {/* The per-interaction rows: each pre-composited background/ripple. */}
      {probe('hover', () => c().hoverBackground)}
      {probe('focus', () => c().focusBackground)}
      {probe('ripple', () => c().ripple)}
    </View>
  )
}

function NavigationRailDemoApp() {
  const v1 = signal('inbox')
  const v2 = signal('starred')
  const v3 = signal('inbox')
  const v5 = signal('inbox')
  const counts = signal<Record<string, number>>({})
  const fabCount = signal(0)
  const bump = (id: string) => counts.update(c => ({ ...c, [id]: (c[id] ?? 0) + 1 }))

  // The four axes: orientation override, dismissible modal, responsive and
  // bottom alignment. The frame signals are the only headless geometry
  // observers (onLayout captions).
  const v7 = signal('inbox')
  const modalOpen = signal(false)
  const modalDismissals = signal(0)
  const responsiveOpen = signal(false)
  const responsiveDismissals = signal(0)
  const horizontalFrame = signal('0x0')
  const responsiveFrame = signal('0x0')

  return (
    <Scroll style={{ flex: 1, backgroundColor: '#ffffff' }}>
      <View style={{ flexDirection: 'column', rowGap: 24, padding: 16 }}>
        {/* 1 — collapsed narrow (default): press counters + selection colors */}
        <Caption>Collapsed narrow (default)</Caption>
        <View style={{ flexDirection: 'row', height: 300, columnGap: 16 }}>
          <NavigationRail
            items={ITEMS}
            value={v1()}
            onChange={(id) => {
              v1.set(id)
              bump(`s1-${id}`)
            }}
            testID="r1"
          />
          <View style={{ flexDirection: 'column', rowGap: 8 }}>
            <Each of={IDS} key={id => id}>
              {id => <Count id={`s1-${id()}`} counts={() => counts()} />}
            </Each>
          </View>
        </View>

        {/* 2 — collapsed wide (96) with a header FAB slot. Row height 400:
            44 top space + 40 FAB + 40 header gap + 3×64 items + 2×4 gaps
            + 4 bottom must fit, or headless shown() clips the last label. */}
        <Caption>Collapsed wide + header FAB</Caption>
        <View style={{ flexDirection: 'row', height: 400, columnGap: 16 }}>
          <NavigationRail
            items={ITEMS}
            value={v2()}
            onChange={(id) => {
              v2.set(id)
              bump(`s2-${id}`)
            }}
            width="wide"
            header={(
              <Fab
                size="medium"
                icon="add"
                accessibilityLabel="Compose"
                testID="r2-fab"
                onPress={() => fabCount.update(n => n + 1)}
              />
            )}
            testID="r2"
          />
          <View style={{ flexDirection: 'column', rowGap: 8 }}>
            <Text testID="c-fab" style={{ fontSize: 14, lineHeight: 20, color: '#000000' }}>
              {fabCount()}
            </Text>
          </View>
        </View>

        {/* 3 — expanded (standard): side-by-side items, label-large */}
        <Caption>Expanded standard</Caption>
        <View style={{ flexDirection: 'row', height: 300, columnGap: 16 }}>
          <NavigationRail
            items={ITEMS}
            value={v3()}
            onChange={(id) => {
              v3.set(id)
              bump(`s3-${id}`)
            }}
            variant="expanded"
            testID="r3"
          />
          <View style={{ flexDirection: 'column', rowGap: 8 }}>
            <Each of={IDS} key={id => id}>
              {id => <Count id={`s3-${id()}`} counts={() => counts()} />}
            </Each>
          </View>
        </View>

        {/* 4 — expanded modal styling (the caller hosts the overlay) */}
        <Caption>Expanded modal</Caption>
        <View style={{ flexDirection: 'row', height: 300, columnGap: 16 }}>
          <NavigationRail items={ITEMS} value={v3()} variant="expanded" modal testID="r4" />
        </View>

        {/* 5 — center-aligned destination group */}
        <Caption>Center aligned</Caption>
        <View style={{ flexDirection: 'row', height: 360, columnGap: 16 }}>
          <NavigationRail
            items={ITEMS}
            value={v5()}
            onChange={(id) => {
              v5.set(id)
              bump(`s5-${id}`)
            }}
            alignment="center"
            testID="r5"
          />
        </View>

        {/* 6 — labels hidden on unselected items */}
        <Caption>Labels only on selection</Caption>
        <View style={{ flexDirection: 'row', height: 300, columnGap: 16 }}>
          <NavigationRail items={ITEMS} value={v1()} alwaysShowLabel={false} testID="r6" />
        </View>

        {/* 7 — orientation API: variant collapsed + orientation horizontal
             must use the expanded container (220–360) and the horizontal
             item set (label-large). This is the naming-collision fix: the
             old code derived "horizontal" from variant === "expanded". */}
        <Caption>Orientation horizontal (collapsed variant)</Caption>
        <View style={{ flexDirection: 'row', height: 300, columnGap: 16 }}>
          <View
            onLayout={e => horizontalFrame.set(`${Math.round(e.size.width)}x${Math.round(e.size.height)}`)}
          >
            <NavigationRail
              items={ITEMS}
              value={v7()}
              onChange={id => v7.set(id)}
              variant="collapsed"
              orientation="horizontal"
              testID="r7"
            />
          </View>
          <Text testID="r7-frame" style={{ fontSize: 14, lineHeight: 20, color: '#000000' }}>
            {`ori ${horizontalFrame()}`}
          </Text>
        </View>

        {/* 8 — dismissible modal: a menu trigger opens the rail over a
             scrim; scrim tap / Escape dismiss; item presses do not. */}
        <Caption>Dismissible modal</Caption>
        <View style={{ flexDirection: 'row', height: 420, columnGap: 16 }}>
          <View testID="mx-body" style={{ flex: 1, flexDirection: 'column', rowGap: 8 }}>
            <View
              role="button"
              accessibilityLabel="Open navigation rail"
              testID="mx-open"
              onPress={() => modalOpen.set(true)}
              style={{ padding: 8, backgroundColor: '#eeeeee', alignSelf: 'flex-start' }}
            >
              <Text style={{ fontSize: 14, lineHeight: 20, color: '#000000' }}>Open rail</Text>
            </View>
            <Text testID="mx-dismissals" style={{ fontSize: 14, lineHeight: 20, color: '#000000' }}>
              {`dismissals ${modalDismissals()}`}
            </Text>
          </View>
          <NavigationRail
            items={ITEMS}
            value={v3()}
            onChange={id => v3.set(id)}
            dismissible
            open={modalOpen()}
            onDismiss={() => {
              modalDismissals.update(n => n + 1)
              modalOpen.set(false)
            }}
            testID="mx"
          />
        </View>

        {/* 9 — responsive: width class drives the presentation. Compact
             hides the inline rail; the menu trigger opens the modal. */}
        <Caption>Responsive</Caption>
        <View style={{ flexDirection: 'row', height: 360, columnGap: 16 }}>
          <NavigationRail
            items={ITEMS}
            value={v5()}
            onChange={id => v5.set(id)}
            responsive
            open={responsiveOpen()}
            onDismiss={() => {
              responsiveDismissals.update(n => n + 1)
              responsiveOpen.set(false)
            }}
            onLayout={e =>
              responsiveFrame.set(`${Math.round(e.size.width)}x${Math.round(e.size.height)}`)}
            testID="rc"
          />
          <View style={{ flexDirection: 'column', rowGap: 8 }}>
            <View
              role="button"
              accessibilityLabel="Open responsive navigation rail"
              testID="rc-menu"
              onPress={() => responsiveOpen.set(true)}
              style={{ padding: 8, backgroundColor: '#eeeeee', alignSelf: 'flex-start' }}
            >
              <Text style={{ fontSize: 14, lineHeight: 20, color: '#000000' }}>Menu</Text>
            </View>
            <Text testID="rc-frame" style={{ fontSize: 14, lineHeight: 20, color: '#000000' }}>
              {`rail ${responsiveFrame()}`}
            </Text>
            <Text testID="rc-dismissals" style={{ fontSize: 14, lineHeight: 20, color: '#000000' }}>
              {`dismissals ${responsiveDismissals()}`}
            </Text>
          </View>
        </View>

        {/* 10 — bottom alignment (androidx Arrangement.Bottom; hub lists
             top/center only — recorded as an androidx extension). */}
        <Caption>Bottom aligned</Caption>
        <View style={{ flexDirection: 'row', height: 360, columnGap: 16 }}>
          <NavigationRail
            items={ITEMS}
            value={v5()}
            onChange={id => v5.set(id)}
            alignment="bottom"
            testID="r8"
          />
        </View>

        {/* Colors resolver probes (icon/indicator/state ride these, not the
            Canvas icons; labels also come from the real rail spans) */}
        <Caption>Item colors</Caption>
        <View style={{ flexDirection: 'column', rowGap: 8 }}>
          <ProbeRow id="vs" selected orientation="vertical" />
          <ProbeRow id="vi" selected={false} orientation="vertical" />
          <ProbeRow id="hs" selected orientation="horizontal" />
          <ProbeRow id="hi" selected={false} orientation="horizontal" />
        </View>
      </View>
    </Scroll>
  )
}

mount(() => (
  <BaselineTheme>
    <NavigationRailDemoApp />
  </BaselineTheme>
))
