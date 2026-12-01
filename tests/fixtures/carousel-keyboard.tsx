/**
 * Carousel keyboard/arrow fixture: one six-item carousel with item 2
 * disabled. The captions expose the focal index and the last activated item.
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

function KeyboardCarousel() {
  const index = signal(0)
  const pressed = signal(-1)
  const focus = signal(-1)
  const nextPressed = signal(false)
  const widths = signal<number[]>([])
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
        renderItem={(item, ctx) => (
          <View
            class="h-full w-full items-center justify-center"
            onLayout={({ bounds }) => {
              const width = Math.round(bounds.size.width)
              widths.update((prev) => {
                if (prev[ctx.index] === width)
                  return prev
                const next = prev.slice()
                next[ctx.index] = width
                return next
              })
            }}
          >
            <Text>{item.label}</Text>
          </View>
        )}
        testID="kb"
      />
      <Button label="After the carousel" onPress={() => nextPressed.set(true)} />
      <If when={nextPressed()}>
        <Text>After carousel activated</Text>
      </If>
      <Text testID="kb-caption">{`index ${index()} focus ${focus()} pressed ${pressed()}`}</Text>
      <Text testID="kb-widths">{`w0 ${widths()[0] ?? 0} w1 ${widths()[1] ?? 0}`}</Text>
    </View>
  )
}

mount(() => (
  <BaselineTheme>
    <KeyboardCarousel />
  </BaselineTheme>
))
