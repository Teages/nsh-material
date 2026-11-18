/**
 * Toolbars — catalog entry.
 *
 * The expressive variants are the floating toolbar and the docked toolbar;
 * the catalog's bottom app bar is the docked variant (§2.3, §2.6) and its
 * rows are the ones §6 marks as missing. The floating toolbar only ships
 * the expandable behaviour, so the §6 horizontal/vertical compound rows are
 * split per B.12 into expandable (demo) + overflowing/scrollable
 * (placeholders); docked toolbars have no component and stay demo-less.
 */

import type { FloatingToolbarItem } from '@teages/native-shell-material'

import type { Entry } from '../../model'
import {
  Button,
  DockedToolbar,
  Fab,
  FloatingToolbar,

  typeStyleFrom,
  useMaterialTheme,
} from '@teages/native-shell-material'
import { Scroll, signal, Text, View } from 'nsh'

const TOOLBAR_ITEMS: FloatingToolbarItem[] = [
  { id: 'edit', label: 'Edit', icon: 'edit' },
  { id: 'photos', label: 'Photos', icon: 'image' },
  { id: 'share', label: 'Share', icon: 'share' },
  { id: 'delete', label: 'Delete', icon: 'delete' },
]

function labelOf(id: string) {
  return TOOLBAR_ITEMS.find(item => item.id === id)?.label ?? 'Edit'
}

/**
 * The horizontal/vertical floating toolbar with its controlled expand
 * toggle — the layout spring morphs the icon pill into the labeled bar.
 */
function expandableDemo(direction: 'horizontal' | 'vertical') {
  return function ExpandableDemo() {
    const md = useMaterialTheme()
    const expanded = signal(false)
    const value = signal('edit')
    const testID = `demo-toolbar-${direction}`
    return (
      <View class="w-full flex-col gap-3">
        <View
          class={
            direction === 'horizontal'
              ? 'h-44 w-full items-center justify-center overflow-hidden border'
              : 'h-80 w-full items-center justify-center overflow-hidden border'
          }
          style={{
            borderRadius: md.sys.shape.corner.medium(),
            borderColor: md.sys.color.outlineVariant(),
            backgroundColor: md.sys.color.surfaceContainerLowest(),
          }}
        >
          <FloatingToolbar
            items={TOOLBAR_ITEMS}
            expanded={expanded()}
            direction={direction}
            value={value()}
            onChange={id => value.set(id)}
            testID={testID}
          />
        </View>
        <View class="flex-row gap-3">
          <Button
            label={expanded()
              ? 'Collapse toolbar'
              : 'Expand toolbar'}
            onPress={() => expanded.update(v => !v)}
            testID={`${testID}-toggle`}
          />
        </View>
        <Text style={{
          ...typeStyleFrom(md, 'bodySmall'),
          color: md.sys.color.onSurfaceVariant(),
        }}
        >
          Expanded: {expanded()
            ? 'yes'
            : 'no'}
        </Text>
        <Text style={{
          ...typeStyleFrom(md, 'bodySmall'),
          color: md.sys.color.onSurfaceVariant(),
        }}
        >
          Selected: {labelOf(value())}
        </Text>
      </View>
    )
  }
}

const HorizontalExpandableDemo = expandableDemo('horizontal')
const VerticalExpandableDemo = expandableDemo('vertical')

function WithFabDemo() {
  const md = useMaterialTheme()
  const value = signal('edit')
  const presses = signal(0)
  return (
    <View class="w-full flex-col gap-3">
      <View
        style={{
          borderRadius: md.sys.shape.corner.medium(),
          borderColor: md.sys.color.outlineVariant(),
          backgroundColor: md.sys.color.surfaceContainerLowest(),
        }}
        class="h-40 w-full flex-row items-center justify-center gap-4 overflow-hidden border"
      >
        <FloatingToolbar
          items={TOOLBAR_ITEMS}
          expanded={false}
          value={value()}
          onChange={id => value.set(id)}
          testID="demo-toolbar-with-fab"
        />
        <Fab
          size="regular"
          icon="add"
          accessibilityLabel="Create"
          onPress={() => presses.update(n => n + 1)}
          testID="demo-toolbar-with-fab-fab"
        />
      </View>
      <Text style={{
        ...typeStyleFrom(md, 'bodySmall'),
        color: md.sys.color.onSurfaceVariant(),
      }}
      >
        Selected: {labelOf(value())} · FAB pressed: {presses()}
      </Text>
    </View>
  )
}

