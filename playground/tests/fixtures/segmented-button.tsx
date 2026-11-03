/**
 * Test fixture for tests/components/segmented-button/segmented-button.test.tsx — a screen exercising the
 * rebuilt SegmentedButton across selection semantics (single + multiple),
 * the disabled state, the icon contract and presses. Lives in playground/.
 *
 * COLOR PROBES — EVIDENCE BOUNDARY: the probe Texts bind
 * `segmentedButtonColors` — the component's own resolver, over the component
 * TOKEN TREE this page binds
 * (`useCompTokens("outlinedSegmentedButton", SEGMENTED_BUTTON_TOKENS)`, the
 * same md.comp.outlinedSegmentedButton.* tree the component reads) — so they
 * verify the RESOLVER's values and reactivity only, NOT the real segment
 * containers' rendered visuals (View containers are unreadable by spanStyle).
 * The segment
 * LABELS are real Text spans of the real component: spanStyle assertions against
 * `id:<segment> >> text:<label>` DO read the rendered component;
 * container/divider pixels remain pending the CDP runtime verification wave
 *.
 *
 * MECHANICS: spanStyle reads TEXT spans, and a bare top-level `<Text testID>`
 * registers no span range (only NESTED texts do), so each probe is a View
 * carrying the testID around a Text whose literal content is the probe id —
 * queried as `id:<id> >> text:<id>` (the button tests' proven mechanism).
 * COLOR-ENCODED (the headless engine does not populate span backgroundColor,
 * engine limitation): every resolved value — content AND container/divider
 * colors — rides the probe Text's `color`; the probe id says which resolver
 * field it carries. The resolver's null containers are asserted in the test's
 * pure-data case (no fixture needed).
 */

import type { SegmentedButtonInteraction, SegmentedButtonOption, SegmentedButtonTokenContract } from '@teages/native-shell-material'

import { darkSys, defineMaterialTheme, lightSys, materialRef, SEGMENTED_BUTTON_TOKENS, SegmentedButton, segmentedButtonColors, useCompTokens } from '@teages/native-shell-material'
import { colorScheme, mount, Scroll, signal, Text, View } from 'nsh'
import { BaselineTheme } from '../../src/baseline-theme'

const segApp = defineMaterialTheme<{ outlinedSegmentedButton: SegmentedButtonTokenContract }>({
  comp: { outlinedSegmentedButton: SEGMENTED_BUTTON_TOKENS },
})

const HOVER_LABEL = '#ff0000ff'
const FOCUS_LABEL = '#00ff00ff'
const PRESSED_LABEL = '#0000ffff'

/** Resolver probes bound INSIDE the overriding provider. */
function OverrideProbes() {
  const tokens = useCompTokens<SegmentedButtonTokenContract>(
    'outlinedSegmentedButton',
    SEGMENTED_BUTTON_TOKENS,
  )
  return (
    <View style={{ flexDirection: 'row', columnGap: 8 }}>
      <Probe
        id="probe-ov-hover-label"
        color={segmentedButtonColors({ selected: true, interaction: 'hover' }, tokens).labelText}
      />
      <Probe
        id="probe-ov-focus-label"
        color={segmentedButtonColors({ selected: true, interaction: 'focus' }, tokens).labelText}
      />
      <Probe
        id="probe-ov-pressed-label"
        color={segmentedButtonColors({ selected: true, interaction: 'pressed' }, tokens).labelText}
      />
    </View>
  )
}

/**
 * A text probe carrying one resolved color as its Text color
 * (spanStyle reads it via `id:<id> >> text:<id>`; color-encoding — see the
 * header).
 */
function Probe(props: { id: string, color: string }) {
  return (
    <View testID={props.id}>
      <Text style={{ fontSize: 12, lineHeight: 16, color: props.color }}>
        {props.id}
      </Text>
    </View>
  )
}

