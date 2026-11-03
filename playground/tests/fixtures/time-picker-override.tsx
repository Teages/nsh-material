/**
 * Theme-override fixture for tests/library-time-picker.test.tsx (the
 * text-field-override / search-bar-override precedent): the SAME real
 * `TimeInput` under the spec defaults and under an app theme that registers
 * the INPUT hub namespace (`timeInput` — TIME_INPUT_TOKEN_NAME) with
 * distinctive values.
 *
 * The point is the consumers, read on the REAL rendered spans and frames:
 *
 * - the optional headline Text takes `headline.color` (a Text color) and its
 *   `headline.type` aggregate (the five columns are addressable);
 * - the 12h period halves' Text takes `periodSelector.selected.labelText.color`
 *   and `periodSelector.labelText.size`, proving the typography aggregate is
 *   DERIVED from the overridden column (not a baked `type` default);
 * - `timeInputField.container.width` is the real field View's width, so the
 *   24h field row's wrapper frame grows by exactly 2 × (WIDTH - 96).
 *
 * EVIDENCE BOUNDARY: the field's own digit text is a native `Input` (headless
 * `spanStyle` cannot read input text) and View fills/borders are not
 * headlessly readable; the headline/segment Texts and the wrapper frame ARE
 * the real component's consumers. The height leaf is overridden and probed,
 * but the headless row height is dominated by the display-large separator
 * line box, so height is NOT asserted as a frame — width is the geometry
 * consumer asserted here. The DIAL namespace is covered by
 * tests/components/time-picker/time-picker-dial.test.tsx and the data suite.
 */

import type { TimeInputTokenContract, TimePickerTokenContract } from '@teages/native-shell-material'

import { darkSys, defineMaterialTheme, lightSys, materialRef, TIME_INPUT_TOKEN_NAME, TIME_INPUT_TOKENS, TIME_PICKER_TOKEN_NAME, TIME_PICKER_TOKENS, TimeInput, timeInputFocusIndicator, timePickerMetrics, useCompTokens } from '@teages/native-shell-material'
import { colorScheme, mount, signal, Text, View } from 'nsh'
import { BaselineTheme } from '../../src/baseline-theme'

const app = defineMaterialTheme<{ timeInput: TimeInputTokenContract }>({
  comp: { timeInput: TIME_INPUT_TOKENS },
})

/** Distinctive values so no assertion can coincide with the spec defaults. */
const HEADLINE_COLOR = '#00ff00ff'
const SEGMENT_COLOR = '#ff00ffff'
const SEGMENT_SIZE = 19
const FIELD_HEIGHT = 88
const FIELD_WIDTH = 120
/** A theme-assigned focus ring (the pinned sys rows are null = no ring). */
const FOCUS_RING_COLOR = '#00ffffff'
const FOCUS_RING_WIDTH = 3
const FOCUS_RING_OFFSET = 2

/** The probes read the tree in the OVERRIDING scope (a child of Provider). */
function Probes() {
  const tokens = useCompTokens<TimeInputTokenContract>(TIME_INPUT_TOKEN_NAME, TIME_INPUT_TOKENS)
  const picker = useCompTokens<TimePickerTokenContract>(TIME_PICKER_TOKEN_NAME, TIME_PICKER_TOKENS)
  const metrics = timePickerMetrics({ picker, input: tokens }, { kind: 'input' })
  const ring = timeInputFocusIndicator(tokens)
  return (
    <View>
      <Text testID="tpo-probe-height">{`${tokens.timeInputField.container.height()}`}</Text>
      <Text testID="tpo-probe-metric">{`${metrics.fieldH}`}</Text>
      <Text testID="tpo-probe-size">{`${tokens.periodSelector.labelText.size()}`}</Text>
      <Text testID="tpo-probe-focus-ring">{`${ring.outlineWidth}/${ring.outlineColor}/${ring.outlineOffset}`}</Text>
    </View>
  )
}

function Demo() {
  const defaultFrame = signal('0x0')
  const overrideFrame = signal('0x0')
  const geometryDefault = signal('0x0')
  const geometryOverride = signal('0x0')
  return (
    <View style={{ flexDirection: 'column', rowGap: 8, padding: 16 }}>
      <View
        style={{ alignSelf: 'flex-start', width: 520 }}
        onLayout={e =>
          defaultFrame.set(`${Math.round(e.size.width)}x${Math.round(e.size.height)}`)}
      >
        <TimeInput testID="tpo-default" label="Choose time" variant={12} steppers={false} value="09:05" />
      </View>
      <Text testID="tpo-default-frame">{`default ${defaultFrame()}`}</Text>
      <View
        style={{ alignSelf: 'flex-start' }}
        onLayout={e =>
          geometryDefault.set(`${Math.round(e.size.width)}x${Math.round(e.size.height)}`)}
      >
        <TimeInput testID="tpo-geometry-default" variant={24} steppers={false} value="09:05" />
      </View>
      <Text testID="tpo-geometry-default-frame">{`geometry default ${geometryDefault()}`}</Text>
      <app.Provider
        reference={materialRef}
        system={colorScheme() === 'dark'
          ? darkSys
          : lightSys}
        components={{
          timeInput: {
            headline: { color: HEADLINE_COLOR },
            periodSelector: {
              labelText: { size: SEGMENT_SIZE },
              selected: {
                labelText: { color: SEGMENT_COLOR },
              },
            },
            timeInputField: {
              container: { height: FIELD_HEIGHT, width: FIELD_WIDTH },
            },
            focus: {
              indicator: {
                color: FOCUS_RING_COLOR,
                thickness: FOCUS_RING_WIDTH,
                outline: { offset: FOCUS_RING_OFFSET },
              },
            },
          },
        }}
      >
        <View
          style={{ alignSelf: 'flex-start', width: 520 }}
          onLayout={e =>
            overrideFrame.set(`${Math.round(e.size.width)}x${Math.round(e.size.height)}`)}
        >
          <TimeInput testID="tpo-override" label="Choose time" variant={12} steppers={false} value="09:05" />
        </View>
        <Text testID="tpo-override-frame">{`override ${overrideFrame()}`}</Text>
        <View
          style={{ alignSelf: 'flex-start' }}
          onLayout={e =>
            geometryOverride.set(`${Math.round(e.size.width)}x${Math.round(e.size.height)}`)}
        >
          <TimeInput testID="tpo-geometry-override" variant={24} steppers={false} value="09:05" />
        </View>
        <Text testID="tpo-geometry-override-frame">{`geometry override ${geometryOverride()}`}</Text>
        <Probes />
      </app.Provider>
    </View>
  )
}

mount(() => (
  <BaselineTheme>
    <Demo />
  </BaselineTheme>
))
