/**
 * `createCentredModalTransition` probe: one centred card over its scrim on the shared transition,
 * with the mount latch and the unmount report a family supplies. The probe samples the latch itself
 * after a close (+100 ms, +400 ms) and can reopen mid-exit from a timer, so every timing assertion
 * is recorded inside the app and none depends on how far a press advances the manual clock.
 */

import type { Signal } from 'nsh'

import { effect, mount, signal, Text, View } from 'nsh'
import { createCentredModalTransition } from '../../src/foundation/modal-transition'
import { useMaterialTheme } from '../../src/index'
import { BaselineTheme } from './test-theme'

/** The card's exit is `duration.short4` (200 ms): 48 ms lands inside it, the samples bracket it. */
const REOPEN_AFTER = 48
const SAMPLE_INSIDE = 100
const SAMPLE_AFTER = 400

function Surface(props: {
  open: () => boolean
  onExited: () => void
  mounts: Signal<number>
}) {
  const md = useMaterialTheme()
  props.mounts.update(n => n + 1)
  const { card, scrim } = createCentredModalTransition(md, {
    open: props.open,
    onExited: props.onExited,
  })

  return (
    // The stage covers the lower half only: the probe's own controls stay pressable above it.
    <View style={{
      position: 'absolute',
      left: 0,
      top: 320,
      right: 0,
      height: 320,
    }}
    >
      <View
        testID="mt-scrim"
        style={[
          {
            position: 'absolute',
            left: 0,
            top: 0,
            right: 0,
            bottom: 0,
            backgroundColor: '#000000',
          },
          scrim.style,
        ]}
      />
      <View
        testID="mt-card"
        style={[
          { width: 120, height: 80 },
          card.style,
        ]}
      >
        <Text>card</Text>
      </View>
    </View>
  )
}

function Probe() {
  const open = signal(false)
  const mounted = signal(false)
  const mounts = signal(0)
  const exited = signal(0)
  const inside = signal('unset')
  const after = signal('unset')
  const exitMs = signal(-1)
  let closedAt = 0

  effect(() => {
    if (open())
      mounted.set(true)
  })

  const sample = () => {
    inside.set('unset')
    after.set('unset')
    setTimeout(() => inside.set(mounted()
      ? 'mounted'
      : 'gone'), SAMPLE_INSIDE)
    setTimeout(() => after.set(mounted()
      ? 'mounted'
      : 'gone'), SAMPLE_AFTER)
  }

  const close = () => {
    closedAt = Date.now()
    open.set(false)
    sample()
  }

  return (
    <View class="flex-col gap-2">
      <Text testID="mt-open" role="button" onPress={() => open.set(true)}>open</Text>
      <Text testID="mt-close" role="button" onPress={close}>close</Text>
      <Text
        testID="mt-reopen-mid-exit"
        role="button"
        onPress={() => {
          close()
          setTimeout(() => open.set(true), REOPEN_AFTER)
        }}
      >
        reopen mid-exit
      </Text>
      <Text testID="mt-mounts">{`mounts ${mounts()}`}</Text>
      <Text testID="mt-exited">{`exited ${exited()}`}</Text>
      <Text testID="mt-open-state">{`open ${open()}`}</Text>
      <Text testID="mt-inside">{`inside ${inside()}`}</Text>
      <Text testID="mt-after">{`after ${after()}`}</Text>
      <Text testID="mt-exit-ms">{`exit ${exitMs()}`}</Text>
      <If when={mounted()}>
        <Surface
          open={() => open()}
          mounts={mounts}
          onExited={() => {
            mounted.set(false)
            exited.update(n => n + 1)
            exitMs.set(Date.now() - closedAt)
          }}
        />
      </If>
    </View>
  )
}

mount(() => (
  <BaselineTheme>
    <Probe />
  </BaselineTheme>
))
