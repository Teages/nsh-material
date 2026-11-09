/**
 * Test fixture for tests/components/split-button/split-button.spec.tsx — mirrors
 * tests/fixtures/button.tsx: a screen exercising the rebuilt SplitButton across the
 * hub's four color configurations, five sizes, the menu behavior, the
 * leading-icon contract and the disabled state.
 *
 * EVIDENCE BOUNDARY (same approach as tests/fixtures/icon-button.tsx):
 * the headless API reads TEXT spans only. Color assertions run two ways — (a)
 * the action label span, which IS the real component's Text carrying the
 * resolved content color (queried on the real segment testIDs, e.g.
 * `id:sb-filled-action >> text:Save`), and (b) resolver probes bound to the
 * component's own `splitButtonColors` over the component TOKEN TREE this page
 * binds (`useCompTokens<ButtonTokenContract>("button", BUTTON_TOKENS)`, the
 * same
 * md.comp.button.* tree the component's color resolver reads one-way) — (b) verifies the
 * RESOLVER's values and reactivity, NOT that the real segment nodes visually
 * render those container/outline colors. Probes are queried as `id:<probeID> >>
 * text:<probeID>` (a bare top-level Text testID registers no span range — only
 * nested texts do) and carry every resolved value as the probe text's COLOR —
 * the headless engine does not populate span backgroundColor
 * (verified dead mechanism). A null resolver row (outlined
 * container) is not observable as a color either, so it is asserted through a
 * marker caption bound to the same resolver call.
 */

import type { ViewRef } from 'nsh'
import type { ButtonTokenContract, SplitButtonSize, SplitButtonVariant } from '../../src/index'

import { effect, mount, Scroll, signal, Text, View } from 'nsh'
import { BUTTON_TOKENS, SplitButton, splitButtonColors, useCompTokens } from '../../src/index'
import { BaselineTheme } from './test-theme'

/** The attached menu's entries (IconNames used by the legacy fixture). */
const ITEMS = [
  { id: 'draft', label: 'Save as draft', icon: 'edit' as const },
  { id: 'offline', label: 'Save offline', icon: 'download' as const },
  { id: 'scheduled', label: 'Schedule save', icon: 'event' as const },
  // A row the menu shows but cannot select (menus/guidelines.md: conditions
  // that rule an item out disable it rather than remove it).
  {
    id: 'locked',
    label: 'Save locked copy',
    icon: 'lock' as const,
    disabled: true,
  },
]

/**
 * A text probe for one resolved color (spanStyle reads it via
 * `id:<id> >> text:<id>`); the resolved value rides the COLOR (see the
 * header — span backgroundColor is a dead mechanism headlessly).
 */
/**
 * One split button with its own action counter and menu-pick echo
 * (captions are prefixed with the id so assertions cannot cross rows).
 */
function Row(props: {
  id: string
  label: string
  variant?: SplitButtonVariant
  size?: SplitButtonSize
  disabled?: boolean
}) {
  const count = signal(0)
  const pick = signal('none')
  return (
    <View style={{ flexDirection: 'row', columnGap: 8, alignItems: 'center' }}>
      <SplitButton
        label={props.label}
        variant={props.variant}
        size={props.size}
        disabled={props.disabled}
        items={ITEMS}
        testID={`sb-${props.id}`}
        onAction={() => count.update(c => c + 1)}
        onChange={id => pick.set(id)}
      />
      <Text testID={`c-${props.id}`} style={{ fontSize: 14, lineHeight: 20, color: '#000000' }}>
        {`${props.id}:${count()}`}
      </Text>
      <Text testID={`pick-${props.id}`} style={{ fontSize: 14, lineHeight: 20, color: '#000000' }}>
        {`Pick: ${pick()}`}
      </Text>
    </View>
  )
}

/**
 * The customized panel's card: the caller owns the panel's INITIAL FOCUS
 * (the Menu only focuses its own MenuItem rows), so the first control focuses
 * itself on mount; onFocus/onBlur captions make it observable headlessly.
 */
function PanelCard(props: { onClose: () => void }) {
  const focused = signal(false)
  let first: ViewRef | undefined
  effect(() => {
    first?.focus()
  })
  return (
    <View testID="sb-panel-custom" style={{ padding: 12, rowGap: 8 }}>
      <Text testID="sb-panel-title" style={{ fontSize: 14, lineHeight: 20, color: '#000000' }}>
        Share with a card
      </Text>
      <View
        ref={node => (first = node)}
        role="button"
        testID="sb-panel-close"
        onFocus={() => focused.set(true)}
        onBlur={() => focused.set(false)}
        onPress={props.onClose}
        style={{ padding: 8, backgroundColor: '#eeeeee', alignSelf: 'flex-start' }}
      >
        <Text style={{ fontSize: 14, lineHeight: 20, color: '#000000' }}>Close panel</Text>
      </View>
      <Text testID="sb-panel-focus" style={{ fontSize: 14, lineHeight: 20, color: '#000000' }}>
        {`panel-focus:${focused()
          ? 'yes'
          : 'no'}`}
      </Text>
    </View>
  )
}

