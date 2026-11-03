/**
 * Test fixture for tests/components/date-range-picker/date-range-picker.test.tsx (playground/fixtures/checkbox.tsx
 * precedent): resolver probes bound to the component's OWN
 * `dateRangePickerColors` resolver, so the token leaves
 * (comp.dateRangePicker.*) are asserted where they resolve — inside a
 * mounted, themed app.
 *
 * Every probe color is a JSX ATTRIBUTE expression calling the resolver: nsh
 * re-evaluates JSX expressions (not component bodies), so a theme switch
 * re-resolves the tokens through the probes.
 *
 * EVIDENCE BOUNDARY: the headless API reads TEXT spans only, while the real
 * grid's cell fill, band, today outline and state layers draw on Views.
 * Probes are queried as `id:<probeID> >> text:<probeID>` and carry the
 * resolved value as the probe text's COLOR. The real DateRangePicker (its
 * labels, a11y and typescales) stays pinned on the shared library fixture.
 */

import type { AnimatedColor, DateRangePickerTokenContract } from '@teages/native-shell-material'

import { DATE_RANGE_PICKER_TOKEN_NAME, DATE_RANGE_PICKER_TOKENS, dateRangePickerColors, useCompTokens } from '@teages/native-shell-material'
import { mount, Scroll, Text, View } from 'nsh'
import { BaselineTheme } from '../../src/baseline-theme'

/**
 * A text probe for one resolved color (spanStyle reads it via
 * `id:<id> >> text:<id>`); the resolved value rides the COLOR — the probe
 * Text's animatable `color` slot, so an AnimatedNode override flows through
 * the probe the same way it flows through the real labels.
 */
function Probe(props: { id: string, color: AnimatedColor }) {
  return (
    <View testID={props.id}>
      <Text style={{ fontSize: 12, lineHeight: 16, color: props.color }}>{props.id}</Text>
    </View>
  )
}

function DateRangePickerTokensApp() {
  const tokens = useCompTokens<DateRangePickerTokenContract>(
    DATE_RANGE_PICKER_TOKEN_NAME,
    DATE_RANGE_PICKER_TOKENS,
  )

  return (
    <Scroll style={{ flex: 1, backgroundColor: '#ffffff' }}>
      <View style={{ flexDirection: 'column', rowGap: 12, padding: 16 }}>
        {/* Weekdays + month subhead text rows. */}
        <Probe id="probe-weekdays" color={tokens.weekdays.labelText.color()} />
        <Probe id="probe-subhead" color={tokens.rangeSelection.month.subhead.color()} />

        {/* The day content precedence: selected > inRange > today >
            unselected; the today outline draws on band cells too. */}
        <Probe id="probe-plain-label" color={dateRangePickerColors({}, tokens).label} />
        <Probe id="probe-plain-layer" color={dateRangePickerColors({}, tokens).layer} />
        <Probe
          id="probe-plain-fill"
          color={dateRangePickerColors({}, tokens).container ?? 'transparent'}
        />
        <Probe id="probe-today-label" color={dateRangePickerColors({ today: true }, tokens).label} />
        <Probe
          id="probe-today-outline"
          color={dateRangePickerColors({ today: true }, tokens).outline ?? 'transparent'}
        />
        <Probe
          id="probe-selected-label"
          color={dateRangePickerColors({ selected: true }, tokens).label}
        />
        <Probe
          id="probe-selected-fill"
          color={dateRangePickerColors({ selected: true }, tokens).container ?? 'transparent'}
        />
        <Probe
          id="probe-selected-layer"
          color={dateRangePickerColors({ selected: true }, tokens).layer}
        />
        <Probe
          id="probe-in-range-label"
          color={dateRangePickerColors({ inRange: true }, tokens).label}
        />
        <Probe
          id="probe-in-range-fill"
          color={dateRangePickerColors({ inRange: true }, tokens).container ?? 'transparent'}
        />
        {/* The in-range layer is the hub's on-primary-container row
            (distinct from its on-secondary-container label). */}
        <Probe
          id="probe-in-range-layer"
          color={dateRangePickerColors({ inRange: true }, tokens).layer}
        />
        {/* A band cell that is today keeps the today ring (androidx Day). */}
        <Probe
          id="probe-in-range-today-label"
          color={dateRangePickerColors({ inRange: true, today: true }, tokens).label}
        />
        <Probe
          id="probe-in-range-today-outline"
          color={dateRangePickerColors({ inRange: true, today: true }, tokens).outline ?? 'transparent'}
        />

        {/* Disabled: plain labels @0.38, the endpoint circle + label @0.38,
            the band stays full-alpha. */}
        <Probe
          id="probe-disabled-label"
          color={dateRangePickerColors({ disabled: true }, tokens).label}
        />
        <Probe
          id="probe-disabled-selected-label"
          color={dateRangePickerColors({ selected: true, disabled: true }, tokens).label}
        />
        <Probe
          id="probe-disabled-selected-fill"
          color={dateRangePickerColors({ selected: true, disabled: true }, tokens).container ?? 'transparent'}
        />
        <Probe
          id="probe-disabled-in-range-fill"
          color={dateRangePickerColors({ inRange: true, disabled: true }, tokens).container ?? 'transparent'}
        />
      </View>
    </Scroll>
  )
}

mount(() => (
  <BaselineTheme>
    <DateRangePickerTokensApp />
  </BaselineTheme>
))
