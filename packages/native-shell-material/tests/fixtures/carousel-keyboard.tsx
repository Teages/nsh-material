/**
 * Carousel keyboard/arrow fixture: one six-item carousel with item 2
 * disabled. The captions expose the focal index and the last activated item.
 *
 * References:
 * - .agents/skills/material-design/references/components/carousel/
 *   accessibility.md §Keyboard navigation
 */

import { mount, signal, Text, View } from 'nsh'
import { Carousel } from '../../src/index'
import { BaselineTheme } from './test-theme'

const ITEMS = [
  { id: 'a', label: 'Alpha' },
  { id: 'b', label: 'Beta' },
  { id: 'c', label: 'Gamma' },
  { id: 'd', label: 'Delta' },
  { id: 'e', label: 'Epsilon' },
  { id: 'f', label: 'Zeta' },
]

function KeyboardCarousel() {
  const index = signal(0)
  const pressed = signal(-1)
  const focus = signal(-1)
  return (
    <View class="flex-col gap-3 p-4">
      <Carousel
        layout="multi-browse"
        items={ITEMS}
        itemHeight={120}
        disabledItems={(_item, i) => i === 2}
        itemLabel={item => item.label}
        onIndexChange={next => index.set(next)}
        onItemFocus={next => focus.set(next ?? -1)}
        onItemPress={(_item, i) => pressed.set(i)}
        renderItem={item => (
          <View class="h-full w-full items-center justify-center">
            <Text>{item.label}</Text>
          </View>
        )}
        testID="kb"
      />
      <Text testID="kb-caption">{`index ${index()} focus ${focus()} pressed ${pressed()}`}</Text>
    </View>
  )
}

mount(() => (
  <BaselineTheme>
    <KeyboardCarousel />
  </BaselineTheme>
))
