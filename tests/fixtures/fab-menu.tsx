/**
 * Test fixture for the fab-menu suites that need frames or an outside target of
 * their own: `./components/fab-menu/fab-menu-backfill.test.tsx` (the scroll cap,
 * the anchor sizes, the web presentation — the `onLayout` captions) and
 * `fab-menu-a11y.test.tsx` (the caller-named anchor) and
 * `fab-menu-interactions.test.tsx` (the outside probe, the reduced entrance).
 *
 * Colours and typography are DECLARED in the component's `tokens.ts` and
 * resolved by the token suite; this fixture renders behavior only (no probe
 * Texts). Painted pixels are `tools/screenshots/`'s to show, not asserted.
 */

import type { FabMenuItem, FabSize, FabVariant } from '../../src/index'

import { mount, Scroll, signal, Text, View } from 'nsh'
import { FabMenu } from '../../src/index'
import { testIcon } from '../icon-helper'
import { BaselineTheme } from './test-theme'

/** The menu entries. */
const ITEMS: FabMenuItem[] = [
  {
    id: 'post',
    label: 'New post',
    icon: testIcon('edit'),
  },
  {
    id: 'story',
    label: 'New story',
    icon: testIcon('camera'),
  },
  {
    id: 'live',
    label: 'Go live',
    icon: testIcon('play'),
  },
]

/** The hub's maximum (6): the short-window scrolling row. */
const SIX_ITEMS: FabMenuItem[] = [
  {
    id: 'a',
    label: 'Document',
    icon: testIcon('edit'),
  },
  {
    id: 'b',
    label: 'Email',
    icon: testIcon('mail'),
  },
  {
    id: 'c',
    label: 'Chat',
    icon: testIcon('more-horiz'),
  },
  {
    id: 'd',
    label: 'Folder',
    icon: testIcon('star'),
  },
  {
    id: 'e',
    label: 'Photo',
    icon: testIcon('image'),
  },
  {
    id: 'f',
    label: 'Video',
    icon: testIcon('play'),
  },
]

/**
 * One FAB menu with its own open state, action pick and frame captions
 * (prefixed with the id so assertions cannot cross rows).
 */
function Row(props: {
  id: string
  variant?: FabVariant
  label?: string
  anchorLabel?: string
  size?: FabSize
  items?: FabMenuItem[]
}) {
  const open = signal(false)
  const pick = signal('none')
  // The anchor's and the open column's REAL frames (onLayout captions: the
  // headless geometry observable — the carousel/floating-toolbar pattern).
  const anchorFrame = signal('')
  const panelFrame = signal('')
  return (
    <View style={{ flexDirection: 'column', rowGap: 8 }}>
      <View style={{ flexDirection: 'row', columnGap: 8, alignItems: 'center' }}>
        <FabMenu
          items={props.items ?? ITEMS}
          open={open()}
          onChange={next => open.set(next)}
          onAction={id => pick.set(id)}
          label={props.label}
          anchorLabel={props.anchorLabel}
          fabVariant={props.variant}
          size={props.size}
          onAnchorLayout={({ bounds: b }) =>
            anchorFrame.set(`${b.size.width}x${b.size.height}`)}
          onPanelLayout={({ bounds: b }) =>
            panelFrame.set(`${b.size.width}x${b.size.height}`)}
          testID={`fm-${props.id}`}
        />
        <Text testID={`open-${props.id}`} style={{ fontSize: 14, lineHeight: 20, color: '#000000' }}>
          {`${props.id} open: ${open()}`}
        </Text>
        <Text testID={`pick-${props.id}`} style={{ fontSize: 14, lineHeight: 20, color: '#000000' }}>
          {`Pick: ${pick()}`}
        </Text>
        <Text testID={`anchor-${props.id}`} style={{ fontSize: 14, lineHeight: 20, color: '#000000' }}>
          {`anchor ${props.id}: ${anchorFrame()}`}
        </Text>
        <Text testID={`panel-${props.id}`} style={{ fontSize: 14, lineHeight: 20, color: '#000000' }}>
          {`panel ${props.id}: ${panelFrame()}`}
        </Text>
      </View>
    </View>
  )
}

/**
 * The outside-press probe: a pressable view outside every menu column —
 * the anchored dismissal's target; on the desktops the same press goes on
 * to land here (the counter proves the pass-through).
 */
function OutsideProbe() {
  const hits = signal(0)
  return (
    <View style={{ flexDirection: 'row', columnGap: 8, alignItems: 'center' }}>
      <View testID="fm-outside" role="button" onPress={() => hits.update(n => n + 1)}>
        <Text style={{ fontSize: 14, lineHeight: 20, color: '#000000' }}>
          Outside
        </Text>
      </View>
      <Text testID="outside-hits" style={{ fontSize: 14, lineHeight: 20, color: '#000000' }}>
        {`outside hits: ${hits()}`}
      </Text>
    </View>
  )
}

function FabMenuDemoApp() {
  return (
    <Scroll style={{ flex: 1, backgroundColor: '#ffffff' }}>
      <View style={{ flexDirection: 'column', rowGap: 14, padding: 16 }}>
        {/* Outside-press probe: above the spacer so no upward-opening menu
            column covers it while testing outside-press dismissal. */}
        <OutsideProbe />
        {/* Headless screen engine: scroll content ABOVE the content origin
            is clipped (nsh-testing screen.rs shown()) — a menu opens ~184dp
            above its anchor (8 margin + 3×56 rows + 2×4 gaps), so the
            fixtures need ≥184dp of content above the first anchor
            (16 padding + probe + this spacer). */}
        <View style={{ height: 200 }} />
        {/* R22: 6 items (the hub max), near the top so its anchor sits inside a
            short window without page scrolling; the scrolling suite opens this
            fixture with a short height and the column caps + scrolls. */}
        <Row id="six" items={SIX_ITEMS} />
        {/* The extended anchor: its frame is the labeled FAB's at rest. */}
        <Row id="primary" variant="primary" label="Create" />

        {/* Icon-only anchor (no text span): the closed FAB names the menu it
            opens (the web labeling rule), the open close button reads
            "Toggle menu" */}
        <Row id="icons" anchorLabel="Create" />

        {/* R22: the anchor FAB's size vocabulary (closed frame = the size's
            FAB; open = the hub's one 56dp close button). */}
        <Row id="size-small" size="small" />
        <Row id="size-regular" size="regular" />
        <Row id="size-medium" size="medium" />
        <Row id="size-large" size="large" />
        <Row id="size-labeled" size="medium" label="Compose" anchorLabel="Compose" />
      </View>
    </Scroll>
  )
}

mount(() => (
  <BaselineTheme>
    <FabMenuDemoApp />
  </BaselineTheme>
))
