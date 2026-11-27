/**
 * `createPageTransition` probe: the public exit → swap → enter controller on
 * one pane, with the phase/direction history, the swap count and the
 * controller's boolean result printed. The scripted cancel rows run `stop()`
 * on a timer inside the exit, inside the entrance after the swap, and then a
 * retry, so the interruption contract is readable headlessly (the painted
 * frames are a platform probe's).
 *
 * Lives in `tests/fixtures/` with the other test fixtures; the library suite
 * drives it from `tests/foundation/transition.test.tsx`.
 */

import type { Bounds } from 'nsh'

import { cleanup, effect, mount, signal, Text, View } from 'nsh'
import {
  Button,
  createPageTransition,
  SHARED_AXIS_SLIDE_FRACTION,
  sharedAxisX,
} from '../../src/index'
import { BaselineTheme } from './test-theme'

type Page = 'inbox' | 'message'

/** Consecutive duplicates collapse: one entry per state the pane entered. */
function useHistory() {
  const history = signal<string[]>([])
  const push = (entry: string) => {
    if (history()[history().length - 1] === entry)
      return
    history.update(items => [...items, entry])
  }
  return { history, push }
}

function App() {
  const page = signal<Page>('inbox')
  const paneWidth = signal(0)
  const transition = createPageTransition()
  const outcome = signal<'idle' | 'running' | 'completed' | 'cancelled'>('idle')
  const swaps = signal(0)
  const attempts = signal(0)
  const { history, push } = useHistory()
  const timers = new Set<ReturnType<typeof setTimeout>>()
  cleanup(() => {
    for (const timer of timers)
      clearTimeout(timer)
    timers.clear()
  })
  effect(() => push(`${transition.direction()}/${transition.phase()}`))

  const later = (fn: () => void, ms: number) => {
    const timer = setTimeout(() => {
      timers.delete(timer)
      fn()
    }, ms)
    timers.add(timer)
  }

  /** One navigation; `cancelIn` stops the controller 50 ms into that phase. */
  const run = async (
    direction: 'forward' | 'backward',
    target: Page,
    options?: { cancelIn?: 'exit' | 'enter', then?: () => void },
  ) => {
    outcome.set('running')
    attempts.update(count => count + 1)
    if (options?.cancelIn === 'exit')
      later(() => transition.stop(), 50)
    const distance = Math.max(1, paneWidth() * SHARED_AXIS_SLIDE_FRACTION)
    const completed = await transition.go(sharedAxisX(direction, distance), direction, () => {
      page.set(target)
      swaps.update(count => count + 1)
      if (options?.cancelIn === 'enter')
        later(() => transition.stop(), 50)
    })
    outcome.set(completed
      ? 'completed'
      : 'cancelled')
    if (!completed)
      options?.then?.()
  }

  return (
    <View class="flex-col gap-3 p-4">
      <View class="flex-row flex-wrap items-center gap-2">
        <Button
          variant="filled"
          label="Open detail"
          testID="pt-open"
          onPress={() => void run('forward', 'message')}
        />
        <Button
          variant="outlined"
          label="Back"
          testID="pt-back"
          onPress={() => void run('backward', 'inbox')}
        />
      </View>
      <View class="flex-row flex-wrap items-center gap-2">
        <Button
          variant="outlined"
          label="Open + cancel in exit"
          testID="pt-cancel-exit"
          onPress={() => void run('forward', 'message', { cancelIn: 'exit' })}
        />
        <Button
          variant="outlined"
          label="Open + cancel in enter"
          testID="pt-cancel-enter"
          onPress={() => void run('forward', 'message', { cancelIn: 'enter' })}
        />
        <Button
          variant="outlined"
          label="Cancel exit, then reopen"
          testID="pt-cancel-retry"
          onPress={() =>
            void run('forward', 'message', {
              cancelIn: 'exit',
              then: () => void run('forward', 'message'),
            })}
        />
      </View>
      <View
        class="overflow-hidden"
        onLayout={({ bounds }: { bounds: Bounds }) => paneWidth.set(bounds.size.width)}
        style={[
          { height: 120, backgroundColor: '#e0e0ff' },
          transition.style,
        ]}
        testID="pt-pane"
      >
        <Text>{page() === 'inbox'
          ? 'Inbox'
          : 'Message thread'}
        </Text>
      </View>
      <Text testID="pt-caption">
        {`Page: ${page()} · direction: ${transition.direction()} · phase: ${transition.phase()}`}
      </Text>
      <Text testID="pt-mechanics">
        {`Forward outcome: ${outcome()} · swaps: ${swaps()} · attempts: ${attempts()} · page: ${page()} · phase: ${transition.phase()}`}
      </Text>
      <Text testID="pt-sequence">{`Forward sequence: ${history().join(' → ')}`}</Text>
    </View>
  )
}

mount(() => (
  <BaselineTheme>
    <App />
  </BaselineTheme>
))
