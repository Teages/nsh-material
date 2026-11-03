/**
 * Test fixture for tests/components/side-sheet/side-sheet.test.tsx — standard (inline, open-gated)
 * and modal (scrim overlay) side sheets, their always-present close
 * affordance, leading icon, bottom actions (enabled + disabled), a width
 * override, and probe Texts bound to the md.comp.sheet.side token tree
 * (registration name "sheet.side"; the docks and scrim are Views, unreadable
 * by spanStyle). The probes also cover the rows the renderer cannot consume
 * (divider/action/focus/detached) so their override addresses resolve. Lives
 * in playground/.
 *
 * ROOT-HOSTED MODAL (playground/fixtures/bottom-sheet.tsx precedent): the
 * modal sheet mounts as a SIBLING of the Scroll under the app root; the
 * trigger and standard dock live in the Scroll.
 */

import type { AnimatedColor, SideSheetIcon, SideSheetTokenContract } from '@teages/native-shell-material'

import { Button, SIDE_SHEET_TOKEN_NAME, SIDE_SHEET_TOKENS, SideSheet, useCompTokens, withAlpha } from '@teages/native-shell-material'
import { mount, Scroll, signal, Text, View } from 'nsh'
import { BaselineTheme } from '../../src/baseline-theme'

function Caption(props: { children: string }) {
  return <Text style={{ fontSize: 14, lineHeight: 20, color: '#000000' }}>{props.children}</Text>
}

/**
 * A color probe: a Text painted with the token's resolved color (the real
 * docks/scrim are Views, unreadable by spanStyle).
 */
function ColorProbe(props: { id: string, color: () => AnimatedColor | string }) {
  return (
    <View testID={`p-${props.id}`}>
      <Text style={{
        fontSize: 14,
        lineHeight: 20,
        color: props.color(),
      }}
      >{`p-${props.id}`}
      </Text>
    </View>
  )
}

/**
 * A value probe: a Text rendering a non-color token read (lengths, shape
 * names, elevation rows, typescale columns, null sys rows) — the resolver
 * evidence for channels spanStyle cannot read.
 */
function ValueProbe(props: { id: string, text: () => string }) {
  return (
    <View testID={`p-${props.id}`}>
      <Text style={{ fontSize: 14, lineHeight: 20, color: '#000000' }}>{props.text()}</Text>
    </View>
  )
}

/**
 * Probe rows over the WHOLE md.comp.sheet.side tree, including the rows the
 * renderer cannot consume (divider/action/focus) — their override addresses
 * must still resolve.
 */
function TokenProbes() {
  const t = useCompTokens<SideSheetTokenContract>(SIDE_SHEET_TOKEN_NAME, SIDE_SHEET_TOKENS)
  return (
    <View style={{ flexDirection: 'column', rowGap: 4 }}>
      <ColorProbe id="std-container" color={() => t.docked.standard.container.color()} />
      <ColorProbe id="modal-container" color={() => t.docked.modal.container.color()} />
      <ColorProbe id="headline" color={() => t.docked.headline.color()} />
      <ColorProbe id="divider" color={() => t.docked.divider.color()} />
      <ColorProbe
        id="action-hover-label"
        color={() => t.docked.action.hover.labelText.color()}
      />
      <ColorProbe
        id="action-hover-layer"
        color={() => t.docked.action.hover.stateLayer.color()}
      />
      <ColorProbe
        id="action-focus-label"
        color={() => t.docked.action.focus.labelText.color()}
      />
      <ColorProbe
        id="action-focus-layer"
        color={() => t.docked.action.focus.stateLayer.color()}
      />
      <ColorProbe
        id="action-pressed-label"
        color={() => t.docked.action.pressed.labelText.color()}
      />
      <ColorProbe
        id="action-pressed-layer"
        color={() => t.docked.action.pressed.stateLayer.color()}
      />
      {/* The modal scrim: color + opacity composed exactly like the renderer
          (the extension has no hub row). */}
      <ColorProbe
        id="scrim"
        color={() => withAlpha(t.docked.modal.scrim.color(), t.docked.modal.scrim.opacity())}
      />
      <ColorProbe id="focus-color" color={() => t.docked.focus.indicator.color()} />
      <ValueProbe id="container-metrics" text={() => `${t.docked.container.width()}x${t.docked.container.height()}`} />
      <ValueProbe
        id="container-shape"
        text={() => `${t.docked.container.shape()}/${t.docked.modal.container.shape()}/${t.detached.container.shape()}`}
      />
      <ValueProbe
        id="elevation"
        text={() => `${t.docked.standard.container.elevation().dp}/${t.docked.modal.container.elevation().dp}`}
      />
      <ValueProbe
        id="headline-columns"
        text={() => {
          const h = t.docked.headline
          return [
            h.font() ?? 'null',
            h.size(),
            h.lineHeight(),
            h.tracking(),
            h.weight(),
          ].join('/')
        }}
      />
      <ValueProbe
        id="headline-type"
        text={() => {
          const type = t.docked.headline.type()
          return [
            type.fontSize,
            type.lineHeight,
            type.fontWeight,
            type.letterSpacing,
          ].join('/')
        }}
      />
      <ValueProbe
        id="state-opacity"
        text={() =>
          `${t.docked.action.hover.stateLayer.opacity()}/${t.docked.action.focus.stateLayer.opacity()}/${t.docked.action.pressed.stateLayer.opacity()}`}
      />
      <ValueProbe id="scrim-opacity" text={() => `${t.docked.modal.scrim.opacity()}`} />
      <ValueProbe
        id="focus-null"
        text={() => `${t.docked.focus.indicator.thickness()}:${t.docked.focus.indicator.outline.offset()}`}
      />
    </View>
  )
}

