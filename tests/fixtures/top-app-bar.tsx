/**
 * Test fixture for tests/components/top-app-bar/top-app-bar.test.tsx — what the
 * app bars playground cannot hold: the adaptive-action overflow (the bar
 * measures its own frame, and narrowing the viewport shrinks the width the
 * stage hands it), its trigger's name, the badge slots (the caller's badge
 * elements, their descriptors and the spoken names they compose), and an
 * ELEMENT title (the caller's content in the title's place, its builds and
 * disposals counted). The prop combinations are driven through the playground
 * (tests/components/top-app-bar/top-app-bar-playground.test.tsx).
 *
 * Colours and typography are DECLARED in the component's `tokens.ts` and
 * resolved by the token suite; this fixture renders behavior only (no probe
 * Texts). Painted pixels are `tools/screenshots/`'s to show, not asserted.
 */

import { cleanup, mount, Scroll, signal, Text, View } from 'nsh'
import { Badge, badgeAnnouncement, Button, TopAppBar } from '../../src/index'
import { testIcon } from '../icon-helper'
import { BaselineTheme } from './test-theme'

const MENU_ICON = testIcon('menu')

const CONTROL_TEXT = { fontSize: 14, lineHeight: 20, color: '#000000' }

/** Every build and every disposal of the element title below: one placed instance, no probe's copy. */
const titleStats = signal({ builds: 0, disposed: 0 })
const titleTicks = signal(0)
const titlePresses = signal(0)

/** A title the caller composes: a label over a signal, and a pressable. */
function TitleField(props: { id: string }) {
  titleStats.update(stats => ({ ...stats, builds: stats.builds + 1 }))
  cleanup(() => titleStats.update(stats => ({ ...stats, disposed: stats.disposed + 1 })))
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', columnGap: 8 }}>
      <Text testID={`${props.id}-label`} style={CONTROL_TEXT}>
        {`Saved ${titleTicks()}`}
      </Text>
      <View
        role="button"
        testID={`${props.id}-press`}
        onPress={() => titlePresses.update(n => n + 1)}
        style={{ padding: 4 }}
      >
        <Text style={CONTROL_TEXT}>Save</Text>
      </View>
    </View>
  )
}

