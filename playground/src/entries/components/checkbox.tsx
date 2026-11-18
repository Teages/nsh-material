/**
 * Checkbox — catalog entry.
 *
 * The real `Checkbox` renders a
 * boolean or `"mixed"` box plus error and disabled rows; "Rounded strokes"
 * draws the androidx Expressive rounded-stroke check (`roundedStrokes`: the
 * drawCheck path at 2dp, round cap/join — the mixed dash follows the stroke).
 */

import type { JSX } from 'nsh'
import type { Entry } from '../../model'

import { Checkbox, typeStyleFrom, useMaterialTheme } from '@teages/native-shell-material'
import { computed, signal, Text, View } from 'nsh'

function Caption(props: { testID?: string, children?: JSX.Element }) {
  const md = useMaterialTheme()
  return (
    <View testID={props.testID}>
      <Text style={{
        ...typeStyleFrom(md, 'bodySmall'),
        color: md.sys.color.onSurfaceVariant(),
      }}
      >{props.children}
      </Text>
    </View>
  )
}

function Row(props: { children?: JSX.Element }) {
  return <View class="flex-row items-center gap-3">{props.children}</View>
}

function word(checked: boolean): string {
  return checked ? 'checked' : 'unchecked'
}

function BasicCheckboxDemo() {
  const sync = signal(false)
  const autoplay = signal(true)
  return (
    <View class="flex-col gap-3">
      <Row>
        <Checkbox
          checked={sync()}
          onChange={next => sync.set(next)}
          accessibilityLabel="Sync"
          testID="demo-checkbox-basic"
        />
        <Checkbox
          checked={autoplay()}
          onChange={next => autoplay.set(next)}
          accessibilityLabel="Autoplay"
          testID="demo-checkbox-basic-checked"
        />
      </Row>
      <Caption testID="demo-checkbox-basic-caption">
        Sync: {word(sync())} · Autoplay: {word(autoplay())}
      </Caption>
    </View>
  )
}

function WithLabelCheckboxDemo() {
  const sync = signal(false)
  const autoplay = signal(true)
  return (
    <View class="flex-col gap-3">
      <Checkbox
        checked={sync()}
        onChange={next => sync.set(next)}
        label="Sync automatically"
        testID="demo-checkbox-label-sync"
      />
      <Checkbox
        checked={autoplay()}
        onChange={next => autoplay.set(next)}
        label="Autoplay videos"
        testID="demo-checkbox-label-autoplay"
      />
      <Caption>Labels name each box for both sighted and screen-reader users.</Caption>
    </View>
  )
}

function TriStateCheckboxDemo() {
  const mail = signal(true)
  const contacts = signal(false)
  const calendar = signal(false)
  const allState = computed<boolean | 'mixed'>(() =>
    mail() && contacts() && calendar()
      ? true
      : mail() || contacts() || calendar()
        ? 'mixed'
        : false,
  )
  const allCount = computed(
    () => (mail()
      ? 1
      : 0) + (contacts()
      ? 1
      : 0) + (calendar()
      ? 1
      : 0),
  )
  const allWord = computed(() =>
    allState() === true
      ? 'on'
      : allState() === 'mixed'
        ? 'mixed'
        : 'off',
  )
  return (
    <View class="flex-col gap-2">
      <Checkbox
        checked={allState()}
        onChange={(next) => {
          mail.set(next)
          contacts.set(next)
          calendar.set(next)
        }}
        label="Select all"
        testID="demo-checkbox-mixed"
      />
      <Checkbox
        checked={mail()}
        onChange={next => mail.set(next)}
        label="Mail"
        testID="demo-selectall-mail"
      />
      <Checkbox
        checked={contacts()}
        onChange={next => contacts.set(next)}
        label="Contacts"
        testID="demo-selectall-contacts"
      />
      <Checkbox
        checked={calendar()}
        onChange={next => calendar.set(next)}
        label="Calendar"
        testID="demo-selectall-calendar"
      />
      <Caption testID="demo-checkbox-mixed-caption">
        {allWord()} · {allCount()} of 3
      </Caption>
    </View>
  )
}

function ErrorCheckboxDemo() {
  const terms = signal(false)
  const updates = signal(true)
  return (
    <View class="flex-col gap-3">
      <Checkbox
        checked={terms()}
        onChange={next => terms.set(next)}
        error
        label="Accept terms"
        accessibilityHint="Required"
        testID="demo-checkbox-error"
      />
      <Checkbox
        checked={updates()}
        onChange={next => updates.set(next)}
        error
        label="Send updates"
        accessibilityHint="Required"
        testID="demo-checkbox-error-checked"
      />
      <Caption testID="demo-checkbox-error-caption">
        Terms: {word(terms())} · Updates: {word(updates())} — the error set recolors the outline,
        container, mark and state layers.
      </Caption>
    </View>
  )
}

function word3(state: boolean | 'mixed'): string {
  return state === true
    ? 'on'
    : state === 'mixed'
      ? 'mixed'
      : 'off'
}

function DisabledCheckboxDemo() {
  return (
    <View class="flex-col gap-3">
      <Checkbox
        disabled
        checked={false}
        label="Notifications paused"
        testID="demo-checkbox-disabled"
      />
      <Checkbox
        disabled
        checked
        label="Archive kept"
        testID="demo-checkbox-disabled-checked"
      />
      <Caption>Disabled boxes use on-surface at 38% and take no presses.</Caption>
    </View>
  )
}

function RoundedStrokesCheckboxDemo() {
  const sync = signal(false)
  const parent = signal<boolean | 'mixed'>('mixed')
  return (
    <View class="flex-col gap-2">
      <Checkbox
        roundedStrokes
        checked={sync()}
        onChange={next => sync.set(next)}
        label="Rounded-stroke check"
        testID="demo-checkbox-rounded-sync"
      />
      <Checkbox
        roundedStrokes
        checked={parent()}
        onChange={next => parent.set(next)}
        label="Rounded tri-state"
        testID="demo-checkbox-rounded-parent"
      />
      <Caption testID="demo-checkbox-rounded-caption">
        Sync: {word(sync())} · Select all: {word3(parent())} — 2dp rounded strokes.
      </Caption>
    </View>
  )
}

export const entry: Entry = {
  id: 'checkbox',
  section: 'components',
  group: 'Selection',
  title: 'Checkbox',
  description:
    'Checkboxes let people select one or more items from a list, or turn an item on or off.',
  spec: 'components/checkbox',
  examples: [
    {
      id: 'basic',
      title: 'Basic',
      source: 'catalog',
      Demo: BasicCheckboxDemo,
    },
    {
      id: 'with-label',
      title: 'With label',
      source: 'catalog',
      Demo: WithLabelCheckboxDemo,
    },
    {
      id: 'tri-state',
      title: 'Tri-state',
      source: 'catalog',
      Demo: TriStateCheckboxDemo,
    },
    {
      id: 'error',
      title: 'Error',
      source: 'catalog',
      Demo: ErrorCheckboxDemo,
    },
    {
      id: 'disabled',
      title: 'Disabled',
      source: 'catalog',
      Demo: DisabledCheckboxDemo,
    },
    {
      id: 'rounded-strokes',
      title: 'Rounded strokes',
      description: 'The check mark and box drawn with rounded strokes.',
      source: 'catalog',
      Demo: RoundedStrokesCheckboxDemo,
    },
  ],
}
