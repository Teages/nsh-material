/**
 * Theme-override fixture for tests/components/date-picker/date-picker.test.tsx
 * (the chip-override / navigation-rail-override precedent): mounts the REAL
 * `DatePicker` (docked set), `DatePickerDialog` (modal set) and
 * `DatePickerInputDialog` (`comp.dateInput.modal.*`) under an app theme that
 * registers `datePicker` and `dateInput` and overrides rows on BOTH
 * namespaces with distinctive values.
 *
 * The point is the CONSUMERS, not a probe tree:
 * - the docked day labels are the real component's Text spans, so an override
 *   of a typography COLUMN (`docked.date.labelText.size`) must reach the
 *   TextStyle the renderer uses (the derived `type` aggregate), and an
 *   override of a color row must reach the exact span color;
 * - the docked card's `container.{width,height}` must reach layout — the
 *   wrapper's `onLayout` frame is the real measured size of the mounted
 *   DatePicker (the wrapper shrink-wraps it, `alignSelf: flex-start`);
 * - the modal header rows (`modal.header.headline.*` / `supportingText.*`)
 *   reach the real DatePickerDialog spans, and the date-input set's own
 *   `comp.dateInput.modal.header.*` rows reach the real
 *   DatePickerInputDialog spans (the two namespaces stay independent);
 * - the per-state opacity rows are composed into the same hover/focus/ink
 *   values the cell resolver paints (probes read them through the real
 *   resolver, the same way the component does).
 */

import type { DateInputTokenContract, DatePickerTokenContract } from '@teages/native-shell-material'

import { darkSys, DATE_INPUT_TOKENS, DATE_PICKER_TOKEN_NAME, DATE_PICKER_TOKENS, DatePicker, datePickerDayColors, DatePickerDialog, DatePickerInputDialog, defineMaterialTheme, lightSys, materialRef, useCompTokens } from '@teages/native-shell-material'
import { colorScheme, mount, signal, Text, View } from 'nsh'
import { BaselineTheme } from '../../src/baseline-theme'

const app = defineMaterialTheme<{
  datePicker: DatePickerTokenContract
  dateInput: DateInputTokenContract
}>({
  comp: { datePicker: DATE_PICKER_TOKENS, dateInput: DATE_INPUT_TOKENS },
})

/**
 * Distinctive values so no assertion can coincide with a spec default
 * (docked 360×456 / 48dp / body-large 16 / label-large 14 / headline 32…).
 */
const CARD = { width: 400, height: 500 }
const MENU_COLOR = '#102030ff'
const MENU_SIZE = 17
const DAY_COLOR = '#123456ff'
const DAY_SIZE = 19
const OUTSIDE_COLOR = '#654321ff'
const TODAY_COLOR = '#00aa00ff'
const SELECTED_FILL = '#ff0000ff'
const SELECTED_LABEL = '#ffff00ff'
const HOVER_LAYER_COLOR = '#009999ff'
const WEEKDAY_COLOR = '#0000ffff'
const WEEKDAY_SIZE = 15
const MODAL_HEADLINE_COLOR = '#aa0000ff'
const MODAL_HEADLINE_SIZE = 40
const MODAL_SUPPORTING_COLOR = '#00aa00ff'
const MODAL_SUPPORTING_SIZE = 15
const INPUT_HEADLINE_COLOR = '#aa00aaff'
const INPUT_HEADLINE_SIZE = 41
const INPUT_SUPPORTING_COLOR = '#333333ff'
const INPUT_SUPPORTING_SIZE = 16

/**
 * Reads the resolver the real cells use, in the OVERRIDING scope, so the
 * per-state rows are proven through the component's own composition.
 */
function Probe(props: { id: string, color: string }) {
  return (
    <View testID={props.id}>
      <Text style={{ fontSize: 12, lineHeight: 16, color: props.color }}>{props.id}</Text>
    </View>
  )
}