function CenteredWithFabDemo() {
  const md = useMaterialTheme()
  const value = signal('edit')
  return (
    <View class="w-full flex-col gap-3">
      <View
        style={{
          borderRadius: md.sys.shape.corner.medium(),
          borderColor: md.sys.color.outlineVariant(),
          backgroundColor: md.sys.color.surfaceContainerLowest(),
        }}
        class="h-48 w-full flex-col items-center justify-center overflow-hidden border"
      >
        {/* Shrink to the toolbar, then center the FAB on that width.
            Both the pill and Fab set alignSelf flex-start, which would
            pin the FAB to the toolbar's leading edge inside a full-width
            column. Fab's style wins over its own alignSelf. */}
        <View style={{ alignSelf: 'center', alignItems: 'center', rowGap: 16 }}>
          <FloatingToolbar
            items={TOOLBAR_ITEMS}
            expanded={true}
            value={value()}
            onChange={id => value.set(id)}
            testID="demo-toolbar-centered"
          />
          <Fab
            size="regular"
            icon="add"
            accessibilityLabel="Create"
            testID="demo-toolbar-centered-fab"
            style={{ alignSelf: 'center' }}
          />
        </View>
      </View>
      <Text style={{
        ...typeStyleFrom(md, 'bodySmall'),
        color: md.sys.color.onSurfaceVariant(),
      }}
      >Selected: {labelOf(value())}
      </Text>
    </View>
  )
}

const MANY_ITEMS: FloatingToolbarItem[] = [
  { id: 'edit', label: 'Edit', icon: 'edit' },
  { id: 'photos', label: 'Photos', icon: 'image' },
  { id: 'share', label: 'Share', icon: 'share' },
  { id: 'delete', label: 'Delete', icon: 'delete' },
  { id: 'favorite', label: 'Favorite', icon: 'favorite' },
  { id: 'star', label: 'Star', icon: 'star' },
]

/**
 * Overflowing floating toolbar: the measured capacity hides the trailing
 * actions behind the official trailing overflow menu (hub Resizing/Floating
 * "If there's not enough space for all items, put them in an overflow menu
 * in the trailing slot").
 */
function overflowingDemo(direction: 'horizontal' | 'vertical') {
  return function OverflowingDemo() {
    const md = useMaterialTheme()
    const value = signal('edit')
    const hidden = signal(0)
    const testID = `demo-toolbar-overflow-${direction}`
    return (
      <View class="w-full flex-col gap-3">
        <View
          class={
            direction === 'horizontal'
              ? 'h-24 w-52 items-center justify-center border'
              : 'h-40 w-24 items-center justify-center border'
          }
          style={{
            borderRadius: md.sys.shape.corner.medium(),
            borderColor: md.sys.color.outlineVariant(),
            backgroundColor: md.sys.color.surfaceContainerLowest(),
          }}
        >
          <FloatingToolbar
            items={MANY_ITEMS}
            expanded={false}
            direction={direction}
            value={value()}
            onChange={id => value.set(id)}
            overflow="menu"
            maxSize={direction === 'horizontal'
              ? 208
              : 160}
            onOverflowChange={state => hidden.set(state.hidden)}
            testID={testID}
          />
        </View>
        <Text style={{
          ...typeStyleFrom(md, 'bodySmall'),
          color: md.sys.color.onSurfaceVariant(),
        }}
        >
          Hidden behind overflow: {hidden()} · Selected: {labelOf(value())}
        </Text>
      </View>
    )
  }
}

/**
 * Scrollable floating toolbar: the androidx with-FAB content-scroll
 * technique, opted into for the catalog's scrollable row. The hub's
 * overflow-menu rule is the default (see the overflowing demos); scroll
 * is an explicit alternative, never both at once.
 */
