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

import type { AnimatedColor, CheckboxColorState, CheckboxTokenContract } from '@teages/native-shell-material'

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
  const tokens = useCompTokens<CheckboxTokenContract>('checkbox', CHECKBOX_TOKENS)
  const c = (state: CheckboxColorState) => checkboxColors(state, tokens)
  /** Resolver convenience: the unselected outline across interactions. */
  const outlineFor = (interaction: CheckboxColorState['interaction']): AnimatedColor =>
    c({ checked: false, interaction }).outline ?? 'transparent'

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
        <Probe id="probe-unselected-outline-rest" color={outlineFor('rest')} />
        <Probe id="probe-unselected-outline-hover" color={outlineFor('hover')} />
        <Probe id="probe-unselected-outline-focus" color={outlineFor('focus')} />
        <Probe id="probe-unselected-outline-pressed" color={outlineFor('pressed')} />
        <Probe id="probe-unselected-mark" color={c({ checked: false }).mark} />
        <Probe id="probe-unselected-state-layer" color={c({ checked: false }).stateLayer} />
        <Probe id="probe-unselected-pressed-layer" color={c({ checked: false }).pressedLayer} />

        {/* Resolver probes — the selected + mixed sets (mixed resolves
            through the selected rows: androidx evidence) */}
        <Probe id="probe-selected-box" color={c({ checked: true }).box ?? 'transparent'} />
        <Probe id="probe-selected-mark" color={c({ checked: true }).mark} />
        <Probe id="probe-selected-state-layer" color={c({ checked: true }).stateLayer} />
        <Probe id="probe-selected-pressed-layer" color={c({ checked: true }).pressedLayer} />
        <Probe id="probe-mixed-box" color={c({ checked: 'mixed' }).box ?? 'transparent'} />
        <Probe id="probe-mixed-mark" color={c({ checked: 'mixed' }).mark} />

        {/* Resolver probes — the error sets (unchecked outline + layers,
            checked container + on-error mark) */}
        <Probe
          id="probe-error-unselected-outline"
          color={c({ checked: false, error: true }).outline ?? 'transparent'}
        />
        <Probe
          id="probe-error-unselected-state-layer"
          color={c({ checked: false, error: true }).stateLayer}
        />
        <Probe
          id="probe-error-unselected-pressed-layer"
          color={c({ checked: false, error: true }).pressedLayer}
        />
        <Probe
          id="probe-error-selected-box"
          color={c({ checked: true, error: true }).box ?? 'transparent'}
        />
        <Probe
          id="probe-error-selected-mark"
          color={c({ checked: true, error: true }).mark}
        />

        {/* Resolver probes — the disabled rows (on-surface @0.38 outline /
            box, SURFACE checked mark, pressed layer for completeness) */}
        <Probe
          id="probe-disabled-unchecked-outline"
          color={c({ checked: false, disabled: true }).outline ?? 'transparent'}
        />
        <Probe
          id="probe-disabled-checked-box"
          color={c({ checked: true, disabled: true }).box ?? 'transparent'}
        />
        <Probe id="probe-disabled-checked-mark" color={c({ checked: true, disabled: true }).mark} />
        <Probe
          id="probe-disabled-pressed-layer"
          color={c({ checked: true, disabled: true }).pressedLayer}
        />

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