function Probes() {
  const tokens = useCompTokens<DatePickerTokenContract>(DATE_PICKER_TOKEN_NAME, DATE_PICKER_TOKENS)
  const selected = datePickerDayColors({ selected: true }, tokens.docked.date)
  const unselected = datePickerDayColors({}, tokens.docked.date)
  return (
    <View>
      <Probe id="dpo-probe-selected-fill" color={selected.container ?? 'transparent'} />
      <Probe id="dpo-probe-hover-layer" color={unselected.stateLayer.hover} />
    </View>
  )
}

function Demo() {
  const frame = signal('0x0')
  return (
    <app.Provider
      reference={materialRef}
      system={colorScheme() === 'dark'
        ? darkSys
        : lightSys}
      components={{
        datePicker: {
          docked: {
            container: { width: CARD.width, height: CARD.height },
            menuButton: {
              labelText: { color: MENU_COLOR, size: MENU_SIZE },
            },
            date: {
              labelText: { size: DAY_SIZE },
              unselected: {
                labelText: { color: DAY_COLOR },
                outsideMonth: {
                  labelText: { color: OUTSIDE_COLOR },
                },
                // The per-state COLOR rows (the hub repeats them per state).
                hover: {
                  stateLayer: { color: HOVER_LAYER_COLOR },
                },
              },
              today: {
                labelText: { color: TODAY_COLOR },
              },
              selected: {
                container: { color: SELECTED_FILL },
                labelText: { color: SELECTED_LABEL },
              },
              hover: {
                stateLayer: { opacity: 0.2 },
              },
              focus: {
                stateLayer: { opacity: 0.3 },
              },
              pressed: {
                stateLayer: { opacity: 0.4 },
              },
            },
            weekdays: {
              labelText: { color: WEEKDAY_COLOR, size: WEEKDAY_SIZE },
            },
          },
          modal: {
            container: { width: 400, height: 560 },
            header: {
              container: { width: 400, height: 130 },
              headline: { color: MODAL_HEADLINE_COLOR, size: MODAL_HEADLINE_SIZE },
              supportingText: { color: MODAL_SUPPORTING_COLOR, size: MODAL_SUPPORTING_SIZE },
            },
            date: {
              labelText: { size: 18 },
              unselected: {
                labelText: { color: '#111111ff' },
              },
            },
            weekdays: {
              labelText: { color: '#222222ff' },
            },
          },
        },
        dateInput: {
          modal: {
            container: { width: 300, height: 520 },
            header: {
              container: { width: 300, height: 140 },
              headline: { color: INPUT_HEADLINE_COLOR, size: INPUT_HEADLINE_SIZE },
              supportingText: {
                color: INPUT_SUPPORTING_COLOR,
                size: INPUT_SUPPORTING_SIZE,
              },
            },
          },
        },
      }}
    >
      <View style={{ flexDirection: 'column', rowGap: 8 }}>
        <Probes />
        {/* The REAL docked picker: the wrapper shrink-wraps it, so the frame
            IS the mounted card's measured size (the overridden container
            width/height rows). Selected 2025-06-10, today 2025-06-15. */}
        <View
          style={{ alignSelf: 'flex-start' }}
          onLayout={e => frame.set(`${Math.round(e.size.width)}x${Math.round(e.size.height)}`)}
        >
          <DatePicker value="2025-06-10" testID="dpo" />
        </View>
        <Text testID="dpo-frame">{frame()}</Text>
        {/* The REAL modal calendar dialog (draft seeded from value). */}
        <DatePickerDialog
          open
          value="2025-06-15"
          headline="Pick"
          confirm={{
            label: 'OK',
            onPress: () => {},
          }}
          testID="dpd"
        />
        {/* The REAL modal date-input dialog (its own comp.dateInput set). */}
        <DatePickerInputDialog
          open
          value="2025-06-15"
          headline="Type"
          confirm={{
            label: 'OK',
            onPress: () => {},
          }}
          testID="dpi"
        />
      </View>
    </app.Provider>
  )
}

mount(() => (
  <BaselineTheme>
    <Demo />
  </BaselineTheme>
))
