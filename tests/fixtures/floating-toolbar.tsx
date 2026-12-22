/**
 * Test fixture for the toolbars' remaining library tests: the measured frames
 * of the overflow and scroll pills (`floating-toolbar.test.tsx`), the paired FAB
 * and the caller slots with their overflow budget, the scroll behaviours, the
 * icon-element contract, and the docked bars' measured frames, arrangement,
 * FAB reservation and FAB-slot budget. The accessible-name and keyboard screens
 * are `floating-toolbar-a11y.test.tsx`'s; `docked-toolbar.tsx` holds the docked
 * family's own.
 *
 * The prop combinations — expansion, press routing, the disabled gate, the
 * vertical direction, the overflow channels, the paired FAB's positions, the
 * scroll-exit rule and both colour configurations — are
 * `tests/components/{floating,docked}-toolbar/*-playground.test.tsx`'s, driven
 * through `playgrounds/toolbars/`. What is left here is what a playground
 * cannot hold: a measured frame (an `onLayout` read), a caller slot built as
 * JSX, and a flow the caller drives (a real `Scroll`, the offset buttons).
 *
 * Colours and typography are DECLARED in the component's `tokens.ts` and
 * resolved by the token suite; this fixture renders behaviour only. Painted
 * pixels are `tools/screenshots/`'s to show, not asserted.
 */

import type { FloatingToolbarItem } from '../../src/index'

import { mount, Scroll, signal, Text, View } from 'nsh'
import { DockedToolbar, Fab, FloatingToolbar } from '../../src/index'
import { testIcon } from '../icon-helper'
import { BaselineTheme } from './test-theme'

