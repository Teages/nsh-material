/**
 * Carousel vertical keyboard fixture: one six-item vertical full-screen
 * carousel (the layout's default orientation) with item 1 disabled. The
 * caption exposes the focal index, the focused item and the last pressed one.
 *
 * References:
 * - .agents/skills/material-design/references/components/carousel/
 *   accessibility.md §Keyboard navigation
 */

import { mount, signal, Text, View } from 'nsh'
import { Button, Carousel } from '../../src/index'
import { BaselineTheme } from './test-theme'

const ITEMS = [
  { id: 'a', label: 'Alpha' },
  { id: 'b', label: 'Beta' },
  { id: 'c', label: 'Gamma' },
  { id: 'd', label: 'Delta' },
  { id: 'e', label: 'Epsilon' },
  { id: 'f', label: 'Zeta' },
]

function VerticalKeyboardCarousel() {
  const index = signal(0)
  const pressed = signal(-1)
  const focus = signal(-1)
  const nextPressed = signal(false)
  return (
    <View class="flex-col gap-3 p-4">
      <Carousel
        layout="full-screen"
        items={ITEMS}
        itemHeight={120}
        disabledItems={(_item, i) => i === 1}
        itemLabel={item => item.label}
        onIndexChange={next => index.set(next)}
        onItemFocus={next => focus.set(next ?? -1)}
        onItemPress={(_item, i) => pressed.set(i)}
        renderItem={item => (
          <View class="h-full w-full items-center justify-center">
            <Text>{item.label}</Text>
          </View>
        )}
        testID="kbv"
      />
      <Button label="After the carousel" onPress={() => nextPressed.set(true)} />
      <If when={nextPressed()}>
        <Text>After carousel activated</Text>
      </If>
      <Text testID="kbv-caption">{`index ${index()} focus ${focus()} pressed ${pressed()}`}</Text>
    </View>
  )
}

mount(() => (
  <BaselineTheme>
    <VerticalKeyboardCarousel />
  </BaselineTheme>
))
