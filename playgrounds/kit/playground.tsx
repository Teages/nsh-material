/**
 * `definePlayground` — what one playground declares: its registry entry and a
 * knob-driven subject — and the app that renders it: the bar (and its panel)
 * over the stage. The entry's examples each sweep one of the subject's knobs;
 * the declaration is refused when the two disagree.
 *
 * The state opens from the launch parameters (`host.params`: `view`, `scheme`,
 * `stageHeight`, `menu`, a knob's name, a stage knob's name) and is posted to
 * the embedding page as `playground.state`; each of the subject's events as
 * `playground.event`. Embedded with `stageHeight=auto`, the height the control
 * area and the stage measure is posted as `playground.height`.
 */

import type { JSX, Signal } from 'nsh'
import type { CatalogExample, Entry, StageSize } from '../registry/model'
import type { EventLog, PlaygroundEvents } from './events'
import type { Knob, Knobs, KnobValues } from './spec'
import type { KnobStore } from './store'

import { colorScheme, effect, host, mount, setColorScheme, signal, View } from 'nsh'
import { useMaterialTheme } from 'nsh-material'
import { ControlArea } from './controls'
import { RESERVED_PARAMS, STAGE_KNOBS } from './environment'
import { createEventLog } from './events'
import { exampleValues, knobAccepts } from './example'
import { PROPS_VIEW, readLaunch, stateQuery } from './launch'
import { heldStore, Stage } from './stage'
import { createKnobStore, subjectProps } from './store'
import { ThemeRoot } from './theme'

/** What the subject is given: its test id and the log. */
export interface SubjectContext extends PlaygroundEvents {
  /** The subject's own test id: `subject` in the knob view, `subject-<value>` in an example. */
  testID: string
}

/** The knob view: the component under observation and the knobs that drive it. */
export interface Subject<K extends Knobs = Knobs> {
  knobs: K
  /**
   * The subject. Read the props in JSX (`variant={props.variant}`): each one
   * follows its control. Give the component `ctx.testID`, report what it
   * calls back through `ctx.emit`, and create signals here for state that
   * should live as long as the view.
   */
  render: (props: KnobValues<K>, ctx: SubjectContext) => JSX.Element
}

export interface PlaygroundSpec<K extends Knobs = Knobs> {
  /** The registry entry the playground shows: its examples sweep these knobs. */
  entry: Entry
  subject: Subject<K>
  /**
   * The subject is sized in percent, so it takes the room the stage gives it:
   * its width in the knob view, and in an example an equal share of a line
   * (wrapping below 160pt each, or below `cell` when it names one); under a
   * declared stage height, its height.
   */
  fill?: boolean
  /**
   * The example cell's flex basis in points, for a subject that clips in a
   * 160pt cell: cells wrap at this width, and a cell alone on its line shrinks
   * to the line instead of overflowing a narrow embed. Needs `fill`.
   */
  cell?: number
  /**
   * The stage's size for a knob combination, when it varies by state: a
   * declared height centres the content, while `minHeight` and `padBottom`
   * floor or pad a hugging stage. Absent, the entry's own `stage` applies.
   */
  stage?: (props: KnobValues<K>) => StageSize | undefined
}

/** A subject with its knob types erased: what the app renders, whichever playground declared it. */
export interface AnySubject {
  readonly knobs: Knobs
  render: (props: never, ctx: SubjectContext) => JSX.Element
}

/** A declared playground: its spec with the knob types erased. */
export interface Playground {
  readonly spec: {
    readonly entry: Entry
    readonly subject: AnySubject
    readonly fill: boolean
    readonly cell: number | undefined
    readonly stage?: (props: never) => StageSize | undefined
  }
}

/**
 * Declares a playground. The entry must list the subject's knobs in order, and
 * each of its examples must sweep one of them with values the knob can hold.
 */
