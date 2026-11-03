/**
 * Test fixture for tests/components/radio/radio.test.tsx — mirrors playground/fixtures/fab-menu.tsx: a
 * screen exercising the rebuilt Radio + RadioGroup — selection cycles (incl. the
 * no-deselect re-press rule), per-option disabled gating, bare-radio presses,
 * the icon/state-layer/label color rules and the real label spans.
 *
 * EVIDENCE BOUNDARY (same approach as playground/fixtures/fab-menu.tsx): the
 * headless API reads TEXT spans only. The group rows' LABELS are the real
 * component's Texts (the adjacent-label color, queried on the real testIDs), but
 * the glyph (ring/dot/state layer) is drawn by Views no span carries — color
 * assertions for those run through fixture probes bound to the component's own
 * `radioColors` RESOLVER and therefore verify the RESOLVER's values and
 * reactivity, NOT the rendered visuals. Probes are queried as `id:<probeID> >>
 * text:<probeID>` (a bare top-level Text testID registers no span range — only
 * nested texts do) and carry every resolved value as the probe text's COLOR —
 * the headless engine does not populate span backgroundColor
 * (verified dead mechanism).
 */

import type { RadioGroupOption, RadioTokenContract } from '@teages/native-shell-material'
import type { TextStyle } from 'nsh'

import { createColorScheme, defineMaterialTheme, Radio, RADIO_TOKENS, radioColors, RadioGroup, schemeTheme, useCompTokens } from '@teages/native-shell-material'
import { colorScheme, mount, Scroll, signal, Text, View } from 'nsh'
import { BaselineTheme } from '../../src/baseline-theme'

/**
 * The app theme registering the radio under the hub's namespace, so the
 * fixture can prove a SCOPED override of a state row reaches the resolver
 * (the scope chain, not just the default tree).
 */
const radioApp = defineMaterialTheme<{ radioButton: RadioTokenContract }>({
  comp: { radioButton: RADIO_TOKENS },
})

/**
 * A resolver probe bound in ITS OWN theme scope (so a provider override is
 * visible to the `useCompTokens` read).
 */
function ScopedPressedProbe(props: { id: string }) {
  const tokens = useCompTokens<RadioTokenContract>('radioButton', RADIO_TOKENS)
  return <Probe id={props.id} color={radioColors({ interaction: 'pressed' }, tokens).pressedRipple} />
}

/**
 * A text probe for one resolved color (spanStyle reads it via
 * `id:<id> >> text:<id>`); the resolved value rides the COLOR (see the header —
 * span backgroundColor is a dead mechanism headlessly).
 */
function Probe(props: { id: string, color: TextStyle['color'] }) {
  return (
    <View testID={props.id}>
      <Text style={{ fontSize: 12, lineHeight: 16, color: props.color }}>{props.id}</Text>
    </View>
  )
}

/** The demo options: two selectable + one per-option disabled row. */
const PLAN_OPTIONS: RadioGroupOption[] = [
  { id: 'home', label: 'Home' },
  { id: 'office', label: 'Office' },
  { id: 'off', label: 'Not applicable', disabled: true },
]

/**
 * One group with a value caption and a change COUNTER — the counter
 * pins the no-deselect rule (re-pressing the selected row must not
 * increment it).
 */
function GroupRow(props: { id: string, options?: RadioGroupOption[], initial?: string }) {
  const value = signal(props.initial ?? 'home')
  const picks = signal(0)
  return (
    <View style={{ flexDirection: 'column', rowGap: 4 }}>
      <RadioGroup
        options={props.options ?? PLAN_OPTIONS}
        value={value()}
        onChange={(id) => {
          value.set(id)
          picks.update(n => n + 1)
        }}
        testID={`rg-${props.id}`}
      />
      <Text testID={`value-${props.id}`} style={{ fontSize: 14, lineHeight: 20, color: '#000000' }}>
        {`${props.id} value: ${value()}`}
      </Text>
      <Text testID={`picks-${props.id}`} style={{ fontSize: 14, lineHeight: 20, color: '#000000' }}>
        {`${props.id} picks: ${picks()}`}
      </Text>
    </View>
  )
}

/**
 * Bare radios wired to their own signals (their onChange reports every
 * press — the fixture toggles, which a bare radio's caller may do; the
 * no-deselect rule belongs to the group).
 */