function SegmentedButtonDemoApp() {
  // The component token tree the probes resolve through (the component binds
  // the same tree in its own body — md.comp.outlinedSegmentedButton.*).
  const tokens = useCompTokens<SegmentedButtonTokenContract>(
    'outlinedSegmentedButton',
    SEGMENTED_BUTTON_TOKENS,
  )
  const c = (state: { selected?: boolean, disabled?: boolean, interaction?: SegmentedButtonInteraction }) =>
    segmentedButtonColors(state, tokens)

  // Single-select: exactly one id at a time.
  const plan = signal('days')
  // Multi-select: ids toggle in and out.
  const filters = signal<string[]>([])
  // Single-select with the 40dp sizing path covered.
  const scale = signal('days')
  // Single-select with named leading icons.
  const view = signal('day')
  // Disabled gating: the first segment is selected AND disabled.
  const pick = signal('days')
  const taps = signal(0)
  const overrideValue = signal<string[]>(['ov'])

  const planOptions: SegmentedButtonOption[] = [
    { id: 'days', label: 'Days' },
    { id: 'weeks', label: 'Weeks' },
    { id: 'months', label: 'Months' },
  ]

  return (
    <Scroll style={{ flex: 1, backgroundColor: '#ffffff' }}>
      <View style={{ flexDirection: 'column', rowGap: 12, padding: 16 }}>
        {/* Single-select with a caption echo. */}
        <SegmentedButton
          options={planOptions}
          value={[
            plan(),
          ]}
          testID="seg-single"
          onChange={next => plan.set(next[0] ?? '')}
        />
        <Text testID="c-plan" style={{ fontSize: 14, lineHeight: 20, color: '#000000' }}>
          {`Plan: ${plan()}`}
        </Text>

        {/* Multi-select: toggles ids in and out. */}
        <SegmentedButton
          options={[
            { id: 'low', label: 'Low' },
            { id: 'mid', label: 'Mid' },
            { id: 'high', label: 'High' },
          ]}
          value={filters()}
          multiple
          testID="seg-multi"
          onChange={next => filters.set(next)}
        />
        <Text testID="c-filters" style={{ fontSize: 14, lineHeight: 20, color: '#000000' }}>
          {`Filters: ${filters().length}`}
        </Text>

        {/* The hub's one 40dp size. */}
        <SegmentedButton
          options={planOptions}
          value={[
            scale(),
          ]}
          testID="seg-sm"
          onChange={next => scale.set(next[0] ?? '')}
        />
        <Text testID="c-scale" style={{ fontSize: 14, lineHeight: 20, color: '#000000' }}>
          {`Scale: ${scale()}`}
        </Text>

        {/* Named leading icons (the component sizes + colors them; the
            check replaces the icon while selected). */}
        <SegmentedButton
          options={[
            { id: 'day', label: 'Day', icon: 'light-mode' },
            { id: 'night', label: 'Night', icon: 'dark-mode' },
          ]}
          value={[
            view(),
          ]}
          testID="seg-icon"
          onChange={next => view.set(next[0] ?? '')}
        />
        <Text testID="c-view" style={{ fontSize: 14, lineHeight: 20, color: '#000000' }}>
          {`View: ${view()}`}
        </Text>

        {/* Disabled: the FIRST segment is selected and disabled — its
            presses are swallowed and it shows the disabled tokens; the
            other segments still report. */}
        <SegmentedButton
          options={[
            { id: 'days', label: 'Days', disabled: true },
            { id: 'weeks', label: 'Weeks' },
            { id: 'months', label: 'Months' },
          ]}
          value={[
            pick(),
          ]}
          testID="seg-disabled"
          onChange={(next) => {
            taps.update(t => t + 1)
            pick.set(next[0] ?? '')
          }}
        />
        <Text testID="c-disabled-taps" style={{ fontSize: 14, lineHeight: 20, color: '#000000' }}>
          {`Taps: ${taps()}`}
        </Text>
        <Text testID="c-pick" style={{ fontSize: 14, lineHeight: 20, color: '#000000' }}>
          {`Pick: ${pick()}`}
        </Text>

        {/* Resolver probes (see the EVIDENCE BOUNDARY header), all
            COLOR-ENCODED: `-content` probes carry the content color,
            `-container` probes the (opaque) container color, `-divider`
            the divider color. The transparent containers assert null in
            the test's pure-data case. */}
        <segApp.Provider
          reference={materialRef}
          system={colorScheme() === 'dark'
            ? darkSys
            : lightSys}
          components={{
            outlinedSegmentedButton: {
              selected: {
                hover: {
                  labelText: { color: HOVER_LABEL },
                },
                focus: {
                  labelText: { color: FOCUS_LABEL },
                },
                pressed: {
                  labelText: { color: PRESSED_LABEL },
                },
              },
            },
          }}
        >
          <SegmentedButton
            options={[
              { id: 'ov', label: 'Overridden' },
            ]}
            value={overrideValue()}
            onChange={next => overrideValue.set(next)}
            testID="seg-override"
          />
          <OverrideProbes />
        </segApp.Provider>

        <View style={{ flexDirection: 'row', columnGap: 8 }}>
          <Probe id="probe-sel-label" color={c({ selected: true }).labelText} />
          <Probe
            id="probe-sel-container"
            color={c({ selected: true }).container ?? ''}
          />
          <Probe id="probe-unsel-label" color={c({}).labelText} />
          <Probe id="probe-outline" color={c({}).outline} />
          <Probe id="probe-sel-icon" color={c({ selected: true }).icon} />
        </View>
        <View style={{ flexDirection: 'row', columnGap: 8 }}>
          <Probe
            id="probe-sel-disabled-label"
            color={c({ selected: true, disabled: true }).labelText}
          />
          <Probe
            id="probe-disabled-outline"
            color={c({ selected: true, disabled: true }).outline}
          />
          <Probe
            id="probe-sel-disabled-container"
            color={c({ selected: true, disabled: true }).container ?? ''}
          />
          <Probe
            id="probe-unsel-disabled-label"
            color={c({ disabled: true }).labelText}
          />
        </View>
      </View>
    </Scroll>
  )
}

mount(() => (
  <BaselineTheme>
    <SegmentedButtonDemoApp />
  </BaselineTheme>
))
