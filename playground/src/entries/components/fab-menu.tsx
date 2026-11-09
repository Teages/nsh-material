/**
 * FAB menu — catalog entry.
 *
 * The basic demo is a controlled FAB menu: the anchor
 * rotates its add icon into a close sign and the items stagger open above
 * it. "Go live" is disabled and takes no presses.
 */

import type { FabMenuItem } from '@teages/native-shell-material'

import type { Entry } from '../../model'
import { Button, FabMenu, typeStyleFrom, useMaterialTheme } from '@teages/native-shell-material'
import { signal, Text, View } from 'nsh'

const FAB_MENU_ITEMS: FabMenuItem[] = [
  { id: 'post', label: 'New post', icon: 'edit' },
  { id: 'story', label: 'New story', icon: 'camera' },
  { id: 'live', label: 'Go live', icon: 'play' },
]

function BasicDemo() {
  const md = useMaterialTheme()
  const open = signal(false)
  const pick = signal('none')
  return (
    <View class="flex-col gap-3">
      <View class="flex-row flex-wrap items-center gap-3">
        <Button
          variant="tonal"
          label={open()
            ? 'Close menu'
            : 'Open menu'}
          testID="demo-fabmenu-toggle"
          onPress={() => open.update(v => !v)}
        />
        <Text style={{
          ...typeStyleFrom(md, 'bodyMedium'),
          color: md.sys.color.onSurfaceVariant(),
        }}
        >
          Last action: {pick()}
        </Text>
      </View>
      <View
        class="relative h-64 self-stretch overflow-hidden border"
        style={{
          borderRadius: md.sys.shape.corner.medium(),
          borderColor: md.sys.color.outlineVariant(),
        }}
      >
        <View class="absolute right-4 bottom-4">
          <FabMenu
            items={FAB_MENU_ITEMS}
            open={open()}
            onChange={next => open.set(next)}
            onAction={id => pick.set(id)}
            itemDisabled={id => id === 'live'}
            // The closed FAB names the menu it opens (the web labeling rule);
            // the open close button reads "Toggle menu" + expanded.
            anchorLabel="Create"
            testID="demo-fabmenu"
          />
        </View>
      </View>
    </View>
  )
}

export const entry: Entry = {
  id: 'fab-menu',
  section: 'components',
  group: 'Actions',
  title: 'FAB menu',
  description: 'The FAB menu opens from a FAB to show related actions.',
  spec: 'components/fab-menu',
  examples: [
    {
      id: 'basic',
      title: 'Basic',
      source: 'catalog',
      Demo: BasicDemo,
    },
  ],
}
