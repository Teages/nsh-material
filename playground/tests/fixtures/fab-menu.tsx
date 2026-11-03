/**
 * Test fixture for the fab-menu suites (fab-menu-pins / -colors / -interactions)
 * — mirrors playground/fixtures/split-button.tsx: a screen exercising the rebuilt FAB
 * menu across the color configurations, the anchor transform, the staggered
 * items, the disabled gating and the icon contract.
 *
 * EVIDENCE BOUNDARY (same approach as playground/fixtures/split-button.tsx):
 * the headless API reads TEXT spans (plus onLayout frames) only. Color
 * assertions run two ways — (a) real component Text spans (an extended anchor's
 * label and each item's label carry the resolved + per-state content colors),
 * and (b) resolver probes bound to the component's own
 * `fabMenuAnchorColors`/`fabMenuItemColors` — (b) verifies the RESOLVER's values
 * and reactivity, NOT that the real nodes visually render those container
 * colors. Probes are queried as `id:<probeID> >> text:<probeID>` (a bare
 * top-level Text testID registers no span range — only nested texts do) and
 * carry every resolved value as the probe text's COLOR — the headless engine
 * does not populate span backgroundColor (verified dead mechanism).
 * The theme-OVERRIDE evidence lives in playground/fixtures/fab-menu-override.tsx
 * (real spans + the real anchor frame).
 */

import type { ExtendedFabTokenContract, FabMenuItem, FabMenuTokenContract, FabSpecTokenContract, FabVariant } from '@teages/native-shell-material'

import { EXTENDED_FAB_TOKEN_NAME, EXTENDED_FAB_TOKENS, FAB_MENU_TOKEN_NAME, FAB_MENU_TOKENS, FAB_SPEC_TOKEN_NAME, FAB_SPEC_TOKENS, FabMenu, fabMenuAnchorColors, fabMenuItemColors, useCompTokens } from '@teages/native-shell-material'
import { mount, Scroll, signal, Text, View } from 'nsh'
import { BaselineTheme } from '../../src/baseline-theme'

/**
 * A text probe for one resolved color (spanStyle reads it via
 * `id:<id> >> text:<id>`); the resolved value rides the COLOR (see the header —
 * span backgroundColor is a dead mechanism headlessly).
 */
function Probe(props: { id: string, color: string }) {
  return (
    <View testID={props.id}>
      <Text style={{ fontSize: 12, lineHeight: 16, color: props.color }}>{props.id}</Text>
    </View>
  )
}

