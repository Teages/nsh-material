/**
 * Carousel header-arrow fixture: a header row with the show-all arrow, and a
 * small all-items page that repeats the header.
 *
 * References:
 * - .agents/skills/material-design/references/components/carousel/
 *   accessibility.md §Requirements on scrolling pages
 */

import { mount, signal, Text, View } from 'nsh'
import { Button, Carousel } from '../../src/index'
import { BaselineTheme } from './test-theme'

const ITEMS = [
  { id: 'a', label: 'Alpha' },
  { id: 'b', label: 'Beta' },
  { id: 'c', label: 'Gamma' },
]

function HeaderCarousel() {
  const open = signal(false)
  return (
    <View class="flex-col gap-3 p-4">
      <If when={!open()}>
        <Carousel
          layout="multi-browse"
          items={ITEMS}
          itemHeight={120}
          itemLabel={item => item.label}
          header={<Text testID="hc-header">Browse</Text>}
          showAll={{
            label: 'Show all',
            onPress: () => open.set(true),
          }}
          renderItem={item => (
            <View class="h-full w-full items-center justify-center">
              <Text>{item.label}</Text>
            </View>
          )}
          testID="hc"
        />
      </If>
      <If when={open()}>
        <View class="flex-col gap-3">
          <View class="flex-row items-center gap-3">
            <Text testID="hc-all-header" style={{ flex: 1 }}>Browse</Text>
            <Button
              variant="text"
              size="sm"
              label="Back"
              testID="hc-back"
              onPress={() => open.set(false)}
            />
          </View>
          <Text testID="hc-all-page">All items</Text>
        </View>
      </If>
    </View>
  )
}

mount(() => (
  <BaselineTheme>
    <HeaderCarousel />
  </BaselineTheme>
))
