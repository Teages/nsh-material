/**
 * Test fixture for tests/components/checkbox/checkbox.test.tsx — mirrors playground/fixtures/fab-menu.tsx:
 * a screen exercising the rebuilt checkbox across the tri-state selection, the
 * error set, the disabled rows and the interaction-dependent outline swap.
 *
 * EVIDENCE BOUNDARY (same approach as playground/fixtures/fab-menu.tsx): the
 * headless API reads TEXT spans only, and a Checkbox renders NO text at all
 * (Canvas icon + Views) — every color assertion therefore runs through resolver
 * probes bound to the component's own `checkboxColors` RESOLVER. That verifies
 * the resolver's VALUES and REACTIVITY, not that the real nodes visually render
 * those colors. Probes are queried as `id:<probeID> >> text:<probeID>` (a
 * bare top-level Text testID registers no span range — only nested texts do) and
 * carry every resolved value as the probe text's COLOR — the headless engine
 * does not populate span backgroundColor (verified dead mechanism).
 * Structure/null-ness is pinned on the design data instead (no theme read).
 * Behavior (toggle cycles, gating) runs on the REAL components below.
 */

import type { AnimatedColor, CheckboxTokenContract } from '@teages/native-shell-material'

import { Checkbox, CHECKBOX_TOKENS, checkboxColors, createColorScheme, defineMaterialTheme, schemeTheme, useCompTokens } from '@teages/native-shell-material'
import { colorScheme, mount, Scroll, signal, Text, View } from 'nsh'
import { BaselineTheme } from '../../src/baseline-theme'

/**
 * The app theme registering the component under the hub's namespace, so the
 * fixture can prove a SCOPED override of a state row reaches the resolver.
 */
const checkboxApp = defineMaterialTheme<{ checkbox: CheckboxTokenContract }>({
  comp: { checkbox: CHECKBOX_TOKENS },
})

/**
 * A resolver probe bound in ITS OWN theme scope (so a provider override is
 * visible to the `useCompTokens` read).
 */
function ScopedPressedProbe(props: { id: string }) {
  const tokens = useCompTokens<CheckboxTokenContract>('checkbox', CHECKBOX_TOKENS)
  return <Probe id={props.id} color={checkboxColors({ interaction: 'pressed' }, tokens).pressedLayer} />
}

/**
 * A text probe for one resolved color (spanStyle reads it via
 * `id:<id> >> text:<id>`); the resolved value rides the COLOR (see the header —
 * span backgroundColor is a dead mechanism headlessly). AnimatedColor leaves
 * (box/outline) ride the same slot — a Text `color` accepts an AnimatedNode.
 */
function Probe(props: { id: string, color: AnimatedColor | string | null }) {
  return (
    <View testID={props.id}>
      <Text style={{ fontSize: 12, lineHeight: 16, color: props.color ?? undefined }}>{props.id}</Text>
    </View>
  )
}

/**
 * One interactive checkbox with its own state and a caption (prefixed
 * with the id so assertions cannot cross rows).
 */
function StateRow(props: {
  id: string
  label: string
  initial?: boolean | 'mixed'
  error?: boolean
  disabled?: boolean
}) {
  const checked = signal<boolean | 'mixed'>(props.initial ?? false)
  return (
    <View style={{ flexDirection: 'row', columnGap: 10, alignItems: 'center' }}>
      <Checkbox
        checked={checked()}
        onChange={next => checked.set(next)}
        error={props.error}
        disabled={props.disabled}
        accessibilityLabel={props.label}
        testID={`cb-${props.id}`}
      />
      <Text
        testID={`caption-${props.id}`}
        style={{ fontSize: 14, lineHeight: 20, color: '#000000' }}
      >
        {`${props.label}: ${checked()}`}
      </Text>
    </View>
  )
}

function CheckboxDemoApp() {
  return (
    <Scroll style={{ flex: 1, backgroundColor: '#ffffff' }}>
      <View style={{ flexDirection: 'column', rowGap: 12, padding: 16 }}>
        {/* Tri-state behavior on REAL components (captions track state) */}
        <StateRow id="basic" label="sync" />
        <StateRow id="parent" label="parent" initial="mixed" />

        {/* Error set: visual only — the rows still toggle */}
        <StateRow id="error-unchecked" label="error-unchecked" error />
        <StateRow id="error-checked" label="error-checked" error initial />

        {/* Disabled: presses gated on all three selection states */}
        <StateRow id="disabled-unchecked" label="disabled-unchecked" disabled />
        <StateRow id="disabled-checked" label="disabled-checked" disabled initial />
        <StateRow id="disabled-mixed" label="disabled-mixed" disabled initial="mixed" />

        {/* Resolver probes — the unselected set (see the header's evidence
            boundary): the rest outline is on-surface-variant and swaps to
            on-surface in hover/focus/pressed; the PRESSED ripple row is
            primary (the hub's swapped pressed data). */}

        {/* Resolver probes — the selected + mixed sets (mixed resolves
            through the selected rows: androidx evidence) */}

        {/* Resolver probes — the error sets (unchecked outline + layers,
            checked container + on-error mark) */}

        {/* Resolver probes — the disabled rows (on-surface @0.38 outline /
            box, SURFACE checked mark, pressed layer for completeness) */}

        {/* Scoped override of the unselected pressed layer: the base scope and
            a nested provider each bind their own `useCompTokens`, so the
            resolver read differs only by the scope. */}
        <ScopedPressedProbe id="probe-base-pressed-layer" />
        <checkboxApp.Provider
          reference={schemeTheme(createColorScheme('#6750a4'), colorScheme() === 'dark'
            ? 'dark'
            : 'light').reference}
          system={schemeTheme(createColorScheme('#6750a4'), colorScheme() === 'dark'
            ? 'dark'
            : 'light').system}
          components={{
            checkbox: {
              unselected: {
                pressed: {
                  stateLayer: { color: '#00ff00' },
                },
              },
            },
          }}
        >
          <ScopedPressedProbe id="probe-ov-pressed-layer" />
        </checkboxApp.Provider>
      </View>
    </Scroll>
  )
}

mount(() => (
  <BaselineTheme>
    <CheckboxDemoApp />
  </BaselineTheme>
))
