/**
 * Test fixture for tests/components/button-group/button-group.test.tsx — a screen exercising the
 * rebuilt ConnectedButtonGroup across its action-reporting semantics (single +
 * multiple), the expandOnPress press-expand mode, sizes, the disabled state, the
 * icon contract (named + element) and presses. Lives in playground/.
 *
 * COLOR PROBES — EVIDENCE BOUNDARY + DEAD MECHANISM: the
 * probe Texts bind `buttonGroupColors` — the component's own resolver, over the
 * component TOKEN TREE this page binds (`useCompTokens<ButtonGroupTokenContract>(BUTTON_GROUP_TOKEN_NAME, BUTTON_GROUP_TOKENS)`,
 * the same md.comp.buttonGroup.* tree the component reads) — so they verify
 * the RESOLVER's values and reactivity only, NOT the real segment containers'
 * rendered visuals. The headless engine NEVER populates span
 * backgroundColor (dead mechanism), so EVERY probed color — content AND
 * container — is encoded as a probe Text COLOR: probe-sel- container carries the
 * selected container fill as its text color, probe- sel-disabled-container the
 * selected disabled fill, and so on. The segment LABELS are real Text spans of
 * the real component: spanStyle assertions against `id:<segment> >>
 * text:<label>` DO read the rendered component; container pixels and the layout
 * frames (between-space, corner radii, the 15% expansion) remain pending the CDP
 * runtime verification wave.
 *
 * The press-expand machinery (LayoutAnimation over flex weights) and the
 * geometry have no headless observation point (the test API exposes no
 * bounds/layout reads): the expandOnPress group below is exercised END-TO-END
 * (presses report while the machinery runs), the weight model is asserted
 * through the exported `segmentGrow`, and the hub geometry values are pinned
 * from the component token definitions by the tokens test.
 *
 * MECHANICS: spanStyle reads TEXT spans, and a bare top-level `<Text testID>`
 * registers no span range (only NESTED texts do), so each probe is a View
 * carrying the testID around a Text whose literal content is the probe id —
 * queried as `id:<id> >> text:<id>` (the button tests' proven mechanism).
 */

import type { ButtonGroupOption, ButtonGroupTokenContract } from '@teages/native-shell-material'

import { BUTTON_GROUP_TOKEN_NAME, BUTTON_GROUP_TOKENS, buttonGroupColors, ConnectedButtonGroup, Icon, useCompTokens } from '@teages/native-shell-material'
import { mount, Scroll, signal, Text, View } from 'nsh'
import { BaselineTheme } from '../../src/baseline-theme'

/**
 * A text probe for one resolved color (spanStyle reads it via
 * `id:<id> >> text:<id>`). Container colors are carried as the TEXT color
 * (the dead-mechanism rule: span backgroundColor is never populated
 * headlessly). The `?? "#000000"` guards only sit on rows whose container
 * is typed nullable — every probed container row is a non-null fill by
 * data (pinned by the data test), so the fallback never renders.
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

function ButtonGroupDemoApp() {
  // The component token tree the probes resolve through (the component binds
  // the same tree in its own body — md.comp.buttonGroup.*).
  const tokens = useCompTokens<ButtonGroupTokenContract>(BUTTON_GROUP_TOKEN_NAME, BUTTON_GROUP_TOKENS)
  const c = (state: { selected?: boolean, disabled?: boolean }) =>
    buttonGroupColors(state, tokens)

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

        {/* Resolver probes (see the header): content colors AND container
            fills, each as a probe Text COLOR. All reads are inline JSX
            expressions so the probes stay reactive across theme switches. */}
        <View style={{ flexDirection: 'row', columnGap: 8 }}>
          <Probe id="probe-sel-content" color={c({ selected: true }).labelText} />
          <Probe
            id="probe-sel-container"
            color={c({ selected: true }).container ?? '#000000'}
          />
          <Probe id="probe-unsel-content" color={c({}).labelText} />
        </View>
        <View style={{ flexDirection: 'row', columnGap: 8 }}>
          <Probe
            id="probe-sel-disabled-content"
            color={c({ selected: true, disabled: true }).labelText}
          />
          <Probe
            id="probe-sel-disabled-container"
            color={c({ selected: true, disabled: true }).container ?? '#000000'}
          />
          <Probe
            id="probe-unsel-disabled-content"
            color={c({ disabled: true }).labelText}
          />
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
