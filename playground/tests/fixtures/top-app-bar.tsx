/**
 * Test fixture for tests/components/top-app-bar/top-app-bar.test.tsx — a screen exercising the
 * rebuilt TopAppBar family: the leading-action positive control, per-size
 * title/subtitle typography, the center-aligned configuration, the
 * caller-controlled collapse cycle (a demo-owned AnimatedValue drives the bar's
 * `scrollValue` through the same path a real Scroll would), and the resolver
 * probes. Lives in playground/.
 *
 * COLOR PROBES — EVIDENCE BOUNDARY + DEAD MECHANISM: the
 * probe Texts bind the component's own token nodes — so they
 * verify the RESOLVER's values and reactivity only, NOT the real bar containers'
 * rendered visuals. The headless engine NEVER populates span backgroundColor
 * (dead mechanism), so every probed color is encoded as a probe Text COLOR,
 * queried as `id:<id> >> text:<id>`. The TITLE and SUBTITLE texts are real spans
 * of the real component: spanStyle assertions against `text:<title>` DO read the
 * rendered component. Container pixels, the bar frames (64/112/136/120/152dp),
 * the scroll tint interpolation and the box-shadow flip remain pending the CDP
 * runtime verification wave.
 *
 * The collapse phase flip (LayoutAnimation spring) changes the title's TYPESCALE
 * (headline/36-line → title-large/28-line) — observable via spanStyle; the poll
 * drives it from the demo's AnimatedValue (set by the scroll-down/up buttons),
 * so the test never needs a real Scroll.
 */

import type { AnimatedColor, TopAppBarTokenContract } from '@teages/native-shell-material'

import {
  Chip,
  IconButton,
  TOP_APP_BAR_TOKEN_NAME,
  TOP_APP_BAR_TOKENS,
  TopAppBar,
  useCompTokens,
} from '@teages/native-shell-material'
import { createAnimatedValue, mount, Scroll, signal, Text, View } from 'nsh'
import { BaselineTheme } from '../../src/baseline-theme'

/**
 * A wrapper that reports its laid-out frame as text (the headless frame
 * channel: `onLayout` → caption), used for the app bars' real heights.
 */
function FrameProbe(props: { id: string, onFrame: (size: string) => void, children: any }) {
  return (
    <View
      onLayout={e =>
        props.onFrame(`${Math.round(e.size.height)}`)}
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
function Probe(props: { id: string, color: AnimatedColor }) {
  return (
    <View testID={props.id}>
      <Text style={{ fontSize: 12, lineHeight: 16, color: props.color }}>{props.id}</Text>
    </View>
  )
}

function TopAppBarDemoApp() {
  // The bar's component token tree (md.comp.appBar.*), bound once for
  // the token probes below (they read the bound tree).
  const tokens = useCompTokens<TopAppBarTokenContract>(
    TOP_APP_BAR_TOKEN_NAME,
    TOP_APP_BAR_TOKENS,
  )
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
                onPress={() => presses.update(n => n + 1)}
                testID="tab-back"
              />
            )}
            actions={[<IconButton variant="standard" icon="more-vert" testID="tab-large-more" />]}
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
              onPress={() => presses.update(n => n + 1)}
              testID="tab-small-menu"
            />
          )}
          actions={[<IconButton variant="standard" icon="search" testID="tab-small-search" />]}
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

        {/* SMALL center-aligned bar with NAME slots (leading arrow-back at
            24dp on-surface; a decorative trailing icon at on-surface-
            variant — the icon-contract name path). */}
        <TopAppBar title="Expressive" centerAligned leading="arrow-back" actions={['search']} testID="tab-center" />

        {/* Resolver probes (see the header — encoded as text colors). */}
        <Probe id="probe-container" color={tokens.container.color()} />
        <Probe
          id="probe-scrolled"
          color={tokens.onScroll.container.color()}
        />
        <Probe id="probe-title" color={tokens.title.color()} />
        <Probe id="probe-subtitle" color={tokens.subtitle.color()} />
        <Probe id="probe-leading" color={tokens.leadingIcon.color()} />
        <Probe id="probe-trailing" color={tokens.trailingIcon.color()} />
      </View>
    </Scroll>
  )
}

mount(() => (
  <BaselineTheme>
    <TopAppBarDemoApp />
  </BaselineTheme>
))
