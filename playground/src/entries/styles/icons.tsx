/**
 * Icons — catalog entry.
 *
 * `src/foundation/icon.tsx` ships one procedural `IconName` set (drawn on a
 * Canvas, no font or network asset) and scales every glyph to the requested
 * `size`. Both examples render exactly that surface: the whole set, and the
 * four sizes the component can draw. There is no separate filled/outlined
 * family, so none is implied.
 */

import type { IconName } from '@teages/native-shell-material'

import type { Entry } from '../../model'
import { Icon, typeStyleFrom, useMaterialTheme } from '@teages/native-shell-material'
import { signal, Text, View } from 'nsh'

/** Every name the `IconName` union accepts, in the union's order. */
const ICON_NAMES: IconName[] = [
  'check',
  'close',
  'add',
  'remove',
  'more-horiz',
  'more-vert',
  'arrow-back',
  'arrow-forward',
  'search',
  'settings',
  'home',
  'favorite',
  'star',
  'share',
  'delete',
  'edit',
  'menu',
  'person',
  'mail',
  'phone',
  'event',
  'camera',
  'image',
  'play',
  'pause',
  'refresh',
  'download',
  'lock',
  'bell',
  'info',
  'warning',
  'check-circle',
  'cancel',
  'expand-more',
  'expand-less',
  'dark-mode',
  'light-mode',
  'palette',
  'animation',
]

function IconSetDemo() {
  const md = useMaterialTheme()
  const selected = signal<string | null>(null)
  return (
    <View class="w-full flex-col gap-4">
      <View class="flex-row flex-wrap gap-2">
        <Each of={ICON_NAMES} key={name => name}>
          {name => (
            <View
              role="button"
              testID={`demo-icon-${name()}`}
              onPress={() => selected.set(name())}
              class="w-20 flex-col items-center gap-1 p-2"
              style={{
                borderRadius: md.sys.shape.corner.medium(),
                backgroundColor:
                  selected() === name()
                    ? md.sys.color.secondaryContainer()
                    : 'transparent',
              }}
            >
              <Icon name={name()} size={28} color={md.sys.color.onSurfaceVariant()} />
              <Text
                style={{
                  ...typeStyleFrom(md, 'labelSmall'),
                  color: md.sys.color.onSurfaceVariant(),
                  numberOfLines: 1,
                }}
              >
                {name()}
              </Text>
            </View>
          )}
        </Each>
      </View>
      <Text style={{
        ...typeStyleFrom(md, 'bodySmall'),
        color: md.sys.color.onSurfaceVariant(),
      }}
      >
        {selected() === null
          ? `${ICON_NAMES.length} procedural Canvas icons. Press one to inspect its name.`
          : `Selected icon: ${selected()}`}
      </Text>
    </View>
  )
}

const SIZES = [20, 24, 40, 48]

function IconSizesDemo() {
  const md = useMaterialTheme()
  return (
    <View class="w-full flex-col gap-3">
      <Each of={SIZES} key={size => size}>
        {size => (
          <View class="flex-row items-center gap-4">
            <View class="w-12">
              <Text
                style={{
                  ...typeStyleFrom(md, 'labelMedium'),
                  color: md.sys.color.onSurfaceVariant(),
                }}
              >{`${size()} dp`}
              </Text>
            </View>
            <Icon name="star" size={size()} color={md.sys.color.primary()} />
            <Icon name="favorite" size={size()} color={md.sys.color.tertiary()} />
            <Text style={{
              ...typeStyleFrom(md, 'bodySmall'),
              color: md.sys.color.onSurfaceVariant(),
            }}
            >
              Drawn on the 24-unit grid and scaled
            </Text>
          </View>
        )}
      </Each>
    </View>
  )
}

export const entry: Entry = {
  id: 'icons',
  section: 'styles',
  group: 'Icons',
  title: 'Icons',
  description: 'Icons are small symbols that identify actions, categories and states at a glance.',
  spec: 'styles/icons/overview',
  examples: [
    {
      id: 'icon-set',
      title: 'Icon set',
      description: 'The Material Symbols the library draws from.',
      source: 'catalog',
      Demo: IconSetDemo,
    },
    {
      id: 'sizes',
      title: 'Sizes',
      description: '20, 24, 40 and 48 dp.',
      source: 'spec',
      Demo: IconSizesDemo,
    },
  ],
}
