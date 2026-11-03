/**
 * Test fixture for the tests/components/time-picker/ suites — the DIAL surface added in
 * alongside the input-mode pair the library already shipped.
 *
 * It mounts the real components only (no demo-local picker markup): a
 * 24-hour dial, a 12-hour dial with its AM/PM column, the vibrant dial and
 * vibrant input, the uncontained dial, the switchable picker and the
 * TimeScroll field, plus a dial-mode dialog. Every caption echoes the
 * committed value (and the dial's phase / the switchable's mode) so the
 * headless tests can assert what the components reported.
 *
 * COLOR PROBES — EVIDENCE BOUNDARY (the repo's probe ruling): the probe
 * Texts bind `timePickerColors()` — the components' OWN resolver — so they
 * verify the resolver's values and its reactivity, NOT the rendered View
 * pixels (Views are unreadable by spanStyle). The DIAL NUMBERS, the display
 * fields and the AM/PM labels are real Text spans of the real components,
 * so `spanStyle` assertions on those DO read the rendered dial; the face's
 * circle/handle/track are Canvas and stay a visual-check item (the
 * artifacts/catalog PNGs).
 */

import type {
  AnimatedColor,
  TimeInputTokenContract,
  TimePickerTokenContract,
} from '@teages/native-shell-material'

import {
  SwitchableTimePicker,
  TIME_INPUT_TOKEN_NAME,
  TIME_INPUT_TOKENS,
  TIME_PICKER_TOKEN_NAME,
  TIME_PICKER_TOKENS,
  TimeInput,
  TimePicker,
  timePickerColors,
  TimePickerDialog,
  TimeScroll,
  useCompTokens,
} from '@teages/native-shell-material'
import { mount, Scroll, signal, Text, View } from 'nsh'
import { BaselineTheme } from '../../src/baseline-theme'

/**
 * The probe Text's `color` is an animatable slot, so an AnimatedNode
 * override flows through the probe exactly as through the real labels.
 */
function Probe(props: { id: string, color: AnimatedColor }) {
  return (
    <View testID={props.id}>
      <Text style={{ fontSize: 12, lineHeight: 16, color: props.color }}>{props.id}</Text>
    </View>
  )
}

function Caption(props: { testID: string, children?: unknown }) {
  return (
    <View testID={props.testID}>
      <Text>{props.children as never}</Text>
    </View>
  )
}

