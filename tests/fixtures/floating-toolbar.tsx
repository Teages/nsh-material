/**
 * Test fixture for tests/components/floating-toolbar/floating-toolbar.test.tsx — a screen exercising the
 * rebuilt FloatingToolbar: the controlled expand/collapse cycle, item presses
 * (onChange + onItemPress), selection pills, the disabled gate, the vertical
 * direction, the icon contract and presses. Lives in tests/fixtures/.
 *
 * Colours and typography are DECLARED in the component's `tokens.ts` and
 * resolved by the token suite; this fixture renders behavior only (no probe
 * Texts). Painted pixels are `screenshots/`'s to show, not asserted.
 *
 * The expand morph (LayoutAnimation) has no headless observation point (the test
 * API exposes no bounds/layout reads): the cycle below is exercised END-TO-END
 * through the controlled prop (labels enter/leave the tree), and the spring
 * projection is pinned from floating-toolbar.json by the data test.
 */

import type { FloatingToolbarItem } from '../../src/index'

import { mount, Scroll, signal, Text, View } from 'nsh'
import {
  DockedToolbar,
  Fab,
  FloatingToolbar,

  Icon,
} from '../../src/index'
import { BaselineTheme } from './test-theme'

/**
 * A text probe for one resolved color (spanStyle reads it via
 * `id:<id> >> text:<id>`). Container colors are carried as the TEXT color (the
 * dead-mechanism rule: span backgroundColor is never populated headlessly). The
 * `?? "#000000"` guard sits on the nullable row shape; every probed container
 * row here resolves to a fill by data (pinned by the data test), so the fallback
 * never renders.
 */
