/**
 * Test fixture for tests/components/checkbox/checkbox.spec.tsx — mirrors tests/fixtures/fab-menu.tsx:
 * a screen exercising the rebuilt checkbox across the tri-state selection, the
 * error set, the disabled rows and the interaction-dependent outline swap.
 *
 * EVIDENCE BOUNDARY (same approach as tests/fixtures/fab-menu.tsx): the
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

import type { CheckboxTokenContract } from '../../src/index'

import { colorScheme, mount, Scroll, signal, Text, View } from 'nsh'
import { Checkbox, CHECKBOX_TOKENS, createColorScheme, defineMaterialTheme, schemeTheme } from '../../src/index'
import { BaselineTheme } from './test-theme'

/**
 * The app theme registering the component under the hub's namespace, so the
 * fixture can prove a SCOPED override of a state row reaches the resolver.
 */
const checkboxApp = defineMaterialTheme<{ checkbox: CheckboxTokenContract }>({
  comp: { checkbox: CHECKBOX_TOKENS },
})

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
  roundedStrokes?: boolean
}) {
  const checked = signal<boolean | 'mixed'>(props.initial ?? false)
  return (
    <View style={{ flexDirection: 'row', columnGap: 10, alignItems: 'center' }}>
      <Checkbox
        checked={checked()}
        onChange={next => checked.set(next)}
        error={props.error}
        disabled={props.disabled}
        roundedStrokes={props.roundedStrokes}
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

/**
 * The label-carrying row (`label`): the whole 48dp row is the control, so a
 * press on the LABEL toggles it (the hub's "select either the text label or
 * the checkbox"). The caption lives outside the row and only reports state.
 */
function LabeledRow(props: {
  id: string
  label: string
  initial?: boolean | 'mixed'
  disabled?: boolean
}) {
  const checked = signal<boolean | 'mixed'>(props.initial ?? false)
  return (
    <View style={{ flexDirection: 'column' }}>
      <Checkbox
        checked={checked()}
        onChange={next => checked.set(next)}
        label={props.label}
        disabled={props.disabled}
        testID={`cbl-${props.id}`}
      />
      <Text
        testID={`label-caption-${props.id}`}
        style={{ fontSize: 12, lineHeight: 16, color: '#000000' }}
      >
        {`label-${props.id}: ${checked()}`}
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

        {/* Rounded strokes (the hub's 2dp round-cap mark): the Canvas branch
            replaces the procedural icon mark, in every selection state. */}
        <StateRow id="rounded" label="rounded" roundedStrokes />
        <StateRow id="rounded-mixed" label="rounded-mixed" initial="mixed" roundedStrokes />

        {/* Error set: visual only — the rows still toggle */}
        <StateRow id="error-unchecked" label="error-unchecked" error />
        <StateRow id="error-checked" label="error-checked" error initial />
        {/* Error + mixed (R24): error wins and a mixed box renders through
            the checked rows, so the combined state resolves error.selected
            (the spec pins the rule; the hub publishes no error+mixed group). */}
        <StateRow id="error-mixed" label="error-mixed" error initial="mixed" />

        {/* Disabled: presses gated on all three selection states */}
        <StateRow id="disabled-unchecked" label="disabled-unchecked" disabled />
        <StateRow id="disabled-checked" label="disabled-checked" disabled initial />
        <StateRow id="disabled-mixed" label="disabled-mixed" disabled initial="mixed" />

        {/* Labelled rows: the row IS the control (label press included) */}
        <LabeledRow id="sync" label="Label sync" />
        <LabeledRow id="mixed" label="Label mixed" initial="mixed" />
        <LabeledRow id="off" label="Label off" disabled />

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