function SideSheetDemoApp() {
  const standardOpen = signal(true)
  const modalOpen = signal(false)
  // Runtime leadingIcon toggle on ONE mounted SideSheet (never remounted):
  // undefined → "settings" → undefined. The header onLayout caption makes
  // the reactive 24/16 start-padding shift observable headlessly.
  const runtimeIcon = signal<SideSheetIcon | undefined>(undefined)
  const runtimeHeader = signal('header:unmeasured')
  const counts = signal<Record<string, number>>({})
  const events = signal<string[]>([])
  const bump = (id: string) => counts.update(c => ({ ...c, [id]: (c[id] ?? 0) + 1 }))
  const log = (msg: string) => events.update(e => [...e, msg])

  return (
    <View style={{ flex: 1, backgroundColor: '#ffffff' }}>
      <Scroll style={{ flex: 1 }}>
        <View style={{ flexDirection: 'column', rowGap: 20, padding: 16 }}>
          {/* Headless screen engine: keep the first controls below the
              scroll origin (bottom-sheet/fab-menu precedent). */}
          <View style={{ height: 200 }} />

          <Caption>Standard side sheet (inline dock, open-gated)</Caption>
          <View style={{ flexDirection: 'row', columnGap: 12, alignItems: 'center' }}>
            <Button
              testID="ss-std-toggle"
              label="Toggle standard"
              onPress={() => standardOpen.update(v => !v)}
            />
            <Text testID="ss-std-open" style={{ fontSize: 14, lineHeight: 20, color: '#000000' }}>
              {standardOpen()
                ? 'standard-open'
                : 'standard-closed'}
            </Text>
          </View>
          <View style={{ flexDirection: 'row', height: 360, columnGap: 12 }}>
            <View
              style={{
                flex: 1,
                padding: 12,
                backgroundColor: '#f7f2fa',
                flexDirection: 'column',
                rowGap: 8,
              }}
            >
              <Text style={{ fontSize: 14, lineHeight: 20, color: '#000000' }}>
                Primary content pane
              </Text>
              <Text testID="ss-std-echo" style={{ fontSize: 14, lineHeight: 20, color: '#000000' }}>
                {`Apply pressed ${counts()['std-apply'] ?? 0}`}
              </Text>
            </View>
            <SideSheet
              variant="standard"
              open={standardOpen()}
              onDismiss={() => standardOpen.set(false)}
              headline="Filters"
              leadingIcon="settings"
              divider
              actions={[
                {
                  label: 'Apply',
                  onPress: () => {
                    bump('std-apply')
                    log('std-apply')
                  },
                },
                {
                  label: 'Reset',
                  onPress: () => {
                    bump('std-reset')
                    log('std-reset')
                  },
                },
                {
                  label: 'Unavailable',
                  disabled: true,
                  onPress: () => bump('std-disabled'),
                },
              ]}
              width={300}
              testID="ss-std"
            >
              <View style={{ flexDirection: 'column', rowGap: 8 }}>
                <Text testID="ss-std-body" style={{ fontSize: 14, lineHeight: 20, color: '#000000' }}>
                  Standard sheet body
                </Text>
                <Text style={{ fontSize: 14, lineHeight: 20, color: '#000000' }}>
                  Secondary content stays beside the primary pane.
                </Text>
              </View>
            </SideSheet>
          </View>

          <Caption>Runtime leadingIcon toggle (same mounted sheet)</Caption>
          <View style={{ flexDirection: 'row', columnGap: 12, alignItems: 'center' }}>
            <Button
              testID="ss-rt-add"
              label="Add icon"
              onPress={() => runtimeIcon.set('settings')}
            />
            <Button
              testID="ss-rt-remove"
              label="Remove icon"
              onPress={() => runtimeIcon.set(undefined)}
            />
            <Text testID="ss-rt-header" style={{ fontSize: 14, lineHeight: 20, color: '#000000' }}>
              {runtimeHeader()}
            </Text>
          </View>
          <View style={{ flexDirection: 'row', height: 220, columnGap: 12 }}>
            <View style={{ flex: 1, padding: 12, backgroundColor: '#f7f2fa' }}>
              <Text style={{ fontSize: 14, lineHeight: 20, color: '#000000' }}>
                The sheet below stays mounted while its leadingIcon prop changes.
              </Text>
            </View>
            <SideSheet
              variant="standard"
              open
              headline="Runtime header"
              leadingIcon={runtimeIcon()}
              onHeaderLayout={frame =>
                runtimeHeader.set(`header:${frame.origin.x}x${frame.size.width}`)}
              testID="ss-rt"
            >
              <Text testID="ss-rt-body" style={{ fontSize: 14, lineHeight: 20, color: '#000000' }}>
                Runtime sheet body
              </Text>
            </SideSheet>
          </View>

          <Caption>Modal side sheet (scrim overlay, root-hosted)</Caption>
          <View style={{ flexDirection: 'row', columnGap: 12, alignItems: 'center' }}>
            <Button
              testID="ss-modal-open"
              label="Open modal"
              onPress={() => {
                modalOpen.set(true)
                log('open')
              }}
            />
            <Text testID="ss-modal-echo" style={{ fontSize: 14, lineHeight: 20, color: '#000000' }}>
              {`Save pressed ${counts()['modal-save'] ?? 0}`}
            </Text>
            <Text testID="ss-events" style={{ fontSize: 14, lineHeight: 20, color: '#000000' }}>
              {events().join('|')}
            </Text>
          </View>

          <Caption>Resolver probes</Caption>
          <TokenProbes />
        </View>
      </Scroll>

      {/* Root-hosted modal (the trigger lives in the Scroll above). */}
      <SideSheet
        variant="modal"
        open={modalOpen()}
        onDismiss={() => {
          modalOpen.set(false)
          log('dismiss')
        }}
        headline="Photo details"
        leadingIcon="image"
        actions={[
          {
            label: 'Save',
            onPress: () => {
              bump('modal-save')
              log('save')
            },
          },
          {
            label: 'Cancel',
            onPress: () => {
              modalOpen.set(false)
              log('cancel')
            },
          },
        ]}
        testID="ss-modal"
      >
        <View style={{ flexDirection: 'column', rowGap: 8 }}>
          <Text testID="ss-modal-body" style={{ fontSize: 14, lineHeight: 20, color: '#000000' }}>
            Modal sheet body
          </Text>
          <Text style={{ fontSize: 14, lineHeight: 20, color: '#000000' }}>
            The sheet must be dismissed before the content behind can be used.
          </Text>
        </View>
      </SideSheet>
    </View>
  )
}

mount(() => (
  <BaselineTheme>
    <SideSheetDemoApp />
  </BaselineTheme>
))
