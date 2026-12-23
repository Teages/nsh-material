/**
 * The control area: the bar and, unfolded, the panel.
 *
 * The bar is the library's `TopAppBar`: the entry's title (the open example as
 * its subtitle) and, on the right, the view menu (`more-vert`), `reload` and
 * `expand`. Reload mounts the subject again, its log cleared; expand unfolds
 * the panel, which holds the subject's knobs and, under "Stage", the stage's:
 * the scheme, the width, the surface, the outline. The view menu is left out
 * where a page embeds every view of its own (`menu=hidden`). In an example the
 * swept knob is not listed: its values are the row's captions, the other knobs
 * stay live.
 *
 * Sizing: natively the panel is capped at the window's 55% and scrolls;
 * embedded, the whole area is measured and reported through `onHeight`.
 *
 * Bare (`bare=1`) is a preview: no bar and no panel, the subject alone, the
 * area still measured so an embedding page can size its frame.
 *
 * Test ids: the bar `bar`, `reload`, `expand`, `view-menu` and its items
 * `view-<id>` (`view-props` for the knob view), the area `controls`, the panel
 * `panel`; a knob's control is `knob-<name>` and each option of a choice
 * `knob-<name>-<option>`; the stage's knobs repeat that under `env-`
 * (`env-stageWidth-fill`), its scheme chips being `env-scheme-light` and
 * `env-scheme-dark`; the flows are `knobs` and `stage-knobs`.
 */

import type { JSX, ViewRef } from 'nsh'
import type { CatalogExample } from '../registry/model'
import type { Knob, NumberKnob } from './spec'
import type { KnobStore } from './store'

import { colorScheme, Scroll, setColorScheme, signal, Text, View, windowSize } from 'nsh'
import {
  Chip,
  IconButton,
  Menu,
  MenuItem,
  Slider,
  Switch,
  TextField,
  TopAppBar,
  typeStyleFrom,
  useMaterialTheme,
} from 'nsh-material'
import { demoIcon } from './icons'
import { PROPS_VIEW } from './launch'
import { knobLabel } from './spec'

function Caption(props: { children?: JSX.Element, class?: string, testID?: string, lines?: number }) {
  const md = useMaterialTheme()
  return (
    <Text
      class={props.class}
      style={{
        ...typeStyleFrom(md, 'labelMedium'),
        color: md.sys.color.onSurfaceVariant(),
        numberOfLines: props.lines,
      }}
      testID={props.testID}
    >
      {props.children}
    </Text>
  )
}

/** A knob in a flow: its caption over its control. */
function Labeled(props: { label: string, testID?: string, children?: JSX.Element }) {
  return (
    <View class="flex-col gap-1" style={{ maxWidth: '100%' }} testID={props.testID}>
      <Caption>{props.label}</Caption>
      {props.children}
    </View>
  )
}

function ChoiceChips(props: {
  options: readonly string[]
  value: () => string
  onChange: (next: string) => void
  testID: string
  labels?: Readonly<Record<string, string>>
}) {
  return (
    <View class="flex-row flex-wrap gap-2">
      {props.options.map(option => (
        <Chip
          variant="filter"
          label={props.labels?.[option] ?? option}
          selected={props.value() === option}
          onPress={() => props.onChange(option)}
          testID={`${props.testID}-${option}`}
        />
      ))}
    </View>
  )
}

function NumberControl(props: { label: string, knob: NumberKnob, value: () => number, onChange: (next: number) => void, testID: string }) {
  const md = useMaterialTheme()
  return (
    <View class="flex-row items-center gap-3">
      <View class="w-48" style={{ maxWidth: '100%' }}>
        <Slider
          value={props.value()}
          min={props.knob.min}
          max={props.knob.max}
          step={props.knob.step}
          onChange={props.onChange}
          accessibilityLabel={props.label}
          testID={props.testID}
        />
      </View>
      <Text
        style={{
          ...typeStyleFrom(md, 'labelMedium'),
          color: md.sys.color.onSurface(),
        }}
        testID={`${props.testID}-value`}
      >
        {Number(props.value().toFixed(4))}
      </Text>
    </View>
  )
}

/** The control one knob declares. `prefix` tells a subject's knob (`knob`) from the stage's (`env`). */
export function KnobControl(props: { name: string, knob: Knob, store: KnobStore, prefix: string }) {
  const label = knobLabel(props.name, props.knob)
  const testID = `${props.prefix}-${props.name}`
  const knob = props.knob
  const store = props.store
  switch (knob.kind) {
    case 'choice':
      return (
        <Labeled label={label} testID={testID}>
          <ChoiceChips
            options={knob.options}
            value={() => store.get(props.name) as string}
            onChange={next => store.set(props.name, next)}
            testID={testID}
            labels={knob.labels}
          />
        </Labeled>
      )
    case 'toggle':
      return (
        <Labeled label={label}>
          <Switch
            checked={store.get(props.name) as boolean}
            onChange={next => store.set(props.name, next)}
            accessibilityLabel={label}
            testID={testID}
          />
        </Labeled>
      )
    case 'optionalToggle':
      return (
        <Labeled label={label} testID={testID}>
          <ChoiceChips
            options={['default', 'false', 'true']}
            value={() => String(store.get(props.name) ?? 'default')}
            onChange={(next) => {
              store.set(props.name, next === 'default'
                ? undefined
                : next === 'true')
            }}
            testID={testID}
          />
        </Labeled>
      )
    case 'text':
      // The field's own floating label names it; a caption would say it twice.
      return (
        <View class="w-64" style={{ maxWidth: '100%' }}>
          <TextField
            variant="outlined"
            label={label}
            value={store.get(props.name) as string}
            onChange={e => store.set(props.name, e.value)}
            testID={testID}
          />
        </View>
      )
    case 'number':
      return (
        <Labeled label={label}>
          <NumberControl
            label={label}
            knob={knob}
            value={() => store.get(props.name) as number}
            onChange={next => store.set(props.name, next)}
            testID={testID}
          />
        </Labeled>
      )
  }
}

