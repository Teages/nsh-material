/**
 * Menus — catalog entry.
 *
 * `Menu` + `MenuItem` +
 * `MenuDivider` cover the basic, grouped and cascading forms; `Menu`
 * `scrollable` provides the capped scrolling surface; `ExposedDropdown`,
 * `AutocompleteField` and `MultiAutocompleteField` build the three
 * field-triggered forms on the same menu.
 */

import type { JSX, ViewRef } from 'nsh'
import type { Entry } from '../../model'

import {
  AutocompleteField,
  Button,
  ExposedDropdown,
  Menu,
  MenuDivider,
  MenuItem,
  MultiAutocompleteField,
  typeStyleFrom,
  useMaterialTheme,
} from '@teages/native-shell-material'
import { signal, Text, View } from 'nsh'

function Caption(props: { testID?: string, children?: JSX.Element }) {
  const md = useMaterialTheme()
  return (
    <View testID={props.testID}>
      <Text style={{
        ...typeStyleFrom(md, 'bodySmall'),
        color: md.sys.color.onSurfaceVariant(),
      }}
      >
        {props.children}
      </Text>
    </View>
  )
}

function BasicMenuDemo() {
  const md = useMaterialTheme()
  const open = signal(false)
  const pick = signal('List view')
  /** The trigger's wrapper: the menu's overlay anchor. */
  let host: ViewRef | undefined
  return (
    <View
      class="relative h-96 self-stretch overflow-hidden border"
      style={{
        borderRadius: md.sys.shape.corner.medium(),
        borderColor: md.sys.color.outlineVariant(),
      }}
    >
      <View class="flex-col items-start gap-3 p-4">
        <Text style={{
          ...typeStyleFrom(md, 'bodyMedium'),
          color: md.sys.color.onSurfaceVariant(),
        }}
        >Sort by: {pick()}
        </Text>
        <View
          class="relative"
          ref={node => (host = node)}
        >
          <Button
            variant="outlined"
            label="Open menu"
            onPress={() => open.set(true)}
            testID="demo-menu-open"
          />
          <Menu
            anchor={host}
            open={open()}
            onDismiss={() => open.set(false)}
            testID="demo-menu"
          >
            <MenuItem
              label="List view"
              selected={pick() === 'List view'}
              onPress={() => {
                pick.set('List view')
                open.set(false)
              }}
              testID="demo-menu-list"
            />
            <MenuItem
              label="Grid view"
              selected={pick() === 'Grid view'}
              onPress={() => {
                pick.set('Grid view')
                open.set(false)
              }}
              testID="demo-menu-grid"
            />
            <MenuItem
              label="Compact view"
              selected={pick() === 'Compact view'}
              onPress={() => {
                pick.set('Compact view')
                open.set(false)
              }}
              testID="demo-menu-compact"
            />
          </Menu>
        </View>
        <Caption testID="demo-menu-caption">Selected: {pick()}</Caption>
      </View>
    </View>
  )
}

function GroupedMenuDemo() {
  const md = useMaterialTheme()
  const open = signal(false)
  const pick = signal('Rename')
  /** The trigger's wrapper: the menu's overlay anchor. */
  let host: ViewRef | undefined
  return (
    <View
      class="relative h-96 self-stretch overflow-hidden border"
      style={{
        borderRadius: md.sys.shape.corner.medium(),
        borderColor: md.sys.color.outlineVariant(),
      }}
    >
      <View class="flex-col items-start gap-3 p-4">
        <Text style={{
          ...typeStyleFrom(md, 'bodyMedium'),
          color: md.sys.color.onSurfaceVariant(),
        }}
        >Last action: {pick()}
        </Text>
        <View
          class="relative"
          ref={node => (host = node)}
        >
          <Button
            variant="tonal"
            label="Open grouped menu"
            onPress={() => open.set(true)}
            testID="demo-menu-grouped-open"
          />
          <Menu
            anchor={host}
            open={open()}
            onDismiss={() => open.set(false)}
            testID="demo-menu-grouped"
          >
            <MenuItem
              label="Cut"
              trailingText="⌘X"
              onPress={() => {
                pick.set('Cut')
                open.set(false)
              }}
              testID="demo-menu-grouped-cut"
            />
            <MenuItem
              label="Copy"
              trailingText="⌘C"
              onPress={() => {
                pick.set('Copy')
                open.set(false)
              }}
              testID="demo-menu-grouped-copy"
            />
            <MenuItem
              label="Paste"
              trailingText="⌘V"
              onPress={() => {
                pick.set('Paste')
                open.set(false)
              }}
              testID="demo-menu-grouped-paste"
            />
            <MenuDivider testID="demo-menu-grouped-divider" />
            <MenuItem
              label="Rename"
              trailingText="F2"
              onPress={() => {
                pick.set('Rename')
                open.set(false)
              }}
              testID="demo-menu-grouped-rename"
            />
            <MenuItem
              label="Delete"
              trailingText="⌫"
              onPress={() => {
                pick.set('Delete')
                open.set(false)
              }}
              testID="demo-menu-grouped-delete"
            />
          </Menu>
        </View>
        <Caption>A divider groups the editing and file commands.</Caption>
      </View>
    </View>
  )
}

