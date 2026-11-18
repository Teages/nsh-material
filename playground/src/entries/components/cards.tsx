/**
 * Cards — catalog entry.
 * Each variant demo renders
 * BOTH halves of the row's description (static and clickable), so the
 * "Static and clickable." row is honest as one example.
 */

import type { CardVariant } from '@teages/native-shell-material'

import type { Entry } from '../../model'
import { Card, typeStyleFrom, useMaterialTheme } from '@teages/native-shell-material'
import { signal, Text, View } from 'nsh'

function CardVariantDemo(props: { variant: CardVariant, label: string }) {
  const md = useMaterialTheme()
  const presses = signal(0)

  return (
    <View class="w-full flex-col gap-2">
      <Card variant={props.variant} testID={`demo-card-${props.variant}-static`}>
        <View class="gap-1">
          <Text style={{
            ...typeStyleFrom(md, 'titleMedium'),
            color: md.sys.color.onSurface(),
          }}
          >Static {props.label} card
          </Text>
          <Text style={{
            ...typeStyleFrom(md, 'bodyMedium'),
            color: md.sys.color.onSurfaceVariant(),
          }}
          >
            A non-actionable surface for grouped content.
          </Text>
        </View>
      </Card>
      <Card
        variant={props.variant}
        onPress={() => presses.update(n => n + 1)}
        testID={`demo-card-${props.variant}-clickable`}
      >
        <View class="gap-1">
          <Text style={{
            ...typeStyleFrom(md, 'titleMedium'),
            color: md.sys.color.onSurface(),
          }}
          >Clickable {props.label} card
          </Text>
          <Text style={{
            ...typeStyleFrom(md, 'bodyMedium'),
            color: md.sys.color.onSurfaceVariant(),
          }}
          >
            Pressable — with a real state layer on press.
          </Text>
        </View>
      </Card>
      <Text
        style={{
          ...typeStyleFrom(md, 'bodySmall'),
          color: md.sys.color.onSurfaceVariant(),
        }}
        testID={`demo-card-${props.variant}-presses`}
      >
        Pressed {presses()} {presses() === 1
          ? 'time'
          : 'times'}
      </Text>
    </View>
  )
}

function FilledCardsDemo() {
  return <CardVariantDemo variant="filled" label="filled" />
}

function ElevatedCardsDemo() {
  return <CardVariantDemo variant="elevated" label="elevated" />
}

function OutlinedCardsDemo() {
  return <CardVariantDemo variant="outlined" label="outlined" />
}

export const entry: Entry = {
  id: 'cards',
  section: 'components',
  group: 'Containment',
  title: 'Cards',
  description: 'Cards display content and actions about a single subject.',
  spec: 'components/cards',
  examples: [
    {
      id: 'filled',
      title: 'Filled',
      description: 'Static and clickable.',
      source: 'catalog',
      Demo: FilledCardsDemo,
    },
    {
      id: 'elevated',
      title: 'Elevated',
      description: 'Static and clickable.',
      source: 'catalog',
      Demo: ElevatedCardsDemo,
    },
    {
      id: 'outlined',
      title: 'Outlined',
      description: 'Static and clickable.',
      source: 'catalog',
      Demo: OutlinedCardsDemo,
    },
  ],
}
