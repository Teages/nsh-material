/**
 * Colours and typography are DECLARED in the component's `tokens.ts` and
 * resolved by the token suite; this fixture renders behavior only (no probe
 * Texts). Painted pixels are `screenshots/`'s to show, not asserted.
 *
 * Colours and typography are DECLARED in the component's `tokens.ts` and
 * resolved by the token suite; this fixture renders behavior only (no probe
 * Texts). Painted pixels are `screenshots/`'s to show, not asserted.
 *
 * The collapse phase flip (LayoutAnimation spring) changes the title's TYPESCALE
 * (headline/36-line → title-large/28-line) — observable via spanStyle; the poll
 * drives it from the demo's AnimatedValue (set by the scroll-down/up buttons),
 * so the test never needs a real Scroll.
 */

import { createAnimatedValue, mount, Scroll, signal, Text, View } from 'nsh'
import {
  Badge,
  badgeAnnouncement,
  Chip,
  IconButton,
  TopAppBar,
} from '../../src/index'
import { BaselineTheme } from './test-theme'

/**
 * A wrapper that reports its laid-out frame as text (the headless frame
 * channel: `onLayout` → caption), used for the app bars' real heights.
 */
function FrameProbe(props: { id: string, onFrame: (size: string) => void, children: any }) {
  return (
    <View
      onLayout={({ bounds: b }) =>
        props.onFrame(`${Math.round(b.size.height)}`)}
    >
      {props.children}
    </View>
  )
}

/**
 * A text probe for one resolved color (spanStyle reads it via
 * `id:<id> >> text:<id>`). Colors are carried as the TEXT color (the
 * dead-mechanism rule); every probed row resolves to a fill by data (pinned by
 * the data test), so no fallback is needed. The animated leaves (title/
 * subtitle) resolve to plain strings under the fixture theme.
 */
