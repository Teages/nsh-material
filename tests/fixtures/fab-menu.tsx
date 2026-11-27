/**
 * Test fixture for the fab-menu suites (fab-menu-pins / -colors / -interactions)
 * — mirrors tests/fixtures/split-button.tsx: a screen exercising the rebuilt FAB
 * menu across the color configurations, the anchor transform, the staggered
 * items, the disabled gating and the icon contract.
 *
 * Colours and typography are DECLARED in the component's `tokens.ts` and
 * resolved by the token suite; this fixture renders behavior only (no probe
 * Texts). Painted pixels are `screenshots/`'s to show, not asserted.
 */

import type { FabMenuItem, FabSize, FabVariant } from '../../src/index'

import { mount, Scroll, signal, Text, View } from 'nsh'
import { FabMenu } from '../../src/index'
import { BaselineTheme } from './test-theme'

/**
 * A text probe for one resolved color (spanStyle reads it via
 * `id:<id> >> text:<id>`); the resolved value rides the COLOR (see the header —
 * span backgroundColor is a dead mechanism headlessly).
 */
/** The menu entries (IconNames used by the legacy fixture). */
const ITEMS: FabMenuItem[] = [
  { id: 'post', label: 'New post', icon: 'edit' },
  { id: 'story', label: 'New story', icon: 'camera' },
  { id: 'live', label: 'Go live', icon: 'play' },
]

/** The hub's maximum (6): the short-window scrolling row. */
const SIX_ITEMS: FabMenuItem[] = [
  { id: 'a', label: 'Document', icon: 'edit' },
  { id: 'b', label: 'Email', icon: 'mail' },
  { id: 'c', label: 'Chat', icon: 'more-horiz' },
  { id: 'd', label: 'Folder', icon: 'star' },
  { id: 'e', label: 'Photo', icon: 'image' },
  { id: 'f', label: 'Video', icon: 'play' },
]

/**
 * One FAB menu with its own open state, action pick and open-state
 * caption (captions are prefixed with the id so assertions cannot cross
 * rows). An optional external toggle forces states the FAB itself
 * cannot reach (open while disabled).
 */
function Row(props: {
  id: string
  variant?: FabVariant
  label?: string
  anchorLabel?: string
  disabled?: boolean
  itemDisabled?: (id: string) => boolean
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
          disabled={props.disabled}
          itemDisabled={props.itemDisabled}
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
 * The disabled-FAB gating row: an external button FORCES the controlled
 * open state true while the anchor is disabled — no menu may render.
 */
function ForcedRow(props: { id: string }) {
  const open = signal(false)
  return (
    <View style={{ flexDirection: 'row', columnGap: 8, alignItems: 'center' }}>
      <View
        testID={`forced-toggle-${props.id}`}
        role="button"
        onPress={() => open.set(!open())}
      >
        <Text style={{ fontSize: 14, lineHeight: 20, color: '#000000' }}>
          {`force ${open()
            ? 'closed'
            : 'open'}`}
        </Text>
      </View>
      <FabMenu
        items={ITEMS}
        open={open()}
        onChange={next => open.set(next)}
        disabled
        testID={`fm-${props.id}`}
      />
      <Text testID={`open-${props.id}`} style={{ fontSize: 14, lineHeight: 20, color: '#000000' }}>
        {`${props.id} open: ${open()}`}
      </Text>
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
        {/* Headless screen engine: scroll content ABOVE the content origin
            is clipped (nsh-testing screen.rs shown()) — a menu opens ~184dp
            above its anchor (8 margin + 3×56 rows + 2×4 gaps), so the
            fixtures need ≥184dp of content above the first anchor
            (16 padding + this spacer). */}
        <View style={{ height: 200 }} />
        {/* Outside-press probe (above the menus' anchors, always on screen) */}
        <OutsideProbe />
        {/* R22: 6 items (the hub max), near the top so its anchor sits inside a
            short window without page scrolling; the scrolling suite opens this
            fixture with a short height and the column caps + scrolls. */}
        <Row id="six" items={SIX_ITEMS} />
        {/* Color configurations (extended anchors, so the label span is a
            real content-color probe; the set pairing follows fabVariant) */}
        <Row id="primary" variant="primary" label="Create" />
        <Row id="secondary" variant="secondary" label="Share" />
        <Row id="tertiary" variant="tertiary" label="Edit" />
        <Row id="surface" variant="surface" label="Compose" />

        {/* Icon-only anchor (no text span): the closed FAB names the menu it
            opens (the web labeling rule), the open close button reads
            "Toggle menu" */}
        <Row id="icons" anchorLabel="Create" />

        {/* Item gating: "Go live" renders disabled and takes no presses */}
        <Row id="gated" variant="primary" itemDisabled={id => id === 'live'} />

        {/* Disabled anchor: presses gated, no menu */}
        <Row id="disabled" variant="primary" disabled />

        {/* Forced open while disabled: the menu must not render */}
        <ForcedRow id="forced" />

        {/* R22: the anchor FAB's size vocabulary (closed frame = the size's
            FAB; open = the hub's one 56dp close button). */}
        <Row id="size-small" size="small" />
        <Row id="size-regular" size="regular" />
        <Row id="size-medium" size="medium" />
        <Row id="size-large" size="large" />
        <Row id="size-labeled" size="medium" label="Compose" anchorLabel="Compose" />

        {/* Resolver probes — the anchor's three states (see the header's
            evidence boundary): every resolved value rides the probe
            text's COLOR. Closed = the FAB colorway (fab.json); open = the
            close-button sets (plain colors); disabled = sys.state. */}

        {/* Resolver probes — the item rows (enabled per set + disabled) */}
      </View>
    </Scroll>
  )
}

mount(() => (
  <BaselineTheme>
    <FabMenuDemoApp />
  </BaselineTheme>
))
