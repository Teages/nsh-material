/**
 * Test fixture for tests/components/navigation-rail/navigation-rail.test.tsx — a screen exercising the
 * rebuilt navigation rail across collapsed (narrow/wide, header, center
 * alignment, label fade) and expanded (standard/modal) variants, plus probe
 * Texts bound to navigationRailItemColors (icons and indicators draw on
 * Canvas/Views, unreadable by spanStyle). The newer demos cover the badge
 * contract, the disabled channel, the built-in menu, the roving focus and the
 * native modal layer's background reachability. Lives in tests/fixtures/.
 */

import type { ViewRef } from 'nsh'
import type { NavigationRailItem } from '../../src/index'

import { mount, Scroll, signal, Text, View } from 'nsh'
import { Badge, badgeAnnouncement, Fab, NavigationRail } from '../../src/index'
import { BaselineTheme } from './test-theme'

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

/** Naming: a descriptive item label override. */
const A11Y_ITEMS: NavigationRailItem[] = [
  {
    id: 'recent',
    label: 'Recent',
    accessibilityLabel: 'Recent images',
    icon: 'image',
  },
  { id: 'archived', label: 'Archived', icon: 'settings' },
]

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
  const modalPicked = signal('none')
  const responsiveOpen = signal(false)
  const responsiveDismissals = signal(0)
  // The built-in menu affordance (reports the toggle; the variant stays the
  // caller's), the disabled channel's pick, and the focus-scope probe.
  const menuOpen = signal(false)
  const menuPresses = signal(0)
  const disabledOpen = signal(false)
  const disabledPicked = signal('none')
  const bgFocused = signal(false)
  // The caller-supplied header (row #3): the caller names its own element and
  // hands the rail that ref; the rail orders it menu → header → first item.
  const headerOpen = signal(false)
  const headerPresses = signal(0)
  const headerFocused = signal(false)
  // R27 row #8: the caller runs its own collapsed↔extended FAB transition
  // from the rail's effective expansion via the header render callback.
  const cbVariant = signal<'collapsed' | 'expanded'>('collapsed')
  const cbValue = signal('inbox')
  const cbPicked = signal('none')
  const bothOpen = signal(false)
  const bothMenuPresses = signal(0)
  const bothHeaderFocused = signal(false)
  let headerNode: ViewRef | undefined
  let bothHeaderNode: ViewRef | undefined
  // The badge rows are built INSIDE the theme: an item badge element is a
  // component call at creation (nsh JSX), so a module-level <Badge> would run
  // outside the provider.
  const badgeItems = (): NavigationRailItem[] => [
    {
      id: 'inbox',
      label: 'Inbox',
      icon: 'mail',
      badge: <Badge count={7} pin />,
      badgeLabel: badgeAnnouncement({ count: 7 }),
    },
    {
      id: 'starred',
      label: 'Starred',
      icon: 'star',
      badge: <Badge dot pin />,
      badgeLabel: badgeAnnouncement({ dot: true }),
    },
    {
      id: 'settings',
      label: 'Settings',
      icon: 'settings',
      badge: <Badge count={0} pin />,
      badgeLabel: badgeAnnouncement({ count: 0 }),
    },
  ]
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
                size="regular"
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

        {/* 2b — header render callback (row #8): the caller reads the rail's
            effective expansion and drives its own FAB transition; a caller
            toggle flips the variant, and the callback re-renders from the
            same state (the rail owns no FAB). */}
        <Caption>Header render callback (caller-owned transition)</Caption>
        <View style={{ flexDirection: 'row', height: 300, columnGap: 16 }}>
          <NavigationRail
            items={ITEMS}
            value={cbValue()}
            onChange={(id) => {
              cbValue.set(id)
              cbPicked.set(id)
            }}
            variant={cbVariant()}
            header={state => (
              <Text testID="r8-header" style={{ fontSize: 14, lineHeight: 20, color: '#000000' }}>
                {state.expanded
                  ? 'extended'
                  : 'collapsed'}
              </Text>
            )}
            testID="r8-cb"
          />
          <View style={{ flexDirection: 'column', rowGap: 8 }}>
            <View
              role="button"
              accessibilityLabel="Toggle rail expansion"
              testID="r8-toggle"
              onPress={() => cbVariant.update(v => v === 'collapsed'
                ? 'expanded'
                : 'collapsed')}
              style={{ padding: 8, backgroundColor: '#eeeeee', alignSelf: 'flex-start' }}
            >
              <Text style={{ fontSize: 14, lineHeight: 20, color: '#000000' }}>Toggle variant</Text>
            </View>
            <Text testID="r8-picked" style={{ fontSize: 14, lineHeight: 20, color: '#000000' }}>
              {`r8 picked:${cbPicked()}`}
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
            onLayout={({ bounds: b }) => horizontalFrame.set(`${Math.round(b.size.width)}x${Math.round(b.size.height)}`)}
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
            <Text testID="mx-picked" style={{ fontSize: 14, lineHeight: 20, color: '#000000' }}>
              {`picked ${modalPicked()}`}
            </Text>
          </View>
          <NavigationRail
            items={ITEMS}
            value={v3()}
            onChange={(id) => {
              v3.set(id)
              modalPicked.set(id)
            }}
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
            onLayout={({ bounds: b }) =>
              responsiveFrame.set(`${Math.round(b.size.width)}x${Math.round(b.size.height)}`)}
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

        {/* A11y naming: a descriptive accessibilityLabel override. */}
        <Caption>Accessible naming</Caption>
        <View style={{ flexDirection: 'row', height: 200, columnGap: 16 }}>
          <NavigationRail items={A11Y_ITEMS} value="recent" testID="ra" />
        </View>

        {/* Badge contract: the collapsed icon corner and the expanded
            label-side anchor, with the spoken badge text composed after the
            destination in the item's ONE name. */}
        <Caption>Badge destinations (collapsed + expanded)</Caption>
        <View style={{ flexDirection: 'row', height: 300, columnGap: 16 }}>
          <NavigationRail items={badgeItems()} value="inbox" testID="rb" />
          <NavigationRail items={badgeItems()} value="inbox" variant="expanded" testID="rbx" />
        </View>

        {/* Disabled channel: the androidx `enabled=false` row is inert, spoken
            disabled, skipped by the arrows, and the content dims by 0.38. The
            modal form gives the test a deterministic initial focus (the first
            enabled destination) without depending on the page's Tab order. */}
        <Caption>Disabled destination (dismissible)</Caption>
        <View style={{ flexDirection: 'row', height: 360, columnGap: 16 }}>
          <View testID="rd-body" style={{ flex: 1, flexDirection: 'column', rowGap: 8 }}>
            <View
              role="button"
              accessibilityLabel="Open disabled rail"
              testID="rd-open"
              onPress={() => disabledOpen.set(true)}
              style={{ padding: 8, backgroundColor: '#eeeeee', alignSelf: 'flex-start' }}
            >
              <Text style={{ fontSize: 14, lineHeight: 20, color: '#000000' }}>Open disabled rail</Text>
            </View>
            <Text testID="rd-picked" style={{ fontSize: 14, lineHeight: 20, color: '#000000' }}>
              {`rd picked:${disabledPicked()}`}
            </Text>
          </View>
          <NavigationRail
            items={[
              { id: 'inbox', label: 'Inbox', icon: 'mail' },
              {
                id: 'archived',
                label: 'Archived',
                icon: 'settings',
                disabled: true,
              },
              { id: 'settings', label: 'Settings', icon: 'settings' },
            ]}
            value="inbox"
            onChange={id => disabledPicked.set(id)}
            dismissible
            open={disabledOpen()}
            onDismiss={() => disabledOpen.set(false)}
            testID="rd"
          />
        </View>

        {/* Built-in menu: the documented menu glyph reports the toggle; the
            caller keeps the variant. The dismissible form also exercises the
            overlay's initial focus landing on the menu. */}
        <Caption>Built-in menu (dismissible)</Caption>
        <View style={{ flexDirection: 'row', height: 360, columnGap: 16 }}>
          <View testID="rm-body" style={{ flex: 1, flexDirection: 'column', rowGap: 8 }}>
            <View
              role="button"
              accessibilityLabel="Open menu rail"
              testID="rm-open"
              onPress={() => menuOpen.set(true)}
              style={{ padding: 8, backgroundColor: '#eeeeee', alignSelf: 'flex-start' }}
            >
              <Text style={{ fontSize: 14, lineHeight: 20, color: '#000000' }}>Open rail menu</Text>
            </View>
            <Text testID="rm-presses" style={{ fontSize: 14, lineHeight: 20, color: '#000000' }}>
              {`menu presses:${menuPresses()}`}
            </Text>
          </View>
          <NavigationRail
            items={ITEMS}
            value={v3()}
            onChange={id => v3.set(id)}
            dismissible
            open={menuOpen()}
            onDismiss={() => menuOpen.set(false)}
            menu={{
              onClick: () => menuPresses.update(n => n + 1),
            }}
            testID="rm"
          />
        </View>

        {/* Caller-supplied header (row #3): the caller creates the ref on its
            own header element and passes it as `headerRef`; the initial focus
            order is menu → header → first destination. */}
        <Caption>Caller header (dismissible)</Caption>
        <View style={{ flexDirection: 'row', height: 360, columnGap: 16 }}>
          <View testID="rh-body" style={{ flex: 1, flexDirection: 'column', rowGap: 8 }}>
            <View
              role="button"
              accessibilityLabel="Open header rail"
              testID="rh-open"
              onPress={() => headerOpen.set(true)}
              style={{ padding: 8, backgroundColor: '#eeeeee', alignSelf: 'flex-start' }}
            >
              <Text style={{ fontSize: 14, lineHeight: 20, color: '#000000' }}>Open header rail</Text>
            </View>
            <Text testID="rh-focus" style={{ fontSize: 14, lineHeight: 20, color: '#000000' }}>
              {`rh-focus:${headerFocused()
                ? 'yes'
                : 'no'}`}
            </Text>
            <Text testID="rh-presses" style={{ fontSize: 14, lineHeight: 20, color: '#000000' }}>
              {`header presses:${headerPresses()}`}
            </Text>
          </View>
          <NavigationRail
            items={ITEMS}
            value={v3()}
            onChange={id => v3.set(id)}
            dismissible
            open={headerOpen()}
            onDismiss={() => headerOpen.set(false)}
            header={(
              <View
                ref={(node: ViewRef) => (headerNode = node)}
                role="button"
                focusable
                accessibilityLabel="Compose"
                testID="rh-header"
                onPress={() => headerPresses.update(n => n + 1)}
                onFocus={() => headerFocused.set(true)}
                onBlur={() => headerFocused.set(false)}
                style={{ padding: 12, backgroundColor: '#dddddd' }}
              >
                <Text style={{ fontSize: 14, lineHeight: 20, color: '#000000' }}>Compose</Text>
              </View>
            )}
            headerRef={() => headerNode}
            testID="rh"
          />
        </View>

        {/* Both channels: the built-in menu is still first, the header second.
            The menu's expandedIcon exercises the expanded-variant glyph branch
            (the dismissible overlay is the expanded variant). */}
        <Caption>Menu + caller header (dismissible)</Caption>
        <View style={{ flexDirection: 'row', height: 360, columnGap: 16 }}>
          <View testID="rhm-body" style={{ flex: 1, flexDirection: 'column', rowGap: 8 }}>
            <View
              role="button"
              accessibilityLabel="Open menu-header rail"
              testID="rhm-open"
              onPress={() => bothOpen.set(true)}
              style={{ padding: 8, backgroundColor: '#eeeeee', alignSelf: 'flex-start' }}
            >
              <Text style={{ fontSize: 14, lineHeight: 20, color: '#000000' }}>Open menu-header rail</Text>
            </View>
            <Text testID="rhm-focus" style={{ fontSize: 14, lineHeight: 20, color: '#000000' }}>
              {`rhm-focus:${bothHeaderFocused()
                ? 'yes'
                : 'no'}`}
            </Text>
            <Text testID="rhm-presses" style={{ fontSize: 14, lineHeight: 20, color: '#000000' }}>
              {`both menu presses:${bothMenuPresses()}`}
            </Text>
          </View>
          <NavigationRail
            items={ITEMS}
            value={v3()}
            onChange={id => v3.set(id)}
            dismissible
            open={bothOpen()}
            onDismiss={() => bothOpen.set(false)}
            menu={{
              expandedIcon: 'expand-less',
              onClick: () => bothMenuPresses.update(n => n + 1),
            }}
            header={(
              <View
                ref={(node: ViewRef) => (bothHeaderNode = node)}
                role="button"
                focusable
                accessibilityLabel="Profile"
                testID="rhm-header"
                onFocus={() => bothHeaderFocused.set(true)}
                onBlur={() => bothHeaderFocused.set(false)}
                style={{ padding: 12, backgroundColor: '#dddddd' }}
              >
                <Text style={{ fontSize: 14, lineHeight: 20, color: '#000000' }}>Profile</Text>
              </View>
            )}
            headerRef={() => bothHeaderNode}
            testID="rhm"
          />
        </View>

        {/* The focus-scope probe: a background Tab stop that must never gain
            focus while the native modal rail is open (macOS test). */}
        <Caption>Focus-scope probe</Caption>
        <View
          role="button"
          focusable
          accessibilityLabel="Background probe"
          testID="bg-probe"
          onFocus={() => bgFocused.set(true)}
          onBlur={() => bgFocused.set(false)}
          style={{ padding: 8, backgroundColor: '#eeeeee', alignSelf: 'flex-start' }}
        >
          <Text style={{ fontSize: 14, lineHeight: 20, color: '#000000' }}>Background probe</Text>
        </View>
        <Text testID="bg-focus" style={{ fontSize: 14, lineHeight: 20, color: '#000000' }}>
          {`bg-focus:${bgFocused()
            ? 'yes'
            : 'no'}`}
        </Text>

        {/* Colors resolver probes (icon/indicator/state ride these, not the
            Canvas icons; labels also come from the real rail spans) */}
        <Caption>Item colors</Caption>
        <View style={{ flexDirection: 'column', rowGap: 8 }}>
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