function BareRow(props: { id: string, disabled?: boolean, initial?: boolean }) {
  const checked = signal(props.initial ?? false)
  return (
    <View style={{ flexDirection: 'row', columnGap: 8, alignItems: 'center' }}>
      <Radio
        checked={checked()}
        onChange={() => checked.update(v => !v)}
        disabled={props.disabled}
        accessibilityLabel={`bare ${props.id}`}
        testID={`radio-${props.id}`}
      />
      <Text testID={`bare-${props.id}`} style={{ fontSize: 14, lineHeight: 20, color: '#000000' }}>
        {`${props.id} checked: ${checked()}`}
      </Text>
    </View>
  )
}

function RadioDemoApp() {
  const radioTokens = useCompTokens<RadioTokenContract>('radioButton', RADIO_TOKENS)
  const rc = (state: Parameters<typeof radioColors>[0]) => radioColors(state, radioTokens)
  return (
    <Scroll style={{ flex: 1, backgroundColor: '#ffffff' }}>
      <View style={{ flexDirection: 'column', rowGap: 14, padding: 16 }}>
        {/* Selection cycles: move the value across rows (the change
            counter must track every REAL change), then the no-deselect
            re-press and the disabled option against the same counter. */}
        <GroupRow id="main" />

        {/* A group mounted pre-selected (the dot must not play the
            entrance) with only two options. */}
        <GroupRow id="preset" initial="office" options={[PLAN_OPTIONS[0], PLAN_OPTIONS[1]]} />

        {/* Per-option disabled: "Not applicable" rejects presses; its
            label does not dim (real span asserted in the test). */}
        <GroupRow id="gated" />

        {/* Bare radios: press toggles the fixture's signal (onChange on
            every press), a disabled one rejects presses. */}
        <BareRow id="plain" />
        <BareRow id="preset-on" initial />
        <BareRow id="off" disabled />

        {/* Resolver probes — the glyph + state layers + label (see the
            header's evidence boundary): every resolved value rides the
            probe text's COLOR. Selection-aware pressed layers, the
            unselected interacted (hover/focus) icon rows, the disabled
            glyph and the never-dimming label. */}
        <Probe id="probe-sel-icon" color={rc({ selected: true }).icon} />
        <Probe id="probe-sel-hover-layer" color={rc({ selected: true }).hoverLayer} />
        <Probe id="probe-sel-focus-layer" color={rc({ selected: true }).focusLayer} />
        <Probe id="probe-sel-pressed-base" color={rc({ selected: true }).pressedBase} />
        <Probe id="probe-sel-pressed-ripple" color={rc({ selected: true }).pressedRipple} />
        <Probe id="probe-unsel-icon" color={rc({}).icon} />
        <Probe id="probe-unsel-interacted-icon" color={rc({ interaction: 'focus' }).icon} />
        <Probe id="probe-sel-pressed-icon" color={rc({ selected: true, interaction: 'pressed' }).icon} />
        <Probe id="probe-unsel-hover-layer" color={rc({}).hoverLayer} />
        <Probe id="probe-unsel-focus-layer" color={rc({}).focusLayer} />
        <Probe id="probe-unsel-pressed-base" color={rc({}).pressedBase} />
        <Probe id="probe-unsel-pressed-ripple" color={rc({}).pressedRipple} />
        <Probe id="probe-disabled-sel-icon" color={rc({ selected: true, disabled: true }).icon} />
        <Probe id="probe-disabled-unsel-icon" color={rc({ disabled: true }).icon} />
        <Probe id="probe-label" color={rc({}).label} />
        <Probe id="probe-disabled-label" color={rc({ disabled: true }).label} />

        {/* Scoped override of the unselected pressed state-layer color:
            the base scope and a nested provider each bind their own
            `useCompTokens`, so the resolver read differs only by scope. */}
        <ScopedPressedProbe id="probe-base-pressed" />
        <radioApp.Provider
          reference={schemeTheme(createColorScheme('#6750a4'), colorScheme() === 'dark'
            ? 'dark'
            : 'light').reference}
          system={schemeTheme(createColorScheme('#6750a4'), colorScheme() === 'dark'
            ? 'dark'
            : 'light').system}
          components={{
            radioButton: {
              unselected: {
                pressed: {
                  stateLayer: { color: '#00ff00' },
                },
              },
            },
          }}
        >
          <ScopedPressedProbe id="probe-ov-pressed" />
        </radioApp.Provider>
      </View>
    </Scroll>
  )
}

mount(() => (
  <BaselineTheme>
    <RadioDemoApp />
  </BaselineTheme>
))
