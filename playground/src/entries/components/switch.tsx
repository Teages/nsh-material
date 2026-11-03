/**
 * Switch — catalog entry.
 *
 * Both hub configurations have
 * a real API: the basic track/handle and the icon variant (`icons`).
 */

import type { JSX } from 'nsh'
import type { Entry } from '../../model'

import { Switch, typeStyleFrom, useMaterialTheme } from '@teages/native-shell-material'
import { signal, Text, View } from 'nsh'

function Caption(props: { testID?: string, children?: JSX.Element }) {
  const md = useMaterialTheme()
  return (
    <View testID={props.testID}>
      <Text style={{
        ...typeStyleFrom(md, 'bodySmall'),
        color: md.sys.color.onSurfaceVariant(),
      }}
      >{props.children}
      </Text>
    </View>
  )
}

function BasicSwitchDemo() {
  const md = useMaterialTheme()
  const airplane = signal(false)
  const notifications = signal(true)
  return (
    <View class="flex-col gap-3">
      <View class="flex-row items-center justify-between gap-3">
        <Text style={{
          ...typeStyleFrom(md, 'bodyLarge'),
          color: md.sys.color.onSurface(),
        }}
        >Airplane mode
        </Text>
        <Switch
          checked={airplane()}
          onChange={next => airplane.set(next)}
          accessibilityLabel="Airplane mode"
          testID="demo-switch-off"
        />
      </View>
      <View class="flex-row items-center justify-between gap-3">
        <Text style={{
          ...typeStyleFrom(md, 'bodyLarge'),
          color: md.sys.color.onSurface(),
        }}
        >Notifications
        </Text>
        <Switch
          checked={notifications()}
          onChange={next => notifications.set(next)}
          accessibilityLabel="Notifications"
          testID="demo-switch-on"
        />
      </View>
      <Caption testID="demo-switch-caption">
        Airplane: {airplane()
          ? 'on'
          : 'off'} · Notifications:{' '}
        {notifications()
          ? 'on'
          : 'off'}
      </Caption>
    </View>
  )
}

function IconSwitchDemo() {
  const md = useMaterialTheme()
  const darkTheme = signal(true)
  const guest = signal(false)
  return (
    <View class="flex-col gap-3">
      <View class="flex-row items-center justify-between gap-3">
        <Text style={{
          ...typeStyleFrom(md, 'bodyLarge'),
          color: md.sys.color.onSurface(),
        }}
        >Dark theme
        </Text>
        <Switch
          checked={darkTheme()}
          icons
          onChange={next => darkTheme.set(next)}
          accessibilityLabel="Dark theme"
          testID="demo-switch-icons"
        />
      </View>
      <View class="flex-row items-center justify-between gap-3">
        <Text style={{
          ...typeStyleFrom(md, 'bodyLarge'),
          color: md.sys.color.onSurface(),
        }}
        >Guest mode
        </Text>
        <Switch
          checked={guest()}
          icons
          onChange={next => guest.set(next)}
          accessibilityLabel="Guest mode"
          testID="demo-switch-icons-off"
        />
      </View>
      <Caption testID="demo-switch-icons-caption">
        Dark theme: {darkTheme()
          ? 'on'
          : 'off'} · Guest: {guest()
          ? 'on'
          : 'off'} — a check
        marks the on-handle, a close the off-handle.
      </Caption>
    </View>
  )
}

export const entry: Entry = {
  id: 'switch',
  section: 'components',
  group: 'Selection',
  title: 'Switch',
  description: 'Switches toggle the selection of an item on or off.',
  spec: 'components/switch',
  examples: [
    {
      id: 'basic',
      title: 'Basic',
      source: 'catalog',
      Demo: BasicSwitchDemo,
    },
    {
      id: 'with-thumb-icon',
      title: 'With thumb icon',
      description: 'An icon inside the thumb marks the on and off states.',
      source: 'catalog',
      Demo: IconSwitchDemo,
    },
  ],
}