function TopAppBarDemoApp() {
  // The adaptive overflow menu's press report.
  const overflowPress = signal(0)
  // Descriptor actions (the badge slot): their presses echo here.
  const badgePress = signal(0)

  const controlText = CONTROL_TEXT
  // The element title, or the string one it trades places with.
  const elementTitle = signal(true)

  return (
    <Scroll style={{ flex: 1, backgroundColor: '#ffffff' }}>
      <View style={{ flexDirection: 'column', rowGap: 12, padding: 16 }}>
        {/* ADAPTIVE ACTIONS: eight trailing actions; narrow the viewport and
            the ones that no longer fit move into the overflow Menu. The
            menu path reports through `onActionPress(index)`. */}
        <TopAppBar
          title="Files"
          adaptiveActions
          leading={MENU_ICON}
          actions={[
            testIcon('search'),
            testIcon('share'),
            testIcon('favorite'),
            testIcon('download'),
            testIcon('edit'),
            testIcon('delete'),
            testIcon('bell'),
            testIcon('settings'),
            testIcon('mail'),
            testIcon('phone'),
            testIcon('camera'),
            testIcon('image'),
          ]}
          actionLabels={[
            'Search',
            'Share',
            'Favorite',
            'Download',
            'Edit',
            'Delete',
            'Notifications',
            'Settings',
            'Mail',
            'Phone',
            'Camera',
            'Photos',
          ]}
          onActionPress={index => overflowPress.set(index + 1)}
          testID="tab-adaptive"
        />
        <Text testID="c-overflow" style={controlText}>{`Overflow: ${overflowPress()}`}</Text>

        {/* BADGE SLOT on actions: descriptors give the app bar the control,
            so the badge's spoken text joins the action's ONE name AFTER it
            (badges/accessibility.md §Labeling elements; the app-bar host and
            its small badge are badges/guidelines.md). `badgeAnnouncement`
            derives the spoken text once — a count reads "7", a dot "New
            notification", and a badge with no `badgeLabel` stays silent. */}
        <TopAppBar
          title="Updates"
          actions={[
            {
              icon: testIcon('bell'),
              accessibilityLabel: 'Notifications',
              badge: <Badge count={7} pin testID="tab-badge-count-dot" />,
              badgeLabel: badgeAnnouncement({ count: 7 }),
              onPress: () => badgePress.update(n => n + 1),
              testID: 'tab-badge-count',
            },
            {
              icon: testIcon('mail'),
              accessibilityLabel: 'Updates',
              badge: <Badge dot pin testID="tab-badge-dot-mark" />,
              badgeLabel: badgeAnnouncement({ dot: true }),
              onPress: () => badgePress.update(n => n + 1),
              testID: 'tab-badge-dot',
            },
            {
              icon: testIcon('event'),
              accessibilityLabel: 'Inbox',
              badge: <Badge count={3} pin testID="tab-badge-silent-mark" />,
              testID: 'tab-badge-silent',
            },
            // The bare icon-slot action still renders beside descriptors.
            testIcon('search'),
          ]}
          testID="tab-badge"
        />
        <Text testID="c-badge-presses" style={controlText}>{`Badge presses: ${badgePress()}`}</Text>

        {/* The SAME badge contract in the OVERFLOW path: eight descriptor
            actions; at 320dp the trailing two (Delete + the badged
            Notifications) no longer fit, so their menu rows must keep the
            badge text after the row name. */}
        <TopAppBar
          title="Activity"
          adaptiveActions
          actions={[
            ...Array.from({ length: 6 }, (_, i) => ({
              icon: testIcon('edit'),
              accessibilityLabel: `Edit ${i + 1}`,
              onPress: () => badgePress.update(n => n + 100),
            })),
            {
              icon: testIcon('delete'),
              accessibilityLabel: 'Delete',
              onPress: () => badgePress.update(n => n + 1000),
              testID: 'tab-ada-delete',
            },
            {
              icon: testIcon('bell'),
              accessibilityLabel: 'Notifications',
              badge: <Badge count={12} pin />,
              badgeLabel: badgeAnnouncement({ count: 12 }),
              onPress: () => badgePress.update(n => n + 10),
              testID: 'tab-ada-badge',
            },
          ]}
          testID="tab-badge-adaptive"
        />

        {/* ELEMENT TITLE: the caller's content in the title's place. The large size and
            `adaptiveActions` mount BOTH invisible text probes: neither may build a second copy
            of the element, and the bar is not measured for it. */}
        <TopAppBar
          title={elementTitle()
            ? <TitleField id="tab-title" />
            : 'Inbox'}
          size="large"
          adaptiveActions
          leading={MENU_ICON}
          actions={[
            testIcon('search'),
            testIcon('more-vert'),
          ]}
          testID="tab-element"
        />
        <View style={{ flexDirection: 'row', columnGap: 8 }}>
          <Button
            variant="text"
            testID="dx-title-kind"
            label={elementTitle()
              ? 'String title'
              : 'Element title'}
            onPress={() => elementTitle.update(value => !value)}
          />
          <Button
            variant="text"
            testID="dx-title-tick"
            label="Tick"
            onPress={() => titleTicks.update(n => n + 1)}
          />
        </View>
        <Text testID="c-title" style={controlText}>
          {`builds:${titleStats().builds} disposed:${titleStats().disposed} presses:${titlePresses()}`}
        </Text>
      </View>
    </Scroll>
  )
}

mount(() => (
  <BaselineTheme>
    <TopAppBarDemoApp />
  </BaselineTheme>
))
