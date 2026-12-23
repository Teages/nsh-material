/**
 * The stage: the surface a view renders on — the subject, or an example's row
 * of it, one instance per value of a knob — at the width and with the surface
 * the stage's knobs name, and the event strip over its foot.
 *
 * Sizing: embedded and without a declared height, the stage hugs its content
 * and reports that height to the page — a plain view, so nothing in it can
 * scroll or take the wheel; the page scrolls. Otherwise it is a scroll view:
 * natively it fills the window the control area leaves and centers its
 * content, and an entry whose component is sized by its viewport declares a
 * stage height. A subject sized in percent fills what it is given: the
 * stage's width, an equal share of an example's line, and under a stage
 * height the stage's height. In the knob view the wrapper spans the stage so
 * a percent-sized subject resolves against it, while a grid centres the
 * hug-sized ones. An example row's cells share the row's height (the tallest
 * cell): each subject centres in the room above its caption, so every caption
 * in the row sits on one baseline. A filling row starts its lines at the
 * leading edge, so an overwide cell never clips both sides.
 *
 * Test ids: the stage `stage`, the subject `subject` in the knob view and
 * `subject-<value>` in an example, an instance's caption `value-<value>`, an
 * example's row `example-<id>`, the strip `events`.
 */

import type { JSX } from 'nsh'
import type { CatalogExample, Entry } from '../registry/model'
import type { EventLog } from './events'
import type { AnySubject, SubjectContext } from './playground'
import type { Knob, KnobValue } from './spec'
import type { KnobStore } from './store'

import { Scroll, Text, View } from 'nsh'
import { typeStyleFrom, useMaterialTheme } from 'nsh-material'
import { stageSurface, stageWidth } from './environment'
import { exampleCaption, exampleSlugs, exampleValues } from './example'
import { subjectProps } from './store'

/** One subject, built once; its props follow the knobs it was given. */
function SubjectInstance(props: {
  subject: AnySubject
  knobs: KnobStore
  testID: string
  /** The instance's caption in an example; its events are logged under it. */
  instance?: string
  log: EventLog
  outline: () => boolean
  /** A filling subject takes the room it is given; `tall`, the height too. */
  fill: boolean
  /** The knob view's wrapper spans the stage: a grid centres hug-sized subjects and gives percent-sized ones a definite width. */
  spread: boolean
  tall: boolean
}) {
  const md = useMaterialTheme()
  const ctx: SubjectContext = {
    testID: props.testID,
    emit: (name, detail) => props.log.emit(name, detail, props.instance),
  }
  const node = props.subject.render(subjectProps(props.knobs) as never, ctx)
  return (
    <View
      class={props.fill
        ? 'w-full flex-col items-center justify-center'
        : props.spread
          ? 'w-full'
          : 'flex-col items-center justify-center'}
      style={{
        ...(props.spread && !props.fill
          ? {
              display: 'grid',
              justifyItems: 'center',
              alignItems: 'center',
            }
          : {}),
        // Grow into the room above the caption (`basis: auto` keeps an auto-height cell's
        // intrinsic height) and centre the subject in it.
        flexGrow: 1,
        flexShrink: props.tall
          ? 1
          : 0,
        flexBasis: 'auto',
        minHeight: props.tall
          ? 0
          : undefined,
        outlineStyle: props.outline()
          ? 'dashed'
          : 'none',
        outlineWidth: 1,
        outlineColor: md.sys.color.outline(),
      }}
    >
      {node}
    </View>
  )
}

/** The example's other knobs, held still while its own varies. */
export function heldStore(base: KnobStore, example: CatalogExample, value: KnobValue): KnobStore {
  const held: Record<string, KnobValue> = { ...example.set, [example.knob]: value }
  return {
    knobs: base.knobs,
    get: name => (name in held
      ? held[name]
      : base.get(name)),
    set: base.set,
    changed: base.changed,
    generation: base.generation,
  }
}

/** An example's filling cells share their line equally, and wrap once one would fall under this. */
const FILL_CELL = 160