function FloatingToolbarDemoApp() {
  // The controlled expanded flag — the toggle flips it.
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
  const collapseOffset = signal(0)
  // Single-select reporting: the echo shows the last-pressed id.
  const selected = signal('share')
  // Momentary-action counting (onItemPress fires on EVERY enabled press).
  const presses = signal(0)
  // Named + element icons.
  const view = signal('day')
  // Overflow modes (menu capacity reported through onOverflowChange).
  const hiddenH = signal(-1)
  const hiddenV = signal(-1)
  const frameH = signal('')
  const frameV = signal('')
  const frameScrollH = signal('')
  const frameScrollV = signal('')
  // Docked family: the simple/FAB bars' measured frames.
  const dockedFrame = signal('')
  const dockedFabFrame = signal('')
  const dockedFabPresses = signal(0)
  const dockedSimpleHidden = signal(-1)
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
    {
      id: 'share',
      label: 'Share',
      icon: testIcon('share'),
    },
    {
      id: 'edit',
      label: 'Edit',
      icon: testIcon('edit'),
    },
    {
      id: 'fav',
      label: 'Save',
      icon: testIcon('favorite'),
    },
    {
      id: 'del',
      label: 'Delete',
      icon: testIcon('delete'),
    },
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
            {
              id: 'like',
              label: 'Like',
              icon: testIcon('favorite'),
            },
            {
              id: 'star',
              label: 'Star',
              icon: testIcon('star'),
            },
          ]}
          expanded={expanded()}
          value="like"
          direction="vertical"
          testID="ft-v"
        />

        {/* Icon contract: constructor icons mounted by the slot. */}
        <FloatingToolbar
          items={[
            {
              id: 'day',
              label: 'Day',
              icon: testIcon('light-mode'),
            },
            {
              id: 'night',
              label: 'Night',
              icon: testIcon('dark-mode'),
            },
            {
              id: 'custom',
              label: 'Custom',
              icon: testIcon('star'),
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
              {
                id: 'h1',
                label: 'One',
                icon: testIcon('edit'),
              },
              {
                id: 'h2',
                label: 'Two',
                icon: testIcon('image'),
              },
              {
                id: 'h3',
                label: 'Three',
                icon: testIcon('share'),
              },
              {
                id: 'h4',
                label: 'Four',
                icon: testIcon('delete'),
              },
              {
                id: 'h5',
                label: 'Five',
                icon: testIcon('favorite'),
              },
            ]}
            expanded={false}
            value="h1"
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
              {
                id: 'v1',
                label: 'One',
                icon: testIcon('edit'),
              },
              {
                id: 'v2',
                label: 'Two',
                icon: testIcon('image'),
              },
              {
                id: 'v3',
                label: 'Three',
                icon: testIcon('share'),
              },
              {
                id: 'v4',
                label: 'Four',
                icon: testIcon('delete'),
              },
              {
                id: 'v5',
                label: 'Five',
                icon: testIcon('favorite'),
              },
            ]}
            expanded={false}
            direction="vertical"
            value="v1"
            overflow="menu"
            maxSize={150}
            onLayout={({ bounds: b }) => frameV.set(`${b.size.width}x${b.size.height}`)}
            onOverflowChange={s => hiddenV.set(s.hidden)}
            testID="ft-overflow-v"
          />
        </View>

        <Text style={{ fontSize: 14, lineHeight: 20, color: '#000000' }}>
          {`Scroll H frame ${frameScrollH()}`}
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
              {
                id: 's1',
                label: 'One',
                icon: testIcon('edit'),
              },
              {
                id: 's2',
                label: 'Two',
                icon: testIcon('image'),
              },
              {
                id: 's3',
                label: 'Three',
                icon: testIcon('share'),
              },
              {
                id: 's4',
                label: 'Four',
                icon: testIcon('delete'),
              },
              {
                id: 's5',
                label: 'Five',
                icon: testIcon('favorite'),
              },
              {
                id: 's6',
                label: 'Six',
                icon: testIcon('star'),
              },
            ]}
            expanded={false}
            value="s1"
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
              {
                id: 't1',
                label: 'One',
                icon: testIcon('edit'),
              },
              {
                id: 't2',
                label: 'Two',
                icon: testIcon('image'),
              },
              {
                id: 't3',
                label: 'Three',
                icon: testIcon('share'),
              },
              {
                id: 't4',
                label: 'Four',
                icon: testIcon('delete'),
              },
              {
                id: 't5',
                label: 'Five',
                icon: testIcon('favorite'),
              },
              {
                id: 't6',
                label: 'Six',
                icon: testIcon('star'),
              },
            ]}
            expanded={false}
            direction="vertical"
            value="t1"
            overflow="scroll"
            maxSize={150}
            onLayout={({ bounds: b }) => frameScrollV.set(`${b.size.width}x${b.size.height}`)}
            testID="ft-scroll-v"
          />
        </View>

        <Text style={{ fontSize: 14, lineHeight: 20, color: '#000000' }}>
          {`Docked frame ${dockedFrame()} hidden ${dockedSimpleHidden()}`}
        </Text>
        <View style={{ width: 320, backgroundColor: '#eeeeee' }}>
          <DockedToolbar
            density="comfortable"
            items={[
              {
                id: 'd1',
                label: 'Edit',
                icon: testIcon('edit'),
              },
              {
                id: 'd2',
                label: 'Photos',
                icon: testIcon('image'),
              },
              {
                id: 'd3',
                label: 'Share',
                icon: testIcon('share'),
              },
              {
                id: 'd4',
                label: 'Delete',
                icon: testIcon('delete'),
              },
            ]}
            onLayout={({ bounds: b }) => dockedFrame.set(`${b.size.width}x${b.size.height}`)}
            onOverflowChange={s => dockedSimpleHidden.set(s.hidden)}
            testID="dk-simple"
          />
        </View>

        <View style={{ width: 320, backgroundColor: '#eeeeee' }}>
          <DockedToolbar
            density="comfortable"
            items={[
              {
                id: 'f1',
                label: 'Edit',
                icon: testIcon('edit'),
              },
              {
                id: 'f2',
                label: 'Photos',
                icon: testIcon('image'),
              },
              {
                id: 'f3',
                label: 'Share',
                icon: testIcon('share'),
              },
            ]}
            fab={(
              <Fab
                size="regular"
                icon={testIcon('add')}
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
          {`Arrange x: ${arrangeStartX()} / ${arrangeCenterX()} / ${arrangeEndX()}`}
        </Text>
        <View style={{ width: 300, backgroundColor: '#eeeeee' }}>
          <DockedToolbar
            density="comfortable"
            items={[
              {
                id: 'a1',
                label: 'One',
                icon: testIcon('edit'),
              },
              {
                id: 'a2',
                label: 'Two',
                icon: testIcon('image'),
              },
              {
                id: 'a3',
                label: 'Three',
                icon: testIcon('share'),
              },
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
              {
                id: 'b1',
                label: 'One',
                icon: testIcon('edit'),
              },
              {
                id: 'b2',
                label: 'Two',
                icon: testIcon('image'),
              },
              {
                id: 'b3',
                label: 'Three',
                icon: testIcon('share'),
              },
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
              {
                id: 'c1',
                label: 'One',
                icon: testIcon('edit'),
              },
              {
                id: 'c2',
                label: 'Two',
                icon: testIcon('image'),
              },
              {
                id: 'c3',
                label: 'Three',
                icon: testIcon('share'),
              },
            ]}
            arrangement="end"
            onItemLayout={(id, b) => {
              if (id === 'c1')
                arrangeEndX.set(b.origin.x)
            }}
            testID="dk-arrange-end"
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
              {
                id: 'r1',
                label: 'One',
                icon: testIcon('edit'),
              },
              {
                id: 'r2',
                label: 'Two',
                icon: testIcon('image'),
              },
              {
                id: 'r3',
                label: 'Three',
                icon: testIcon('share'),
              },
              {
                id: 'r4',
                label: 'Four',
                icon: testIcon('delete'),
              },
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
                            icon={testIcon('add')}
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

        {/* ── R22 ─────────────────────────────────────────────────────── */}
        {/* A paired FAB (guidelines §Floating toolbar with FAB): present in
            BOTH expansion states, at the published fab gap. */}
        <View style={{ flexDirection: 'row' }}>
          <FloatingToolbar
            items={[
              {
                id: 'p1',
                label: 'Edit',
                icon: testIcon('edit'),
              },
              {
                id: 'p2',
                label: 'Share',
                icon: testIcon('share'),
              },
            ]}
            expanded={slotExpanded()}
            fab={(
              <Fab
                icon={testIcon('add')}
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
            {
              id: 's1',
              label: 'One',
              icon: testIcon('edit'),
            },
            {
              id: 's2',
              label: 'Two',
              icon: testIcon('image'),
            },
            {
              id: 's3',
              label: 'Three',
              icon: testIcon('share'),
            },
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
              {
                id: 'o1',
                label: 'One',
                icon: testIcon('edit'),
              },
              {
                id: 'o2',
                label: 'Two',
                icon: testIcon('image'),
              },
              {
                id: 'o3',
                label: 'Three',
                icon: testIcon('share'),
              },
              {
                id: 'o4',
                label: 'Four',
                icon: testIcon('delete'),
              },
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
              {
                id: 'q1',
                label: 'One',
                icon: testIcon('edit'),
              },
              {
                id: 'q2',
                label: 'Two',
                icon: testIcon('image'),
              },
              {
                id: 'q3',
                label: 'Three',
                icon: testIcon('share'),
              },
              {
                id: 'q4',
                label: 'Four',
                icon: testIcon('delete'),
              },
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

        {/* Collapse-to-one-action: the caller names the survivor. The
            second row has no collapseAction and must stay fixed. */}
        <FloatingToolbar
          items={[
            {
              id: 'c1',
              label: 'Edit',
              icon: testIcon('edit'),
            },
            {
              id: 'c2',
              label: 'Two',
              icon: testIcon('image'),
            },
            {
              id: 'c3',
              label: 'Three',
              icon: testIcon('share'),
            },
          ]}
          expanded
          scrollBehavior="collapse"
          collapseAction="c2"
          scrollOffset={collapseOffset()}
          leading={<View testID="ft-collapse-leading"><Text>L</Text></View>}
          content={<View testID="ft-collapse-content"><Text>C</Text></View>}
          trailing={<View testID="ft-collapse-trailing"><Text>T</Text></View>}
          fab={(
            <Fab
              icon={testIcon('add')}
              accessibilityLabel="Compose"
              testID="ft-collapse-fab-action"
            />
          )}
          testID="ft-collapse"
        />
        <FloatingToolbar
          items={[
            {
              id: 'n1',
              label: 'One',
              icon: testIcon('edit'),
            },
            {
              id: 'n2',
              label: 'Two',
              icon: testIcon('image'),
            },
            {
              id: 'n3',
              label: 'Three',
              icon: testIcon('share'),
            },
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

      </View>
    </Scroll>
  )
}

mount(() => (
  <BaselineTheme>
    <FloatingToolbarDemoApp />
  </BaselineTheme>
))
