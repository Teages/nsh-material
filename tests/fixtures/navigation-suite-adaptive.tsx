/**
 * Adaptive chrome fixture: the explicit expanded rail — modal (with content
 * still underneath and dismissal returning to it) and standard inline — plus
 * the compact/medium modal-rail option.
 */

import type { NavigationSuiteItem } from '../../src/index'

import { mount, signal, Text, View } from 'nsh'
import { Button, NavigationSuite } from '../../src/index'
import { testIcon } from '../icon-helper'
import { BaselineTheme } from './test-theme'

const ITEMS: NavigationSuiteItem[] = [
  {
    id: 'home',
    label: 'Home',
    icon: testIcon('home'),
  },
  {
    id: 'search',
    label: 'Search',
    icon: testIcon('search'),
  },
  {
    id: 'saved',
    label: 'Saved',
    icon: testIcon('favorite'),
  },
  {
    id: 'settings',
    label: 'Settings',
    icon: testIcon('settings'),
  },
]

function AdaptiveSuiteScreen() {
  const selected = signal('home')
  const modal = signal(true)
  const open = signal(true)
  const presses = signal(0)
  return (
    <View style={{ flex: 1, backgroundColor: '#ffffff' }}>
      <NavigationSuite
        items={ITEMS}
        value={selected()}
        onChange={id => selected.set(id)}
        layout="rail"
        railVariant="expanded"
        railModal={modal()}
        railOpen={open()}
        onRailOpenChange={next => open.set(next)}
        testID="adaptive"
      >
        <View style={{ flex: 1, padding: 20, rowGap: 12 }}>
          <Text testID="adaptive-state">
            {`modal:${modal()} rail-open:${open()} selected:${selected()} presses:${presses()}`}
          </Text>
          <Button
            testID="adaptive-content"
            label="Content action"
            onPress={() => presses.update(n => n + 1)}
          />
          <Button
            testID="adaptive-open"
            label="Open rail"
            onPress={() => open.set(true)}
          />
          <Button
            testID="adaptive-modal-toggle"
            label="Toggle modal"
            onPress={() => modal.update(v => !v)}
          />
        </View>
      </NavigationSuite>
    </View>
  )
}

mount(() => (
  <BaselineTheme>
    <AdaptiveSuiteScreen />
  </BaselineTheme>
))
