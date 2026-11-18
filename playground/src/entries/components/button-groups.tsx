/**
 * Button groups — catalog entry.
 *
 * All five checklist rows have demos. Custom item renders a caller-built
 * element as a segment's whole content (`ButtonGroupOption.content` — the
 * androidx `ButtonGroupScope.customItem` adaptation; the segment chrome
 * and the connected geometry stay managed). Vertical group stacks the
 * connected segments (`orientation: "vertical"` — the androidx
 * `VerticalButtonGroupSample` arrangement, hub stacked-groups guidance;
 * same tokens with the silhouette/hitSlop/expand axes transposed).
 */

import type { ButtonGroupOption } from '@teages/native-shell-material'

import type { Entry } from '../../model'
import {
  ButtonGroup,
  ConnectedButtonGroup,
  Icon,
  typeStyleFrom,
  useMaterialTheme,
} from '@teages/native-shell-material'
import { computed, signal, Text, View } from 'nsh'

const LIBRARY_ACTIONS: ButtonGroupOption[] = [
  { id: 'All', label: 'All', icon: 'image' },
  { id: 'Starred', label: 'Starred', icon: 'star' },
  { id: 'Shared', label: 'Shared', icon: 'share' },
]

/**
 * The STANDARD variant (button-groups/overview "Two variants: standard and
 * connected"): independent buttons separated by the standard set's between
 * space, the group hugging its buttons; a selected button flips its shape
 * (round↔square) and a press widens the held button while the neighbors
 * compress. The page's standard figures are square, so the demo opts into
 * `shape="square"`.
 */
function StandardGroupDemo() {
  const md = useMaterialTheme()
  const value = signal<string[]>(['save'])
  const selected = computed(() => value()[0] ?? 'none')
  return (
    <View class="flex-col gap-3">
      <ButtonGroup
        variant="standard"
        shape="square"
        options={[
          { id: 'save', label: 'Save' },
          { id: 'share', label: 'Share' },
          { id: 'cancel', label: 'Cancel' },
        ]}
        value={value()}
        onChange={next => value.set(next)}
        testID="demo-buttongroup-standard"
      />
      <Text style={{
        ...typeStyleFrom(md, 'bodySmall'),
        color: md.sys.color.onSurfaceVariant(),
      }}
      >Selected: {selected()}
      </Text>
    </View>
  )
}

function SingleSelectDemo() {
  const md = useMaterialTheme()
  const value = signal<string[]>(['All'])
  const selected = computed(() => value()[0] ?? 'none')
  return (
    <View class="flex-col gap-3">
      <ConnectedButtonGroup
        options={LIBRARY_ACTIONS}
        value={value()}
        onChange={next => value.set(next)}
        testID="demo-buttongroup-single"
      />
      <Text style={{
        ...typeStyleFrom(md, 'bodySmall'),
        color: md.sys.color.onSurfaceVariant(),
      }}
      >Selected: {selected()}
      </Text>
    </View>
  )
}

function MultiSelectDemo() {
  const md = useMaterialTheme()
  const value = signal<string[]>(['Starred'])
  const selected = computed(() => (value().length > 0
    ? value().join(' + ')
    : 'none'))
  return (
    <View class="flex-col gap-3">
      <ConnectedButtonGroup
        options={LIBRARY_ACTIONS}
        value={value()}
        multiple
        onChange={next => value.set(next)}
        testID="demo-buttongroup-multi"
      />
      <Text style={{
        ...typeStyleFrom(md, 'bodySmall'),
        color: md.sys.color.onSurfaceVariant(),
      }}
      >Toggled: {selected()}
      </Text>
    </View>
  )
}

/**
 * Custom-item count. Its color follows the segment: the caller owns the
 * content paint, and a selected toggle's label is on-secondary-container
 * (button-groups/specs.md "States").
 */
