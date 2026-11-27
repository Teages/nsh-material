/**
 * Test fixture for tests/components/button-group/button-group.test.tsx — a screen exercising the
 * rebuilt ConnectedButtonGroup across its action-reporting semantics (single +
 * multiple), the expandOnPress press-expand mode, sizes, the disabled state, the
 * icon contract (named + element) and presses. Lives in tests/fixtures/.
 *
 * Colours and typography are DECLARED in the component's `tokens.ts` and
 * resolved by the token suite; this fixture renders behavior only (no probe
 * Texts). Painted pixels are `screenshots/`'s to show, not asserted.
 *
 * The press-expand machinery (LayoutAnimation over flex weights) and the
 * geometry have no headless observation point (the test API exposes no
 * bounds/layout reads): the expandOnPress group below is exercised END-TO-END
 * (presses report while the machinery runs), the weight model is asserted
 * through the exported `segmentGrow`, and the hub geometry values are pinned
 * from the component token definitions by the tokens test.
 *
 * Colours and typography are DECLARED in the component's `tokens.ts` and
 * resolved by the token suite; this fixture renders behavior only (no probe
 * Texts). Painted pixels are `screenshots/`'s to show, not asserted.
 */

import type { ViewRef } from 'nsh'
import type { ButtonGroupOption } from '../../src/index'

import { mount, Scroll, signal, Text, View } from 'nsh'
import { ButtonGroup, ConnectedButtonGroup, Icon } from '../../src/index'
import { BaselineTheme } from './test-theme'

/**
 * A text probe for one resolved color (spanStyle reads it via
 * `id:<id> >> text:<id>`). Container colors are carried as the TEXT color
 * (the dead-mechanism rule: span backgroundColor is never populated
 * headlessly). The `?? "#000000"` guards only sit on rows whose container
 * is typed nullable — every probed container row is a non-null fill by
 * data (pinned by the data test), so the fallback never renders.
 */