/** The menu entries (IconNames used by the legacy fixture). */
const ITEMS: FabMenuItem[] = [
  { id: 'post', label: 'New post', icon: 'edit' },
  { id: 'story', label: 'New story', icon: 'camera' },
  { id: 'live', label: 'Go live', icon: 'play' },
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
  disabled?: boolean
  itemDisabled?: (id: string) => boolean
}) {
  const open = signal(false)
  const pick = signal('none')
  return (
    <View style={{ flexDirection: 'column', rowGap: 8 }}>
      <View style={{ flexDirection: 'row', columnGap: 8, alignItems: 'center' }}>
        <FabMenu
          items={ITEMS}
          open={open()}
          onChange={next => open.set(next)}
          onAction={id => pick.set(id)}
          label={props.label}
          fabVariant={props.variant}
          disabled={props.disabled}
          itemDisabled={props.itemDisabled}
          testID={`fm-${props.id}`}
        />
        <Text testID={`open-${props.id}`} style={{ fontSize: 14, lineHeight: 20, color: '#000000' }}>
          {`${props.id} open: ${open()}`}
        </Text>
        <Text testID={`pick-${props.id}`} style={{ fontSize: 14, lineHeight: 20, color: '#000000' }}>
          {`Pick: ${pick()}`}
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

function FabMenuDemoApp() {
  // The resolvers take the component token trees as REQUIRED parameters: the
  // fixture binds the same trees the component binds in its body, then reads
  // the leaves inside the JSX probe expressions below (so a theme switch
  // re-resolves them — bodies run once).
  // The hub's registration key (comp.fabMenu.*) — the SAME name the component
  // passes to `useCompTokens`, so a theme override cannot miss it.
  const tokens = useCompTokens<FabMenuTokenContract>(FAB_MENU_TOKEN_NAME, FAB_MENU_TOKENS)
  const fabTokens = useCompTokens<FabSpecTokenContract>(FAB_SPEC_TOKEN_NAME, FAB_SPEC_TOKENS)
  const extendedFabTokens = useCompTokens<ExtendedFabTokenContract>(
    EXTENDED_FAB_TOKEN_NAME,
    EXTENDED_FAB_TOKENS,
  )
  const a = (state: {
    open?: boolean
    disabled?: boolean
    variant?: FabVariant
    labeled?: boolean
  }) => fabMenuAnchorColors(state, tokens, fabTokens, extendedFabTokens)
  const i = (state: { disabled?: boolean, variant?: FabVariant }) =>
    fabMenuItemColors(state, tokens)

  return (
    <Scroll style={{ flex: 1, backgroundColor: '#ffffff' }}>
      <View style={{ flexDirection: 'column', rowGap: 14, padding: 16 }}>
        {/* Headless screen engine: scroll content ABOVE the content origin
            is clipped (nsh-testing screen.rs shown()) — a menu opens ~184dp
            above its anchor (8 margin + 3×56 rows + 2×4 gaps), so the
            fixtures need ≥184dp of content above the first anchor
            (16 padding + this spacer). */}
        <View style={{ height: 200 }} />
        {/* Color configurations (extended anchors, so the label span is a
            real content-color probe; the set pairing follows fabVariant) */}
        <Row id="primary" variant="primary" label="Create" />
        <Row id="secondary" variant="secondary" label="Share" />
        <Row id="tertiary" variant="tertiary" label="Edit" />
        <Row id="surface" variant="surface" label="Compose" />

        {/* Icon-only anchor (no text span; the default "Toggle menu"
            accessibility label applies) */}
        <Row id="icons" />

        {/* Item gating: "Go live" renders disabled and takes no presses */}
        <Row id="gated" variant="primary" itemDisabled={id => id === 'live'} />

        {/* Disabled anchor: presses gated, no menu */}
        <Row id="disabled" variant="primary" disabled />

        {/* Forced open while disabled: the menu must not render */}
        <ForcedRow id="forced" />

        {/* Resolver probes — the anchor's three states (see the header's
            evidence boundary): every resolved value rides the probe
            text's COLOR. Closed = the FAB colorway (fab.json); open = the
            close-button sets (plain colors); disabled = sys.state. */}
        <Probe id="probe-primary-anchor-closed-container" color={a({ open: false, variant: 'primary' }).container} />
        <Probe id="probe-primary-anchor-closed-content" color={a({ open: false, variant: 'primary' }).content} />
        <Probe id="probe-secondary-anchor-closed-container" color={a({ open: false, variant: 'secondary' }).container} />
        <Probe id="probe-tertiary-anchor-closed-container" color={a({ open: false, variant: 'tertiary' }).container} />
        <Probe id="probe-surface-anchor-closed-container" color={a({ open: false, variant: 'surface' }).container} />
        <Probe id="probe-primary-anchor-open-container" color={a({ open: true, variant: 'primary' }).container} />
        <Probe id="probe-primary-anchor-open-content" color={a({ open: true, variant: 'primary' }).content} />
        <Probe id="probe-primary-anchor-open-state-layer" color={a({ open: true, variant: 'primary' }).stateLayer} />
        <Probe id="probe-secondary-anchor-open-container" color={a({ open: true, variant: 'secondary' }).container} />
        <Probe id="probe-tertiary-anchor-open-container" color={a({ open: true, variant: 'tertiary' }).container} />
        <Probe id="probe-surface-anchor-open-container" color={a({ open: true, variant: 'surface' }).container} />
        <Probe id="probe-anchor-disabled-container" color={a({ open: false, disabled: true }).container} />
        <Probe id="probe-anchor-disabled-content" color={a({ open: false, disabled: true }).content} />

        {/* Resolver probes — the item rows (enabled per set + disabled) */}
        <Probe id="probe-primary-item-container" color={i({ variant: 'primary' }).container} />
        <Probe id="probe-primary-item-content" color={i({ variant: 'primary' }).content} />
        <Probe
          id="probe-primary-item-label"
          color={i({ variant: 'primary' }).label ?? i({ variant: 'primary' }).content}
        />
        <Probe id="probe-primary-item-state-layer" color={i({ variant: 'primary' }).stateLayer} />
        <Probe id="probe-secondary-item-container" color={i({ variant: 'secondary' }).container} />
        <Probe id="probe-tertiary-item-container" color={i({ variant: 'tertiary' }).container} />
        <Probe id="probe-surface-item-container" color={i({ variant: 'surface' }).container} />
        <Probe id="probe-item-disabled-container" color={i({ disabled: true }).container} />
        <Probe id="probe-item-disabled-content" color={i({ disabled: true }).content} />
        <Probe id="probe-anchor-disabled-state-layer" color={a({ open: true, disabled: true }).stateLayer} />
      </View>
    </Scroll>
  )
}

mount(() => (
  <BaselineTheme>
    <FabMenuDemoApp />
  </BaselineTheme>
))
