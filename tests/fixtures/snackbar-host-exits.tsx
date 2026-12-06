/**
 * Test fixture for the snackbar host's consecutive messages: the app enqueues six entries that
 * REPLACE each other 150ms apart — the todo app's `notify` pattern (`queue.set([one new entry])`),
 * so each departure overlaps the arrival that pushed it out.
 *
 * Why its own file: the burst must start without a test step. A step on a manual clock runs the
 * app's pending timers and animations to quiescence before it resolves, so a press-started burst is
 * already over by the first look. This screen starts it on mount (a 400ms timer, then one push per
 * 150ms), which leaves the whole burst to the sampling in
 * `tests/components/snackbar-host/snackbar-host.test.tsx`; `./snackbar.tsx` stays free of a side
 * effect every other host test would inherit.
 *
 * The scenario asserts placement only (the lane's box and the live pill's band while exits are in
 * flight): no colours, typography or pixels. Its entries are indefinite, so no auto-dismiss timer
 * competes with the burst; the message text is the id (`Burst N`).
 */

import type { SnackbarEntry } from '../../src/index'

import { mount, signal, View } from 'nsh'
import { SnackbarHost } from '../../src/index'
import { BaselineTheme } from './test-theme'

/** How many entries the burst enqueues, and how far apart (ms of app time). */
const BURST = 6
const BURST_GAP = 150
/** The first entry's head start, so the single-row resting box is on screen to read first. */
const BURST_DELAY = 400

function SnackbarHostExitsApp() {
  // The queue lives HERE: the parent owns it, the host only reports (and never
  // mutates it), exactly as the todo app's `notify` does.
  const queue = signal<SnackbarEntry[]>([])
  let n = 0
  const push = () => {
    n += 1
    queue.set([
      { id: `burst-${n}`, message: `Burst ${n}`, duration: 'indefinite' },
    ])
  }
  const burst = () => {
    push()
    const timer = setInterval(() => {
      push()
      if (n >= BURST)
        clearInterval(timer)
    }, BURST_GAP)
  }
  // Scheduled, not awaited: nothing a test step does before the first look may
  // run it (see the header).
  setTimeout(burst, BURST_DELAY)

  return (
    <View style={{ flex: 1, backgroundColor: '#ffffff' }} testID="sx-root">
      <View style={{ flex: 1 }}>
        <View style={{ height: 200 }} />
      </View>
      <SnackbarHost queue={queue()} testID="sx-host" />
    </View>
  )
}

mount(() => (
  <BaselineTheme>
    <SnackbarHostExitsApp />
  </BaselineTheme>
))