function scrollableDemo(direction: 'horizontal' | 'vertical') {
  return function ScrollableDemo() {
    const md = useMaterialTheme()
    const value = signal('edit')
    const testID = `demo-toolbar-scroll-${direction}`
    return (
      <View class="w-full flex-col gap-3">
        <View
          class={
            direction === 'horizontal'
              ? 'h-24 w-52 items-center justify-center border'
              : 'h-40 w-24 items-center justify-center border'
          }
          style={{
            borderRadius: md.sys.shape.corner.medium(),
            borderColor: md.sys.color.outlineVariant(),
            backgroundColor: md.sys.color.surfaceContainerLowest(),
          }}
        >
          <FloatingToolbar
            items={MANY_ITEMS}
            expanded={false}
            direction={direction}
            value={value()}
            onChange={id => value.set(id)}
            overflow="scroll"
            maxSize={direction === 'horizontal'
              ? 208
              : 160}
            testID={testID}
          />
        </View>
        <Text style={{
          ...typeStyleFrom(md, 'bodySmall'),
          color: md.sys.color.onSurfaceVariant(),
        }}
        >
          Selected: {labelOf(value())} — drag the toolbar to reveal more
        </Text>
      </View>
    )
  }
}

const HorizontalOverflowingDemo = overflowingDemo('horizontal')
const VerticalOverflowingDemo = overflowingDemo('vertical')
const HorizontalScrollableDemo = scrollableDemo('horizontal')
const VerticalScrollableDemo = scrollableDemo('vertical')

/**
 * Collapse-to-one-action: the caller names the survivor; scrolling down
 * reduces the pill to that action and the paired FAB stays.
 */
function CollapseDemo() {
  const md = useMaterialTheme()
  const offset = signal(0)
  const value = signal('edit')
  return (
    <View class="w-full flex-col gap-3">
      <View
        class="h-32 w-full items-center justify-center border"
        style={{
          borderRadius: md.sys.shape.corner.medium(),
          borderColor: md.sys.color.outlineVariant(),
          backgroundColor: md.sys.color.surfaceContainerLowest(),
        }}
      >
        <FloatingToolbar
          items={TOOLBAR_ITEMS.slice(0, 3)}
          expanded
          scrollBehavior="collapse"
          collapseAction="photos"
          scrollOffset={offset()}
          value={value()}
          onChange={id => value.set(id)}
          testID="demo-toolbar-collapse"
        />
      </View>
      <View class="flex-row gap-2">
        <Button
          variant="outlined"
          size="sm"
          label="Scroll down"
          onPress={() => offset.update(n => n + 120)}
          testID="demo-toolbar-collapse-down"
        />
        <Button
          variant="outlined"
          size="sm"
          label="Scroll up"
          onPress={() => offset.update(n => Math.max(0, n - 120))}
          testID="demo-toolbar-collapse-up"
        />
      </View>
      <Text style={{
        ...typeStyleFrom(md, 'bodySmall'),
        color: md.sys.color.onSurfaceVariant(),
      }}
      >
        Selected: {labelOf(value())} — scroll down to collapse to Photos
      </Text>
    </View>
  )
}

function DockedSimpleDemo() {
  const md = useMaterialTheme()
  const value = signal('edit')
  return (
    <View class="w-full flex-col gap-3">
      <View
        style={{
          borderRadius: md.sys.shape.corner.medium(),
          borderColor: md.sys.color.outlineVariant(),
        }}
        class="border"
      >
        <DockedToolbar
          items={TOOLBAR_ITEMS}
          value={value()}
          onChange={id => value.set(id)}
          testID="demo-docked-simple"
        />
      </View>
      <Text style={{
        ...typeStyleFrom(md, 'bodySmall'),
        color: md.sys.color.onSurfaceVariant(),
      }}
      >
        Selected: {labelOf(value())}
      </Text>
    </View>
  )
}

function DockedWithFabDemo() {
  const md = useMaterialTheme()
  const value = signal('edit')
  const presses = signal(0)
  return (
    <View class="w-full flex-col gap-3">
      <View
        style={{
          borderRadius: md.sys.shape.corner.medium(),
          borderColor: md.sys.color.outlineVariant(),
        }}
        class="border"
      >
        <DockedToolbar
          items={[
            { id: 'edit', label: 'Edit', icon: 'edit' },
            { id: 'photos', label: 'Photos', icon: 'image' },
            { id: 'share', label: 'Share', icon: 'share' },
          ]}
          value={value()}
          onChange={id => value.set(id)}
          fab={(
            <Fab
              size="regular"
              icon="add"
              accessibilityLabel="Create"
              onPress={() => presses.update(n => n + 1)}
              testID="demo-docked-fab-action"
            />
          )}
          testID="demo-docked-fab"
        />
      </View>
      <Text style={{
        ...typeStyleFrom(md, 'bodySmall'),
        color: md.sys.color.onSurfaceVariant(),
      }}
      >
        Selected: {labelOf(value())} · FAB pressed: {presses()}
      </Text>
    </View>
  )
}