export function definePlayground<const K extends Knobs>(
  entry: Entry,
  subject: Subject<K>,
  options: { fill?: boolean, cell?: number, stage?: (props: KnobValues<K>) => StageSize | undefined } = {},
): Playground {
  const fill = options.fill === true
  const cell = options.cell
  const stage = options.stage
  const knobs = Object.keys(subject.knobs)
  const fail = (problem: string): never => {
    throw new Error(`playground ${entry.id}: ${problem}`)
  }
  if (cell !== undefined && !fill)
    fail('names a cell without fill: a cell sizes the example cells of a filling subject')
  if (entry.docsOnly)
    fail('is docs-only and has no playground')

  if ((entry.knobs ?? []).join() !== knobs.join())
    fail(`its knobs (${knobs.join(', ') || 'none'}) and the registry's differ (${(entry.knobs ?? []).join(', ') || 'none'})`)
  const reserved = RESERVED_PARAMS.filter(name => knobs.includes(name))
  if (reserved.length > 0)
    fail(`knob names the kit reads itself: ${reserved.join(', ')}`)

  const ids = new Set<string>()
  for (const example of entry.examples) {
    const where = `example ${example.id}`
    if (ids.has(example.id) || example.id === PROPS_VIEW)
      fail(`${where} repeats an id`)
    ids.add(example.id)
    const knob = subject.knobs[example.knob as keyof K] as Knobs[string]
    if (knob === undefined)
      fail(`${where} sweeps ${example.knob}, which is not one of the knobs (${knobs.join(', ')})`)
    if (example.values !== undefined) {
      if (example.values.length === 0)
        fail(`${where} names no values`)
      for (const value of example.values) {
        if (!knobAccepts(knob, value))
          fail(`${where} shows ${String(value)}, which ${example.knob} cannot hold`)
      }
    }
    else if (knob.kind === 'text') {
      fail(`${where} sweeps the text knob ${example.knob} and so names its values`)
    }
    for (const name of Object.keys(example.set ?? {})) {
      if (!(name in subject.knobs))
        fail(`${where} holds ${name}, which is not one of the knobs`)
      if (name === example.knob)
        fail(`${where} holds ${name}, the knob it sweeps`)
    }
  }
  return {
    spec: { entry, subject, fill, cell, stage },
  }
}

/** The parameters that reproduce the state shown. */
function queryOf(view: string, knobs: KnobStore, stage: KnobStore): string {
  return stateQuery(view, colorScheme(), knobs.changed(), stage.changed())
}

/** The stage size a view declares: the combination's own, or the example's widest value. */
function resolveStage(
  spec: Playground['spec'],
  example: CatalogExample | undefined,
  knobs: KnobStore,
): StageSize | undefined {
  const stage = spec.stage
  if (!stage)
    return spec.entry.stage
  if (!example)
    return stage(subjectProps(knobs) as never) ?? spec.entry.stage
  let maxHeight: number | undefined
  let maxMinHeight: number | undefined
  let maxPadBottom: number | undefined
  const knob = knobs.knobs[example.knob] as Knob
  for (const value of exampleValues(example, knob)) {
    const size = stage(subjectProps(heldStore(knobs, example, value)) as never)
    if (size?.height !== undefined)
      maxHeight = Math.max(maxHeight ?? size.height, size.height)
    if (size?.minHeight !== undefined)
      maxMinHeight = Math.max(maxMinHeight ?? size.minHeight, size.minHeight)
    if (size?.padBottom !== undefined)
      maxPadBottom = Math.max(maxPadBottom ?? size.padBottom, size.padBottom)
  }
  if (maxHeight !== undefined) {
    return {
      height: Math.max(maxHeight, maxMinHeight ?? 0),
    }
  }
  if (maxMinHeight !== undefined || maxPadBottom !== undefined) {
    return {
      minHeight: maxMinHeight,
      padBottom: maxPadBottom,
    }
  }
  return spec.entry.stage
}

