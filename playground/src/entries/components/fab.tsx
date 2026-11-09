/**
 * FAB — catalog entry.
 *
 * The four hub icon-only sizes (small 40, regular 56, medium 80, large 96),
 * the tonal-container and tone color styles and the Expressive "Animated"
 * example (the shape-morphing FAB — `AnimatedFab`, the circle ↔ cookie press
 * morph) have demos.
 */

import type { FabSize } from '@teages/native-shell-material'

import type { Entry } from '../../model'
import { AnimatedFab, Fab, typeStyleFrom, useMaterialTheme } from '@teages/native-shell-material'
import { signal, Text, View } from 'nsh'

function sizeDemo(size: FabSize, testID: string) {
  return function FabDemo() {
    const md = useMaterialTheme()
    const pressed = signal(0)
    return (
      <View class="flex-col gap-3">
        <Fab
          size={size}
          icon="add"
          accessibilityLabel="Add"
          testID={testID}
          onPress={() => pressed.update(n => n + 1)}
        />
        <Text style={{
          ...typeStyleFrom(md, 'bodySmall'),
          color: md.sys.color.onSurfaceVariant(),
        }}
        >Pressed: {pressed()}
        </Text>
      </View>
    )
  }
}

const SmallDemo = sizeDemo('small', 'demo-fab-small')
const RegularDemo = sizeDemo('regular', 'demo-fab-regular')
const MediumDemo = sizeDemo('medium', 'demo-fab-medium')
const LargeDemo = sizeDemo('large', 'demo-fab-large')

function ColorVariantsDemo() {
  const md = useMaterialTheme()
  const pressed = signal(0)
  const bump = () => pressed.update(n => n + 1)
  return (
    <View class="flex-col gap-3">
      <View class="flex-row flex-wrap items-center gap-4">
        <Fab size="regular" variant="primary" icon="add" accessibilityLabel="primary" testID="demo-fab-primary" onPress={bump} />
        <Fab size="regular" variant="secondary" icon="add" accessibilityLabel="secondary" testID="demo-fab-secondary" onPress={bump} />
        <Fab size="regular" variant="tertiary" icon="add" accessibilityLabel="tertiary" testID="demo-fab-tertiary" onPress={bump} />
        <Fab size="regular" variant="surface" icon="add" accessibilityLabel="surface" testID="demo-fab-surface" onPress={bump} />
      </View>
      <View class="flex-row flex-wrap items-center gap-4">
        <Fab size="regular" variant="primaryTone" icon="add" accessibilityLabel="primary tone" testID="demo-fab-primary-tone" onPress={bump} />
        <Fab size="regular" variant="secondaryTone" icon="add" accessibilityLabel="secondary tone" testID="demo-fab-secondary-tone" onPress={bump} />
        <Fab size="regular" variant="tertiaryTone" icon="add" accessibilityLabel="tertiary tone" testID="demo-fab-tertiary-tone" onPress={bump} />
      </View>
      <Text style={{
        ...typeStyleFrom(md, 'bodySmall'),
        color: md.sys.color.onSurfaceVariant(),
      }}
      >Pressed: {pressed()}
      </Text>
    </View>
  )
}

/**
 * The Expressive "Animated" example: each press morphs the container
 * between the circle and the 9-sided cookie (`AnimatedFab`).
 */
function AnimatedDemo() {
  const md = useMaterialTheme()
  const pressed = signal(0)
  const cookie = signal(false)
  return (
    <View class="flex-col gap-3">
      <AnimatedFab
        variant="primary"
        shape={cookie()
          ? 'cookie'
          : 'circle'}
        icon="add"
        accessibilityLabel="Animated FAB"
        testID="demo-fab-animated"
        onPress={() => {
          pressed.update(n => n + 1)
          cookie.update(v => !v)
        }}
      />
      <Text style={{
        ...typeStyleFrom(md, 'bodySmall'),
        color: md.sys.color.onSurfaceVariant(),
      }}
      >
        {cookie()
          ? 'Cookie — press to morph back'
          : 'Circle — press to morph'}
      </Text>
    </View>
  )
}

export const entry: Entry = {
  id: 'fab',
  section: 'components',
  group: 'Actions',
  title: 'FAB',
  description: 'FABs highlight the most common or important action on a screen.',
  spec: 'components/floating-action-button',
  examples: [
    {
      id: 'small',
      title: 'Small (40dp)',
      source: 'catalog',
      Demo: SmallDemo,
    },
    {
      id: 'regular',
      title: 'Regular (56dp, baseline)',
      source: 'catalog',
      Demo: RegularDemo,
    },
    {
      id: 'medium',
      title: 'Medium (80dp)',
      source: 'catalog',
      Demo: MediumDemo,
    },
    {
      id: 'large',
      title: 'Large (96dp)',
      source: 'catalog',
      Demo: LargeDemo,
    },
    {
      id: 'animated',
      title: 'Animated',
      source: 'catalog',
      Demo: AnimatedDemo,
    },
    {
      id: 'color-variants',
      title: 'Color variants',
      description: 'Tonal-container aliases, Expressive tone styles and surface.',
      source: 'catalog',
      Demo: ColorVariantsDemo,
    },
  ],
}
