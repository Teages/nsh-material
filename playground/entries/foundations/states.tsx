/**
 * States — catalog entry.
 *
 * The demos use the library's own state machinery rather than painting
 * overlays: Card/Button carry hover and focus state layers on the element
 * itself, every press host clips the Material ink ripple, and Slider is the
 * library's drag control (its handle narrows and the value indicator follows
 * the drag). The "dragged" example is therefore real, not a stand-in.
 */

import type { Entry } from '../../model'

import { Button, Card, Slider, typeStyleFrom, useMaterialTheme } from '@teages/native-shell-material'
import { signal, Text, View } from 'nsh'

function HoverStateDemo() {
  const md = useMaterialTheme()
  const presses = signal(0)

  return (
    <View class="w-full flex-col gap-2">
      <Card
        variant="elevated"
        onPress={() => presses.update(n => n + 1)}
        testID="demo-state-hover-surface"
      >
        <View class="flex-col gap-1">
          <Text style={{
            ...typeStyleFrom(md, 'titleMedium'),
            color: md.sys.color.onSurface(),
          }}
          >
            Hover the card
          </Text>
          <Text style={{
            ...typeStyleFrom(md, 'bodySmall'),
            color: md.sys.color.onSurfaceVariant(),
          }}
          >
            The Card's own hover style adds the state layer and lifts it one elevation level.
          </Text>
        </View>
      </Card>
      <Text
        style={{
          ...typeStyleFrom(md, 'bodySmall'),
          color: md.sys.color.onSurfaceVariant(),
        }}
        testID="demo-state-hover-presses"
      >
        {`Hover presses: ${presses()}`}
      </Text>
    </View>
  )
}

function FocusStateDemo() {
  const md = useMaterialTheme()
  return (
    <View class="w-full flex-col gap-2">
      <View class="flex-row flex-wrap gap-2">
        <Card variant="outlined" onPress={() => {}} testID="demo-state-focus-first">
          <Text style={{
            ...typeStyleFrom(md, 'titleSmall'),
            color: md.sys.color.onSurface(),
          }}
          >
            First card
          </Text>
        </Card>
        <Card variant="outlined" onPress={() => {}} testID="demo-state-focus-second">
          <Text style={{
            ...typeStyleFrom(md, 'titleSmall'),
            color: md.sys.color.onSurface(),
          }}
          >
            Second card
          </Text>
        </Card>
      </View>
      <Text style={{
        ...typeStyleFrom(md, 'bodySmall'),
        color: md.sys.color.onSurfaceVariant(),
      }}
      >
        Tab between the two cards: the focused card paints its focus state layer on the element
        itself, and the outlined border switches to the focus color.
      </Text>
    </View>
  )
}

function PressedStateDemo() {
  const md = useMaterialTheme()
  const presses = signal(0)

  return (
    <View class="w-full flex-col gap-2">
      <Button
        variant="filled"
        label="Press to see the pressed state"
        testID="demo-state-pressed-button"
        onPress={() => presses.update(n => n + 1)}
      />
      <Text
        style={{
          ...typeStyleFrom(md, 'bodySmall'),
          color: md.sys.color.onSurfaceVariant(),
        }}
        testID="demo-state-pressed-count"
      >
        {`Pressed ${presses()} ${presses() === 1
          ? 'time'
          : 'times'} — the button morphs toward its pressed corner.`}
      </Text>
    </View>
  )
}

function DraggedStateDemo() {
  const md = useMaterialTheme()
  const value = signal(40)

  return (
    <View class="w-full flex-col gap-2">
      <Text
        style={{
          ...typeStyleFrom(md, 'bodyMedium'),
          color: md.sys.color.onSurface(),
        }}
        testID="demo-state-dragged-value"
      >
        {`Value: ${value()}`}
      </Text>
      <Slider
        value={value()}
        labeled
        accessibilityLabel="Drag state value"
        onChange={next => value.set(next)}
        testID="demo-state-dragged-slider"
      />
      <Text style={{
        ...typeStyleFrom(md, 'bodySmall'),
        color: md.sys.color.onSurfaceVariant(),
      }}
      >
        Drag the handle: it narrows while dragged and the value indicator appears above it.
      </Text>
    </View>
  )
}

function RippleStateDemo() {
  const md = useMaterialTheme()
  const presses = signal(0)

  return (
    <View class="w-full flex-col gap-2">
      <Card
        variant="filled"
        onPress={() => presses.update(n => n + 1)}
        testID="demo-state-ripple-surface"
      >
        <View class="flex-col gap-1">
          <Text style={{
            ...typeStyleFrom(md, 'titleMedium'),
            color: md.sys.color.onSurface(),
          }}
          >
            Press and hold
          </Text>
          <Text style={{
            ...typeStyleFrom(md, 'bodySmall'),
            color: md.sys.color.onSurfaceVariant(),
          }}
          >
            The Material ink ripple spreads from the pointer across this pressable surface, clipped
            by its rounded frame.
          </Text>
        </View>
      </Card>
      <Text
        style={{
          ...typeStyleFrom(md, 'bodySmall'),
          color: md.sys.color.onSurfaceVariant(),
        }}
        testID="demo-state-ripple-presses"
      >
        {`Ripple presses: ${presses()}`}
      </Text>
    </View>
  )
}

export const entry: Entry = {
  id: 'states',
  section: 'foundations',
  group: 'Interaction',
  title: 'States',
  description:
    'States are the visual feedback a component shows as people hover, focus, press and drag it.',
  spec: 'foundations/interaction/states',
  examples: [
    {
      id: 'hover',
      title: 'Hover',
      description: 'The state layer a pointer resting on a component adds.',
      source: 'spec',
      Demo: HoverStateDemo,
    },
    {
      id: 'focus',
      title: 'Focus',
      description: 'The focus indicator for keyboard and switch-access interaction.',
      source: 'spec',
      Demo: FocusStateDemo,
    },
    {
      id: 'pressed',
      title: 'Pressed',
      description: 'The ripple and state layer while a component is pressed.',
      source: 'spec',
      Demo: PressedStateDemo,
    },
    {
      id: 'dragged',
      title: 'Dragged',
      description: 'The state layer while a component is being dragged.',
      source: 'spec',
      Demo: DraggedStateDemo,
    },
    {
      id: 'ripple',
      title: 'Ripple',
      description: 'The ink ripple that confirms a tap on a surface.',
      source: 'spec',
      Demo: RippleStateDemo,
    },
  ],
}