function TimePickerFixture() {
  const tokens = useCompTokens<TimePickerTokenContract>(
    TIME_PICKER_TOKEN_NAME,
    TIME_PICKER_TOKENS,
  )
  const inputTokens = useCompTokens<TimeInputTokenContract>(
    TIME_INPUT_TOKEN_NAME,
    TIME_INPUT_TOKENS,
  )
  // The 24-hour dial: committed value + the phase it reported.
  const dialTime = signal<string | undefined>('09:30')
  const dialPhase = signal('hour')
  // The 12-hour dial: value + the period its toggle committed.
  const dial12Time = signal<string | undefined>('21:05')
  // A dial whose report the test drags through the minute phase.
  const dragTime = signal<string | undefined>('00:00')
  // The vibrant dial / input / uncontained dial.
  const vibrantTime = signal<string | undefined>('18:45')
  const vibrantInput = signal<string | undefined>('07:15')
  const uncontainedTime = signal<string | undefined>('10:10')
  // The switchable: value + mode (both must survive the swap).
  const switchTime = signal<string | undefined>('09:30')
  const switchMode = signal('dial')
  // The scroll field.
  const scrollTime = signal<string | undefined>('08:20')
  // The dial-mode dialog.
  const dialogOpen = signal(false)
  const dialogCommitted = signal<string | undefined>(undefined)

  const std = timePickerColors({ picker: tokens, input: inputTokens })
  const vib = timePickerColors({ picker: tokens, input: inputTokens }, { vibrant: true })

  return (
    <Scroll class="flex-1">
      <View class="flex-col gap-4 p-4">
        {/* ── the 24h dial ─────────────────────────────────────────────── */}
        <View testID="tp-wrap">
          <TimePicker
            testID="tp"
            value={dialTime()}
            onChange={next => dialTime.set(next)}
            onPhaseChange={next => dialPhase.set(next)}
          />
        </View>
        <Caption testID="tp-caption">
          Value: {dialTime() ?? 'none'} · Phase: {dialPhase()}
        </Caption>
        <View testID="tp12-wrap">
          <TimePicker
            testID="tp12"
            variant={12}
            value={dial12Time()}
            onChange={next => dial12Time.set(next)}
          />
        </View>
        <Caption testID="tp12-caption">Value: {dial12Time() ?? 'none'}</Caption>
        <View testID="tpdrag-wrap">
          <TimePicker
            testID="tpdrag"
            phase="minute"
            value={dragTime()}
            onChange={next => dragTime.set(next)}
          />
        </View>
        <Caption testID="tpdrag-caption">Value: {dragTime() ?? 'none'}</Caption>
        {/* ── style variants ───────────────────────────────────────────── */}
        <View testID="tpv-wrap">
          <TimePicker
            testID="tpv"
            vibrant
            value={vibrantTime()}
            onChange={next => vibrantTime.set(next)}
          />
        </View>
        <Caption testID="tpv-caption">Value: {vibrantTime() ?? 'none'}</Caption>
        <View testID="tpvinput-wrap" class="flex-col gap-2">
          <TimeInput
            testID="tpvinput"
            vibrant
            variant={12}
            value={vibrantInput()}
            onChange={next => vibrantInput.set(next)}
          />
        </View>
        <Caption testID="tpvinput-caption">Value: {vibrantInput() ?? 'none'}</Caption>
        <View testID="tpu-wrap">
          <TimePicker
            testID="tpu"
            contained={false}
            value={uncontainedTime()}
            onChange={next => uncontainedTime.set(next)}
          />
        </View>
        <Caption testID="tpu-caption">Value: {uncontainedTime() ?? 'none'}</Caption>
        {/* ── switchable + scroll ──────────────────────────────────────── */}
        <View testID="tpdis-wrap">
          <TimePicker
            testID="tpdis"
            disabled
            value="09:30"
            onChange={() => {}}
          />
        </View>
        <Caption testID="tpdis-caption">Disabled dial renders 09:30</Caption>
        <View testID="tps-wrap">
          <SwitchableTimePicker
            testID="tps"
            value={switchTime()}
            onChange={next => switchTime.set(next)}
            onModeChange={next => switchMode.set(next)}
          />
        </View>
        <Caption testID="tps-caption">
          Value: {switchTime() ?? 'none'} · Mode: {switchMode()}
        </Caption>
        <View testID="tpscroll-wrap">
          <TimeScroll
            testID="tpscroll"
            contained
            value={scrollTime()}
            onChange={next => scrollTime.set(next)}
          />
        </View>
        <Caption testID="tpscroll-caption">Value: {scrollTime() ?? 'none'}</Caption>
        {/* ── the dial in a dialog ─────────────────────────────────────── */}
        <View
          role="button"
          accessibilityLabel="Open dial dialog"
          onPress={() => dialogOpen.set(true)}
          testID="tpdialog-open"
        >
          <Text>Open</Text>
        </View>
        <Caption testID="tpdialog-caption">Committed: {dialogCommitted() ?? 'none'}</Caption>
        <TimePickerDialog
          open={dialogOpen()}
          onDismiss={() => dialogOpen.set(false)}
          value={dialogCommitted()}
          onChange={next => dialogCommitted.set(next)}
          mode="dial"
          headline="Select time"
          confirm={{
            label: 'OK',
            onPress: () => dialogOpen.set(false),
          }}
          testID="tpdialog"
        />
        {/* ── resolver probes (color-encoded) ──────────────────────────── */}
        <Probe id="probe-std-container" color={std.container} />
        <Probe id="probe-std-dial" color={std.dial} />
        <Probe id="probe-std-dial-selected" color={std.dialSelected} />
        <Probe id="probe-std-dial-unselected" color={std.dialUnselected} />
        <Probe id="probe-std-period-selected" color={std.periodSelectedContainer} />
        <Probe id="probe-std-field" color={std.inputFieldContainer} />
        <Probe id="probe-std-field-focus" color={std.inputFieldFocusContainer} />
        <Probe id="probe-std-field-label" color={std.inputFieldLabel} />
        <Probe id="probe-vib-container" color={vib.container} />
        <Probe id="probe-vib-dial" color={vib.dial} />
        <Probe id="probe-vib-dial-selected" color={vib.dialSelected} />
        <Probe id="probe-vib-dial-unselected" color={vib.dialUnselected} />
        <Probe id="probe-vib-period-selected" color={vib.periodSelectedContainer} />
        <Probe id="probe-vib-field" color={vib.inputFieldContainer} />
        <Probe id="probe-vib-field-focus" color={vib.inputFieldFocusContainer} />
        <Probe id="probe-vib-field-label" color={vib.inputFieldLabel} />
        <Probe id="probe-vib-scroll" color={vib.scrollContainer} />
        <Probe id="probe-vib-scroll-content" color={vib.scrollContent} />
        <Probe id="probe-vib-scroll-selected" color={vib.scrollSelectedContent} />
      </View>
    </Scroll>
  )
}

mount(() => (
  <BaselineTheme>
    <TimePickerFixture />
  </BaselineTheme>
))
