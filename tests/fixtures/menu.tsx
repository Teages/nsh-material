/**
 * Test fixture for tests/components/menu/ — the dismissal and keyboard paths
 * of the in-place and anchored menus (ViewRef, Point, Bounds and explicit
 * null anchors): the outside-press catcher, Escape, the caller-owned
 * selection loop, the roving Up/Down focus and the type-ahead.
 * The prop combinations those suites once drove here (both align values, the
 * item states' gating, the trailing-slot/divider anatomy and the row roles)
 * are `tests/components/menu/menu-playground.test.tsx`'s, driven through the
 * menus playground. Lives in tests/fixtures/.
 *
 * HOSTING (SCROLL-CLIP rule; tests/fixtures/fab-menu.tsx precedent): the anchored
 * menus ride the legacy API — a `relative` parent inside the Scroll — so they
 * cannot be root-hosted like the full-screen overlays; the demo keeps every
 * upward-opening panel (and its trigger) below ≥184dp of scroll content (the
 * 200dp top spacer + the first section), since headless `shown()` clips a
 * vertical Scroll's content above the scroll content origin.
 */

import type { Bounds, Point, ViewRef } from 'nsh'
import { mount, Scroll, signal, Text, View } from 'nsh'
import { Button, Menu, MenuItem } from '../../src/index'
import { testIcon } from '../icon-helper'
import { BaselineTheme } from './test-theme'

function Caption(props: { children: string }) {
  return <Text style={{ fontSize: 14, lineHeight: 20, color: '#000000' }}>{props.children}</Text>
}

