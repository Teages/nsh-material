/**
 * Fixture for the grouped Expressive menu contract (tests/components/menu/menu-groups.test.tsx):
 * the default expressive standard groups, a vibrant grouped menu and the baseline opt-in with
 * a `MenuGroup`. Caller-owned selection/dismiss flows, the roving focus across groups and the
 * submenu inside a group live here — the prop combinations are the playground suite's.
 * Hosted inside a Scroll with the 200dp top spacer (SCROLL-CLIP rule; tests/fixtures/menu.tsx
 * precedent) so the in-place panels are on screen headlessly.
 */

import type { JSX } from 'nsh'
import { mount, Scroll, signal, Text, View } from 'nsh'
import {
  Button,
  Menu,
  MenuGroup,
  MenuItem,
  MenuSectionLabel,
} from '../../src/index'
import { BaselineTheme } from './test-theme'

function Caption(props: { testID?: string, children?: JSX.Element }) {
  return (
    <View testID={props.testID}>
      <Text style={{ fontSize: 14, lineHeight: 20, color: '#000000' }}>{props.children}</Text>
    </View>
  )
}

const SPACING = ['1.0', '1.2', '2.0'] as const

function GroupedScreen() {
  const open = signal(false)
  const picked = signal('Cut')
  const events = signal<string[]>([])
  const log = (event: string) => events.update(all => [...all, event])
  const vibrantOpen = signal(false)
  const vibrantPicked = signal('Undo')
  const baselineOpen = signal(false)
  const baselinePicked = signal('Alpha')

  const pick = (label: string, action: () => void) => {
    action()
    log(`press:${label}`)
  }

  const spacingSubmenu = (): JSX.Element => (
    <Each of={SPACING} key={line => line}>
      {line => (
        <MenuItem
          label={line()}
          selected={line() === picked()
            ? true
            : undefined}
          testID={`mx-groups-sub-${line()}`}
          onPress={() => {
            picked.set(line())
            open.set(false)
            log(`press:${line()}`)
          }}
        />
      )}
    </Each>
  )

  return (
    <View style={{ flex: 1, backgroundColor: '#ffffff' }}>
      <Scroll style={{ flex: 1 }}>
        <View style={{ flexDirection: 'column', rowGap: 24, padding: 16 }}>
          <View style={{ height: 200 }} />

          <Caption>Grouped expressive menu (default variant)</Caption>
          <View style={{
            flexDirection: 'row',
            columnGap: 16,
            alignItems: 'center',
            zIndex: open()
              ? 30
              : 10,
          }}
          >
            <View class="relative" style={{ zIndex: 10 }}>
              <Button
                variant="outlined"
                label="Open grouped"
                testID="dx-groups-open"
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
                panelLabel="Grouped"
                testID="mx-groups"
              >
                <MenuGroup testID="mx-groups-g1">
                  <MenuSectionLabel
                    label="Edit"
                    supportingText="Clipboard"
                    testID="mx-groups-section-edit"
                  />
                  <MenuItem
                    label="Cut"
                    selected={picked() === 'Cut'
                      ? true
                      : undefined}
                    testID="mx-groups-cut"
                    onPress={() => {
                      pick('Cut', () => {
                        picked.set('Cut')
                        open.set(false)
                      })
                    }}
                  />
                  <MenuItem
                    label="Copy"
                    selected={picked() === 'Copy'
                      ? true
                      : undefined}
                    testID="mx-groups-copy"
                    onPress={() => {
                      pick('Copy', () => {
                        picked.set('Copy')
                        open.set(false)
                      })
                    }}
                  />
                  <MenuItem
                    label="Paste"
                    selected={picked() === 'Paste'
                      ? true
                      : undefined}
                    testID="mx-groups-paste"
                    onPress={() => {
                      pick('Paste', () => {
                        picked.set('Paste')
                        open.set(false)
                      })
                    }}
                  />
                </MenuGroup>
                <MenuGroup testID="mx-groups-g2">
                  <MenuSectionLabel label="File" testID="mx-groups-section-file" />
                  <MenuItem
                    label="Rename"
                    selected={picked() === 'Rename'
                      ? true
                      : undefined}
                    trailingText="F2"
                    testID="mx-groups-rename"
                    onPress={() => {
                      pick('Rename', () => {
                        picked.set('Rename')
                        open.set(false)
                      })
                    }}
                  />
                  <MenuItem
                    label="Line spacing"
                    trailingText="›"
                    submenu={spacingSubmenu}
                    submenuTestID="mx-groups-sub"
                    testID="mx-groups-spacing"
                  />
                  <MenuItem
                    label="Delete"
                    disabled
                    testID="mx-groups-delete"
                    onPress={() => log('press:Delete')}
                  />
                </MenuGroup>
                <MenuGroup testID="mx-groups-g3">
                  <MenuItem
                    label="Details"
                    selected={picked() === 'Details'
                      ? true
                      : undefined}
                    testID="mx-groups-details"
                    onPress={() => {
                      pick('Details', () => {
                        picked.set('Details')
                        open.set(false)
                      })
                    }}
                  />
                </MenuGroup>
              </Menu>
            </View>
            <Caption testID="mx-groups-picked">{`Picked: ${picked()}`}</Caption>
          </View>

          <Caption>Vibrant grouped menu</Caption>
          <View style={{
            flexDirection: 'row',
            columnGap: 16,
            alignItems: 'center',
            zIndex: vibrantOpen()
              ? 30
              : 10,
          }}
          >
            <View class="relative" style={{ zIndex: 10 }}>
              <Button
                variant="outlined"
                label="Open vibrant"
                testID="dx-vibrant-open"
                onPress={() => vibrantOpen.set(true)}
              />
              <Menu
                open={vibrantOpen()}
                color="vibrant"
                onDismiss={() => vibrantOpen.set(false)}
                testID="mx-vibrant"
              >
                <MenuGroup testID="mx-vibrant-g1">
                  <MenuItem
                    label="Undo"
                    selected={vibrantPicked() === 'Undo'
                      ? true
                      : undefined}
                    testID="mx-vibrant-undo"
                    onPress={() => {
                      vibrantPicked.set('Undo')
                      vibrantOpen.set(false)
                    }}
                  />
                  <MenuItem
                    label="Redo"
                    selected={vibrantPicked() === 'Redo'
                      ? true
                      : undefined}
                    testID="mx-vibrant-redo"
                    onPress={() => {
                      vibrantPicked.set('Redo')
                      vibrantOpen.set(false)
                    }}
                  />
                </MenuGroup>
                <MenuGroup testID="mx-vibrant-g2">
                  <MenuItem
                    label="Share"
                    testID="mx-vibrant-share"
                    onPress={() => {
                      vibrantPicked.set('Share')
                      vibrantOpen.set(false)
                    }}
                  />
                </MenuGroup>
              </Menu>
            </View>
            <Caption testID="mx-vibrant-picked">{`Picked: ${vibrantPicked()}`}</Caption>
          </View>

          <Caption>Baseline opt-in with MenuGroup</Caption>
          <View style={{
            flexDirection: 'row',
            columnGap: 16,
            alignItems: 'center',
            zIndex: baselineOpen()
              ? 30
              : 10,
          }}
          >
            <View class="relative" style={{ zIndex: 10 }}>
              <Button
                variant="outlined"
                label="Open baseline"
                testID="dx-baseline-open"
                onPress={() => baselineOpen.set(true)}
              />
              <Menu
                open={baselineOpen()}
                variant="baseline"
                onDismiss={() => baselineOpen.set(false)}
                testID="mx-baseline"
              >
                <MenuGroup testID="mx-baseline-g1">
                  <MenuItem
                    label="Alpha"
                    selected={baselinePicked() === 'Alpha'
                      ? true
                      : undefined}
                    testID="mx-baseline-alpha"
                    onPress={() => {
                      baselinePicked.set('Alpha')
                      baselineOpen.set(false)
                    }}
                  />
                  <MenuItem
                    label="Beta"
                    selected={baselinePicked() === 'Beta'
                      ? true
                      : undefined}
                    testID="mx-baseline-beta"
                    onPress={() => {
                      baselinePicked.set('Beta')
                      baselineOpen.set(false)
                    }}
                  />
                </MenuGroup>
              </Menu>
            </View>
            <Caption testID="mx-baseline-picked">{`Picked: ${baselinePicked()}`}</Caption>
          </View>

          <Caption testID="mx-groups-events">{events().join('|') || 'no events'}</Caption>
        </View>
      </Scroll>
    </View>
  )
}

mount(() => (
  <BaselineTheme>
    <GroupedScreen />
  </BaselineTheme>
))