function ExampleRow(props: {
  example: CatalogExample
  subject: AnySubject
  knobs: KnobStore
  log: EventLog
  outline: () => boolean
  fill: boolean
  /** A filling cell's flex basis, in place of the 160pt default. */
  cell: number | undefined
  /** A declared stage height: the row takes the room and its lines share it. */
  tall: boolean
}) {
  const md = useMaterialTheme()
  const knob = props.knobs.knobs[props.example.knob] as Knob
  const values = exampleValues(props.example, knob)
  const slugs = exampleSlugs(values)
  return (
    <View
      // `items-stretch`: every cell takes its line's height (the tallest cell, or an equal
      // share of the stage under a declared height), so the subject centres in the room above
      // its caption and every caption on a line lands on one baseline.
      // A filling row's cells grow to share each line, so its lines start at the
      // leading edge: an overwide cell (a narrow embed) stays on screen instead
      // of centring past both edges.
      class={props.tall
        ? 'w-full flex-1 flex-row flex-wrap items-stretch justify-start gap-6'
        : props.fill
          ? 'w-full flex-row flex-wrap items-stretch justify-start gap-6'
          : 'flex-row flex-wrap items-stretch justify-center gap-6'}
      // Under a stage height the wrapped lines share the row's height (Taffy's default
      // align-content packs them at the start): each line gets an equal band.
      style={props.tall
        ? { alignContent: 'stretch' }
        : undefined}
      testID={`example-${props.example.id}`}
    >
      {values.map((value, index) => (
        <View
          class="flex-col items-center gap-2"
          style={props.fill
            ? {
                flexGrow: 1,
                flexShrink: props.cell === undefined
                  ? 0
                  : 1,
                flexBasis: props.cell ?? FILL_CELL,
                minWidth: props.cell === undefined
                  ? FILL_CELL
                  : 0,
              }
            : undefined}
        >
          <SubjectInstance
            subject={props.subject}
            knobs={heldStore(props.knobs, props.example, value)}
            testID={`subject-${slugs[index]}`}
            instance={exampleCaption(knob, value)}
            log={props.log}
            outline={props.outline}
            fill={props.fill}
            spread={false}
            tall={props.tall}
          />
          <Text
            style={{
              ...typeStyleFrom(md, 'labelSmall'),
              color: md.sys.color.onSurfaceVariant(),
            }}
            testID={`value-${slugs[index]}`}
          >
            {exampleCaption(knob, value)}
          </Text>
        </View>
      ))}
    </View>
  )
}

/** The knob view: the subject alone, with every knob live. */
function PropsRow(props: {
  subject: AnySubject
  knobs: KnobStore
  log: EventLog
  outline: () => boolean
  fill: boolean
  tall: boolean
}) {
  return (
    <SubjectInstance
      subject={props.subject}
      knobs={props.knobs}
      testID="subject"
      log={props.log}
      outline={props.outline}
      fill={props.fill}
      spread={!props.fill}
      tall={props.tall}
    />
  )
}

/**
 * The latest event, one line over the stage's bottom padding; placed, not
 * laid out, so an event never moves the page. A test reads a whole sequence
 * from the `playground.event` posts instead of the strip.
 */
function EventStrip(props: { log: EventLog }) {
  const md = useMaterialTheme()
  return (
    <If when={props.log.lines().at(-1)?.text}>
      {text => (
        <View
          testID="events"
          style={{
            position: 'absolute',
            left: 0,
            right: 0,
            bottom: 4,
            flexDirection: 'row',
            justifyContent: 'center',
          }}
        >
          <Text
            style={{
              ...typeStyleFrom(md, 'labelSmall'),
              color: md.sys.color.onSurfaceVariant(),
              numberOfLines: 1,
            }}
          >
            {text()}
          </Text>
        </View>
      )}
    </If>
  )
}