function SplitButtonDemoApp() {
  const taps = signal(0)
  const iconOnlyTaps = signal(0)
  // The component token tree the probes resolve through (the component binds
  // the same tree in its own body — md.comp.split-button.*).
  // The hub's split-button Color section reuses md.comp.button.<variant>.* —
  // the resolver reads that tree one-way (no split-button color table).
  const tokens = useCompTokens<ButtonTokenContract>('button', BUTTON_TOKENS)
  const c = (variant: SplitButtonVariant, state: { disabled?: boolean } = {}) =>
    splitButtonColors(variant, state, tokens)

  return (
    <Scroll style={{ flex: 1, backgroundColor: '#ffffff' }}>
      <View style={{ flexDirection: 'column', rowGap: 14, padding: 16 }}>
        {/* The hub's four color configurations (action presses + picks) */}
        <Row id="filled" label="Save" variant="filled" />
        <Row id="tonal" label="Share" variant="tonal" />
        <Row id="elevated" label="Create" variant="elevated" />
        <Row id="outlined" label="Open" variant="outlined" />

        {/* Sizes (labels double as spanStyle probes of the per-size
            typescale) */}
        <Row id="size-xs" label="SXS" variant="filled" size="xs" />
        <Row id="size-sm" label="SSM" variant="filled" size="sm" />
        <Row id="size-md" label="SMD" variant="filled" size="md" />
        <Row id="size-lg" label="SLG" variant="filled" size="lg" />
        <Row id="size-xl" label="SXL" variant="filled" size="xl" />

        {/* Leading-icon contract: a name (the component sizes + colors it) */}
        <View style={{ flexDirection: 'row', columnGap: 8, alignItems: 'center' }}>
          <SplitButton
            label="With icon"
            icon="add"
            items={ITEMS}
            testID="sb-icon"
            onAction={() => taps.update(n => n + 1)}
          />
          <Text testID="c-icon" style={{ fontSize: 14, lineHeight: 20, color: '#000000' }}>
            {taps()}
          </Text>
        </View>

        {/* Icon-only: the label is omitted and the icon carries the action —
            the caller's `actionAccessibilityLabel` keeps it named (hub
            anatomy: the leading button is "icon, label text, or both") */}
        <View style={{ flexDirection: 'row', columnGap: 8, alignItems: 'center' }}>
          <SplitButton
            icon="edit"
            actionAccessibilityLabel="Save document"
            menuAccessibilityLabel="More save options"
            items={ITEMS}
            testID="sb-icononly"
            onAction={() => iconOnlyTaps.update(n => n + 1)}
          />
          <Text testID="c-icononly" style={{ fontSize: 14, lineHeight: 20, color: '#000000' }}>
            {`icon-only:${iconOnlyTaps()}`}
          </Text>
        </View>

        {/* Customized panel: the caller's card renders inside the same
            anchored Menu surface (split-button/guidelines.md: "can be
            customized to open other components like cards"); `items` is
            omitted, so the default rows are replaced. */}
        <View style={{ flexDirection: 'row', columnGap: 8, alignItems: 'center' }}>
          <SplitButton
            label="Share"
            testID="sb-panel"
            panel={close => <PanelCard onClose={close} />}
          />
        </View>

        {/* Disabled: presses must be gated on both segments */}
        <Row id="disabled" label="Disabled" variant="filled" disabled />

        {/* Resolver probes — enabled rows (see the header's evidence
            boundary): every resolved value rides the probe text's COLOR. */}
        {/* The outlined variant's container row is NULL (no container
            token): a null color is not headlessly observable, so the same
            resolver call drives this marker caption instead. */}
        <Text testID="probe-outlined-container-marker" style={{ fontSize: 12, lineHeight: 16, color: '#000000' }}>
          {c('outlined').container === null
            ? 'outlined container: null'
            : 'outlined container: set'}
        </Text>

        {/* Resolver probes — disabled rows (the disabled token set) */}
      </View>
    </Scroll>
  )
}

mount(() => (
  <BaselineTheme>
    <SplitButtonDemoApp />
  </BaselineTheme>
))
