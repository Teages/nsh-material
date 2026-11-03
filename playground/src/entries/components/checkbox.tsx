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
  const md = useMaterialTheme()
  const sync = signal(false)
  const autoplay = signal(true)
  return (
    <View class="flex-col gap-3">
      <Row>
        <Checkbox
          checked={sync()}
          onChange={next => sync.set(next)}
          accessibilityLabel="Sync automatically"
          testID="demo-checkbox-label-sync"
        />
        <Text style={{
          ...typeStyleFrom(md, 'bodyLarge'),
          color: md.sys.color.onSurface(),
        }}
        >Sync automatically
        </Text>
      </Row>
      <Row>
        <Checkbox
          checked={autoplay()}
          onChange={next => autoplay.set(next)}
          accessibilityLabel="Autoplay videos"
          testID="demo-checkbox-label-autoplay"
        />
        <Text style={{
          ...typeStyleFrom(md, 'bodyLarge'),
          color: md.sys.color.onSurface(),
        }}
        >Autoplay videos
        </Text>
      </Row>
      <Caption>Labels name each box for both sighted and screen-reader users.</Caption>
    </View>
  )
}

function TriStateCheckboxDemo() {
  const md = useMaterialTheme()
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
      <Row>
        <Checkbox
          checked={allState()}
          onChange={(next) => {
            mail.set(next)
            contacts.set(next)
            calendar.set(next)
          }}
          accessibilityLabel="Select all"
          testID="demo-checkbox-mixed"
        />
        <Text style={{
          ...typeStyleFrom(md, 'bodyLarge'),
          color: md.sys.color.onSurface(),
        }}
        >Select all
        </Text>
      </Row>
      <Row>
        <Checkbox
          checked={mail()}
          onChange={next => mail.set(next)}
          accessibilityLabel="Mail"
          testID="demo-selectall-mail"
        />
        <Text style={{
          ...typeStyleFrom(md, 'bodyLarge'),
          color: md.sys.color.onSurface(),
        }}
        >Mail
        </Text>
      </Row>
      <Row>
        <Checkbox
          checked={contacts()}
          onChange={next => contacts.set(next)}
          accessibilityLabel="Contacts"
          testID="demo-selectall-contacts"
        />
        <Text style={{
          ...typeStyleFrom(md, 'bodyLarge'),
          color: md.sys.color.onSurface(),
        }}
        >Contacts
        </Text>
      </Row>
      <Row>
        <Checkbox
          checked={calendar()}
          onChange={next => calendar.set(next)}
          accessibilityLabel="Calendar"
          testID="demo-selectall-calendar"
        />
        <Text style={{
          ...typeStyleFrom(md, 'bodyLarge'),
          color: md.sys.color.onSurface(),
        }}
        >Calendar
        </Text>
      </Row>
      <Caption testID="demo-checkbox-mixed-caption">
        {allWord()} · {allCount()} of 3
      </Caption>
    </View>
  )
}

function ErrorCheckboxDemo() {
  const md = useMaterialTheme()
  const terms = signal(false)
  const updates = signal(true)
  return (
    <View class="flex-col gap-3">
      <Row>
        <Checkbox
          checked={terms()}
          onChange={next => terms.set(next)}
          error
          accessibilityLabel="Accept terms"
          testID="demo-checkbox-error"
        />
        <Text style={{
          ...typeStyleFrom(md, 'bodyLarge'),
          color: md.sys.color.onSurface(),
        }}
        >Accept terms
        </Text>
      </Row>
      <Row>
        <Checkbox
          checked={updates()}
          onChange={next => updates.set(next)}
          error
          accessibilityLabel="Send updates"
          testID="demo-checkbox-error-checked"
        />
        <Text style={{
          ...typeStyleFrom(md, 'bodyLarge'),
          color: md.sys.color.onSurface(),
        }}
        >Send updates
        </Text>
      </Row>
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

function RoundedStrokesCheckboxDemo() {
  const md = useMaterialTheme()
  const sync = signal(false)
  const parent = signal<boolean | 'mixed'>('mixed')
  return (
    <View class="flex-col gap-2">
      <Row>
        <Checkbox
          roundedStrokes
          checked={sync()}
          onChange={next => sync.set(next)}
          accessibilityLabel="Rounded sync"
          testID="demo-checkbox-rounded-sync"
        />
        <Text style={{
          ...typeStyleFrom(md, 'bodyLarge'),
          color: md.sys.color.onSurface(),
        }}
        >Rounded-stroke check
        </Text>
      </Row>
      <Row>
        <Checkbox
          roundedStrokes
          checked={parent()}
          onChange={next => parent.set(next)}
          accessibilityLabel="Rounded select all"
          testID="demo-checkbox-rounded-parent"
        />
        <Text style={{
          ...typeStyleFrom(md, 'bodyLarge'),
          color: md.sys.color.onSurface(),
        }}
        >Rounded tri-state
        </Text>
      </Row>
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
      id: 'rounded-strokes',
      title: 'Rounded strokes',
      description: 'The check mark and box drawn with rounded strokes.',
      source: 'catalog',
      Demo: RoundedStrokesCheckboxDemo,
    },
  ],
}
