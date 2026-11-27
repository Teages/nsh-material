/**
 * Test fixture for tests/components/top-app-bar/top-app-bar.test.tsx — what the
 * app bars playground cannot hold: the adaptive-action overflow (the bar
 * measures its own frame, and narrowing the viewport shrinks the width the
 * stage hands it), its trigger's name, and the badge slots (the caller's badge
 * elements, their descriptors and the spoken names they compose). The prop
 * combinations are driven through the playground
 * (tests/components/top-app-bar/top-app-bar-playground.test.tsx).
 *
 * Colours and typography are DECLARED in the component's `tokens.ts` and
 * resolved by the token suite; this fixture renders behavior only (no probe
 * Texts). Painted pixels are `screenshots/`'s to show, not asserted.
 */

import { mount, Scroll, signal, Text, View } from 'nsh'
import { Badge, badgeAnnouncement, TopAppBar } from '../../src/index'
import { BaselineTheme } from './test-theme'

function TopAppBarDemoApp() {
  // The adaptive overflow menu's press report.
  const overflowPress = signal(0)
  // Descriptor actions (the badge slot): their presses echo here.
  const badgePress = signal(0)

  const controlText = { fontSize: 14, lineHeight: 20, color: '#000000' }

  return (
    <Scroll style={{ flex: 1, backgroundColor: '#ffffff' }}>
      <View style={{ flexDirection: 'column', rowGap: 12, padding: 16 }}>
        {/* ADAPTIVE ACTIONS: eight trailing actions; narrow the viewport and
            the ones that no longer fit move into the overflow Menu. The
            menu path reports through `onActionPress(index)`. */}
        <TopAppBar
          title="Files"
          adaptiveActions
          leading="menu"
          actions={[
            'search',
            'share',
            'favorite',
            'download',
            'edit',
            'delete',
            'bell',
            'settings',
            'mail',
            'phone',
            'camera',
            'image',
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
              icon: 'bell',
              accessibilityLabel: 'Notifications',
              badge: <Badge count={7} pin testID="tab-badge-count-dot" />,
              badgeLabel: badgeAnnouncement({ count: 7 }),
              onPress: () => badgePress.update(n => n + 1),
              testID: 'tab-badge-count',
            },
            {
              icon: 'mail',
              accessibilityLabel: 'Updates',
              badge: <Badge dot pin testID="tab-badge-dot-mark" />,
              badgeLabel: badgeAnnouncement({ dot: true }),
              onPress: () => badgePress.update(n => n + 1),
              testID: 'tab-badge-dot',
            },
            {
              icon: 'event',
              accessibilityLabel: 'Inbox',
              badge: <Badge count={3} pin testID="tab-badge-silent-mark" />,
              testID: 'tab-badge-silent',
            },
            // The legacy name form still renders beside descriptors.
            'search',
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
              icon: 'edit' as const,
              accessibilityLabel: `Edit ${i + 1}`,
              onPress: () => badgePress.update(n => n + 100),
            })),
            {
              icon: 'delete' as const,
              accessibilityLabel: 'Delete',
              onPress: () => badgePress.update(n => n + 1000),
              testID: 'tab-ada-delete',
            },
            {
              icon: 'bell' as const,
              accessibilityLabel: 'Notifications',
              badge: <Badge count={12} pin />,
              badgeLabel: badgeAnnouncement({ count: 12 }),
              onPress: () => badgePress.update(n => n + 10),
              testID: 'tab-ada-badge',
            },
          ]}
          testID="tab-badge-adaptive"
        />
      </View>
    </Scroll>
  )
}

mount(() => (
  <BaselineTheme>
    <TopAppBarDemoApp />
  </BaselineTheme>
))
