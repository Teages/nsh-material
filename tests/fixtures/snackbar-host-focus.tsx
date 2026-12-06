/**
 * Test fixture for the snackbar host's keyboard order during an EXIT: an actionable entry A is
 * replaced by another actionable entry B (the todo app's `notify` pattern, a fresh id) while the
 * focus sits on the control immediately before the host, and the test Tabs across the host's rows.
 * A departing row is drawn UNDER the live pill, so its action must leave the Tab order: the stop
 * after the caller's control is B's action, never A's (whose handler no-ops while departing).
 *
 * Why the replacement is a timer: a "replace" press would run the exit it starts before the step
 * resolves, so the Tab would always land after A was gone. The show press therefore schedules the
 * replacement, and the test waits for B's row to mount (which happens while A is still mounted,
 * playing its exit) before it presses Tab.
 *
 * The assertion lives in `tests/components/snackbar-host/snackbar-host.test.tsx` and reads which
 * entry's action an Enter press reported, never a colour, a token or a rendered pixel.
 */

import type { SnackbarEntry } from '../../src/index'

import { mount, signal, Text, View } from 'nsh'
import { Button, SnackbarHost } from '../../src/index'
import { BaselineTheme } from './test-theme'

/** How long A stays alone before B replaces it: longer than a step's quiescence window. */
const REPLACE_AFTER = 2500

function SnackbarHostFocusApp() {
  const queue = signal<SnackbarEntry[]>([])
  const report = signal('none')

  /** The host's reports, as the caption the test reads: which entry's action ran. */
  const onAction = (id: string) => report.set(`action:${id}`)
  const onDismiss = (id: string) => queue.update(list => list.filter(entry => entry.id !== id))

  const show = () => {
    report.set('show')
    queue.set([
      {
        id: 'a',
        message: 'Toast A',
        actionLabel: 'Undo A',
        duration: 'indefinite',
      },
    ])
    setTimeout(() => {
      queue.set([
        {
          id: 'b',
          message: 'Toast B',
          actionLabel: 'Undo B',
          duration: 'indefinite',
        },
      ])
    }, REPLACE_AFTER)
  }

  return (
    <View style={{ flex: 1, backgroundColor: '#ffffff' }} testID="sf-root">
      <View style={{
        flex: 1,
        flexDirection: 'column',
        rowGap: 8,
        padding: 16,
      }}
      >
        {/* The caller's one control, immediately before the host: it owns the focus when the
            test Tabs into the host's rows. */}
        <Button label="Show A, then B" testID="sf-show" onPress={show} />
        <Text testID="sf-report" style={{ fontSize: 14, lineHeight: 20, color: '#000000' }}>
          {`report:${report()}`}
        </Text>
      </View>
      <SnackbarHost queue={queue()} onAction={onAction} onDismiss={onDismiss} testID="sf-host" />
    </View>
  )
}

mount(() => (
  <BaselineTheme>
    <SnackbarHostFocusApp />
  </BaselineTheme>
))
