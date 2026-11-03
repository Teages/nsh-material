/**
 * Test fixture for tests/components/floating-toolbar/floating-toolbar.test.tsx — a screen exercising the
 * rebuilt FloatingToolbar: the controlled expand/collapse cycle, item presses
 * (onChange + onItemPress), selection pills, the disabled gate, the vertical
 * direction, the icon contract and presses. Lives in playground/.
 *
 * COLOR PROBES — EVIDENCE BOUNDARY + DEAD MECHANISM: the
 * probe Texts bind `floatingToolbarColors` / `dockedToolbarColors` — the
 * components' own resolvers, fed the component token trees bound here — so
 * they verify the RESOLVER's values and reactivity only, NOT the real item
 * containers' rendered visuals. The headless engine NEVER populates span
 * backgroundColor (dead mechanism), so EVERY probed color — content AND
 * container — is encoded as a probe Text COLOR, queried as `id:<id> >>
 * text:<id>`. The item LABELS are real Text spans of the real component (while
 * expanded): spanStyle assertions against `id:<item> >> text:<label>` DO read
 * the rendered component. Container pixels, the layout frames (64dp container,
 * 48dp items, between-space) and the animated morph remain pending the CDP
 * runtime verification wave.
 *
 * The expand morph (LayoutAnimation) has no headless observation point (the test
 * API exposes no bounds/layout reads): the cycle below is exercised END-TO-END
 * through the controlled prop (labels enter/leave the tree), and the spring
 * projection is pinned from floating-toolbar.json by the data test.
 */

import type { FloatingToolbarItem, ToolbarTokenContract } from '@teages/native-shell-material'

import {
  DockedToolbar,
  dockedToolbarColors,
  Fab,
  FloatingToolbar,
  floatingToolbarColors,

  Icon,
  TOOLBAR_TOKEN_NAME,
  TOOLBAR_TOKENS,

  useCompTokens,
} from '@teages/native-shell-material'
import { mount, Scroll, signal, Text, View } from 'nsh'
import { BaselineTheme } from '../../src/baseline-theme'

/**
 * A text probe for one resolved color (spanStyle reads it via
 * `id:<id> >> text:<id>`). Container colors are carried as the TEXT color (the
 * dead-mechanism rule: span backgroundColor is never populated headlessly). The
 * `?? "#000000"` guard sits on the nullable row shape; every probed container
 * row here resolves to a fill by data (pinned by the data test), so the fallback
 * never renders.
 */
function Probe(props: { id: string, color: string }) {
  return (
    <View testID={props.id}>
      <Text
        style={{
          fontSize: 12,
          lineHeight: 16,
          color: props.color,
        }}
      >
        {props.id}
      </Text>
    </View>
  )
}