function DockedOverflowDemo() {
  const md = useMaterialTheme()
  const value = signal('edit')
  const hidden = signal(0)
  return (
    <View class="w-full flex-col gap-3">
      <View
        style={{
          borderRadius: md.sys.shape.corner.medium(),
          borderColor: md.sys.color.outlineVariant(),
        }}
        class="w-64 border"
      >
        <DockedToolbar
          items={MANY_ITEMS}
          value={value()}
          onChange={id => value.set(id)}
          onOverflowChange={state => hidden.set(state.hidden)}
          testID="demo-docked-overflow"
        />
      </View>
      <Text style={{
        ...typeStyleFrom(md, 'bodySmall'),
        color: md.sys.color.onSurfaceVariant(),
      }}
      >
        Hidden behind overflow: {hidden()} · Selected: {labelOf(value())}
      </Text>
    </View>
  )
}

function DockedExitAlwaysDemo() {
  const md = useMaterialTheme()
  const offset = signal(0)
  const visible = signal(true)
  return (
    <View class="w-full flex-col gap-3">
      <View
        style={{
          borderRadius: md.sys.shape.corner.medium(),
          borderColor: md.sys.color.outlineVariant(),
        }}
        class="h-56 w-full overflow-hidden border"
      >
        <Scroll
          style={{ height: 148 }}
          onScroll={e => offset.set(e.offset.y)}
          testID="demo-docked-exit-scroll"
        >
          <View
            style={{
              height: 600,
              backgroundColor: md.sys.color.surfaceContainerLow(),
            }}
            class="p-4"
          >
            <Text style={{
              ...typeStyleFrom(md, 'bodySmall'),
              color: md.sys.color.onSurfaceVariant(),
            }}
            >
              Scroll down to hide the docked bar, scroll back up to re-enter it.
            </Text>
          </View>
        </Scroll>
        <DockedToolbar
          items={TOOLBAR_ITEMS}
          scrollBehavior="exit-always"
          scrollOffset={offset()}
          onVisibilityChange={next => visible.set(next)}
          testID="demo-docked-exit"
        />
      </View>
      <Text style={{
        ...typeStyleFrom(md, 'bodySmall'),
        color: md.sys.color.onSurfaceVariant(),
      }}
      >
        Docked bar: {visible()
          ? 'visible'
          : 'hidden'}
      </Text>
    </View>
  )
}

function DockedArrangementsDemo() {
  const md = useMaterialTheme()
  const value = signal('edit')
  return (
    <View class="w-full flex-col gap-3">
      <View
        style={{
          borderRadius: md.sys.shape.corner.medium(),
          borderColor: md.sys.color.outlineVariant(),
        }}
        class="border"
      >
        <DockedToolbar
          items={TOOLBAR_ITEMS.slice(0, 3)}
          arrangement="start"
          value={value()}
          onChange={id => value.set(id)}
          testID="demo-docked-arrange-start"
        />
      </View>
      <View
        style={{
          borderRadius: md.sys.shape.corner.medium(),
          borderColor: md.sys.color.outlineVariant(),
        }}
        class="border"
      >
        <DockedToolbar
          items={TOOLBAR_ITEMS.slice(0, 3)}
          arrangement="center"
          value={value()}
          onChange={id => value.set(id)}
          testID="demo-docked-arrange-center"
        />
      </View>
      <View
        style={{
          borderRadius: md.sys.shape.corner.medium(),
          borderColor: md.sys.color.outlineVariant(),
        }}
        class="border"
      >
        <DockedToolbar
          items={TOOLBAR_ITEMS.slice(0, 3)}
          arrangement="end"
          value={value()}
          onChange={id => value.set(id)}
          testID="demo-docked-arrange-end"
        />
      </View>
      <Text style={{
        ...typeStyleFrom(md, 'bodySmall'),
        color: md.sys.color.onSurfaceVariant(),
      }}
      >
        Selected: {labelOf(value())} — start, center, end
      </Text>
    </View>
  )
}

