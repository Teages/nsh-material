/**
 * Icon buttons — catalog entry.
 *
 * Every example has a demo: the four emphasis variants plus the
 * component-owned "Tinted" (see `src/components/button/icon-button.json`
 * variant.tinted.sourceNote — no hub or androidx token set exists), the
 * four-style toggle set, the three hub width configurations and all five
 * hub sizes (the `IconButton` size/width props landed with the
 * expressive API extension, 2026-10-30). B.12 compound rows stay split
 * per variant.
 */

import type { IconButtonSize, IconButtonVariant, IconButtonWidth } from '../../../src'

import type { Entry } from '../../model'
import { signal, Text, View } from 'nsh'
import {
  IconButton,

  typeStyleFrom,
  useMaterialTheme,
} from '../../../src'

/** Rest, selected and disabled states of one variant. */
function variantDemo(variant: IconButtonVariant, label: string, testID: string) {
  return function IconButtonDemo() {
    const md = useMaterialTheme()
    return (
      <View class="flex-col gap-3">
        <View class="flex-row flex-wrap items-center gap-3">
          <IconButton variant={variant} icon="favorite" accessibilityLabel={`${label} favorite`} testID={testID} />
          <IconButton
            variant={variant}
            selected
            icon="favorite"
            accessibilityLabel={`${label} selected`}
            testID={`${testID}-selected`}
          />
          <IconButton variant={variant} disabled icon="favorite" accessibilityLabel={`${label} disabled`} />
        </View>
        <Text style={{
          ...typeStyleFrom(md, 'bodySmall'),
          color: md.sys.color.onSurfaceVariant(),
        }}
        >
          {label}: unselected, selected, disabled.
        </Text>
      </View>
    )
  }
}

const StandardDemo = variantDemo('standard', 'Standard', 'demo-iconbutton-standard')
const FilledDemo = variantDemo('filled', 'Filled', 'demo-iconbutton-filled')
const TonalDemo = variantDemo('tonal', 'Tonal', 'demo-iconbutton-tonal')
const OutlinedDemo = variantDemo('outlined', 'Outlined', 'demo-iconbutton-outlined')
const TintedDemo = variantDemo('tinted', 'Tinted', 'demo-iconbutton-tinted')

/**
 * One width configuration across the three readable sizes (filled, so
 * the container — and with it the width — is visible).
 */
function widthDemo(width: IconButtonWidth, caption: string, testID: string) {
  return function IconButtonWidthDemo() {
    const md = useMaterialTheme()
    return (
      <View class="flex-col gap-3">
        <View class="flex-row flex-wrap items-center gap-3">
          <IconButton variant="filled" size="sm" width={width} icon="favorite" accessibilityLabel={`${caption} small`} testID={testID} />
          <IconButton variant="filled" size="md" width={width} icon="favorite" accessibilityLabel={`${caption} medium`} />
          <IconButton variant="filled" size="lg" width={width} icon="favorite" accessibilityLabel={`${caption} large`} />
        </View>
        <Text style={{
          ...typeStyleFrom(md, 'bodySmall'),
          color: md.sys.color.onSurfaceVariant(),
        }}
        >{caption}
        </Text>
      </View>
    )
  }
}

const WidthNarrowDemo = widthDemo(
  'narrow',
  'Narrow width (filled, sizes S/M/L): 32, 48 and 64dp containers.',
  'demo-iconbutton-width-narrow',
)
const WidthUniformDemo = widthDemo(
  'default',
  'Uniform width (the hub\'s default; filled, sizes S/M/L): 40, 56 and 96dp containers.',
  'demo-iconbutton-width-uniform',
)
const WidthWideDemo = widthDemo(
  'wide',
  'Wide width (filled, sizes S/M/L): 52, 72 and 128dp containers.',
  'demo-iconbutton-width-wide',
)

/**
 * One hub size set: unselected and selected (the rest shape inverts at
 * every size), with the container height called out.
 */
function sizeDemo(size: IconButtonSize, caption: string, testID: string) {
  return function IconButtonSizeDemo() {
    const md = useMaterialTheme()
    return (
      <View class="flex-col gap-3">
        <View class="flex-row flex-wrap items-center gap-3">
          <IconButton variant="filled" size={size} icon="favorite" accessibilityLabel={`${caption} unselected`} testID={testID} />
          <IconButton variant="filled" size={size} selected icon="favorite" accessibilityLabel={`${caption} selected`} testID={`${testID}-selected`} />
        </View>
        <Text style={{
          ...typeStyleFrom(md, 'bodySmall'),
          color: md.sys.color.onSurfaceVariant(),
        }}
        >{caption}
        </Text>
      </View>
    )
  }
}

const SizeXSDemo = sizeDemo('xs', 'The 32dp extra-small container (XS); the 48dp target is lifted by hit-slop.', 'demo-iconbutton-size-xs')
const SizeMDemo = sizeDemo('md', 'The 56dp medium container (M).', 'demo-iconbutton-size-m')
const SizeLDemo = sizeDemo('lg', 'The 96dp large container (L).', 'demo-iconbutton-size-l')
const SizeXLDemo = sizeDemo('xl', 'The 136dp extra-large container (XL).', 'demo-iconbutton-size-xl')