function FloatingToolbarDemoApp() {
  // The component token tree the probes read (the resolvers take the tree the
  // components bind: the shared md.comp.toolbar.* namespace).
  const tokens = useCompTokens<ToolbarTokenContract>(TOOLBAR_TOKEN_NAME, TOOLBAR_TOKENS)
  // The controlled expanded flag — the demo toggle flips it (the same
  // path a scroll-direction signal would drive).
  const expanded = signal(false)
  // Single-select reporting: the echo shows the last-pressed id.
  const selected = signal('share')
  // Momentary-action counting (onItemPress fires on EVERY enabled press).
  const presses = signal(0)
  // The vertical-direction toolbar.
  const vSelected = signal('like')
  // Disabled gating: "copy" ignores presses; the counter proves it.
  const disabledPresses = signal(0)
  // Named + element icons.
  const view = signal('day')
  // Overflow modes (menu capacity reported through onOverflowChange).
  const hiddenH = signal(-1)
  const hiddenV = signal(-1)
  const frameH = signal('')
  const frameV = signal('')
  const frameScrollH = signal('')
  const frameScrollV = signal('')
  const scrollSelected = signal('none')
  // Docked family.
  const dockedFrame = signal('')
  const dockedFabFrame = signal('')
  const dockedFabPresses = signal(0)
  const dockedSimpleHidden = signal(-1)
  const dockedOverflowHidden = signal(-1)
  const dockedVisible = signal(true)
  const dockedScroll = signal(0)
  const dockedSelection = signal('edit')
  const arrangeStartX = signal(-1)
  const arrangeCenterX = signal(-1)
  const arrangeEndX = signal(-1)
  // Supervisor-review runtime block: the FAB toggles, its side toggles,
  // and the container width toggles — every change must recompute the
  // overflow capacity from the live accessors.
  const rtFab = signal(true)
  const rtFabPos = signal<'start' | 'end'>('start')
  const rtWidth = signal(320)
  const rtFabWidth = signal(56)
  const rtHidden = signal(-1)
  const rtFrame = signal('')
  const rtFabRight = signal(-1)
  const rtFabSlot = signal(-1)
  const rtFrames = signal<Record<string, number>>({})
  const rtPressed = signal('none')

  const mainItems: FloatingToolbarItem[] = [
    { id: 'share', label: 'Share', icon: 'share' },
    { id: 'edit', label: 'Edit', icon: 'edit' },
    { id: 'fav', label: 'Save', icon: 'favorite' },
    { id: 'del', label: 'Delete', icon: 'delete' },
  ]

  return (
    <Scroll style={{ flex: 1, backgroundColor: '#ffffff' }}>
      <View style={{ flexDirection: 'column', rowGap: 12, padding: 16 }}>
        {/* The expand/collapse toggle (caller-controlled `expanded`). */}
        <View
          role="button"
          testID="ft-expand"
          onPress={() => expanded.set(!expanded())}
          style={{ padding: 8, backgroundColor: '#eeeeee' }}
        >
          <Text testID="ft-expand-label" style={{ fontSize: 14, lineHeight: 20, color: '#000000' }}>
            {expanded()
              ? 'Collapse toolbar'
              : 'Expand toolbar'}
          </Text>
        </View>
        <Text testID="c-expanded" style={{ fontSize: 14, lineHeight: 20, color: '#000000' }}>
          {`Expanded: ${expanded()}`}
        </Text>

        {/* The main horizontal toolbar: labels appear while expanded,
            presses report through onChange AND onItemPress. */}
        <FloatingToolbar
          items={mainItems}
          expanded={expanded()}
          value={selected()}
          onChange={id => selected.set(id)}
          onItemPress={() => presses.update(n => n + 1)}
          testID="ft-main"
        />
        <Text testID="c-selected" style={{ fontSize: 14, lineHeight: 20, color: '#000000' }}>
          {`Selected: ${selected()}`}
        </Text>
        <Text testID="c-presses" style={{ fontSize: 14, lineHeight: 20, color: '#000000' }}>
          {`Presses: ${presses()}`}
        </Text>

        {/* Vertical direction (VerticalFloatingToolbar). */}
        <FloatingToolbar
          items={[
            { id: 'like', label: 'Like', icon: 'favorite' },
            { id: 'star', label: 'Star', icon: 'star' },
          ]}
          expanded={expanded()}
          value={vSelected()}
          onChange={id => vSelected.set(id)}
          direction="vertical"
          testID="ft-v"
        />
        <Text testID="c-v-selected" style={{ fontSize: 14, lineHeight: 20, color: '#000000' }}>
          {`V: ${vSelected()}`}
        </Text>

        {/* Disabled gating: "copy" ignores presses (its content draws
            the disabled tokens); the others still report. */}
        <FloatingToolbar
          items={[
            { id: 'cut', label: 'Cut', icon: 'edit' },
            { id: 'copy', label: 'Copy', icon: 'share' },
            { id: 'select', label: 'Select', icon: 'check' },
          ]}
          expanded={expanded()}
          value="cut"
          disabledIds={['copy']}
          onChange={_id => disabledPresses.update(n => n + 1)}
          testID="ft-disabled"
        />
        <Text testID="c-disabled-presses" style={{ fontSize: 14, lineHeight: 20, color: '#000000' }}>
          {`Disabled presses: ${disabledPresses()}`}
        </Text>

        {/* Icon contract: named icons (component-sized/colored) plus one
            ELEMENT icon (the escape hatch — caller owns size and color). */}
        <FloatingToolbar
          items={[
            { id: 'day', label: 'Day', icon: 'light-mode' },
            { id: 'night', label: 'Night', icon: 'dark-mode' },
            {
              id: 'custom',
              label: 'Custom',
              icon: <Icon name="star" size={20} color="#7c4dff" />,
            },
          ]}
          expanded={expanded()}
          value={view()}
          onChange={id => view.set(id)}
          testID="ft-icon"
        />
        <Text testID="c-view" style={{ fontSize: 14, lineHeight: 20, color: '#000000' }}>
          {`View: ${view()}`}
        </Text>

        {/* Resolver probes (see the header): content colors AND container
            fills, each as a probe Text COLOR. All reads are inline JSX
            expressions so the probes stay reactive across theme switches. */}
        <View style={{ flexDirection: 'row', columnGap: 8 }}>
          <Probe
            id="probe-sel-content"
            color={floatingToolbarColors({ selected: true }, tokens).content}
          />
          <Probe
            id="probe-sel-container"
            color={floatingToolbarColors({ selected: true }, tokens).container}
          />
          <Probe id="probe-unsel-content" color={floatingToolbarColors({}, tokens).content} />
          <Probe
            id="probe-unsel-container"
            color={floatingToolbarColors({}, tokens).container}
          />
          {/* The label-text row is read separately from the icon row. */}
          <Probe id="probe-sel-label" color={floatingToolbarColors({ selected: true }, tokens).label} />
          <Probe id="probe-unsel-label" color={floatingToolbarColors({}, tokens).label} />
        </View>
        <View style={{ flexDirection: 'row', columnGap: 8 }}>
          <Probe
            id="probe-sel-disabled-content"
            color={floatingToolbarColors({ selected: true, disabled: true }, tokens).content}
          />
          <Probe
            id="probe-unsel-disabled-content"
            color={floatingToolbarColors({ disabled: true }, tokens).content}
          />
          <Probe
            id="probe-sel-disabled-container"
            color={floatingToolbarColors({ selected: true, disabled: true }, tokens).container}
          />
          <Probe
            id="probe-unsel-disabled-container"
            color={floatingToolbarColors({ disabled: true }, tokens).container}
          />
          <Probe
            id="probe-unsel-state-layer"
            color={floatingToolbarColors({}, tokens).stateLayer}
          />
        </View>

        {/* ── overflow / scroll / docked evidence ───────────── */}
        <Text style={{ fontSize: 14, lineHeight: 20, color: '#000000' }}>
          {`Overflow H hidden: ${hiddenH()} frame ${frameH()}`}
        </Text>
        <View
          style={{
            width: 200,
            height: 80,
            alignItems: 'center',
            justifyContent: 'center',
            backgroundColor: '#eeeeee',
          }}
        >
          <FloatingToolbar
            items={[
              { id: 'h1', label: 'One', icon: 'edit' },
              { id: 'h2', label: 'Two', icon: 'image' },
              { id: 'h3', label: 'Three', icon: 'share' },
              { id: 'h4', label: 'Four', icon: 'delete' },
              { id: 'h5', label: 'Five', icon: 'favorite' },
            ]}
            expanded={false}
            value="h1"
            onChange={id => scrollSelected.set(id)}
            overflow="menu"
            maxSize={200}
            onLayout={b => frameH.set(`${b.size.width}x${b.size.height}`)}
            onOverflowChange={s => hiddenH.set(s.hidden)}
            testID="ft-overflow-h"
          />
        </View>

        <Text style={{ fontSize: 14, lineHeight: 20, color: '#000000' }}>
          {`Overflow V hidden: ${hiddenV()} frame ${frameV()}`}
        </Text>
        <View
          style={{
            width: 80,
            height: 150,
            alignItems: 'center',
            justifyContent: 'center',
            backgroundColor: '#eeeeee',
          }}
        >
          <FloatingToolbar
            items={[
              { id: 'v1', label: 'One', icon: 'edit' },
              { id: 'v2', label: 'Two', icon: 'image' },
              { id: 'v3', label: 'Three', icon: 'share' },
              { id: 'v4', label: 'Four', icon: 'delete' },
              { id: 'v5', label: 'Five', icon: 'favorite' },
            ]}
            expanded={false}
            direction="vertical"
            value="v1"
            onChange={id => scrollSelected.set(id)}
            overflow="menu"
            maxSize={150}
            onLayout={b => frameV.set(`${b.size.width}x${b.size.height}`)}
            onOverflowChange={s => hiddenV.set(s.hidden)}
            testID="ft-overflow-v"
          />
        </View>

        <Text style={{ fontSize: 14, lineHeight: 20, color: '#000000' }}>
          {`Scroll H frame ${frameScrollH()} selected ${scrollSelected()}`}
        </Text>
        <View
          style={{
            width: 180,
            height: 80,
            alignItems: 'center',
            justifyContent: 'center',
            overflow: 'hidden',
            backgroundColor: '#eeeeee',
          }}
        >
          <FloatingToolbar
            items={[
              { id: 's1', label: 'One', icon: 'edit' },
              { id: 's2', label: 'Two', icon: 'image' },
              { id: 's3', label: 'Three', icon: 'share' },
              { id: 's4', label: 'Four', icon: 'delete' },
              { id: 's5', label: 'Five', icon: 'favorite' },
              { id: 's6', label: 'Six', icon: 'star' },
            ]}
            expanded={false}
            value={scrollSelected()}
            onChange={id => scrollSelected.set(id)}
            overflow="scroll"
            maxSize={180}
            onLayout={b => frameScrollH.set(`${b.size.width}x${b.size.height}`)}
            testID="ft-scroll-h"
          />
        </View>

        <Text style={{ fontSize: 14, lineHeight: 20, color: '#000000' }}>
          {`Scroll V frame ${frameScrollV()}`}
        </Text>
        <View
          style={{
            width: 80,
            height: 150,
            alignItems: 'center',
            justifyContent: 'center',
            backgroundColor: '#eeeeee',
          }}
        >
          <FloatingToolbar
            items={[
              { id: 't1', label: 'One', icon: 'edit' },
              { id: 't2', label: 'Two', icon: 'image' },
              { id: 't3', label: 'Three', icon: 'share' },
              { id: 't4', label: 'Four', icon: 'delete' },
              { id: 't5', label: 'Five', icon: 'favorite' },
              { id: 't6', label: 'Six', icon: 'star' },
            ]}
            expanded={false}
            direction="vertical"
            value={scrollSelected()}
            onChange={id => scrollSelected.set(id)}
            overflow="scroll"
            maxSize={150}
            onLayout={b => frameScrollV.set(`${b.size.width}x${b.size.height}`)}
            testID="ft-scroll-v"
          />
        </View>

        <Text style={{ fontSize: 14, lineHeight: 20, color: '#000000' }}>
          {`Docked frame ${dockedFrame()} hidden ${dockedSimpleHidden()} selected ${dockedSelection()}`}
        </Text>
        <View style={{ width: 320, backgroundColor: '#eeeeee' }}>
          <DockedToolbar
            items={[
              { id: 'd1', label: 'Edit', icon: 'edit' },
              { id: 'd2', label: 'Photos', icon: 'image' },
              { id: 'd3', label: 'Share', icon: 'share' },
              { id: 'd4', label: 'Delete', icon: 'delete' },
            ]}
            value={dockedSelection()}
            onChange={id => dockedSelection.set(id)}
            onLayout={b => dockedFrame.set(`${b.size.width}x${b.size.height}`)}
            onOverflowChange={s => dockedSimpleHidden.set(s.hidden)}
            testID="dk-simple"
          />
        </View>

        <View style={{ width: 320, backgroundColor: '#eeeeee' }}>
          <DockedToolbar
            items={[
              { id: 'f1', label: 'Edit', icon: 'edit' },
              { id: 'f2', label: 'Photos', icon: 'image' },
              { id: 'f3', label: 'Share', icon: 'share' },
            ]}
            fab={(
              <Fab
                size="medium"
                icon="add"
                accessibilityLabel="Create"
                onPress={() => dockedFabPresses.update(n => n + 1)}
                testID="dk-fab-action"
              />
            )}
            onLayout={b => dockedFabFrame.set(`${b.size.width}x${b.size.height}`)}
            testID="dk-fab"
          />
        </View>
        <Text style={{ fontSize: 14, lineHeight: 20, color: '#000000' }}>
          {`Docked FAB presses: ${dockedFabPresses()} frame ${dockedFabFrame()}`}
        </Text>

        <Text style={{ fontSize: 14, lineHeight: 20, color: '#000000' }}>
          {`Docked overflow hidden: ${dockedOverflowHidden()}`}
        </Text>
        <View style={{ width: 250, backgroundColor: '#eeeeee' }}>
          <DockedToolbar
            items={[
              { id: 'o1', label: 'One', icon: 'edit' },
              { id: 'o2', label: 'Two', icon: 'image' },
              { id: 'o3', label: 'Three', icon: 'share' },
              { id: 'o4', label: 'Four', icon: 'delete' },
              { id: 'o5', label: 'Five', icon: 'favorite' },
              { id: 'o6', label: 'Six', icon: 'star' },
            ]}
            value={dockedSelection()}
            onChange={id => dockedSelection.set(id)}
            onOverflowChange={s => dockedOverflowHidden.set(s.hidden)}
            testID="dk-overflow"
          />
        </View>

        <Text style={{ fontSize: 14, lineHeight: 20, color: '#000000' }}>
          {`Docked visible: ${dockedVisible()} offset ${dockedScroll()}`}
        </Text>
        <View style={{
          width: 320,
          height: 240,
          overflow: 'hidden',
          backgroundColor: '#eeeeee',
        }}
        >
          <Scroll
            testID="dk-exit-scroll"
            style={{ height: 160 }}
            onScroll={e => dockedScroll.set(e.offset.y)}
          >
            <View style={{ height: 600, backgroundColor: '#dddddd' }}>
              <Text style={{ fontSize: 14, lineHeight: 20, color: '#000000' }}>
                Tall docked content
              </Text>
            </View>
          </Scroll>
          <DockedToolbar
            items={[
              { id: 'x1', label: 'Edit', icon: 'edit' },
              { id: 'x2', label: 'Photos', icon: 'image' },
              { id: 'x3', label: 'Share', icon: 'share' },
            ]}
            scrollBehavior="exit-always"
            scrollOffset={dockedScroll()}
            onVisibilityChange={visible => dockedVisible.set(visible)}
            testID="dk-exit"
          />
        </View>

        <Text style={{ fontSize: 14, lineHeight: 20, color: '#000000' }}>
          {`Arrange x: ${arrangeStartX()} / ${arrangeCenterX()} / ${arrangeEndX()}`}
        </Text>
        <View style={{ width: 300, backgroundColor: '#eeeeee' }}>
          <DockedToolbar
            items={[
              { id: 'a1', label: 'One', icon: 'edit' },
              { id: 'a2', label: 'Two', icon: 'image' },
              { id: 'a3', label: 'Three', icon: 'share' },
            ]}
            arrangement="start"
            onItemLayout={(id, b) => {
              if (id === 'a1')
                arrangeStartX.set(b.origin.x)
            }}
            testID="dk-arrange-start"
          />
        </View>
        <View style={{ width: 300, backgroundColor: '#eeeeee' }}>
          <DockedToolbar
            items={[
              { id: 'b1', label: 'One', icon: 'edit' },
              { id: 'b2', label: 'Two', icon: 'image' },
              { id: 'b3', label: 'Three', icon: 'share' },
            ]}
            arrangement="center"
            onItemLayout={(id, b) => {
              if (id === 'b1')
                arrangeCenterX.set(b.origin.x)
            }}
            testID="dk-arrange-center"
          />
        </View>
        <View style={{ width: 300, backgroundColor: '#eeeeee' }}>
          <DockedToolbar
            items={[
              { id: 'c1', label: 'One', icon: 'edit' },
              { id: 'c2', label: 'Two', icon: 'image' },
              { id: 'c3', label: 'Three', icon: 'share' },
            ]}
            arrangement="end"
            onItemLayout={(id, b) => {
              if (id === 'c1')
                arrangeEndX.set(b.origin.x)
            }}
            testID="dk-arrange-end"
          />
        </View>

        <View style={{ width: 320, backgroundColor: '#eeeeee' }}>
          <DockedToolbar
            items={[
              { id: 'v1', label: 'Edit', icon: 'edit' },
              { id: 'v2', label: 'Photos', icon: 'image' },
            ]}
            value={dockedSelection()}
            onChange={id => dockedSelection.set(id)}
            variant="vibrant"
            testID="dk-vibrant"
          />
        </View>
        {/* Supervisor-review runtime geometry block. */}
        <View style={{ flexDirection: 'row', columnGap: 8 }}>
          <View
            role="button"
            testID="dk-rt-fab-toggle"
            onPress={() => {
              rtFab.set(!rtFab())
              rtFabRight.set(-1)
            }}
            style={{ padding: 8, backgroundColor: '#eeeeee' }}
          >
            <Text style={{ fontSize: 12, lineHeight: 16, color: '#000000' }}>
              {rtFab()
                ? 'Remove FAB'
                : 'Add FAB'}
            </Text>
          </View>
          <View
            role="button"
            testID="dk-rt-pos-toggle"
            onPress={() => {
              rtFabPos.set(rtFabPos() === 'start'
                ? 'end'
                : 'start')
              rtFabRight.set(-1)
            }}
            style={{ padding: 8, backgroundColor: '#eeeeee' }}
          >
            <Text style={{ fontSize: 12, lineHeight: 16, color: '#000000' }}>
              FAB side: {rtFabPos()}
            </Text>
          </View>
          <View
            role="button"
            testID="dk-rt-fab-width-toggle"
            onPress={() => {
              rtFabWidth.set(rtFabWidth() === 56
                ? 96
                : 56)
              rtFabSlot.set(-1)
            }}
            style={{ padding: 8, backgroundColor: '#eeeeee' }}
          >
            <Text style={{ fontSize: 12, lineHeight: 16, color: '#000000' }}>
              FAB width: {rtFabWidth()}
            </Text>
          </View>
          <View
            role="button"
            testID="dk-rt-width-toggle"
            onPress={() => {
              rtWidth.set(rtWidth() === 320
                ? 260
                : 320)
              rtFabRight.set(-1)
            }}
            style={{ padding: 8, backgroundColor: '#eeeeee' }}
          >
            <Text style={{ fontSize: 12, lineHeight: 16, color: '#000000' }}>
              Width: {rtWidth()}
            </Text>
          </View>
        </View>
        <Text style={{ fontSize: 14, lineHeight: 20, color: '#000000' }}>
          {`Runtime hidden: ${rtHidden()} frame ${rtFrame()} fabRight ${rtFabRight()}`}
        </Text>
        <Text style={{ fontSize: 14, lineHeight: 20, color: '#000000' }}>
          {`Runtime FAB width: ${rtFabSlot()}`}
        </Text>
        <Text style={{ fontSize: 14, lineHeight: 20, color: '#000000' }}>
          {`Runtime pressed: ${rtPressed()}`}
        </Text>
        <Text style={{ fontSize: 14, lineHeight: 20, color: '#000000' }}>
          {`Runtime items: ${Object.entries(rtFrames())
            .sort(([a], [b]) => a.localeCompare(b))
            .map(([id, right]) => `${id}=${right}`)
            .join(',')}`}
        </Text>
        <View style={{
          width: rtWidth(),
          backgroundColor: '#eeeeee',
        }}
        >
          <DockedToolbar
            items={[
              { id: 'r1', label: 'One', icon: 'edit' },
              { id: 'r2', label: 'Two', icon: 'image' },
              { id: 'r3', label: 'Three', icon: 'share' },
              { id: 'r4', label: 'Four', icon: 'delete' },
            ]}
            value="r1"
            fab={
              rtFab()
                ? (
                    rtFabWidth() === 96
                      ? (
                          <View
                            role="button"
                            accessibilityLabel="Wide create"
                            testID="dk-rt-wide-fab"
                            style={{
                              width: 96,
                              height: 56,
                              alignItems: 'center',
                              justifyContent: 'center',
                              backgroundColor: '#ffd8e4',
                            }}
                          >
                            <Text style={{ fontSize: 12, lineHeight: 16, color: '#633b48' }}>Wide</Text>
                          </View>
                        )
                      : (
                          <Fab
                            icon="add"
                            accessibilityLabel="Create"
                            testID="dk-rt-fab-action"
                          />
                        )
                  )
                : undefined
            }
            fabPosition={rtFabPos()}
            onLayout={b => rtFrame.set(`${b.size.width}x${b.size.height}`)}
            onItemLayout={(id, b) =>
              rtFrames.update(current => ({
                ...current,
                [id]: b.origin.x + b.size.width,
              }))}
            onFabLayout={(b) => {
              rtFabRight.set(b.origin.x + b.size.width)
              rtFabSlot.set(b.size.width)
            }}
            onItemPress={id => rtPressed.set(id)}
            onOverflowChange={state => rtHidden.set(state.hidden)}
            testID="dk-runtime"
          />
        </View>

        <View style={{ flexDirection: 'row', columnGap: 8 }}>
          <Probe
            id="probe-dk-vibrant-container"
            color={dockedToolbarColors({ variant: 'vibrant' }, tokens).container}
          />
          <Probe
            id="probe-dk-vibrant-content"
            color={dockedToolbarColors({ variant: 'vibrant' }, tokens).content}
          />
          <Probe
            id="probe-dk-vibrant-selected-container"
            color={dockedToolbarColors({ variant: 'vibrant', selected: true }, tokens).container}
          />
          <Probe
            id="probe-dk-vibrant-selected-content"
            color={dockedToolbarColors({ variant: 'vibrant', selected: true }, tokens).content}
          />
          <Probe
            id="probe-dk-container"
            color={dockedToolbarColors({}, tokens).container}
          />
        </View>
      </View>
    </Scroll>
  )
}

mount(() => (
  <BaselineTheme>
    <FloatingToolbarDemoApp />
  </BaselineTheme>
))