function ButtonGroupDemoApp() {
  // Single group (md, the default): each press re-fires the action and
  // reports it — the echo shows the last-fired id.
  const action = signal('cut')
  // Multi-select + press-expand: ids toggle in and out while the pressed
  // segment grows by the 15% multiplier (the machinery runs on every
  // press here).
  const multi = signal<string[]>([])
  // Single-select at the sm size.
  const scale = signal('days')
  // Named + element leading icons.
  const view = signal('day')
  // Disabled gating: the first segment is selected AND disabled.
  const pick = signal('days')
  const taps = signal(0)
  // The hub's mixed common layout: labeled + icon-only + a caller element
  // replacing the icon/label slots (androidx `ButtonGroupScope.customItem`).
  const custom = signal('All')
  // Vertical stacks: the resting hug stack and the definite-height expand
  // pool share ONE readout (they never share press machinery).
  const vertical = signal('All')
  // Roving (one Tab stop + arrows), the trailing overflow, the standard
  // variant and the width-rule measurement.
  const roveSel = signal('one')
  const roveFocus = signal('')
  const overflowSel = signal('a')
  const standardSel = signal('left')
  const sizeSel = signal('xs-one')
  const connectedWidth = signal(0)
  const standardWidth = signal(0)
  let roveBeforeNode: ViewRef | undefined
  let measureConnected: ViewRef | undefined
  let measureStandard: ViewRef | undefined
  const measureGroups = async () => {
    const connected = await measureConnected?.measure()
    const standard = await measureStandard?.measure()
    connectedWidth.set(connected?.bounds.size.width ?? 0)
    standardWidth.set(standard?.bounds.size.width ?? 0)
  }

  const scaleOptions: ButtonGroupOption[] = [
    { id: 'days', label: 'Days' },
    { id: 'weeks', label: 'Weeks' },
    { id: 'months', label: 'Months' },
  ]

  return (
    <Scroll style={{ flex: 1, backgroundColor: '#ffffff' }}>
      <View style={{ flexDirection: 'column', rowGap: 12, padding: 16 }}>
        {/* Single group (md, default size) with a last-action echo. */}
        <ConnectedButtonGroup
          options={[
            { id: 'cut', label: 'Cut' },
            { id: 'copy', label: 'Copy' },
            { id: 'paste', label: 'Paste' },
          ]}
          value={[
            action(),
          ]}
          testID="bg-single"
          onChange={next => action.set(next[0] ?? '')}
        />
        <Text testID="c-action" style={{ fontSize: 14, lineHeight: 20, color: '#000000' }}>
          {`Action: ${action()}`}
        </Text>

        {/* Multi-select + expandOnPress: presses toggle ids while the
            press-expand machinery runs (pressed +15%, neighbors
            compressed proportionally — segmentGrow pins the weights). */}
        <ConnectedButtonGroup
          options={[
            { id: 'low', label: 'Low' },
            { id: 'mid', label: 'Mid' },
            { id: 'high', label: 'High' },
          ]}
          value={multi()}
          multiple
          expandOnPress
          testID="bg-multi"
          onChange={next => multi.set(next)}
        />
        <Text testID="c-multi" style={{ fontSize: 14, lineHeight: 20, color: '#000000' }}>
          {`Multi: ${multi().length}`}
        </Text>

        {/* sm size (40 high). */}
        <ConnectedButtonGroup
          options={scaleOptions}
          value={[
            scale(),
          ]}
          size="sm"
          testID="bg-sm"
          onChange={next => scale.set(next[0] ?? '')}
        />
        <Text testID="c-scale" style={{ fontSize: 14, lineHeight: 20, color: '#000000' }}>
          {`Scale: ${scale()}`}
        </Text>

        {/* Named leading icons (the component sizes + colors them) plus
            one ELEMENT icon option (the escape hatch: caller owns size
            and color). */}
        <ConnectedButtonGroup
          options={[
            { id: 'day', label: 'Day', icon: 'light-mode' },
            { id: 'night', label: 'Night', icon: 'dark-mode' },
            {
              id: 'custom',
              label: 'Custom',
              icon: <Icon name="star" size={20} color="#7c4dff" />,
            },
          ]}
          value={[
            view(),
          ]}
          testID="bg-icon"
          onChange={next => view.set(next[0] ?? '')}
        />
        <Text testID="c-view" style={{ fontSize: 14, lineHeight: 20, color: '#000000' }}>
          {`View: ${view()}`}
        </Text>

        {/* Disabled: the FIRST segment is selected and disabled — its
            presses are swallowed and it shows the disabled tokens; the
            other segments still report. */}
        <ConnectedButtonGroup
          options={[
            { id: 'days', label: 'Days', disabled: true },
            { id: 'weeks', label: 'Weeks' },
            { id: 'months', label: 'Months' },
          ]}
          value={[
            pick(),
          ]}
          testID="bg-disabled"
          onChange={(next) => {
            taps.update(t => t + 1)
            pick.set(next[0] ?? '')
          }}
        />
        <Text testID="c-disabled-taps" style={{ fontSize: 14, lineHeight: 20, color: '#000000' }}>
          {`Taps: ${taps()}`}
        </Text>
        <Text testID="c-pick" style={{ fontSize: 14, lineHeight: 20, color: '#000000' }}>
          {`Pick: ${pick()}`}
        </Text>

        {/* Custom item: the caller element (icon + count) rides the managed
            slot — the group keeps the press host, silhouette, selection fill
            and expansion around it (the caller owns its content color). */}
        <ConnectedButtonGroup
          options={[
            { id: 'All', label: 'All', icon: 'image' },
            { id: 'Starred', icon: 'star', accessibilityLabel: 'Starred' },
            {
              id: 'Shared',
              content: (
                <View style={{ flexDirection: 'row', columnGap: 4, alignItems: 'center' }}>
                  <Icon name="share" size={20} color="#000000" />
                  <Text style={{ fontSize: 14, lineHeight: 20, color: '#000000' }}>
                    3
                  </Text>
                </View>
              ),
            },
          ]}
          value={[
            custom(),
          ]}
          testID="bg-custom"
          onChange={next => custom.set(next[0] ?? '')}
        />
        <Text testID="c-custom" style={{ fontSize: 14, lineHeight: 20, color: '#000000' }}>
          {`Custom: ${custom()}`}
        </Text>

        {/* Vertical stacks (androidx `VerticalButtonGroupSample`; the hub's
            stacked-groups guidance): each segment stays its own press host.
            The expand pool takes the definite 172dp caller height (3 × 56dp
            segments + 2 × 2dp gaps). */}
        <View style={{ flexDirection: 'row', columnGap: 24, alignItems: 'flex-start' }}>
          <ConnectedButtonGroup
            options={[
              { id: 'All', label: 'All', icon: 'image' },
              { id: 'Starred', label: 'Starred', icon: 'star' },
              { id: 'Shared', label: 'Shared', icon: 'share' },
            ]}
            value={[
              vertical(),
            ]}
            orientation="vertical"
            testID="bg-vertical"
            onChange={next => vertical.set(next[0] ?? '')}
          />
          <ConnectedButtonGroup
            options={[
              { id: 'All', label: 'All', icon: 'image' },
              { id: 'Starred', label: 'Starred', icon: 'star' },
              { id: 'Shared', label: 'Shared', icon: 'share' },
            ]}
            value={[
              vertical(),
            ]}
            orientation="vertical"
            expandOnPress
            style={{ height: 172 }}
            testID="bg-vertical-expand"
            onChange={next => vertical.set(next[0] ?? '')}
          />
        </View>
        <Text testID="c-vertical" style={{ fontSize: 14, lineHeight: 20, color: '#000000' }}>
          {`Vertical: ${vertical()}`}
        </Text>

        {/* Roving: ONE Tab stop (the first enabled segment), arrows along
            the horizontal axis, disabled skipped; the focus sinks bracket
            the group so leaving it by Tab is observable. */}
        <View style={{ flexDirection: 'row', columnGap: 8, alignItems: 'center' }}>
          <View
            role="button"
            accessibilityLabel="Focus before the roving group"
            focusable
            ref={node => (roveBeforeNode = node)}
            onFocus={() => roveFocus.set('before')}
            testID="bg-rove-before"
            style={{ padding: 8, backgroundColor: '#eeeeee' }}
          >
            <Text style={{ fontSize: 14, lineHeight: 20, color: '#000000' }}>Before</Text>
          </View>
          <ButtonGroup
            options={[
              { id: 'one', label: 'One' },
              { id: 'two', label: 'Two' },
              { id: 'three', label: 'Three', disabled: true },
              { id: 'four', label: 'Four' },
            ]}
            value={[
              roveSel(),
            ]}
            stretch={false}
            testID="bg-rove"
            onChange={next => roveSel.set(next[0] ?? '')}
          />
          <View
            role="button"
            accessibilityLabel="After the roving group"
            focusable
            onFocus={() => roveFocus.set('after')}
            testID="bg-rove-after"
            style={{ padding: 8, backgroundColor: '#eeeeee' }}
          >
            <Text style={{ fontSize: 14, lineHeight: 20, color: '#000000' }}>After</Text>
          </View>
        </View>
        <View
          role="button"
          testID="bg-rove-focus-before"
          onPress={() => roveBeforeNode?.focus()}
          style={{ padding: 8, backgroundColor: '#dddddd', alignSelf: 'flex-start' }}
        >
          <Text style={{ fontSize: 14, lineHeight: 20, color: '#000000' }}>Focus the roving start</Text>
        </View>
        <Text testID="c-rove" style={{ fontSize: 14, lineHeight: 20, color: '#000000' }}>
          {`Rove: ${roveSel()} · focus ${roveFocus()}`}
        </Text>

        {/* Trailing overflow: options from index 2 move into the trailing
            menu (caller-driven; the group observes no window). */}
        <View style={{
          flexDirection: 'row',
          columnGap: 8,
          alignItems: 'center',
          width: 420,
        }}
        >
          <ButtonGroup
            options={[
              { id: 'a', label: 'A' },
              { id: 'b', label: 'B' },
              { id: 'c', label: 'C' },
              { id: 'd', label: 'D', disabled: true },
            ]}
            value={[
              overflowSel(),
            ]}
            overflow={{ from: 2 }}
            testID="bg-overflow"
            onChange={next => overflowSel.set(next[0] ?? '')}
          />
        </View>
        <Text testID="c-overflow" style={{ fontSize: 14, lineHeight: 20, color: '#000000' }}>
          {`Overflow: ${overflowSel()}`}
        </Text>

        {/* The STANDARD variant: independent buttons, hugging; selection
            flips the shape (the pure helpers pin the rule). */}
        <View style={{ flexDirection: 'row', columnGap: 8, alignItems: 'center' }}>
          <ButtonGroup
            variant="standard"
            shape="square"
            options={[
              { id: 'left', label: 'Left' },
              { id: 'center', label: 'Center' },
              { id: 'right', label: 'Right' },
            ]}
            value={[
              standardSel(),
            ]}
            testID="bg-standard"
            onChange={next => standardSel.set(next[0] ?? '')}
          />
        </View>
        <Text testID="c-standard" style={{ fontSize: 14, lineHeight: 20, color: '#000000' }}>
          {`Standard: ${standardSel()}`}
        </Text>

        {/* The five published sizes (xs/lg/xl here; sm/md above) report the
            same way. */}
        <View style={{ flexDirection: 'row', columnGap: 8, alignItems: 'center' }}>
          <ButtonGroup
            size="xs"
            options={[
              { id: 'xs-one', label: 'XS' },
            ]}
            value={[
              sizeSel(),
            ]}
            stretch={false}
            testID="bg-xs"
            onChange={next => sizeSel.set(next[0] ?? '')}
          />
          <ButtonGroup
            size="lg"
            options={[
              { id: 'lg-one', label: 'Large' },
            ]}
            value={[
              sizeSel(),
            ]}
            stretch={false}
            testID="bg-lg"
            onChange={next => sizeSel.set(next[0] ?? '')}
          />
          <ButtonGroup
            size="xl"
            options={[
              { id: 'xl-one', label: 'XL' },
            ]}
            value={[
              sizeSel(),
            ]}
            stretch={false}
            testID="bg-xl"
            onChange={next => sizeSel.set(next[0] ?? '')}
          />
        </View>
        <Text testID="c-sizes" style={{ fontSize: 14, lineHeight: 20, color: '#000000' }}>
          {`Sizes: ${sizeSel()}`}
        </Text>

        {/* The width rule: the connected group spans a fixed 420dp parent,
            the standard group hugs its buttons (measured by the trigger). */}
        <View style={{ width: 420, alignSelf: 'flex-start', rowGap: 8 }} testID="bg-measure-row">
          <ButtonGroup
            ref={node => (measureConnected = node)}
            options={[
              { id: 'mA', label: 'Alpha' },
              { id: 'mB', label: 'Beta' },
            ]}
            value={[]}
            testID="bg-measure-connected"
          />
          <ButtonGroup
            ref={node => (measureStandard = node)}
            variant="standard"
            options={[
              { id: 'mA', label: 'Alpha' },
              { id: 'mB', label: 'Beta' },
            ]}
            value={[]}
            testID="bg-measure-standard"
          />
        </View>
        <View
          role="button"
          testID="bg-measure"
          onPress={() => {
            void measureGroups()
          }}
          style={{ padding: 8, backgroundColor: '#dddddd', alignSelf: 'flex-start' }}
        >
          <Text style={{ fontSize: 14, lineHeight: 20, color: '#000000' }}>Measure</Text>
        </View>
        <Text testID="c-measure" style={{ fontSize: 14, lineHeight: 20, color: '#000000' }}>
          {`Widths: connected ${connectedWidth()} · standard ${standardWidth()}`}
        </Text>

        {/* Resolver probes (see the header): content colors AND container
            fills, each as a probe Text COLOR. All reads are inline JSX
            expressions so the probes stay reactive across theme switches. */}
        <View style={{ flexDirection: 'row', columnGap: 8 }}>
        </View>
        <View style={{ flexDirection: 'row', columnGap: 8 }}>
        </View>
      </View>
    </Scroll>
  )
}

mount(() => (
  <BaselineTheme>
    <ButtonGroupDemoApp />
  </BaselineTheme>
))