function SharedCount(props: { selected: () => boolean }) {
  const md = useMaterialTheme()
  const color = () => props.selected()
    ? md.sys.color.onSecondaryContainer()
    : md.sys.color.onSurface()
  return (
    <View class="flex-row items-center gap-1">
      <Icon name="share" size={20} color={color()} />
      <Text style={{
        ...typeStyleFrom(md, 'labelLarge'),
        color: color(),
      }}
      >3
      </Text>
    </View>
  )
}

/**
 * The hub's mixed common layout: a labeled segment, an icon-only segment
 * and a custom item — the custom element (icon + count) replaces the
 * icon/label slots while the group keeps the press host, silhouette,
 * selection fill and expansion around it (caller owns its content color).
 */
function CustomItemDemo() {
  const md = useMaterialTheme()
  const value = signal<string[]>(['All'])
  const selected = computed(() => value()[0] ?? 'none')
  return (
    <View class="flex-col gap-3">
      <ConnectedButtonGroup
        options={[
          { id: 'All', label: 'All', icon: 'image' },
          { id: 'Starred', icon: 'star', accessibilityLabel: 'Starred' },
          {
            id: 'Shared',
            content: <SharedCount selected={() => value().includes('Shared')} />,
          },
        ]}
        value={value()}
        onChange={next => value.set(next)}
        testID="demo-buttongroup-custom"
      />
      <Text style={{
        ...typeStyleFrom(md, 'bodySmall'),
        color: md.sys.color.onSurfaceVariant(),
      }}
      >Selected: {selected()}
      </Text>
    </View>
  )
}

/**
 * Vertical connected groups: the resting stack (hugs its content) and the
 * expand variant, which shares a DEFINITE caller height (3 × 56dp segments
 * + 2 × 2dp gaps = 172) — the pressed segment grows 15% of its resting
 * share, funded proportionally by the neighbors, exactly like the
 * horizontal width pool.
 */
function VerticalGroupDemo() {
  const md = useMaterialTheme()
  const resting = signal<string[]>(['All'])
  const expanding = signal<string[]>(['All'])
  const restingSelected = computed(() => resting()[0] ?? 'none')
  const expandingSelected = computed(() => expanding()[0] ?? 'none')
  return (
    <View class="flex-col gap-3">
      <View class="flex-row items-start gap-6">
        <ConnectedButtonGroup
          options={LIBRARY_ACTIONS}
          value={resting()}
          onChange={next => resting.set(next)}
          orientation="vertical"
          testID="demo-buttongroup-vertical"
        />
        <ConnectedButtonGroup
          options={LIBRARY_ACTIONS}
          value={expanding()}
          onChange={next => expanding.set(next)}
          orientation="vertical"
          expandOnPress
          style={{ height: 172 }}
          testID="demo-buttongroup-vertical-expand"
        />
      </View>
      <Text style={{
        ...typeStyleFrom(md, 'bodySmall'),
        color: md.sys.color.onSurfaceVariant(),
      }}
      >Resting: {restingSelected()}
      </Text>
      <Text style={{
        ...typeStyleFrom(md, 'bodySmall'),
        color: md.sys.color.onSurfaceVariant(),
      }}
      >Expand: {expandingSelected()}
      </Text>
    </View>
  )
}

export const entry: Entry = {
  id: 'button-groups',
  section: 'components',
  group: 'Actions',
  title: 'Button groups',
  description: 'Button groups organize buttons and add interactions between them.',
  spec: 'components/button-groups',
  examples: [
    {
      id: 'standard-group',
      title: 'Standard group',
      source: 'catalog',
      Demo: StandardGroupDemo,
    },
    {
      id: 'custom-item',
      title: 'Custom item',
      source: 'catalog',
      Demo: CustomItemDemo,
    },
    {
      id: 'connected-single-select',
      title: 'Connected single-select',
      source: 'catalog',
      Demo: SingleSelectDemo,
    },
    {
      id: 'connected-multi-select',
      title: 'Connected multi-select',
      source: 'catalog',
      Demo: MultiSelectDemo,
    },
    {
      id: 'vertical-group',
      title: 'Vertical group',
      source: 'spec',
      Demo: VerticalGroupDemo,
    },
  ],
}
