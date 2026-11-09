/**
 * Extended FAB — catalog entry.
 *
 * The labeled small (56), medium (80) and large (96) forms, the text-only
 * form (the icon is optional — hub extended-fab guidelines) and the animated
 * expand/collapse (the controlled `expanded` prop) have demos.
 */

import type { FabSize } from '@teages/native-shell-material'

import type { Entry } from '../../model'
import { Fab, typeStyleFrom, useMaterialTheme } from '@teages/native-shell-material'
import { signal, Text, View } from 'nsh'

/** One labeled form with a press counter. */
function sizeDemo(size: FabSize, label: string, testID: string) {
  return function ExtendedFabDemo() {
    const md = useMaterialTheme()
    const pressed = signal(0)
    return (
      <View class="flex-col gap-3">
        <Fab
          size={size}
          label={label}
          icon="add"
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

const SmallDemo = sizeDemo('small', 'Create', 'demo-extended-fab-small')
const MediumDemo = sizeDemo('medium', 'Create', 'demo-extended-fab-medium')
const LargeDemo = sizeDemo('large', 'Create', 'demo-extended-fab-large')

/**
 * The icon-optional extended form ("Unlike standard FABs, extended FABs
 * don't require an icon" — hub guidelines; the doc's own example label).
 */
function TextOnlyDemo() {
  const md = useMaterialTheme()
  const pressed = signal(0)
  return (
    <View class="flex-col gap-3">
      <Fab
        size="small"
        label="Save draft"
        testID="demo-extended-fab-text-only"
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

/**
 * The animated expand/collapse: the FAB's own press flips the controlled
 * `expanded` (androidx's AnimatedExtendedFloatingActionButton sample).
 */
function AnimatedExpandCollapseDemo() {
  const md = useMaterialTheme()
  const expanded = signal(true)
  return (
    <View class="flex-col gap-3">
      <Fab
        size="small"
        icon="add"
        label="Create"
        expanded={expanded()}
        testID="demo-extended-fab-expand-collapse"
        onPress={() => expanded.update(v => !v)}
      />
      <Text style={{
        ...typeStyleFrom(md, 'bodySmall'),
        color: md.sys.color.onSurfaceVariant(),
      }}
      >
        {expanded()
          ? 'Expanded — icon and label'
          : 'Collapsed — icon only'}
      </Text>
    </View>
  )
}

export const entry: Entry = {
  id: 'extended-fab',
  section: 'components',
  group: 'Actions',
  title: 'Extended FAB',
  description: 'Extended FABs carry the most important action of a screen and add a label.',
  spec: 'components/extended-fab',
  examples: [
    {
      id: 'small',
      title: 'Small (56dp)',
      source: 'catalog',
      Demo: SmallDemo,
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
      id: 'text-only',
      title: 'Text only',
      source: 'catalog',
      Demo: TextOnlyDemo,
    },
    {
      id: 'animated-expand-collapse',
      title: 'Animated expand/collapse',
      source: 'catalog',
      Demo: AnimatedExpandCollapseDemo,
    },
  ],
}
