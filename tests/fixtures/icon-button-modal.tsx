/**
 * An IconButton inside the PUBLIC `ModalSurface` — the layer the library's modal families are
 * built on, exported for an app's own surfaces. The button is the modal's only Tab stop, so
 * one Tab focuses it and its tooltip reveals; the question is whether that shown tooltip
 * leaves Escape to the surface (`onDismissAttempt`), as it does inside the library's own
 * dialogs. The button takes presses (a view is a Tab stop when it does) and logs its own focus
 * and blur, so "the tooltip is up because the button is focused" is an event in the log.
 *
 * References:
 * - src/foundation/modal-surface.tsx (every close attempt goes to `onDismissAttempt`)
 * - src/components/tooltip/model.ts (a passive hint on a modal control binds no Escape)
 */

import { mount, signal, Text, View } from 'nsh'
import { Button, IconButton, ModalSurface } from '../../src/index'
import { testIcon } from '../icon-helper'
import { BaselineTheme } from './test-theme'

function IconButtonModalApp() {
  const open = signal(false)
  const events = signal<string[]>([])
  return (
    <View class="flex-col gap-3 p-4">
      <Button testID="ibm-open" label="Open panel" onPress={() => open.set(true)} />
      <Text testID="ibm-events">{`log:${events().join('|')}`}</Text>
      <ModalSurface
        open={open()}
        onDismissAttempt={(reason) => {
          events.update(all => [...all, `attempt:${reason}`])
          open.set(false)
        }}
        testID="ibm-surface"
      >
        <IconButton
          variant="filled"
          icon={testIcon('settings')}
          accessibilityLabel="Panel settings"
          tooltip="Change the panel"
          testID="ibm-tip"
          onPress={() => events.update(all => [...all, 'press'])}
          onFocus={() => events.update(all => [...all, 'focus'])}
          onBlur={() => events.update(all => [...all, 'blur'])}
        />
      </ModalSurface>
    </View>
  )
}

mount(() => (
  <BaselineTheme>
    <IconButtonModalApp />
  </BaselineTheme>
))