function CascadingMenuDemo() {
  const md = useMaterialTheme()
  const open = signal(false)
  const pick = signal('1.2')
  /** The trigger's wrapper: the menu's overlay anchor. */
  let host: ViewRef | undefined
  return (
    <View
      class="relative h-96 self-stretch overflow-visible border"
      style={{
        borderRadius: md.sys.shape.corner.medium(),
        borderColor: md.sys.color.outlineVariant(),
      }}
    >
      <View class="flex-col items-start gap-3 p-4">
        <Text style={{
          ...typeStyleFrom(md, 'bodyMedium'),
          color: md.sys.color.onSurfaceVariant(),
        }}
        >Line spacing: {pick()}
        </Text>
        <View
          class="relative"
          ref={node => (host = node)}
        >
          <Button
            variant="outlined"
            label="Open cascading menu"
            onPress={() => open.set(true)}
            testID="demo-menu-cascade-open"
          />
          <Menu
            anchor={host}
            open={open()}
            onDismiss={() => open.set(false)}
            testID="demo-menu-cascade"
          >
            <MenuItem
              label="Line spacing"
              testID="demo-menu-cascade-spacing"
              submenuTestID="demo-menu-cascade-sub"
              submenu={() => (
                <>
                  <MenuItem
                    label="1.0"
                    selected={pick() === '1.0'}
                    testID="demo-menu-cascade-10"
                    onPress={() => {
                      pick.set('1.0')
                      open.set(false)
                    }}
                  />
                  <MenuItem
                    label="1.2"
                    selected={pick() === '1.2'}
                    testID="demo-menu-cascade-12"
                    onPress={() => {
                      pick.set('1.2')
                      open.set(false)
                    }}
                  />
                  <MenuItem
                    label="2.0"
                    selected={pick() === '2.0'}
                    testID="demo-menu-cascade-20"
                    onPress={() => {
                      pick.set('2.0')
                      open.set(false)
                    }}
                  />
                </>
              )}
            />
            <MenuItem label="Copy" onPress={() => open.set(false)} testID="demo-menu-cascade-copy" />
          </Menu>
        </View>
        <Caption>The submenu opens beside the row, never over it.</Caption>
      </View>
    </View>
  )
}

const SCROLL_CHOICES = Array.from({ length: 14 }, (_, i) =>
  `Typeface ${String(i + 1).padStart(2, '0')}`)

function ScrollableMenuDemo() {
  const md = useMaterialTheme()
  const open = signal(false)
  const pick = signal('Typeface 01')
  /** The trigger's wrapper: the menu's overlay anchor. */
  let host: ViewRef | undefined
  return (
    <View
      class="relative h-96 self-stretch overflow-visible border"
      style={{
        borderRadius: md.sys.shape.corner.medium(),
        borderColor: md.sys.color.outlineVariant(),
      }}
    >
      <View class="flex-col items-start gap-3 p-4">
        <Text style={{
          ...typeStyleFrom(md, 'bodyMedium'),
          color: md.sys.color.onSurfaceVariant(),
        }}
        >Font: {pick()}
        </Text>
        <View
          class="relative"
          ref={node => (host = node)}
        >
          <Button
            variant="tonal"
            label="Open scrollable menu"
            onPress={() => open.set(true)}
            testID="demo-menu-scroll-open"
          />
          <Menu
            anchor={host}
            open={open()}
            onDismiss={() => open.set(false)}
            scrollable
            // Below the window cap (14 × 48dp + padding), so a 900px viewport
            // still shows the persistent scrollbar.
            maxHeight={240}
            testID="demo-menu-scroll"
          >
            {SCROLL_CHOICES.map((choice, index) => (
              <MenuItem
                label={choice}
                selected={pick() === choice}
                testID={`demo-menu-scroll-${index}`}
                onPress={() => {
                  pick.set(choice)
                  open.set(false)
                }}
              />
            ))}
          </Menu>
        </View>
        <Caption>
          The menu caps its height and scrolls with a persistent scrollbar. Groups use no
          gaps while scrolling.
        </Caption>
      </View>
    </View>
  )
}

