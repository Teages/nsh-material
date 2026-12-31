/**
 * Fixture for the menu gaps the playground cannot hold (tests/components/menu/):
 * the cascading submenu's nested chain and its row/submenu `onLayout` frames,
 * the height cap a scrollable menu's measured frame honours, the `panelLabel`
 * named landmark, and the keyboard's Left/Right traversal and type-ahead. The
 * field forms and the flat presets are
 * `tests/components/menu/menu-playground.test.tsx`'s, through the playground.
 * Hosted inside a Scroll with the 200dp top spacer (SCROLL-CLIP rule;
 * tests/fixtures/menu.tsx precedent) so the anchored panels are on screen
 * headlessly.
 */

import type { JSX } from 'nsh'
import { mount, Scroll, signal, Text, View, windowSize } from 'nsh'

import {
  Button,
  Menu,
  MenuDivider,
  MenuItem,
  menuMaxHeight,
} from '../../src/index'
import { BaselineTheme } from './test-theme'

function Caption(props: { testID?: string, children?: JSX.Element }) {
  return (
    <View testID={props.testID}>
      <Text style={{ fontSize: 14, lineHeight: 20, color: '#000000' }}>{props.children}</Text>
    </View>
  )
}

function CascadingDemo() {
  const open = signal(false)
  const picked = signal('none')
  const events = signal<string[]>([])
  const rowW = signal(0)
  const subX = signal(-1)
  const narrowRowW = signal(0)
  const wideSubW = signal(0)
  const log = (event: string) => events.update(all => [...all, event])
  return (
    <View style={{ flexDirection: 'column', rowGap: 8 }}>
      <Caption>Cascading</Caption>
      {/* zIndex 10 lifts the WHOLE wrapper (button + the in-place panel) above
          the later captions and demo blocks: nsh orders zIndex among siblings
          (styling.md §zIndex), so the panel alone cannot outrank them. */}
      <View class="relative" style={{ zIndex: 10 }}>
        <Button
          variant="outlined"
          label="Open cascading"
          testID="dx-cascade-open"
          onPress={() => {
            open.set(true)
            log('open')
          }}
        />
        <Menu
          open={open()}
          onDismiss={() => {
            open.set(false)
            log('dismiss')
          }}
          // The panel's accessible name (MenuProps panelLabel): the role="menu"
          // container is a landmark, so the tree carries its name.
          panelLabel="Cascading"
          testID="mx-cascade"
        >
          <MenuItem
            label="Line spacing"
            testID="mx-cascade-spacing"
            onLayout={({ bounds: b }) => rowW.set(b.size.width)}
            onSubmenuLayout={({ bounds: b }) => subX.set(b.origin.x)}
            submenuTestID="mx-cascade-sub"
            submenu={() => (
              <>
                <MenuItem
                  label="1.0"
                  testID="mx-cascade-10"
                  onPress={() => {
                    picked.set('1.0')
                    open.set(false)
                    log('picked-1.0')
                  }}
                />
                <MenuItem
                  label="1.2"
                  testID="mx-cascade-12"
                  onPress={() => {
                    picked.set('1.2')
                    open.set(false)
                    log('picked-1.2')
                  }}
                />
                <MenuItem
                  label="Custom"
                  testID="mx-cascade-custom"
                  submenuTestID="mx-cascade-sub2"
                  submenu={() => (
                    <>
                      <MenuItem
                        label="1.15"
                        testID="mx-cascade-115"
                        onPress={() => {
                          picked.set('1.15')
                          open.set(false)
                          log('picked-1.15')
                        }}
                      />
                      <MenuItem
                        label="1.25"
                        testID="mx-cascade-125"
                        onPress={() => {
                          picked.set('1.25')
                          open.set(false)
                          log('picked-1.25')
                        }}
                      />
                    </>
                  )}
                />
              </>
            )}
          />
          <MenuItem label="Copy" testID="mx-cascade-copy" onPress={() => log('copy')} />
          <MenuItem
            label="File"
            testID="mx-cascade-narrow"
            onLayout={({ bounds: b }) => narrowRowW.set(b.size.width)}
            onSubmenuLayout={({ bounds: b }) => wideSubW.set(b.size.width)}
            submenuTestID="mx-cascade-wide-sub"
            submenu={() => (
              <MenuItem
                label="Open Project Folder…"
                trailingText="⇧⌘O"
                testID="mx-cascade-wide-item"
                onPress={() => {
                  picked.set('wide')
                  open.set(false)
                }}
              />
            )}
          />
        </Menu>
      </View>
      <Caption testID="mx-cascade-picked">{`Picked: ${picked()}`}</Caption>
      <Caption testID="mx-cascade-events">{events().join('|') || 'no events'}</Caption>
      <Caption testID="mx-cascade-frame">{`row:${Math.round(rowW())} sub-x:${Math.round(subX())}`}</Caption>
      <Caption testID="mx-cascade-wide-frame">{`narrow:${Math.round(narrowRowW())} wide:${Math.round(wideSubW())}`}</Caption>
    </View>
  )
}

const SCROLL_OPTIONS = Array.from({ length: 20 }, (_, i) =>
  `Item ${String(i + 1).padStart(2, '0')}`)

function ScrollableDemo() {
  const open = signal(false)
  const picked = signal('none')
  const height = signal(0)
  const cap = menuMaxHeight(windowSize().height)
  return (
    <View style={{ flexDirection: 'column', rowGap: 8 }}>
      <Caption>Scrollable (no gaps while scrolling)</Caption>
      <View class="relative">
        <Button
          variant="outlined"
          label="Open scrollable"
          testID="dx-scroll-open"
          onPress={() => open.set(true)}
        />
        <Menu
          open={open()}
          onDismiss={() => open.set(false)}
          scrollable
          testID="mx-scroll"
          onLayout={({ bounds: b }) => height.set(b.size.height)}
        >
          {SCROLL_OPTIONS.map((option, index) => (
            <MenuItem
              label={option}
              testID={`mx-scroll-${index}`}
              onPress={() => {
                picked.set(option)
                open.set(false)
              }}
            />
          ))}
        </Menu>
      </View>
      <Caption testID="mx-scroll-picked">{`Picked: ${picked()}`}</Caption>
      <Caption testID="mx-scroll-height">{`height:${Math.round(height())} cap:${Math.round(cap)}`}</Caption>
    </View>
  )
}

function App() {
  return (
    <View style={{ flex: 1, backgroundColor: '#ffffff' }}>
      <Scroll style={{ flex: 1 }}>
        <View style={{ flexDirection: 'column', rowGap: 32, padding: 16 }}>
          <View style={{ height: 200 }} />
          <CascadingDemo />
          <MenuDivider />
          <ScrollableDemo />
        </View>
      </Scroll>
    </View>
  )
}

mount(() => (
  <BaselineTheme>
    <App />
  </BaselineTheme>
))
