/**
 * RichTooltip R21 behavior fixture: the inline link, two text buttons, the
 * one-at-a-time registry, and a persistent tooltip's outside-press layer.
 *
 * References:
 * - .agents/skills/material-design/references/components/tooltips/
 *   {guidelines,specs,accessibility}.md
 */

import { mount, signal, Text, View } from 'nsh'
import { Button, RichTooltip } from '../../src/index'
import { BaselineTheme } from './test-theme'

function RichFixture() {
  const linkPresses = signal(0)
  const primaryPresses = signal(0)
  const secondaryPresses = signal(0)
  const outsidePresses = signal(0)

  return (
    <View class="flex-col gap-4 p-4">
      <Button
        variant="outlined"
        size="sm"
        label="Outside action"
        testID="rt-outside"
        onPress={() => outsidePresses.update(n => n + 1)}
      />
      <RichTooltip
        headline="Rich headline"
        text="Rich body with a link"
        link={{
          label: 'Documentation',
          onPress: () => linkPresses.update(n => n + 1),
        }}
        action={{
          label: 'Accept',
          onPress: () => primaryPresses.update(n => n + 1),
        }}
        secondaryAction={{
          label: 'Dismiss',
          onPress: () => secondaryPresses.update(n => n + 1),
        }}
        testID="rt-rich"
      >
        <View class="h-12 w-24 items-center justify-center" testID="rt-rich-anchor">
          <Text>Rich anchor</Text>
        </View>
      </RichTooltip>

      <RichTooltip text="Second rich tooltip" testID="rt-second">
        <View class="h-12 w-24 items-center justify-center" testID="rt-second-anchor">
          <Text>Second anchor</Text>
        </View>
      </RichTooltip>

      <RichTooltip
        text="Secondary-only tooltip"
        secondaryAction={{
          label: 'Dismiss only',
          onPress: () => secondaryPresses.update(n => n + 1),
        }}
        testID="rt-secondary-only"
      >
        <View class="h-12 w-24 items-center justify-center" testID="rt-secondary-only-anchor">
          <Text>Secondary only</Text>
        </View>
      </RichTooltip>

      <Text testID="c-r21">
        {`link:${linkPresses()} primary:${primaryPresses()} secondary:${secondaryPresses()} outside:${outsidePresses()}`}
      </Text>
    </View>
  )
}

mount(() => (
  <BaselineTheme>
    <RichFixture />
  </BaselineTheme>
))