function TopAppBarDemoApp() {
  // The bar's component token tree (md.comp.appBar.*), bound once for
  // the token probes below (they read the bound tree).
  // The leading/actions presses echo here (the positive control).
  const presses = signal(0)
  // The caller-owned scroll value — a real Scroll's scrollValue stands in
  // for the demo (the component reads it through the same API).
  const scroll = createAnimatedValue(0)
  // Frame captions (the onLayout evidence channel) for the height tests.
  const largeFrame = signal('')
  const mediumFrame = signal('')
  const mediumPlainFrame = signal('')
  const largePlainFrame = signal('')
  const pinnedFrame = signal('')
  const enterFrame = signal('')
  const twoRowsFrame = signal('')
  // The decoupled scroll offset for pinned / enterAlways (a real Scroll's
  // onScroll writes it), and the overflow-menu press report.
  const scrollY = signal(0)
  const overflowPress = signal(0)
  // Descriptor actions (the badge slot): their presses echo here.
  const badgePress = signal(0)

  const controlStyle = { padding: 8, backgroundColor: '#eeeeee' }
  const controlText = { fontSize: 14, lineHeight: 20, color: '#000000' }

  return (
    <Scroll style={{ flex: 1, backgroundColor: '#ffffff' }}>
      <View style={{ flexDirection: 'column', rowGap: 12, padding: 16 }}>
        {/* Controls: the positive-control menu button + the scroll driver
            for the collapse-capable bar below. */}
        <View role="button" testID="tab-menu" onPress={() => presses.update(n => n + 1)} style={controlStyle}>
          <Text testID="tab-menu-label" style={controlText}>Menu</Text>
        </View>
        <Text testID="c-presses" style={controlText}>{`Presses: ${presses()}`}</Text>
        <View role="button" testID="tab-scroll-down" onPress={() => scroll.set(200)} style={controlStyle}>
          <Text style={controlText}>Scroll down</Text>
        </View>
        <View role="button" testID="tab-scroll-up" onPress={() => scroll.set(0)} style={controlStyle}>
          <Text style={controlText}>Scroll up</Text>
        </View>

        {/* LARGE flexible bar with a subtitle (152dp): the collapse-capable
            one — its title type drops display-small → title-large when
            collapsed. Its leading IconButton is the positive control. */}
        <FrameProbe id="frame-large" onFrame={size => largeFrame.set(size)}>
          <TopAppBar
            title="Your trip"
            subtitle="Pack light"
            size="large"
            collapseOnScroll
            scrollValue={scroll}
            leading={(
              <IconButton
                variant="standard"
                icon="arrow-back"
                accessibilityLabel="Back"
                onPress={() => presses.update(n => n + 1)}
                testID="tab-back"
              />
            )}
            actions={[<IconButton variant="standard" icon="more-vert" accessibilityLabel="More" testID="tab-large-more" />]}
            testID="tab-large"
          />
        </FrameProbe>
        <Text testID="c-frame-large" style={controlText}>{`large frame: ${largeFrame()}`}</Text>

        {/* SMALL bar (64dp) with an element leading + actions. */}
        <TopAppBar
          title="Library"
          leading={(
            <IconButton
              variant="standard"
              icon="menu"
              accessibilityLabel="Menu"
              onPress={() => presses.update(n => n + 1)}
              testID="tab-small-menu"
            />
          )}
          actions={[<IconButton variant="standard" icon="search" accessibilityLabel="Search" testID="tab-small-search" />]}
          testID="tab-small"
        />

        {/* SMALL bar WITH a subtitle (stays 64dp; label-medium subtitle). */}
        <TopAppBar title="Inbox" subtitle="3 unread" testID="tab-inbox" />

        {/* MEDIUM flexible bar with a subtitle (136dp). */}
        <FrameProbe id="frame-medium" onFrame={size => mediumFrame.set(size)}>
          <TopAppBar title="Collections" subtitle="Curated for you" size="medium" testID="tab-medium" />
        </FrameProbe>
        <Text testID="c-frame-medium" style={controlText}>{`medium frame: ${mediumFrame()}`}</Text>

        {/* The no-subtitle flexible heights (the official 112 / 120 range). */}
        <FrameProbe id="frame-medium-plain" onFrame={size => mediumPlainFrame.set(size)}>
          <TopAppBar title="Catalog" size="medium" testID="tab-medium-plain" />
        </FrameProbe>
        <Text testID="c-frame-medium-plain" style={controlText}>{`medium plain frame: ${mediumPlainFrame()}`}</Text>
        <FrameProbe id="frame-large-plain" onFrame={size => largePlainFrame.set(size)}>
          <TopAppBar title="Journey" size="large" testID="tab-large-plain" />
        </FrameProbe>
        <Text testID="c-frame-large-plain" style={controlText}>{`large plain frame: ${largePlainFrame()}`}</Text>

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

        {/* PINNED vs ENTER-ALWAYS: both bars are fixed above a real Scroll
            whose onScroll feeds the caller-owned offset (`scrollOffset`). */}
        <FrameProbe id="frame-pinned" onFrame={size => pinnedFrame.set(size)}>
          <TopAppBar
            title="Pinned"
            scrollBehavior="pinned"
            scrollOffset={scrollY()}
            testID="tab-pinned"
          />
        </FrameProbe>
        <Text testID="c-frame-pinned" style={controlText}>{`pinned frame: ${pinnedFrame()}`}</Text>
        <FrameProbe id="frame-enter" onFrame={size => enterFrame.set(size)}>
          <TopAppBar
            title="Enter always"
            scrollBehavior="enterAlways"
            scrollOffset={scrollY()}
            testID="tab-enter"
          />
        </FrameProbe>
        <Text testID="c-frame-enter" style={controlText}>{`enter frame: ${enterFrame()}`}</Text>
        <Text testID="c-scroll-offset" style={controlText}>{`offset: ${scrollY()}`}</Text>
        <Scroll
          testID="scroll-pane"
          style={{ height: 180, backgroundColor: '#f5f5f5' }}
          onScroll={e => scrollY.set(Math.round(e.offset.y))}
        >
          {Array.from({ length: 40 }).map((_, i) => (
            <Text style={controlText}>{`Row ${i + 1}`}</Text>
          ))}
        </Scroll>

        {/* CUSTOM TWO ROWS: the chrome row plus a caller-composed row of
            chips (the hub's "another bar of controls, like a row of chips"). */}
        <FrameProbe id="frame-two-rows" onFrame={size => twoRowsFrame.set(size)}>
          <TopAppBar
            title="Downloads"
            leading="arrow-back"
            secondRow={(
              <View style={{
                flexDirection: 'row',
                columnGap: 8,
                paddingHorizontal: 12,
                paddingBottom: 8,
              }}
              >
                <Chip label="Audio" />
                <Chip label="Video" />
                <Chip label="Docs" />
              </View>
            )}
            testID="tab-two-rows"
          />
        </FrameProbe>
        <Text testID="c-frame-two-rows" style={controlText}>{`two rows frame: ${twoRowsFrame()}`}</Text>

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

        {/* SMALL center-aligned bar with NAME slots (leading arrow-back at
            24dp on-surface; a decorative trailing icon at on-surface-
            variant — the icon-contract name path). */}
        <TopAppBar title="Expressive" centerAligned leading="arrow-back" actions={['search']} testID="tab-center" />

        {/* Resolver probes (see the header — encoded as text colors). */}
      </View>
    </Scroll>
  )
}

mount(() => (
  <BaselineTheme>
    <TopAppBarDemoApp />
  </BaselineTheme>
))
