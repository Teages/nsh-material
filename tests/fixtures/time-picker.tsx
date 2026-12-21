/**
 * Test fixture for tests/components/time-picker/ — what the time-pickers
 * playground cannot hold: the keyboard walk's first Tab stops (the
 * play-ground's bar buttons would take them) and the modal layer over a page
 * it covers, including the scrim press's test-only card offset (a headless
 * press targets the middle of the window, which the centred card covers).
 * The prop combinations are
 * tests/components/time-picker/time-picker-playground.test.tsx's, driven
 * through `playgrounds/time-pickers/`.
 *
 * It mounts the real components only: a 24-hour dial whose caption echoes the
 * committed value and the phase it reported, plus the dial-mode dialog behind
 * two opener buttons. Colours and typography are DECLARED in the component's
 * `tokens.ts` and resolved by the token suite; this fixture renders behavior
 * only (no probe Texts). Painted pixels are `tools/screenshots/`'s to show, not
 * asserted.
 */

import { mount, Scroll, signal, Text, View } from 'nsh'
import { TimePicker, TimePickerDialog } from '../../src/index'
import { BaselineTheme } from './test-theme'

function Caption(props: { testID: string, children?: unknown }) {
  return (
    <View testID={props.testID}>
      <Text>{props.children as never}</Text>
    </View>
  )
}

function TimePickerFixture() {
  // The 24-hour dial: the committed value + the phase it reported.
  const dialTime = signal<string | undefined>('09:30')
  const dialPhase = signal('hour')
  // The dial-mode dialog, and the test-only card offset that puts the
  // headless press point on the scrim.
  const dialogOpen = signal(false)
  const scrimProbe = signal(false)
  const dialogCommitted = signal<string | undefined>(undefined)

  return (
    <Scroll class="flex-1">
      <View class="flex-col gap-4 p-4">
        <TimePicker
          testID="tp"
          value={dialTime()}
          onChange={next => dialTime.set(next)}
          onPhaseChange={next => dialPhase.set(next)}
        />
        <Caption testID="tp-caption">
          Value: {dialTime() ?? 'none'} · Phase: {dialPhase()}
        </Caption>

        <View
          role="button"
          accessibilityLabel="Open dial dialog"
          onPress={() => dialogOpen.set(true)}
          testID="tpdialog-open"
        >
          <Text>Open</Text>
        </View>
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
      </View>
    </Scroll>
  )
}

mount(() => (
  <BaselineTheme>
    <TimePickerFixture />
  </BaselineTheme>
))