function FloatingToolbarDemoApp() {
  // The component token tree the probes read (the resolvers take the tree the
  // components bind: the shared md.comp.toolbar.* namespace).
  // The controlled expanded flag — the demo toggle flips it (the same
  // path a scroll-direction signal would drive).
  const expanded = signal(false)
  // R22: the paired FAB's own presses, the caller slots' presses and the two
  // expansion states the FAB/slot rows are asserted in.
  const fabPresses = signal(0)
  const slotPresses = signal(0)
  const slotExpanded = signal(false)
  // The overrun bar: its resolved overflow with vs without the caller slots.
  // (Each bar overwrites the caption's count, so the tests read it after the
  // bar they are asserting on is the last one to report.)
  const overrunPlainHidden = signal(-1)
  const overrunSlotHidden = signal(-1)
  // The scroll-behaviour bar: the caller's offset and the reported visibility.
  const scrollBehaviorOffset = signal(0)
  const scrollBehaviorVisible = signal(true)
  const collapseOffset = signal(0)
  const collapsePressed = signal('none')
  // The variant rows: the selection echo (colour sets are declared rows).
  const variantSelected = signal('v1')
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
          {/* The label-text row is read separately from the icon row. */}
        </View>
        <View style={{ flexDirection: 'row', columnGap: 8 }}>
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
            onLayout={({ bounds: b }) => frameH.set(`${b.size.width}x${b.size.height}`)}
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
            onLayout={({ bounds: b }) => frameV.set(`${b.size.width}x${b.size.height}`)}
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
            onLayout={({ bounds: b }) => frameScrollH.set(`${b.size.width}x${b.size.height}`)}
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
            onLayout={({ bounds: b }) => frameScrollV.set(`${b.size.width}x${b.size.height}`)}
            testID="ft-scroll-v"
          />
        </View>

        <Text style={{ fontSize: 14, lineHeight: 20, color: '#000000' }}>
          {`Docked frame ${dockedFrame()} hidden ${dockedSimpleHidden()} selected ${dockedSelection()}`}
        </Text>
        <View style={{ width: 320, backgroundColor: '#eeeeee' }}>
          <DockedToolbar
            density="comfortable"
            items={[
              { id: 'd1', label: 'Edit', icon: 'edit' },
              { id: 'd2', label: 'Photos', icon: 'image' },
              { id: 'd3', label: 'Share', icon: 'share' },
              { id: 'd4', label: 'Delete', icon: 'delete' },
            ]}
            value={dockedSelection()}
            onChange={id => dockedSelection.set(id)}
            onLayout={({ bounds: b }) => dockedFrame.set(`${b.size.width}x${b.size.height}`)}
            onOverflowChange={s => dockedSimpleHidden.set(s.hidden)}
            testID="dk-simple"
          />
        </View>

        <View style={{ width: 320, backgroundColor: '#eeeeee' }}>
          <DockedToolbar
            density="comfortable"
            items={[
              { id: 'f1', label: 'Edit', icon: 'edit' },
              { id: 'f2', label: 'Photos', icon: 'image' },
              { id: 'f3', label: 'Share', icon: 'share' },
            ]}
            fab={(
              <Fab
                size="regular"
                icon="add"
                accessibilityLabel="Create"
                onPress={() => dockedFabPresses.update(n => n + 1)}
                testID="dk-fab-action"
              />
            )}
            onLayout={({ bounds: b }) => dockedFabFrame.set(`${b.size.width}x${b.size.height}`)}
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
            density="comfortable"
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
            density="comfortable"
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
            density="comfortable"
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
            density="comfortable"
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
            density="comfortable"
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
            density="comfortable"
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
            density="comfortable"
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
            onLayout={({ bounds: b }) => rtFrame.set(`${b.size.width}x${b.size.height}`)}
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
        </View>

        {/* ── R22 ─────────────────────────────────────────────────────── */}
        {/* A paired FAB (guidelines §Floating toolbar with FAB): present in
            BOTH expansion states, at the published fab gap. */}
        <View style={{ flexDirection: 'row' }}>
          <FloatingToolbar
            items={[
              { id: 'p1', label: 'Edit', icon: 'edit' },
              { id: 'p2', label: 'Share', icon: 'share' },
            ]}
            expanded={slotExpanded()}
            fab={(
              <Fab
                icon="add"
                accessibilityLabel="Create"
                onPress={() => fabPresses.update(n => n + 1)}
                testID="ft-fab-slot"
              />
            )}
            fabPosition="end"
            onChange={id => slotPresses.set(slotPresses() + (id === 'p1'
              ? 1
              : 0))}
            testID="ft-fab"
          />
        </View>
        <Text testID="ft-fab-caption">{`Fab: ${fabPresses()} · toolbar ${slotPresses()} · expanded ${slotExpanded()
          ? 'yes'
          : 'no'}`}
        </Text>
        <View style={{ flexDirection: 'row', columnGap: 8 }}>
          <View role="button" testID="ft-fab-toggle" onPress={() => slotExpanded.update(v => !v)} style={{ padding: 8 }}>
            <Text>Toggle FAB toolbar</Text>
          </View>
          <View role="button" testID="ft-fab-press-toolbar" onPress={() => slotPresses.update(n => n + 10)} style={{ padding: 8 }}>
            <Text>Toolbar press</Text>
          </View>
        </View>

        {/* Caller slots (leading / content / trailing): the slot presses and
            the reveal state are the evidence; the overflow budget reserves
            their measured room. */}
        <FloatingToolbar
          items={[
            { id: 's1', label: 'One', icon: 'edit' },
            { id: 's2', label: 'Two', icon: 'image' },
            { id: 's3', label: 'Three', icon: 'share' },
          ]}
          expanded={slotExpanded()}
          leading={(
            <View
              role="button"
              accessibilityLabel="Leading slot"
              testID="ft-slot-leading-action"
              onPress={() => slotPresses.update(n => n + 1)}
              style={{ paddingHorizontal: 10, paddingVertical: 6 }}
            >
              <Text>Lead</Text>
            </View>
          )}
          content={(
            <View
              role="button"
              accessibilityLabel="Content slot"
              testID="ft-slot-content-action"
              onPress={() => slotPresses.update(n => n + 100)}
              style={{ paddingHorizontal: 10, paddingVertical: 6 }}
            >
              <Text>Mid</Text>
            </View>
          )}
          trailing={(
            <View
              role="button"
              accessibilityLabel="Trailing slot"
              testID="ft-slot-trailing-action"
              onPress={() => slotPresses.update(n => n + 1000)}
              style={{ paddingHorizontal: 10, paddingVertical: 6 }}
            >
              <Text>Trail</Text>
            </View>
          )}
          testID="ft-slots"
        />
        <Text testID="ft-slots-caption">{`Slots: ${slotPresses()} · expanded ${slotExpanded()
          ? 'yes'
          : 'no'}`}
        </Text>

        {/* The SAME action run with and without the caller slots at one fixed
            run: the slot-less bar hides fewer actions than the slot bar —
            the measured slots are reserved in the budget. */}
        <View style={{ width: 320, backgroundColor: '#eeeeee' }}>
          <FloatingToolbar
            items={[
              { id: 'o1', label: 'One', icon: 'edit' },
              { id: 'o2', label: 'Two', icon: 'image' },
              { id: 'o3', label: 'Three', icon: 'share' },
              { id: 'o4', label: 'Four', icon: 'delete' },
            ]}
            expanded
            overflow="menu"
            maxSize={320}
            onOverflowChange={state => overrunPlainHidden.set(state.hidden)}
            testID="ft-budget-plain"
          />
        </View>
        <Text testID="ft-budget-plain-caption">{`Plain hidden: ${overrunPlainHidden()}`}</Text>
        <View style={{ width: 320, backgroundColor: '#eeeeee' }}>
          <FloatingToolbar
            items={[
              { id: 'q1', label: 'One', icon: 'edit' },
              { id: 'q2', label: 'Two', icon: 'image' },
              { id: 'q3', label: 'Three', icon: 'share' },
              { id: 'q4', label: 'Four', icon: 'delete' },
            ]}
            expanded
            overflow="menu"
            maxSize={320}
            leading={(
              <View style={{ width: 120, height: 40 }} testID="ft-budget-slot">
                <Text>Slot</Text>
              </View>
            )}
            onOverflowChange={state => overrunSlotHidden.set(state.hidden)}
            testID="ft-budget-slot"
          />
        </View>
        <Text testID="ft-budget-slot-caption">{`Slot hidden: ${overrunSlotHidden()}`}</Text>

        {/* The scroll behaviours: fixed vs exit-always driven by an offset. */}
        <FloatingToolbar
          items={[
            { id: 'z1', label: 'One', icon: 'edit' },
            { id: 'z2', label: 'Two', icon: 'image' },
          ]}
          expanded
          scrollBehavior="exit-always"
          scrollOffset={scrollBehaviorOffset()}
          onVisibilityChange={visible => scrollBehaviorVisible.set(visible)}
          testID="ft-scrollbehaviour"
        />
        <Text testID="ft-scrollbehaviour-caption">{`Scroll: offset ${scrollBehaviorOffset()} · visible ${scrollBehaviorVisible()
          ? 'yes'
          : 'no'}`}
        </Text>
        <View style={{ flexDirection: 'row', columnGap: 8 }}>
          <View role="button" testID="ft-scroll-down" onPress={() => scrollBehaviorOffset.update(n => n + 120)} style={{ padding: 8 }}>
            <Text>Scroll down</Text>
          </View>
          <View role="button" testID="ft-scroll-up" onPress={() => scrollBehaviorOffset.update(n => Math.max(0, n - 120))} style={{ padding: 8 }}>
            <Text>Scroll up</Text>
          </View>
        </View>

        {/* Collapse-to-one-action: the caller names the survivor. The
            second row has no collapseAction and must stay fixed. */}
        <FloatingToolbar
          items={[
            { id: 'c1', label: 'Edit', icon: 'edit' },
            { id: 'c2', label: 'Two', icon: 'image' },
            { id: 'c3', label: 'Three', icon: 'share' },
          ]}
          expanded
          scrollBehavior="collapse"
          collapseAction="c2"
          scrollOffset={collapseOffset()}
          onChange={id => collapsePressed.set(id)}
          leading={<View testID="ft-collapse-leading"><Text>L</Text></View>}
          content={<View testID="ft-collapse-content"><Text>C</Text></View>}
          trailing={<View testID="ft-collapse-trailing"><Text>T</Text></View>}
          fab={(
            <Fab
              icon="add"
              accessibilityLabel="Compose"
              testID="ft-collapse-fab-action"
            />
          )}
          testID="ft-collapse"
        />
        <Text testID="ft-collapse-caption">{`Collapse: offset ${collapseOffset()} pressed ${collapsePressed()}`}</Text>
        <FloatingToolbar
          items={[
            { id: 'n1', label: 'One', icon: 'edit' },
            { id: 'n2', label: 'Two', icon: 'image' },
            { id: 'n3', label: 'Three', icon: 'share' },
          ]}
          expanded
          scrollBehavior="collapse"
          scrollOffset={collapseOffset()}
          testID="ft-collapse-noop"
        />
        <View style={{ flexDirection: 'row', columnGap: 8 }}>
          <View role="button" testID="ft-collapse-down" onPress={() => collapseOffset.update(n => n + 120)} style={{ padding: 8 }}>
            <Text>Collapse down</Text>
          </View>
          <View role="button" testID="ft-collapse-up" onPress={() => collapseOffset.update(n => Math.max(0, n - 120))} style={{ padding: 8 }}>
            <Text>Collapse up</Text>
          </View>
        </View>

        {/* The two colour configurations: the selection is the behavioural
            contract (the colour rows are declared tokens). */}
        <View style={{ flexDirection: 'row', columnGap: 12 }}>
          <FloatingToolbar
            items={[
              { id: 'v1', label: 'One', icon: 'edit' },
              { id: 'v2', label: 'Two', icon: 'image' },
            ]}
            expanded
            variant="standard"
            value={variantSelected()}
            onChange={id => variantSelected.set(`std:${id}`)}
            testID="ft-variant-standard"
          />
          <FloatingToolbar
            items={[
              { id: 'v1', label: 'One', icon: 'edit' },
              { id: 'v2', label: 'Two', icon: 'image' },
            ]}
            expanded
            variant="vibrant"
            value={variantSelected()}
            onChange={id => variantSelected.set(`vib:${id}`)}
            testID="ft-variant-vibrant"
          />
        </View>
        <Text testID="ft-variant-caption">{`Variant: ${variantSelected()}`}</Text>
      </View>
    </Scroll>
  )
}

mount(() => (
  <BaselineTheme>
    <FloatingToolbarDemoApp />
  </BaselineTheme>
))
