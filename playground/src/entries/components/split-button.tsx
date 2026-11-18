/**
 * Split button — catalog entry.
 *
 * All four variants, the uncheckable trailing toggle, the attached
 * dropdown menu, text only, the icon-only leading action (label omitted;
 * `actionAccessibilityLabel` supplies its accessible name) and all five
 * sizes have demos.
 */

import type { IconName, SplitButtonItem, SplitButtonSize, SplitButtonVariant } from '@teages/native-shell-material'
import type { JSX } from 'nsh'

import type { Entry } from '../../model'
import {

  SplitButton,

  typeStyleFrom,
  useMaterialTheme,
} from '@teages/native-shell-material'
import { computed, signal, Text, View } from 'nsh'

const SAVE_ITEMS: SplitButtonItem[] = [
  { id: 'draft', label: 'Save as draft', icon: 'edit' },
  { id: 'offline', label: 'Save offline', icon: 'download' },
  { id: 'scheduled', label: 'Schedule save', icon: 'event' },
]

function Row(props: { children?: JSX.Element }) {
  return <View class="flex-row flex-wrap items-center gap-3">{props.children}</View>
}

/**
 * accessibility.md Labeling elements: the trailing name says the menu is
 * more choices for the leading action ("More save options").
 */
function menuName(action: string) {
  return `More ${action.toLowerCase()} options`
}

/** One color configuration with an action counter. */
function variantDemo(variant: SplitButtonVariant, testID: string, icon?: IconName) {
  return function SplitButtonDemo() {
    const md = useMaterialTheme()
    const actions = signal(0)
    return (
      <View class="flex-col gap-3">
        <Row>
          <SplitButton
            label="Save"
            variant={variant}
            icon={icon}
            items={SAVE_ITEMS}
            menuAccessibilityLabel={menuName('Save')}
            onAction={() => actions.update(n => n + 1)}
            testID={testID}
          />
        </Row>
        <Text style={{
          ...typeStyleFrom(md, 'bodySmall'),
          color: md.sys.color.onSurfaceVariant(),
        }}
        >Action pressed: {actions()}
        </Text>
      </View>
    )
  }
}

const FilledDemo = variantDemo('filled', 'demo-splitbutton-filled')
const TonalDemo = variantDemo('tonal', 'demo-splitbutton-tonal')
const ElevatedDemo = variantDemo('elevated', 'demo-splitbutton-elevated', 'download')
const OutlinedDemo = variantDemo('outlined', 'demo-splitbutton-outlined')

function UncheckableTrailingDemo() {
  const md = useMaterialTheme()
  const actions = signal(0)
  return (
    <View class="flex-col gap-3">
      <Row>
        <SplitButton
          label="Save"
          items={SAVE_ITEMS}
          menuAccessibilityLabel={menuName('Save')}
          onAction={() => actions.update(n => n + 1)}
          testID="demo-splitbutton-uncheckable"
        />
      </Row>
      <Text style={{
        ...typeStyleFrom(md, 'bodySmall'),
        color: md.sys.color.onSurfaceVariant(),
      }}
      >
        The trailing toggle only opens the menu; it stays unchecked. Action pressed: {actions()}
      </Text>
    </View>
  )
}

function DropdownMenuDemo() {
  const md = useMaterialTheme()
  const pick = signal('none')
  const last = computed(() => pick())
  return (
    <View class="flex-col gap-3">
      <Row>
        <SplitButton
          label="Save"
          items={SAVE_ITEMS}
          menuAccessibilityLabel={menuName('Save')}
          onChange={id => pick.set(id)}
          testID="demo-splitbutton-dropdown"
        />
      </Row>
      <Text style={{
        ...typeStyleFrom(md, 'bodySmall'),
        color: md.sys.color.onSurfaceVariant(),
      }}
      >
        Press the chevron to open the attached menu. Last pick: {last()}
      </Text>
    </View>
  )
}

function TextOnlyDemo() {
  const md = useMaterialTheme()
  const actions = signal(0)
  return (
    <View class="flex-col gap-3">
      <Row>
        <SplitButton
          label="Save"
          items={SAVE_ITEMS}
          menuAccessibilityLabel={menuName('Save')}
          onAction={() => actions.update(n => n + 1)}
          testID="demo-splitbutton-text-only"
        />
      </Row>
      <Text style={{
        ...typeStyleFrom(md, 'bodySmall'),
        color: md.sys.color.onSurfaceVariant(),
      }}
      >Action pressed: {actions()}
      </Text>
    </View>
  )
}

function IconOnlyDemo() {
  const md = useMaterialTheme()
  const actions = signal(0)
  return (
    <View class="flex-col gap-3">
      <Row>
        <SplitButton
          icon="download"
          actionAccessibilityLabel="Save document"
          menuAccessibilityLabel={menuName('save document')}
          items={SAVE_ITEMS}
          onAction={() => actions.update(n => n + 1)}
          testID="demo-splitbutton-icon"
        />
      </Row>
      <Text style={{
        ...typeStyleFrom(md, 'bodySmall'),
        color: md.sys.color.onSurfaceVariant(),
      }}
      >
        The leading action is icon-only; the trailing chevron still opens the menu.
      </Text>
      <Text style={{
        ...typeStyleFrom(md, 'bodySmall'),
        color: md.sys.color.onSurfaceVariant(),
      }}
      >Action pressed: {actions()}
      </Text>
    </View>
  )
}

function SizesDemo() {
  const md = useMaterialTheme()
  const last = signal('—')
  const button = (size: SplitButtonSize) => (
    <SplitButton
      label={size.toUpperCase()}
      size={size}
      items={SAVE_ITEMS}
      menuAccessibilityLabel={menuName(size)}
      onAction={() => last.set(size.toUpperCase())}
      testID={`demo-splitbutton-size-${size}`}
    />
  )
  return (
    <View class="flex-col gap-3">
      <Row>{button('xs')}</Row>
      <Row>
        {button('sm')}
        {button('md')}
        {button('lg')}
      </Row>
      <Row>{button('xl')}</Row>
      <Text style={{
        ...typeStyleFrom(md, 'bodySmall'),
        color: md.sys.color.onSurfaceVariant(),
      }}
      >Last size action: {last()}
      </Text>
    </View>
  )
}

export const entry: Entry = {
  id: 'split-button',
  section: 'components',
  group: 'Actions',
  title: 'Split button',
  description: 'Split buttons open a menu of more options related to an action.',
  spec: 'components/split-button',
  examples: [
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
      id: 'elevated',
      title: 'Elevated',
      source: 'catalog',
      Demo: ElevatedDemo,
    },
    {
      id: 'outlined',
      title: 'Outlined',
      source: 'catalog',
      Demo: OutlinedDemo,
    },
    {
      id: 'uncheckable-trailing',
      title: 'Uncheckable trailing',
      source: 'catalog',
      Demo: UncheckableTrailingDemo,
    },
    {
      id: 'dropdown-menu',
      title: 'With dropdown menu',
      source: 'catalog',
      Demo: DropdownMenuDemo,
    },
    {
      id: 'text-only',
      title: 'Text only',
      source: 'catalog',
      Demo: TextOnlyDemo,
    },
    {
      id: 'icon-only',
      title: 'Icon only',
      source: 'catalog',
      Demo: IconOnlyDemo,
    },
    {
      id: 'sizes',
      title: 'Sizes',
      description: 'XS, S, M, L, XL.',
      source: 'catalog',
      Demo: SizesDemo,
    },
  ],
}
