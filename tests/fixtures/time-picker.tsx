/**
 * Test fixture for the tests/components/time-picker/ suites — the DIAL surface added in
 * alongside the input-mode pair the library already shipped.
 *
 * It mounts the real components only (no demo-local picker markup): a
 * 24-hour dial, a 12-hour dial with its AM/PM column, the vibrant dial and
 * vibrant input, the uncontained dial, the switchable picker and the
 * TimeScroll field, plus a dial-mode dialog (Cancel by default) and its
 * no-Cancel variant. Every caption echoes the committed value (and the
 * dial's phase / the switchable's mode) so the headless tests can assert
 * what the components reported.
 *
 * Colours and typography are DECLARED in the component's `tokens.ts` and
 * resolved by the token suite; this fixture renders behavior only (no probe
 * Texts). Painted pixels are `screenshots/`'s to show, not asserted.
 */

import { mount, Scroll, signal, Text, View } from 'nsh'
import {
  SwitchableTimePicker,
  TimeInput,
  TimePicker,
  TimePickerDialog,
  TimeScroll,
} from '../../src/index'
import { BaselineTheme } from './test-theme'

/**
 * The probe Text's `color` is an animatable slot, so an AnimatedNode
 * override flows through the probe exactly as through the real labels.
 */
function Caption(props: { testID: string, children?: unknown }) {
  return (
    <View testID={props.testID}>
      <Text>{props.children as never}</Text>
    </View>
  )
}

function TimePickerFixture() {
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
  // The dial-mode dialog (Cancel by default) and the no-Cancel variant.
  const dialogOpen = signal(false)
  const noCancelOpen = signal(false)
  // A test-only card offset for the scrim-tap test: a headless press targets
  // the middle of the window, which the centred card covers; the offset
  // moves the card down so that point is on the scrim.
  const scrimProbe = signal(false)
  const dialogCommitted = signal<string | undefined>(undefined)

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
        {/* An EXPLICIT layout wins over the auto window rule (this picker is
            vertical even in a landscape window). */}
        <View testID="tpf-wrap">
          <TimePicker
            testID="tpf"
            layout="vertical"
            value="10:10"
            onChange={() => {}}
          />
        </View>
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
          // Headless scrim presses target the middle of the window: the
          // probe offsets the card by more than its own height so that
          // point falls above it, on the scrim (test-only, off unless the
          // scrim spec asks for it).
          style={scrimProbe()
            ? { marginTop: 1000 }
            : undefined}
          testID="tpdialog"
        />
        <View
          role="button"
          accessibilityLabel="Open dialog with the scrim probe"
          onPress={() => {
            scrimProbe.set(true)
            dialogOpen.set(true)
          }}
          testID="tpdialog-scrim-open"
        >
          <Text>Open (scrim probe)</Text>
        </View>
        {/* The no-Cancel variant (cancel={false}); a look-at-only dialog
            with no confirm — Escape/scrim/back close it. */}
        <View
          role="button"
          accessibilityLabel="Open no-cancel dialog"
          onPress={() => noCancelOpen.set(true)}
          testID="tpnc-open"
        >
          <Text>Open no-cancel</Text>
        </View>
        <TimePickerDialog
          open={noCancelOpen()}
          onDismiss={() => noCancelOpen.set(false)}
          value={dialogCommitted()}
          onChange={next => dialogCommitted.set(next)}
          mode="input"
          headline="No cancel"
          cancel={false}
          testID="tpnc"
        />
        {/* ── resolver probes (color-encoded) ──────────────────────────── */}
      </View>
    </Scroll>
  )
}

mount(() => (
  <BaselineTheme>
    <TimePickerFixture />
  </BaselineTheme>
))