function DockedVibrantDemo() {
  const md = useMaterialTheme()
  const value = signal('edit')
  return (
    <View class="w-full flex-col gap-3">
      <View
        style={{
          borderRadius: md.sys.shape.corner.medium(),
          borderColor: md.sys.color.outlineVariant(),
        }}
        class="border"
      >
        <DockedToolbar
          items={TOOLBAR_ITEMS}
          value={value()}
          variant="vibrant"
          onChange={id => value.set(id)}
          testID="demo-docked-vibrant"
        />
      </View>
      <Text style={{
        ...typeStyleFrom(md, 'bodySmall'),
        color: md.sys.color.onSurfaceVariant(),
      }}
      >
        Selected: {labelOf(value())}
      </Text>
    </View>
  )
}

export const entry: Entry = {
  id: 'toolbars',
  section: 'components',
  group: 'Navigation',
  title: 'Toolbars',
  description: 'Toolbars display frequently used actions relevant to the current page.',
  spec: 'components/toolbars',
  examples: [
    {
      id: 'floating-horizontal-expandable',
      title: 'Floating horizontal — expandable',
      description: 'A pill of actions that expands into a labeled bar.',
      source: 'catalog',
      Demo: HorizontalExpandableDemo,
    },
    {
      id: 'floating-horizontal-overflowing',
      title: 'Floating horizontal — overflowing',
      description: 'Actions that do not fit collapse into an overflow menu.',
      source: 'catalog',
      Demo: HorizontalOverflowingDemo,
    },
    {
      id: 'floating-horizontal-scrollable',
      title: 'Floating horizontal — scrollable',
      description: 'Actions that scroll within the toolbar.',
      source: 'catalog',
      Demo: HorizontalScrollableDemo,
    },
    {
      id: 'floating-vertical-expandable',
      title: 'Floating vertical — expandable',
      description: 'The same action pill turned on its side, expanding into labels.',
      source: 'catalog',
      Demo: VerticalExpandableDemo,
    },
    {
      id: 'floating-vertical-overflowing',
      title: 'Floating vertical — overflowing',
      description: 'Vertical actions that do not fit collapse into an overflow menu.',
      source: 'catalog',
      Demo: VerticalOverflowingDemo,
    },
    {
      id: 'floating-vertical-scrollable',
      title: 'Floating vertical — scrollable',
      description: 'Vertical actions that scroll within the toolbar.',
      source: 'catalog',
      Demo: VerticalScrollableDemo,
    },
    {
      id: 'floating-horizontal-collapse',
      title: 'Floating horizontal — collapse',
      description: 'Scroll down to collapse the pill to one caller-named high-emphasis action.',
      source: 'catalog',
      Demo: CollapseDemo,
    },
    {
      id: 'floating-with-fab',
      title: 'Floating with FAB',
      description: 'A floating toolbar paired with a FAB.',
      source: 'catalog',
      Demo: WithFabDemo,
    },
    {
      id: 'floating-centered-with-fab',
      title: 'Floating centered with FAB',
      description: 'A floating toolbar centered above the FAB.',
      source: 'catalog',
      Demo: CenteredWithFabDemo,
    },
    {
      id: 'docked-simple',
      title: 'Docked simple',
      description: 'A full-width 64dp bar of page actions.',
      source: 'spec',
      Demo: DockedSimpleDemo,
    },
    {
      id: 'docked-with-fab',
      title: 'Docked with FAB',
      description: 'A docked bar with a high-priority FAB attached.',
      source: 'spec',
      Demo: DockedWithFabDemo,
    },
    {
      id: 'docked-overflow',
      title: 'Docked overflow',
      description: 'Trailing docked actions that do not fit move into an overflow menu.',
      source: 'spec',
      Demo: DockedOverflowDemo,
    },
    {
      id: 'docked-exit-always',
      title: 'Docked exit-always',
      description: 'The bar animates offscreen on scroll and re-enters when scrolling back.',
      source: 'spec',
      Demo: DockedExitAlwaysDemo,
    },
    {
      id: 'docked-arrangements',
      title: 'Docked arrangements',
      description: 'Actions aligned to the leading edge, centered, or to the trailing edge.',
      source: 'spec',
      Demo: DockedArrangementsDemo,
    },
    {
      id: 'docked-vibrant',
      title: 'Docked vibrant',
      description: 'The vibrant color style, for greater emphasis.',
      source: 'spec',
      Demo: DockedVibrantDemo,
    },
  ],
}