function MenuDemoApp() {
  const sortOpen = signal(false)
  const sortPick = signal('List view')
  const anchoredOpen = signal(false)
  const pointOpen = signal(false)
  const point = signal<Point>({ x: 140, y: 360 })
  const boundsOpen = signal(false)
  const bounds = signal<Bounds>({
    origin: { x: 160, y: 420 },
    size: { width: 120, height: 36 },
  })
  const nullOpen = signal(false)
  let anchored: ViewRef | undefined
  const events = signal<string[]>([])
  const log = (msg: string) => events.update(e => [...e, msg])

  return (
    <View style={{ flex: 1, backgroundColor: '#ffffff' }}>
      <Scroll style={{ flex: 1 }}>
        <View style={{ flexDirection: 'column', rowGap: 24, padding: 16 }}>
          {/* Headless screen engine: scroll content ABOVE the content
              origin is clipped (nsh-testing screen.rs shown()) — the
              first row's controls must sit below the scroll origin
              (≥184dp of content above it; fab-menu precedent). */}
          <View style={{ height: 200 }} />

          {/* 1 — default align (below the trigger): the sort menu whose
              selected row moves per press */}
          <Caption>Sort menu (default: hangs below)</Caption>
          {/* zIndex 10 on BOTH levels: the panel is an absolute child of the
              `relative` wrapper, and nsh orders zIndex among siblings
              (styling.md §zIndex) — the row must outrank the later demo blocks
              and the wrapper must outrank the row's caption, or the
              afterwards-painted siblings swallow presses on the panel rows. */}
          <View style={{
            flexDirection: 'row',
            columnGap: 16,
            alignItems: 'center',
            zIndex: 10,
          }}
          >
            <View class="relative" style={{ zIndex: 10 }}>
              <Button
                variant="outlined"
                label="Open sort"
                testID="dx-sort-open"
                onPress={() => {
                  sortOpen.set(true)
                  log('open')
                }}
              />
              <Menu
                open={sortOpen()}
                onDismiss={() => {
                  sortOpen.set(false)
                  log('dismiss')
                }}
                testID="mx-sort"
              >
                <MenuItem
                  label="List view"
                  selected={sortPick() === 'List view'}
                  testID="mx-sort-list"
                  onPress={() => {
                    sortPick.set('List view')
                    sortOpen.set(false)
                    log('list')
                  }}
                />
                <MenuItem
                  label="Grid view"
                  selected={sortPick() === 'Grid view'}
                  testID="mx-sort-grid"
                  onPress={() => {
                    sortPick.set('Grid view')
                    sortOpen.set(false)
                    log('grid')
                  }}
                />
                <MenuItem
                  label="Rename"
                  icon={testIcon('edit')}
                  trailingText="F2"
                  testID="mx-sort-rename"
                  onPress={() => log('rename')}
                />
                <MenuItem
                  label="Delete"
                  disabled
                  testID="mx-sort-delete"
                  onPress={() => log('delete')}
                />
              </Menu>
            </View>
            <Caption>{`Picked: ${sortPick()}`}</Caption>
          </View>

          {/* 2 — anchored mode (the Overlay): the panel shows above all
              other content and an outside press anywhere dismisses it; on
              the desktops the press also goes on to what it landed on
              (the second button logs that). The ref is read when the
              surface first mounts (on open), by then set. */}
          <Caption>Anchored menu (Overlay mode)</Caption>
          <View style={{ flexDirection: 'row', columnGap: 16, alignItems: 'center' }}>
            <View
              class="relative"
              ref={(node: ViewRef) => (anchored = node)}
            >
              <Button
                variant="outlined"
                label="Open anchored"
                testID="dx-anchored-open"
                onPress={() => {
                  anchoredOpen.set(true)
                  log('open-anchored')
                }}
              />
              <Menu
                anchor={anchored}
                open={anchoredOpen()}
                onDismiss={() => {
                  anchoredOpen.set(false)
                  log('dismiss-anchored')
                }}
                testID="mx-anchored"
              >
                <MenuItem
                  label="Anchored A"
                  testID="mx-anchored-a"
                  onPress={() => {
                    anchoredOpen.set(false)
                    log('a-anchored')
                  }}
                />
              </Menu>
            </View>
            <Button
              variant="text"
              label="Outside"
              testID="dx-outside"
              onPress={() => log('outside')}
            />
          </View>

          {/* 3 — Point and Bounds anchors (Overlay mode): a context-menu point
              and a bounds box, both in root view coordinates. Point A can move
              to point B while the panel is open. */}
          <Caption>Point anchor (Overlay mode)</Caption>
          <View style={{ flexDirection: 'row', columnGap: 16, alignItems: 'center' }}>
            <Button
              variant="outlined"
              label="Open point"
              testID="dx-point-open"
              onPress={() => {
                pointOpen.set(true)
                log('open-point')
              }}
            />
            <Menu
              anchor={point()}
              gap={0}
              open={pointOpen()}
              onDismiss={() => {
                pointOpen.set(false)
                log('dismiss-point')
              }}
              testID="mx-point"
            >
              <MenuItem
                label="Point A"
                testID="mx-point-a"
                onPress={() => {
                  pointOpen.set(false)
                  log('a-point')
                }}
              />
              <MenuItem
                label="Move point"
                testID="mx-point-move"
                onPress={() => {
                  point.set({ x: 320, y: 460 })
                  log('move-point')
                }}
              />
            </Menu>
          </View>

          <Caption>Bounds anchor (Overlay mode)</Caption>
          <View style={{ flexDirection: 'row', columnGap: 16, alignItems: 'center' }}>
            <Button
              variant="outlined"
              label="Open bounds"
              testID="dx-bounds-open"
              onPress={() => {
                boundsOpen.set(true)
                log('open-bounds')
              }}
            />
            <Menu
              anchor={bounds()}
              open={boundsOpen()}
              onDismiss={() => {
                boundsOpen.set(false)
                log('dismiss-bounds')
              }}
              testID="mx-bounds"
            >
              <MenuItem
                label="Bounds A"
                testID="mx-bounds-a"
                onPress={() => {
                  boundsOpen.set(false)
                  log('a-bounds')
                }}
              />
            </Menu>
          </View>

          {/* 4 — explicit `anchor={null}`: the in-place mode. */}
          <Caption>Null anchor (in-place mode)</Caption>
          <View style={{
            flexDirection: 'row',
            columnGap: 16,
            alignItems: 'center',
            zIndex: 10,
          }}
          >
            <View class="relative" style={{ zIndex: 10 }}>
              <Button
                variant="outlined"
                label="Open null"
                testID="dx-null-open"
                onPress={() => {
                  nullOpen.set(true)
                  log('open-null')
                }}
              />
              <Menu
                anchor={null}
                open={nullOpen()}
                onDismiss={() => {
                  nullOpen.set(false)
                  log('dismiss-null')
                }}
                testID="mx-null"
              >
                <MenuItem
                  label="Null A"
                  testID="mx-null-a"
                  onPress={() => {
                    nullOpen.set(false)
                    log('a-null')
                  }}
                />
              </Menu>
            </View>
          </View>
        </View>
      </Scroll>

      <Text testID="ev" style={{ fontSize: 14, lineHeight: 20, color: '#000000' }}>
        {events().length
          ? events().join('|')
          : 'no events'}
      </Text>
    </View>
  )
}

mount(() => (
  <BaselineTheme>
    <MenuDemoApp />
  </BaselineTheme>
))
