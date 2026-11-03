/**
 * Test fixture for tests/components/date-picker/date-picker.test.tsx (playground/fixtures/checkbox.tsx
 * precedent): resolver probes bound to the component's OWN
 * `datePickerDayColors` state resolver and the picker token nodes, so the
 * token leaves
 * (md.comp.date-picker.*) are asserted where they actually resolve — inside a
 * mounted, themed app.
 *
 * Every probe color is a JSX ATTRIBUTE expression calling the resolver: nsh
 * re-evaluates JSX expressions (not component bodies), so a theme switch
 * re-resolves the tokens through the probes — an eagerly built surface object
 * would freeze at the mount theme.
 *
 * EVIDENCE BOUNDARY: the headless API reads TEXT spans only, while the real
 * picker's card fill, day-cell containers, today outline and scrim draw on
 * Views. Probes are queried as `id:<probeID> >> text:<probeID>` and carry the
 * resolved value as the probe text's COLOR (the same boundary the shared
 * library.tsx assertions document). The real components and their real label
 * spans are exercised in ./date-picker.test.tsx against the library fixture;
 * this fixture adds the surface/state values spanStyle cannot reach.
 */

import type { AnimatedColor, DatePickerTokenContract, DividerTokenContract } from '@teages/native-shell-material'

import { DATE_PICKER_TOKEN_NAME, DATE_PICKER_TOKENS, datePickerDayColors, DIVIDER_TOKENS, useCompTokens } from '@teages/native-shell-material'
import { mount, Scroll, Text, View } from 'nsh'
import { BaselineTheme } from '../../src/baseline-theme'

/**
 * A text probe for one resolved color (spanStyle reads it via
 * `id:<id> >> text:<id>`); the resolved value rides the COLOR. The slot is
 * the probe Text's animatable `color`, so an AnimatedNode override flows
 * through the probe the same way it flows through the real labels.
 */
function Probe(props: { id: string, color: AnimatedColor }) {
  return (
    <View testID={props.id}>
      <Text style={{ fontSize: 12, lineHeight: 16, color: props.color }}>{props.id}</Text>
    </View>
  )
}

function DatePickerTokensApp() {
  const tokens = useCompTokens<DatePickerTokenContract>(DATE_PICKER_TOKEN_NAME, DATE_PICKER_TOKENS)
  // The docked set's DATE group — the same group the real docked grid binds.
  const dockedDate = tokens.docked.date
  const divider = useCompTokens<DividerTokenContract>('divider', DIVIDER_TOKENS)

  return (
    <Scroll style={{ flex: 1, backgroundColor: '#ffffff' }}>
      <View style={{ flexDirection: 'column', rowGap: 12, padding: 16 }}>
        {/* Surface rows: card fill, scrim (already alpha-applied),
            weekday/month-label/header text and the standalone divider. */}
        <Probe id="probe-container" color={tokens.docked.container.color()} />
        <Probe id="probe-scrim" color={tokens.scrim()} />
        <Probe id="probe-weekday" color={tokens.docked.weekdays.labelText.color()} />
        <Probe id="probe-month-label" color={tokens.docked.menuButton.labelText.color()} />
        <Probe id="probe-headline" color={tokens.modal.header.headline.color()} />
        <Probe id="probe-supporting" color={tokens.modal.header.supportingText.color()} />
        <Probe id="probe-divider" color={divider.color()} />

        {/* Day grid rows: unselected, today (label + outline), selected
            (fill + label), disabled (@0.38) and the docked-only
            outside-month label (@0.38). */}
        <Probe id="probe-day-unselected" color={datePickerDayColors({}, dockedDate).content} />
        <Probe
          id="probe-day-unselected-layer"
          color={datePickerDayColors({}, dockedDate).stateLayer.hover}
        />
        <Probe id="probe-day-today" color={datePickerDayColors({ today: true }, dockedDate).content} />
        <Probe
          id="probe-day-today-outline"
          color={datePickerDayColors({ today: true }, dockedDate).outline ?? 'transparent'}
        />
        <Probe
          id="probe-day-today-layer"
          color={datePickerDayColors({ today: true }, dockedDate).stateLayer.hover}
        />
        <Probe
          id="probe-day-selected-fill"
          color={datePickerDayColors({ selected: true }, dockedDate).container ?? 'transparent'}
        />
        <Probe
          id="probe-day-selected"
          color={datePickerDayColors({ selected: true }, dockedDate).content}
        />
        <Probe
          id="probe-day-selected-layer"
          color={datePickerDayColors({ selected: true }, dockedDate).stateLayer.hover}
        />
        <Probe
          id="probe-day-disabled"
          color={datePickerDayColors({ disabled: true }, dockedDate).content}
        />
        <Probe
          id="probe-day-disabled-layer"
          color={datePickerDayColors({ disabled: true }, dockedDate).stateLayer.hover}
        />
        <Probe
          id="probe-day-outside-month"
          color={dockedDate.unselected.outsideMonth.labelText.color() as AnimatedColor}
        />
      </View>
    </Scroll>
  )
}

mount(() => (
  <BaselineTheme>
    <DatePickerTokensApp />
  </BaselineTheme>
))