function ToggleVersionsDemo() {
  const md = useMaterialTheme()
  const selected = signal(false)
  const flip = () => selected.update(v => !v)
  return (
    <View class="flex-col gap-3">
      <View class="flex-row flex-wrap items-center gap-3">
        <IconButton
          variant="standard"
          selected={selected()}
          icon="favorite"
          accessibilityLabel="Toggle standard"
          onPress={flip}
          testID="demo-iconbutton-toggle-standard"
        />
        <IconButton
          variant="filled"
          selected={selected()}
          icon="favorite"
          accessibilityLabel="Toggle filled"
          onPress={flip}
          testID="demo-iconbutton-toggle-filled"
        />
        <IconButton
          variant="tonal"
          selected={selected()}
          icon="favorite"
          accessibilityLabel="Toggle tonal"
          onPress={flip}
          testID="demo-iconbutton-toggle-tonal"
        />
        <IconButton
          variant="outlined"
          selected={selected()}
          icon="favorite"
          accessibilityLabel="Toggle outlined"
          onPress={flip}
          testID="demo-iconbutton-toggle-outlined"
        />
      </View>
      <Text style={{
        ...typeStyleFrom(md, 'bodySmall'),
        color: md.sys.color.onSurfaceVariant(),
      }}
      >
        Shared state: {selected()
          ? 'selected'
          : 'not selected'} — one toggle per style.
      </Text>
    </View>
  )
}

function SizeSDemo() {
  const md = useMaterialTheme()
  return (
    <View class="flex-col gap-3">
      <View class="flex-row flex-wrap items-center gap-3">
        <IconButton variant="filled" icon="add" accessibilityLabel="Add" testID="demo-iconbutton-size-s" />
      </View>
      <Text style={{
        ...typeStyleFrom(md, 'bodySmall'),
        color: md.sys.color.onSurfaceVariant(),
      }}
      >
        The 40dp small container (S) — the default size.
      </Text>
    </View>
  )
}

function AnimatedShapeDemo() {
  const md = useMaterialTheme()
  const selected = signal(false)
  return (
    <View class="flex-col gap-3">
      <View class="flex-row flex-wrap items-center gap-3">
        <IconButton
          variant="filled"
          selected={selected()}
          icon="star"
          accessibilityLabel="Toggle shape"
          onPress={() => selected.update(v => !v)}
          testID="demo-iconbutton-animated-shape"
        />
      </View>
      <Text style={{
        ...typeStyleFrom(md, 'bodySmall'),
        color: md.sys.color.onSurfaceVariant(),
      }}
      >
        Select to morph the rest shape; pressing morphs it too.
      </Text>
    </View>
  )
}

export const entry: Entry = {
  id: 'icon-buttons',
  section: 'components',
  group: 'Actions',
  title: 'Icon buttons',
  description: 'Icon buttons help people take minor actions with one tap.',
  spec: 'components/icon-buttons',
  examples: [
    {
      id: 'standard',
      title: 'Standard',
      source: 'catalog',
      Demo: StandardDemo,
    },
    {
      id: 'filled',
      title: 'Filled',
      source: 'catalog',
      Demo: FilledDemo,
    },
    {
      id: 'tonal',
      title: 'Tonal',
      source: 'catalog',
      Demo: TonalDemo,
    },
    {
      id: 'outlined',
      title: 'Outlined',
      source: 'catalog',
      Demo: OutlinedDemo,
    },
    {
      id: 'toggle-versions',
      title: 'Toggle versions',
      description: 'One toggle per style: standard, filled, tonal and outlined.',
      source: 'catalog',
      Demo: ToggleVersionsDemo,
    },
    {
      id: 'tinted',
      title: 'Tinted',
      source: 'catalog',
      Demo: TintedDemo,
    },
    {
      id: 'width-narrow',
      title: 'Width: narrow',
      source: 'catalog',
      Demo: WidthNarrowDemo,
    },
    {
      id: 'width-uniform',
      title: 'Width: uniform',
      source: 'catalog',
      Demo: WidthUniformDemo,
    },
    {
      id: 'width-wide',
      title: 'Width: wide',
      source: 'catalog',
      Demo: WidthWideDemo,
    },
    {
      id: 'size-xs',
      title: 'Size XS',
      source: 'catalog',
      Demo: SizeXSDemo,
    },
    {
      id: 'size-s',
      title: 'Size S',
      source: 'catalog',
      Demo: SizeSDemo,
    },
    {
      id: 'size-m',
      title: 'Size M',
      source: 'catalog',
      Demo: SizeMDemo,
    },
    {
      id: 'size-l',
      title: 'Size L',
      source: 'catalog',
      Demo: SizeLDemo,
    },
    {
      id: 'size-xl',
      title: 'Size XL',
      source: 'catalog',
      Demo: SizeXLDemo,
    },
    {
      id: 'animated-shape',
      title: 'Animated shape',
      source: 'catalog',
      Demo: AnimatedShapeDemo,
    },
  ],
}
