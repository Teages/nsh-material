/**
 * Test fixture for tests/components/switch/switch.test.tsx — mirrors playground/fixtures/fab-menu.tsx: a
 * screen exercising the rebuilt Switch across the checked/unchecked/disabled
 * states, the icons configuration, the toggle gating and the exported
 * switchColors resolver.
 *
 * EVIDENCE BOUNDARY (same approach as playground/fixtures/fab-menu.tsx): the
 * headless API reads TEXT spans only and the switch renders none (its glyphs are
 * Canvas icons) — color assertions run through resolver probes bound to the
 * component's own `switchColors`, which verify the RESOLVER's values and
 * reactivity, NOT that the real nodes visually render those colors. Probes are queried
 * as `id:<probeID> >> text:<probeID>` (a bare top-level Text testID registers no
 * span range — only nested texts do) and carry every resolved value as the probe
 * text's COLOR — the headless engine does not populate span backgroundColor
 * (verified dead mechanism). No upward-opening overlays exist here,
 * so the scroll-clip rule needs no spacer (plain rows in flow).
 */

import type { ComponentTokenTree, SwitchColorState, SwitchTokenContract } from '@teages/native-shell-material'
import type { TextStyle } from 'nsh'

import { createColorScheme, defineMaterialTheme, schemeTheme, Switch, SWITCH_TOKENS, switchColors, useCompTokens } from '@teages/native-shell-material'
import { colorScheme, mount, Scroll, signal, Text, View } from 'nsh'
import { BaselineTheme } from '../../src/baseline-theme'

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

/**
 * One switch wired to its own signal, with a prefixed state caption so
 * assertions cannot cross rows.
 */
function Row(props: {
  id: string
  initial?: boolean
  icons?: boolean
  disabled?: boolean
}) {
  const on = signal(!!props.initial)
  return (
    <View style={{ flexDirection: 'row', columnGap: 12, alignItems: 'center' }}>
      <Switch
        checked={on()}
        onChange={next => on.set(next)}
        icons={props.icons}
        disabled={props.disabled}
        accessibilityLabel={props.id}
        testID={`sw-${props.id}`}
      />
      <Text testID={`caption-${props.id}`} style={{ fontSize: 14, lineHeight: 20, color: '#000000' }}>
        {`${props.id}: ${on()
          ? 'on'
          : 'off'}`}
      </Text>
    </View>
  )
}

/**
 * Probe color shorthand: the resolver's read of one state (the JSX
 * expression re-evaluates on theme switches — the reactivity test rides
 * these). `trackOutline` is non-null only on unselected tracks (the
 * selected no-outline null is pinned in the design data test) — every
 * trackOutline probe below reads an unselected state.
 */
function probe(
  id: string,
  state: SwitchColorState,
  key: 'track' | 'trackOutline' | 'handle' | 'icon' | 'stateLayer',
  tokens: ComponentTokenTree<SwitchTokenContract>,
) {
  return <Probe id={id} color={switchColors(state, tokens)[key]!} />
}

/**
 * The app theme registering the switch under the hub's namespace, so the
 * fixture can prove a SCOPED override of a state row reaches the resolver.
 */
const switchApp = defineMaterialTheme<{ switch: SwitchTokenContract }>({
  comp: { switch: SWITCH_TOKENS },
})

/**
 * A resolver probe bound in ITS OWN theme scope (so a provider override is
 * visible to the `useCompTokens` read).
 */
function ScopedHoverProbe(props: { id: string }) {
  const tokens = useCompTokens<SwitchTokenContract>('switch', SWITCH_TOKENS)
  return <Probe id={props.id} color={switchColors({ checked: false, hovered: true }, tokens).handle} />
}