/** Knobs side by side, wrapping: as many per line as the width holds. */
function KnobFlow(props: { testID: string, children?: JSX.Element }) {
  return (
    <View class="flex-row flex-wrap gap-x-6 gap-y-3" testID={props.testID}>
      {props.children}
    </View>
  )
}

/** The scheme is the platform's: the chips show `colorScheme()` and set it. */
function SchemeControl() {
  return (
    <Labeled label="Scheme" testID="env-scheme">
      <ChoiceChips
        options={['light', 'dark']}
        value={() => colorScheme()}
        onChange={next => setColorScheme(next as 'light' | 'dark')}
        testID="env-scheme"
      />
    </Labeled>
  )
}

/** The bar's view menu: the knob view and each example, the open one marked. */
function ViewMenu(props: {
  examples: readonly CatalogExample[]
  view: () => string
  onView: (view: string) => void
}) {
  const open = signal(false)
  /** The trigger's wrapper: the menu's overlay anchor. */
  let host: ViewRef | undefined
  const pick = (view: string) => () => {
    props.onView(view)
    open.set(false)
  }
  return (
    <View style={{ position: 'relative' }} ref={node => (host = node)}>
      <IconButton
        variant="standard"
        icon={demoIcon('more-vert')}
        accessibilityLabel="Views"
        onPress={() => open.set(true)}
        testID="view-menu"
      />
      <Menu anchor={host} open={open()} onDismiss={() => open.set(false)} testID="view-list">
        <MenuItem
          label="Props"
          selected={props.view() === PROPS_VIEW}
          onPress={pick(PROPS_VIEW)}
          testID={`view-${PROPS_VIEW}`}
        />
        {props.examples.map(example => (
          <MenuItem
            label={example.title}
            selected={props.view() === example.id}
            onPress={pick(example.id)}
            testID={`view-${example.id}`}
          />
        ))}
      </Menu>
    </View>
  )
}

export function ControlArea(props: {
  title: string
  /** The open example's title, under the entry's. */
  subtitle: string | undefined
  examples: readonly CatalogExample[]
  /** Whether the bar offers its view menu. */
  menu: boolean
  /** Whether the area is its measured extent alone: no bar, no panel (`bare=1`). */
  bare: boolean
  view: () => string
  onView: (view: string) => void
  knobs: KnobStore
  stageKnobs: KnobStore
  onReload: () => void
  /** Embedded: the area's height is reported; natively the panel is capped instead. */
  auto: boolean
  onHeight: (height: number) => void
}): JSX.Element {
  const md = useMaterialTheme()
  const unfolded = signal(false)
  // The knob the open example sweeps is not listed: the row shows its values.
  const swept = () => props.examples.find(example => example.id === props.view())?.knob
  // Bare (`bare=1`): the stage alone. The wrapper stays, measured as nothing, so
  // the page still sizes the frame to the stage.
  if (props.bare) {
    return (
      <View
        class="shrink-0 flex-col"
        testID="controls"
        onLayout={event => props.onHeight(Math.ceil(event.bounds.size.height))}
      />
    )
  }
  return (
    <View class="shrink-0 flex-col" testID="controls" onLayout={event => props.onHeight(Math.ceil(event.bounds.size.height))}>
      <TopAppBar
        title={props.title}
        subtitle={props.subtitle}
        size="small"
        testID="bar"
        actions={[
          <If when={props.menu}>
            {() => (
              <ViewMenu examples={props.examples} view={() => props.view()} onView={props.onView} />
            )}
          </If>,
          <IconButton
            variant="standard"
            icon={demoIcon('refresh')}
            accessibilityLabel="Reload"
            onPress={props.onReload}
            testID="reload"
          />,
          <IconButton
            variant="standard"
            icon={unfolded()
              ? demoIcon('expand-less')
              : demoIcon('expand-more')}
            accessibilityLabel={unfolded()
              ? 'Hide controls'
              : 'Show controls'}
            onPress={() => unfolded.update(open => !open)}
            testID="expand"
          />,
        ]}
      />
      <If when={unfolded()}>
        {() => (
          <Scroll
            testID="panel"
            class="shrink-0"
            contentClass="flex-col gap-4 p-4"
            style={{
              // Of the window, in points: the area's own height is what it holds.
              maxHeight: props.auto
                ? undefined
                : windowSize().height * 0.55,
              borderTopWidth: 1,
              borderTopColor: md.sys.color.outlineVariant(),
            }}
          >
            <KnobFlow testID="knobs">
              {Object.entries(props.knobs.knobs).filter(([name]) => name !== swept()).map(([name, knob]) => (
                <KnobControl name={name} knob={knob} store={props.knobs} prefix="knob" />
              ))}
            </KnobFlow>
            <Caption>Stage</Caption>
            <KnobFlow testID="stage-knobs">
              <SchemeControl />
              {Object.entries(props.stageKnobs.knobs).map(([name, knob]) => (
                <KnobControl name={name} knob={knob} store={props.stageKnobs} prefix="env" />
              ))}
            </KnobFlow>
          </Scroll>
        )}
      </If>
    </View>
  )
}