const FRUIT_CHOICES = [
  'Apple',
  'Apricot',
  'Banana',
  'Blueberry',
  'Cherry',
]

function ExposedDropdownDemo() {
  const md = useMaterialTheme()
  const value = signal('Apple')
  return (
    <View
      class="self-stretch p-4 border"
      style={{
        borderRadius: md.sys.shape.corner.medium(),
        borderColor: md.sys.color.outlineVariant(),
      }}
    >
      <View class="flex-col items-start gap-3">
        <ExposedDropdown
          label="Fruit"
          value={value()}
          options={FRUIT_CHOICES}
          onChange={next => value.set(next)}
          testID="demo-menu-exposed"
        />
        <Caption testID="demo-menu-exposed-caption">Selected: {value()}</Caption>
      </View>
    </View>
  )
}

function EditableExposedDropdownDemo() {
  const md = useMaterialTheme()
  const query = signal('')
  const selected = signal('none')
  return (
    <View
      class="self-stretch p-4 border"
      style={{
        borderRadius: md.sys.shape.corner.medium(),
        borderColor: md.sys.color.outlineVariant(),
      }}
    >
      <View class="flex-col items-start gap-3">
        <AutocompleteField
          label="Search fruit"
          placeholder="Type to filter"
          value={query()}
          options={FRUIT_CHOICES}
          selected={selected()}
          onChange={next => query.set(next)}
          onSelect={(next) => {
            query.set(next)
            selected.set(next)
          }}
          testID="demo-menu-editable"
        />
        <Caption testID="demo-menu-editable-caption">
          Query: {query()} · Selected: {selected()}
        </Caption>
      </View>
    </View>
  )
}

const PLACE_CHOICES = [
  'Berlin',
  'Lisbon',
  'London',
  'Madrid',
  'Paris',
  'Rome',
]

function MultiAutocompleteDemo() {
  const md = useMaterialTheme()
  const values = signal<string[]>(['Berlin'])
  return (
    <View
      class="self-stretch p-4 border"
      style={{
        borderRadius: md.sys.shape.corner.medium(),
        borderColor: md.sys.color.outlineVariant(),
      }}
    >
      <View class="flex-col items-start gap-3">
        <MultiAutocompleteField
          label="Places"
          values={values()}
          options={PLACE_CHOICES}
          onChange={next => values.set(next)}
          testID="demo-menu-multi"
        />
        <Caption testID="demo-menu-multi-caption">
          Cities: {values().join(', ') || 'none'}
        </Caption>
      </View>
    </View>
  )
}

export const entry: Entry = {
  id: 'menus',
  section: 'components',
  group: 'Selection',
  title: 'Menus',
  description: 'Menus display a list of choices on a temporary surface.',
  spec: 'components/menus',
  examples: [
    {
      id: 'basic',
      title: 'Basic',
      source: 'catalog',
      Demo: BasicMenuDemo,
    },
    {
      id: 'grouped',
      title: 'Grouped',
      source: 'catalog',
      Demo: GroupedMenuDemo,
    },
    {
      id: 'cascading',
      title: 'Cascading',
      description: 'A menu item that opens a submenu.',
      source: 'spec',
      Demo: CascadingMenuDemo,
    },
    {
      id: 'scrollable',
      title: 'Scrollable',
      source: 'catalog',
      Demo: ScrollableMenuDemo,
    },
    {
      id: 'exposed-dropdown',
      title: 'Exposed dropdown',
      description: 'A text field that opens a menu of choices in place of typing.',
      source: 'spec',
      Demo: ExposedDropdownDemo,
    },
    {
      id: 'editable-exposed-dropdown',
      title: 'Editable exposed dropdown',
      description: 'A text field that accepts typing and also opens a menu of choices.',
      source: 'spec',
      Demo: EditableExposedDropdownDemo,
    },
    {
      id: 'multi-autocomplete',
      title: 'Multi-autocomplete',
      description: 'A field that suggests matches and collects several of them as chips.',
      source: 'spec',
      Demo: MultiAutocompleteDemo,
    },
  ],
}