export function Stage(props: {
  view: () => string
  example: () => CatalogExample | undefined
  subject: AnySubject
  knobs: KnobStore
  stage: () => Entry['stage']
  stageKnobs: KnobStore
  log: EventLog
  /** A new key remounts the view; so does a change to a knob declared `remount`. */
  remount: () => number
  /** Embedded: the stage hugs its content when no height is declared. */
  auto: boolean
  /** The subject is sized in percent: it takes the room the stage gives it. */
  fill: boolean
  /** The example cell's flex basis, in place of the 160pt default. */
  cell: number | undefined
  /** The content's natural height, as laid out. */
  onHeight: (height: number) => void
}): JSX.Element[] {
  const md = useMaterialTheme()
  const declared = () => props.stage()?.height
  const hug = () => props.auto && declared() === undefined
  // An accessor, not a value: the stage follows the scheme and its surface knob as they change.
  const surface = () => md.sys.color[stageSurface(props.stageKnobs.get('stageSurface'))]()
  const renderContent = () => (
    <StageContent
      view={props.view}
      example={props.example}
      subject={props.subject}
      knobs={props.knobs}
      stageKnobs={props.stageKnobs}
      log={props.log}
      remount={props.remount}
      fill={props.fill}
      cell={props.cell}
      tall={props.fill && declared() !== undefined}
      onHeight={props.onHeight}
    />
  )
  return [
    <If when={declared() !== undefined || !hug()}>
      {() => (
        <Scroll
          testID="stage"
          class={declared() === undefined
            ? 'flex-1'
            : 'shrink-0'}
          contentClass="items-center"
          contentStyle={{ flexGrow: 1, justifyContent: 'center' }}
          style={{
            height: declared(),
            backgroundColor: surface(),
          }}
        >
          {renderContent()}
        </Scroll>
      )}
    </If>,
    <If when={declared() === undefined && hug()}>
      {() => (
        <View
          testID="stage"
          class="shrink-0"
          style={{
            minHeight: props.stage()?.minHeight,
            paddingBottom: props.stage()?.padBottom,
            backgroundColor: surface(),
          }}
        >
          {renderContent()}
        </View>
      )}
    </If>,
  ]
}

/** What the stage shows, at its natural size: measured for an embedding page. */
function StageContent(props: {
  view: () => string
  example: () => CatalogExample | undefined
  subject: AnySubject
  knobs: KnobStore
  stageKnobs: KnobStore
  log: EventLog
  remount: () => number
  /** The subject fills the stage's width, and (under a stage height) its height. */
  fill: boolean
  /** The example cell's flex basis, in place of the 160pt default. */
  cell: number | undefined
  /** The stage has a declared height, which a filling subject takes. */
  tall: boolean
  onHeight: (height: number) => void
}) {
  return (
    <View
      class="w-full flex-col items-center p-6"
      style={{
        position: 'relative',
        maxWidth: stageWidth(props.stageKnobs.get('stageWidth')),
        gap: 16,
        flexGrow: props.tall
          ? 1
          : undefined,
      }}
      onLayout={event => props.onHeight(Math.ceil(event.bounds.size.height))}
    >
      <Each of={[`${props.view()}:${props.remount()}:${props.knobs.generation()}`]} key={key => key}>
        {() => (
          <View class={props.tall
            ? 'w-full flex-1 flex-col items-center'
            : 'w-full flex-col items-center'}
          >
            <If when={props.example()}>
              {example => (
                <ExampleRow
                  example={example()}
                  subject={props.subject}
                  knobs={props.knobs}
                  log={props.log}
                  outline={() => props.stageKnobs.get('outline') === true}
                  fill={props.fill}
                  cell={props.cell}
                  tall={props.tall}
                />
              )}
            </If>
            <If when={props.example() === undefined}>
              {() => (
                <PropsRow
                  subject={props.subject}
                  knobs={props.knobs}
                  log={props.log}
                  outline={() => props.stageKnobs.get('outline') === true}
                  fill={props.fill}
                  tall={props.tall}
                />
              )}
            </If>
          </View>
        )}
      </Each>
      <EventStrip log={props.log} />
    </View>
  )
}
