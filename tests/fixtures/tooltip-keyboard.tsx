/**
 * Keyboard-focus reveal fixture for the two tooltip suites
 * (tests/components/tooltip/tooltip.test.tsx and
 * tests/components/rich-tooltip/rich-tooltip.test.tsx).
 *
 * WHY A SECOND FIXTURE: the shared fixture (`./tooltip.tsx`) hosts dozens of
 * buttons inside its Scroll, so its first Tab stop is far from any tooltip
 * wrapper. Here the tooltip wrappers and the Inputs after them are the ONLY
 * focus stops, in tree order — one Tab per row — which is what makes the
 * "focus reveals / blur hides" assertions readable instead of a tab count.
 *
 * THE CHANNEL UNDER TEST: a tooltip wrapper takes presses, so it is a Tab stop
 * on macOS and the web, and the framework delivers `onFocus`/`onBlur` to it
 * (elements.md §Keyboard focus; the focus-reveal wiring in
 * src/components/tooltip/index.tsx). The pinned wrapper is the anchor, exactly
 * as the pointer reveal pins it.
 *
 * THE FOUR ROWS are the timing cases the reveal has to inherit:
 *   - `kb-plain`      plain tooltip, transient: the 1500 ms timer still runs;
 *   - `kb-rich`       rich tooltip, no action: transient too;
 *   - `kb-rich-pin`   rich tooltip with an action and no autoHideMs:
 *                     PERSISTENT — no timer, so its dismissal is the blur;
 *   - `kb-plain-pin`  plain tooltip, `persistent`: no timer either, and — unlike
 *                     the rich one — the blur leaves it up too (androidx
 *                     `isPersistent`: only an explicit dismissal closes it).
 * Each is followed by an Input so the next Tab has somewhere to go: tabbing
 * off the wrapper IS the blur the reveal must react to. (`app.type` also
 * focuses an input, but the headless driver keeps input focus and pressable
 * key focus in separate domains — only a Tab traversal blurs a pressable, so
 * the tests blur with Tab.)
 */

import type { JSX } from 'nsh'
import { mount, signal, Text, View } from 'nsh'
import { Input } from 'nsh/base'
import { RichTooltip, Tooltip } from '../../src/index'
import { BaselineTheme } from './test-theme'

const typed = signal('')
const pinActions = signal(0)

/**
 * A 96×48 anchor tile: big enough to be an obvious Tab target and plain
 * (no press of its own) so the WRAPPER is the focus stop.
 */
function Anchor(props: { label: string, children?: JSX.Element }) {
  return (
    <View
      class="h-12 w-24 items-center justify-center"
      style={{ borderRadius: 8, backgroundColor: '#e8e0e8' }}
    >
      <Text style={{ fontSize: 12, lineHeight: 16, color: '#000000' }}>{props.label}</Text>
    </View>
  )
}

/**
 * One focus-role Input: a stop of its own, right after its wrapper, so the
 * Tab after the wrapper's reveal both blurs it and moves somewhere real.
 */
function FocusSink(props: { id: string, placeholder: string }) {
  return (
    <Input
      testID={props.id}
      value={typed()}
      onChange={({ value }) => typed.set(value)}
      placeholder={props.placeholder}
      style={{ height: 40, fontSize: 12, lineHeight: 16 }}
    />
  )
}

function TooltipKeyboardScreen() {
  return (
    <View style={{ padding: 24, rowGap: 12, backgroundColor: '#fffbfe' }}>
      <Tooltip label="Copy settings" testID="kb-plain">
        <Anchor label="plain" />
      </Tooltip>
      <FocusSink id="kb-input-1" placeholder="after plain" />

      <RichTooltip text="Keyboard rich" testID="kb-rich">
        <Anchor label="rich" />
      </RichTooltip>
      <FocusSink id="kb-input-2" placeholder="after rich" />

      <RichTooltip
        text="Keyboard persistent rich"
        action={{
          label: 'Undo',
          onPress: () => pinActions.update(n => n + 1),
        }}
        testID="kb-rich-pin"
      >
        <Anchor label="persistent" />
      </RichTooltip>
      <FocusSink id="kb-input-3" placeholder="after persistent" />
      <Text testID="kb-pin-actions">{`actions:${pinActions()}`}</Text>

      <Tooltip label="Stays until dismissed" persistent testID="kb-plain-pin">
        <Anchor label="pinned" />
      </Tooltip>
      <FocusSink id="kb-input-4" placeholder="after pinned plain" />
    </View>
  )
}

mount(() => (
  <BaselineTheme>
    <TooltipKeyboardScreen />
  </BaselineTheme>
))
