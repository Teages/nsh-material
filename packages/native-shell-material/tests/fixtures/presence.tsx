/**
 * `createPresence` probe: the public enter/exit controller on one box, with the opacity it binds
 * read back through `presence.style.opacity` (a UI-thread `getValue()`), so the frame a mid-flight
 * interruption starts from is a caption a headless test can assert. The scripted controls run the
 * whole interruption inside the app on timers, so no assertion depends on how far a press advances
 * the manual clock; the painted frames stay the live probe's.
 */

import { effect, mount, signal, Text, View } from 'nsh'
import { createPresence } from '../../src/foundation/transition'

/** Where each interruption lands: inside the exit (short4, 200 ms) and inside the entrance (medium4, 400 ms). */
const EXIT_MID = 80
const ENTER_MID = 80
/** The opacity samples taken after an interruption, in app milliseconds. */
const OFFSETS = [16, 32, 64, 120]

function Control(props: { testID: string, label: string, onPress: () => void }) {
  return (
    <View role="button" testID={props.testID} onPress={props.onPress} style={{ padding: 8 }}>
      <Text>{props.label}</Text>
    </View>
  )
}

function App() {
  const presence = createPresence()
  /** One `<label>@<opacity>` line per read (the label carries the sample's offset), starting with the `held` frame. */
  const samples = signal<string[]>([])
  const phases = signal<string[]>([])
  const presents = signal<boolean[]>([])
  effect(() => {
    const next = presence.phase()
    phases.update(list => (list[list.length - 1] === next
      ? list
      : [...list, next]))
  })
  effect(() => {
    const next = presence.present()
    presents.update(list => (list[list.length - 1] === next
      ? list
      : [...list, next]))
  })

  const record = async (label: string) => {
    const value = await presence.style.opacity.getValue()
    samples.update(list => [...list, `${label}@${value.toFixed(3)}`])
  }
  const sampleAfter = (label: string) => {
    for (const at of OFFSETS) {
      setTimeout(() => {
        void record(`${label}${at}`)
      }, at)
    }
  }
  /** Exit, then re-enter while the exit is still running. */
  const reopenMidExit = () => {
    void presence.exit()
    setTimeout(async () => {
      await record('held')
      void presence.enter()
      sampleAfter('reopen')
    }, EXIT_MID)
  }
  /** Enter, then close while the entrance is still running. */
  const closeMidEnter = () => {
    void presence.enter()
    setTimeout(async () => {
      await record('held')
      void presence.exit()
      sampleAfter('close')
    }, ENTER_MID)
  }

  return (
    <View class="flex-col gap-2 p-4">
      <Text>{`phase=${phases().join(',')}`}</Text>
      <Text>{`present=${presents().map(value => (value
        ? 'true'
        : 'false')).join(',')}`}
      </Text>
      <Each of={samples()}>
        {line => <Text>{line()}</Text>}
      </Each>
      <View class="flex-row flex-wrap">
        <Control testID="presence-enter" label="enter" onPress={() => void presence.enter()} />
        <Control testID="presence-exit" label="exit" onPress={() => void presence.exit()} />
        <Control testID="presence-reopen" label="reopen mid-exit" onPress={reopenMidExit} />
        <Control testID="presence-close-mid-enter" label="close mid-enter" onPress={closeMidEnter} />
      </View>
      <View
        testID="presence-box"
        style={[
          { width: 120, height: 120, backgroundColor: '#6750a4' },
          presence.style,
        ]}
      />
    </View>
  )
}

mount(() => <App />)