function SwitchDemoApp() {
  const tokens = useCompTokens<SwitchTokenContract>('switch', SWITCH_TOKENS)
  return (
    <Scroll style={{ flex: 1, backgroundColor: '#ffffff' }}>
      <View style={{ flexDirection: 'column', rowGap: 14, padding: 16 }}>
        {/* Interactive rows (real press machinery) */}
        <Row id="plain" />
        <Row id="preset" initial />
        <Row id="icons" icons />
        <Row id="preset-icons" initial icons />
        <Row id="locked" disabled initial />

        {/* Resolver probes — enabled rest states (track/outline/handle/
            icon/state-layer per the set's rows) */}
        {probe('probe-on-track', { checked: true }, 'track', tokens)}
        {probe('probe-on-handle', { checked: true }, 'handle', tokens)}
        {probe('probe-on-icon', { checked: true }, 'icon', tokens)}
        {probe('probe-on-state-layer', { checked: true }, 'stateLayer', tokens)}
        {probe('probe-off-track', { checked: false }, 'track', tokens)}
        {/* The unselected outline is a real color (the selected one is null
            — no probe carries it; pinned in the design data test). */}
        <Probe
          id="probe-off-outline"
          color={switchColors({ checked: false }, tokens).trackOutline ?? ''}
        />
        {probe('probe-off-handle', { checked: false }, 'handle', tokens)}
        {probe('probe-off-icon', { checked: false }, 'icon', tokens)}
        {probe('probe-off-state-layer', { checked: false }, 'stateLayer', tokens)}

        {/* Resolver probes — disabled (selected + unselected) */}
        {probe('probe-disabled-on-track', { checked: true, disabled: true }, 'track', tokens)}
        {probe('probe-disabled-on-handle', { checked: true, disabled: true }, 'handle', tokens)}
        {probe('probe-disabled-on-icon', { checked: true, disabled: true }, 'icon', tokens)}
        {probe('probe-disabled-off-track', { checked: false, disabled: true }, 'track', tokens)}
        {probe('probe-disabled-off-outline', { checked: false, disabled: true }, 'trackOutline', tokens)}
        {probe('probe-disabled-off-handle', { checked: false, disabled: true }, 'handle', tokens)}
        {probe('probe-disabled-off-icon', { checked: false, disabled: true }, 'icon', tokens)}

        {/* Resolver probes — interaction states (hover/focus/pressed
            handle colors; the pressed state-layer colors per state) */}
        {probe('probe-hover-on-handle', { checked: true, hovered: true }, 'handle', tokens)}
        {probe('probe-hover-off-handle', { checked: false, hovered: true }, 'handle', tokens)}
        {probe('probe-focus-on-handle', { checked: true, focused: true }, 'handle', tokens)}
        {probe('probe-pressed-on-handle', { checked: true, pressed: true }, 'handle', tokens)}
        {probe('probe-pressed-off-handle', { checked: false, pressed: true }, 'handle', tokens)}
        {probe('probe-pressed-on-state-layer', { checked: true, pressed: true }, 'stateLayer', tokens)}
        {probe('probe-pressed-off-state-layer', { checked: false, pressed: true }, 'stateLayer', tokens)}

        {/* Scoped override of the unselected hover handle: the base scope
            and a nested provider each bind their own `useCompTokens`, so the
            resolver read differs only by the scope. */}
        <ScopedHoverProbe id="probe-base-hover-handle" />
        <switchApp.Provider
          reference={schemeTheme(createColorScheme('#6750a4'), colorScheme() === 'dark'
            ? 'dark'
            : 'light').reference}
          system={schemeTheme(createColorScheme('#6750a4'), colorScheme() === 'dark'
            ? 'dark'
            : 'light').system}
          components={{
            switch: {
              unselected: {
                hover: {
                  handle: { color: '#00ff00' },
                },
              },
            },
          }}
        >
          <ScopedHoverProbe id="probe-ov-hover-handle" />
        </switchApp.Provider>
      </View>
    </Scroll>
  )
}

mount(() => (
  <BaselineTheme>
    <SwitchDemoApp />
  </BaselineTheme>
))