function PlaygroundApp(props: { playground: Playground }): JSX.Element {
  const spec = props.playground.spec
  const entry = spec.entry
  const launch = readLaunch({ knobs: spec.subject.knobs, examples: entry.examples }, host.params as Record<string, unknown>)
  if (launch.scheme !== undefined)
    setColorScheme(launch.scheme)
  // The embedding page set the scheme itself: follow the platform again.
  if (host.available()) {
    host.on('playground.scheme', () => setColorScheme('system'))
  }

  const view = signal(launch.view)
  const knobs = createKnobStore(spec.subject.knobs, launch.knobs)
  const stageKnobs = createKnobStore(STAGE_KNOBS, launch.stage)
  // Every event is posted as it happens: the strip shows the latest, the page
  // (and a test's handlers) read the sequence.
  const log = createEventLog((event) => {
    if (host.available())
      host.post('playground.event', event)
  })
  const remount = signal(0)
  const controlHeight = signal(0)
  const stageHeight = signal(0)
  const example = () => entry.examples.find(candidate => candidate.id === view())
  const stage = () => resolveStage(spec, example(), knobs)

  // A view change, a remount or a change to a remounting knob is a fresh
  // subject: its log starts over.
  effect(() => {
    view()
    remount()
    knobs.generation()
    log.clear()
  })

  // The embedding page reads the state as it changes.
  effect(() => {
    if (host.available()) {
      host.post('playground.state', {
        query: queryOf(view(), knobs, stageKnobs),
      })
    }
  })

  // Embedded, the page sizes the frame to what the control area and the stage
  // measure; a declared stage height counts for at least what it says.
  effect(() => {
    if (!launch.auto || !host.available())
      return
    const current = stage()
    const measured = stageHeight()
    if (current?.height === undefined && measured === 0 && current?.minHeight === undefined)
      return
    const hugHeight = measured + (current?.height === undefined
      ? (current?.padBottom ?? 0)
      : 0)
    const height = controlHeight() + Math.max(hugHeight, current?.height ?? 0, current?.minHeight ?? 0)
    if (height > 0)
      host.post('playground.height', { height })
  })

  return (
    <View class="flex-1 flex-col pt-[env(safe-area-inset-top)] pr-[env(safe-area-inset-right)] pb-[env(safe-area-inset-bottom)] pl-[env(safe-area-inset-left)]">
      <ThemeRoot>
        <PlaygroundBody
          entry={entry}
          spec={spec}
          launch={launch}
          view={view}
          example={example}
          stage={stage}
          knobs={knobs}
          stageKnobs={stageKnobs}
          log={log}
          remount={remount}
          onControlHeight={height => controlHeight.set(height)}
          onStageHeight={height => stageHeight.set(height)}
        />
      </ThemeRoot>
    </View>
  )
}

function PlaygroundBody(props: {
  entry: Entry
  spec: Playground['spec']
  launch: ReturnType<typeof readLaunch>
  view: Signal<string>
  example: () => CatalogExample | undefined
  stage: () => StageSize | undefined
  knobs: KnobStore
  stageKnobs: KnobStore
  log: EventLog
  remount: Signal<number>
  onControlHeight: (height: number) => void
  onStageHeight: (height: number) => void
}): JSX.Element {
  const md = useMaterialTheme()
  return (
    <View
      class="flex-1 flex-col"
      style={{
        backgroundColor: md.sys.color.surface(),
      }}
    >
      <ControlArea
        title={props.entry.title}
        subtitle={props.example()?.title}
        examples={props.entry.examples}
        menu={props.launch.menu}
        bare={props.launch.bare}
        view={() => props.view()}
        onView={next => props.view.set(next)}
        knobs={props.knobs}
        stageKnobs={props.stageKnobs}
        onReload={() => props.remount.update(n => n + 1)}
        auto={props.launch.auto}
        onHeight={props.onControlHeight}
      />
      <Stage
        view={() => props.view()}
        example={props.example}
        subject={props.spec.subject}
        knobs={props.knobs}
        stage={props.stage}
        stageKnobs={props.stageKnobs}
        log={props.log}
        remount={() => props.remount()}
        auto={props.launch.auto}
        onHeight={props.onStageHeight}
        fill={props.spec.fill}
        cell={props.spec.cell}
      />
    </View>
  )
}

/** Mounts a playground: the entry module's one call. */
export function mountPlayground(playground: Playground): void {
  mount(() => <PlaygroundApp playground={playground} />)
}
