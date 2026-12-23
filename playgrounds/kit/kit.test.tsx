/**
 * Playground kit tests: the launch parameters, the bar and its panel, the view
 * menu, the stage (the knob view and an example's row), and what an embedding
 * page is told. The kit has no app of its own, so they drive the first
 * playground (`buttons`), whose subject is the real `Button`.
 *
 * What a knob's value does to the component is the component's own contract
 * (the library's suite); what is here is the kit's: a control writes its knob,
 * the subject follows it (in place, or mounted again when the knob says so),
 * an example holds the other knobs, the state reaches the page as parameters,
 * and so does the height the page gives the frame.
 */

import type { App, ViewLayout } from 'nsh/test'

import { View } from 'nsh'
import { describe, expect, open, test } from 'nsh/test'
import { exampleCaption, exampleSlugs, exampleValues, knobAccepts } from './example'
import { definePlayground } from './index'
import { coerce } from './params'
import { choice, number, optionalToggle, text, toggle } from './spec'
import { openPlayground } from './testing'

const APP = '../buttons/App.tsx'
/** The button group's example values, in the order its `size` example shows them. */
const SIZES = ['xs', 'sm', 'md', 'lg', 'xl']
/** The handlers a playground posts to. */
const POSTS = { 'playground.state': null, 'playground.height': null, 'playground.event': null }

/** `expect(app.shows(id)).toBe(true)` in the form nsh's `expect` takes: the failure names the id. */
function shows(app: App, id: string): void {
  expect(app.shows(id)
    ? ''
    : id).toBe('')
}

/** What the app last posted to one handler. */
function lastPost(app: App, name: string): unknown {
  return app.host.posts().filter(post => post.name === name).map(post => post.data).at(-1)
}

/** Everything the app posted to one handler, in order. */
function posted(app: App, name: string): unknown[] {
  return app.host.posts().filter(post => post.name === name).map(post => post.data)
}

/** Where layout placed a view; refused when it is not on screen. */
function bounds(app: App, id: string): ViewLayout {
  const layout = app.layout(id)
  if (layout === null)
    throw new Error(`${id} is not on screen`)
  return layout
}

/** Whether two frames share any area. */
function overlaps(a: ViewLayout, b: ViewLayout): boolean {
  return a.x < b.x + b.width && b.x < a.x + a.width && a.y < b.y + b.height && b.y < a.y + a.height
}

/** The state as the page last read it: the parameters that reproduce it. */
function state(app: App): string {
  const posted = lastPost(app, 'playground.state') as { query: string } | undefined
  if (posted === undefined)
    throw new Error('the app posted no state')
  return posted.query
}

/** Every height the app posted. */
function heights(app: App): number[] {
  return app.host.posts().filter(post => post.name === 'playground.height').map(post => (post.data as { height: number }).height)
}

test('launches folded: the bar names the entry and the stage shows the subject', async () => {
  const app = await open(APP, { clock: {} })
  expect(app.texts()).toEqual(['Buttons', 'Button'])
  for (const id of [
    'id:bar',
    'id:reload',
    'id:expand',
    'id:view-menu',
  ])
    shows(app, id)
  // The panel and the view rail are not mounted until asked for.
  expect(app.shows('id:panel')).toBe(false)
  expect(app.shows('id:knob-variant-filled')).toBe(false)
  expect(app.shows('id:view-variant')).toBe(false)
  shows(app, 'id:subject')
  expect(app.shows('id:example-variant')).toBe(false)
})

test('the bar offers no view menu where the page embeds every view (`menu=hidden`)', async () => {
  const app = await open(APP, {
    clock: {},
    host: {
      params: { menu: 'hidden' },
    },
  })
  expect(app.shows('id:view-menu')).toBe(false)
  shows(app, 'id:reload')
  shows(app, 'id:expand')
})

test('bare leaves the bar and its panel out, the subject and the height report stay (`bare=1`)', async () => {
  const app = await open(APP, {
    clock: {},
    width: 700,
    height: 120,
    host: {
      params: { bare: '1', stageHeight: 'auto' },
      handlers: POSTS,
    },
  })
  for (const id of [
    'id:bar',
    'id:panel',
    'id:reload',
    'id:expand',
    'id:view-menu',
  ])
    expect(app.shows(id)).toBe(false)
  shows(app, 'id:subject')
  const stage = bounds(app, 'id:stage').height
  expect(stage).toBeGreaterThan(0)
  expect(heights(app).at(-1)).toBe(stage)
})

test('expand unfolds the panel: the subject\'s knobs, then the stage\'s under "Stage"', async () => {
  const app = await open(APP, { clock: {} })
  await app.press('id:expand')
  await app.waitFor('id:panel')
  for (const id of [
    'id:knob-variant-filled',
    'id:knob-size-md',
    'id:knob-label',
    'id:knob-selected-default',
    'id:knob-disabled',
    'id:env-scheme-light',
    'id:env-scheme-dark',
    'id:env-stageWidth-fill',
    'id:env-stageSurface-surface',
    'id:env-outline',
  ]) {
    shows(app, id)
  }
  // The bar stays above the panel, and the stage below both.
  const bar = app.layout('id:bar')
  const panel = app.layout('id:panel')
  const stage = app.layout('id:stage')
  expect(bar !== null && panel !== null && stage !== null).toBe(true)
  await app.press('id:expand')
  await app.waitFor('id:panel', { state: 'gone' })
})

test('the launch parameters open a state; a malformed one falls back to its initial value', async () => {
  const app = await open(APP, {
    clock: {},
    host: {
      params: {
        view: 'no-such-view',
        variant: 'no-such-variant',
        label: 'Hi',
        selected: true,
        scheme: 'dark',
        stageSurface: 'primaryContainer',
      },
      handlers: POSTS,
    },
  })
  expect(state(app)).toBe('view=props&scheme=dark&label=Hi&selected=true&stageSurface=primaryContainer')
  expect(app.texts()).toContain('Hi')
})

test('an example shows the subject once per value of its knob, captioned; the swept knob leaves the panel, the others stay live', async () => {
  const app = await open(APP, {
    clock: {},
    host: {
      params: { view: 'variant' },
      handlers: POSTS,
    },
  })
  shows(app, 'id:example-variant')
  expect(app.shows('id:subject')).toBe(false)
  const variants = [
    'filled',
    'elevated',
    'tonal',
    'outlined',
    'text',
  ]
  expect(variants.filter(value => !app.shows(`id:subject-${value}`))).toEqual([])
  for (const value of variants)
    expect(app.texts()).toContain(value)
  // The example is the bar's subtitle.
  expect(app.texts()).toContain('Variants')

  await app.press('id:expand')
  await app.waitFor('id:panel')
  expect(app.shows('id:knob-variant')).toBe(false)
  shows(app, 'id:knob-size-lg')
  await app.press('id:knob-size-lg')
  expect(state(app)).toBe('view=variant&scheme=light&size=lg')

  await app.press('id:subject-tonal')
  await app.press('id:subject-tonal')
  await app.waitFor('text:onPress@tonal ×2')
})

test('the view menu switches the view, and the subtitle names what is open', async () => {
  const app = await open(APP, { clock: {} })
  await app.press('id:view-menu')
  await app.waitFor('id:view-list')
  for (const view of [
    'props',
    'variant',
    'size',
    'shape',
    'leading-icon',
    'trailing-icon',
    'toggle',
    'loading',
    'disabled',
  ])
    shows(app, `id:view-${view}`)
  await app.press('id:view-size')
  await app.waitFor('id:example-size')
  expect(app.shows('id:view-list')).toBe(false)
  expect(app.texts()).toContain('Sizes')
  const sizes = ['xs', 'sm', 'md', 'lg', 'xl']
  expect(sizes.filter(value => !app.shows(`id:subject-${value}`))).toEqual([])

  await app.press('id:view-menu')
  await app.press('id:view-props')
  await app.waitFor('id:subject')
  expect(app.shows('id:example-size')).toBe(false)
})

test('a knob control writes its knob and the state spells it', async () => {
  const app = await open(APP, {
    clock: {},
    host: { handlers: POSTS },
  })
  await app.press('id:expand')
  await app.waitFor('id:panel')
  await app.press('id:knob-shape-square')
  expect(state(app)).toBe('view=props&scheme=light&shape=square')

  await app.clear('id:knob-label')
  await app.type('id:knob-label', 'Hi')
  expect(app.texts()).toContain('Hi')
  expect(state(app)).toBe('view=props&scheme=light&shape=square&label=Hi')

  await app.press('id:knob-selected-true')
  expect(state(app)).toContain('selected=true')
  await app.press('id:knob-selected-default')
  expect(state(app)).not.toContain('selected=')

  await app.press('id:env-scheme-dark')
  expect(state(app)).toContain('scheme=dark')
  await app.press('id:env-stageWidth-360')
  expect(state(app)).toContain('stageWidth=360')
  await app.press('id:env-stageSurface-primaryContainer')
  expect(state(app)).toContain('stageSurface=primaryContainer')
  await app.press('id:env-outline')
  expect(state(app)).toContain('outline=true')
})

test('the stage surface follows a scheme switch and its own knob in place', async () => {
  const app = await open(APP, {
    clock: {},
    host: { handlers: POSTS },
  })
  const light = app.viewStyle('id:stage')?.backgroundColor
  await app.press('id:expand')
  await app.waitFor('id:panel')
  await app.press('id:env-scheme-dark')
  expect(state(app)).toContain('scheme=dark')
  // The stage was built before the switch: it repaints instead of waiting for a reload.
  const dark = app.viewStyle('id:stage')?.backgroundColor
  expect(light !== undefined && dark !== undefined && light !== dark).toBe(true)
  // The surface knob is read live too, not once at mount.
  await app.press('id:env-stageSurface-primaryContainer')
  expect(app.viewStyle('id:stage')?.backgroundColor).not.toBe(dark)
})

test('a live knob keeps the subject; a remounting knob starts it over', async () => {
  const app = await open(APP, {
    clock: {},
    host: { handlers: POSTS },
  })
  await app.press('id:subject')
  expect(app.texts()).toContain('onPress')
  await app.press('id:expand')
  await app.waitFor('id:panel')
  // `disabled` is a prop Button follows: the subject stays, log and all.
  await app.press('id:knob-disabled')
  expect(app.enabled('id:subject')).toBe(false)
  expect(app.texts()).toContain('onPress')
  // `size` is one it reads once: the view is mounted again, so the log is gone.
  await app.press('id:knob-size-lg')
  await app.waitFor('text:onPress', { state: 'gone' })
  expect(state(app)).toBe('view=props&scheme=light&size=lg&disabled=true')
})

test('reload mounts the subject again and starts its log over', async () => {
  const app = await open(APP, {
    clock: {},
    host: { handlers: POSTS },
  })
  expect(app.shows('id:events')).toBe(false)
  await app.press('id:subject')
  await app.press('id:subject')
  await app.waitFor('text:onPress ×2')
  await app.press('id:reload')
  await app.waitFor('id:events', { state: 'gone' })
  shows(app, 'id:subject')
  // The knobs keep their values: the state is the address's to change.
  expect(state(app)).toBe('view=props&scheme=light')
})

test('the state reaches the embedding page as it changes', async () => {
  const app = await open(APP, {
    clock: {},
    host: { handlers: POSTS },
  })
  await app.press('id:expand')
  await app.waitFor('id:panel')
  await app.press('id:knob-size-lg')
  expect(lastPost(app, 'playground.state')).toEqual({ query: 'view=props&scheme=light&size=lg' })
})

test('embedded, the page is told the height the control area and the stage measure, and the stage is never squeezed', async () => {
  // A window shorter than the content: the hugging stage keeps its natural height.
  const app = await open(APP, {
    clock: {},
    width: 700,
    height: 120,
    host: {
      params: { stageHeight: 'auto', view: 'variant' },
      handlers: POSTS,
    },
  })
  await app.waitFor('id:example-variant')
  const stage = app.layout('id:stage')?.height ?? 0
  expect(stage).toBeGreaterThan(100)
  expect(heights(app).at(-1)).toBe((app.layout('id:controls')?.height ?? 0) + stage)

  // Unfolding the panel adds its height.
  await app.press('id:expand')
  await app.waitFor('id:panel')
  const withPanel = heights(app).at(-1) ?? 0
  expect(withPanel).toBe((app.layout('id:controls')?.height ?? 0) + stage)
  expect(withPanel).toBeGreaterThan(heights(app)[0])

  // Natively (no `height=auto`) nothing is posted.
  const native = await open(APP, {
    clock: {},
    host: { handlers: POSTS },
  })
  expect(heights(native)).toEqual([])
})

describe('an example\'s values', () => {
  test('come from the knob: its choices, off and on, the ends and middle of its range', () => {
    const example = {
      id: 'e',
      title: 'E',
      source: 'spec' as const,
      knob: 'k',
    }
    expect(exampleValues(example, choice(['a', 'b'], 'a'))).toEqual(['a', 'b'])
    expect(exampleValues(example, toggle(false))).toEqual([false, true])
    expect(exampleValues(example, optionalToggle())).toEqual([undefined, false, true])
    expect(exampleValues(example, number(0, { min: -1, max: 1 }))).toEqual([-1, 0, 1])
    expect(exampleValues({
      ...example,
      values: ['x', 'y'],
    }, toggle(false))).toEqual(['x', 'y'])
  })

  test('are captioned as a person reads them, by the labels of a choice, and slugged as the captions read', () => {
    const plain = toggle(false)
    expect([undefined, false, true, 2].map(value => exampleCaption(plain, value))).toEqual([
      'Default',
      'Off',
      'On',
      '2',
    ])
    // A choice's options read as their labels; one without a label as its value.
    const variants = choice(['tonalSpot', 'fidelity'], 'tonalSpot', {
      labels: { tonalSpot: 'Tonal spot' },
    })
    expect(['tonalSpot', 'fidelity'].map(value => exampleCaption(variants, value))).toEqual([
      'Tonal spot',
      'fidelity',
    ])
    expect(exampleSlugs([undefined, false, true])).toEqual(['default', 'off', 'on'])
    expect(exampleSlugs([
      'tonal',
      'square',
      'A long label',
      'a-long-label',
      '#0061a4',
    ])).toEqual([
      'tonal',
      'square',
      'a-long-label',
      'a-long-label-3',
      '0061a4',
    ])
    expect(exampleSlugs([undefined, 'default'])).toEqual(['default', 'default-1'])
  })

  test('must be ones the knob can hold', () => {
    const variant = choice(['filled', 'tonal'], 'filled')
    expect(knobAccepts(variant, 'tonal')).toBe(true)
    expect(knobAccepts(variant, 'elevated')).toBe(false)
    expect(knobAccepts(optionalToggle(), undefined)).toBe(true)
    expect(knobAccepts(toggle(false), undefined)).toBe(false)
    expect(knobAccepts(number(0, { min: 0, max: 10 }), 11)).toBe(false)
    expect(knobAccepts(text(''), 1)).toBe(false)
  })

  test('a number parameter lands on the knob\'s step, inside its range', () => {
    expect(coerce(number(0, { min: -1, max: 1, step: 0.05 }), 0.226)).toBe(0.25)
    expect(coerce(number(0, { min: 0, max: 10 }), '2.6')).toBe(3)
    expect(coerce(number(0, { min: 0, max: 5, step: 0.5 }), 99)).toBe(5)
    expect(coerce(number(0, { min: 0, max: 5 }), 'nope')).toBe(0)
  })
})

test('the strip shows the latest event; every event is posted as it happens', async () => {
  const app = await open('../switch/App.tsx', {
    clock: {},
    host: { handlers: POSTS },
  })
  expect(app.shows('id:events')).toBe(false)
  for (let press = 0; press < 3; press++)
    await app.press('id:subject')
  await app.waitFor('text:onChange true')
  // The sequence is the page's to read, payload and all; the strip folds nothing.
  expect(posted(app, 'playground.event')).toEqual([
    { name: 'onChange', detail: true, instance: undefined },
    { name: 'onChange', detail: false, instance: undefined },
    { name: 'onChange', detail: true, instance: undefined },
  ])
})

test('a subject sized in percent fills the stage, and shares an example\'s line', async () => {
  const stage = await open('../sliders/App.tsx', {
    clock: {},
    width: 700,
    host: {
      params: { stageWidth: '360' },
    },
  })
  // The stage's 360, less its own padding.
  expect(stage.layout('id:subject')?.width).toBe(312)

  const row = await open('../sliders/App.tsx', {
    clock: {},
    width: 700,
    host: {
      params: { view: 'size' },
    },
  })
  await row.waitFor('id:example-size')
  // Three sliders share the 652pt line equally; the other two wrap under them.
  const line = ['xs', 's', 'm'].map(size => row.layout(`id:subject-${size}`)?.width ?? 0)
  const next = ['l', 'xl'].map(size => row.layout(`id:subject-${size}`)?.width ?? 0)
  expect(line.every(width => width >= 201 && width <= 202)).toBe(true)
  expect(next.every(width => width >= 160)).toBe(true)
  expect(row.layout('id:subject-xl')?.y).toBeGreaterThan(row.layout('id:subject-xs')?.y ?? 0)
})

test('an example\'s mixed-height subjects centre above captions that share one baseline', async () => {
  const app = await open('../fab/App.tsx', {
    clock: {},
    width: 1200,
    host: {
      params: { view: 'size' },
    },
  })
  await app.waitFor('id:example-size')
  const sizes = ['small', 'regular', 'medium', 'large']
  const captions = sizes.map(size => bounds(app, `id:value-${size}`))
  const subjects = sizes.map(size => bounds(app, `id:subject-${size}`))
  // One row, one caption baseline: the caption sits under its cell, not under the subject.
  for (const caption of captions)
    expect(caption.y).toBe(captions[0].y)
  for (let index = 0; index < sizes.length; index++)
    expect(captions[index].y).toBeGreaterThanOrEqual(subjects[index].y + subjects[index].height)
  // Every subject is centred in the room above its caption (same centre y at different heights).
  const centres = subjects.map(subject => subject.y + subject.height / 2)
  for (const centre of centres)
    expect(Math.abs(centre - centres[0])).toBeLessThanOrEqual(1)
  expect(subjects[0].height).toBeLessThan(subjects[3].height)
})

test('menus: a bare Hero reports a compact stage and its menu fits inside it', async () => {
  const app = await open('../menus/App.tsx', {
    clock: {},
    width: 700,
    height: 1200,
    host: {
      params: { bare: '1', stageHeight: 'auto' },
      handlers: POSTS,
    },
  })
  await app.waitFor('id:subject')
  const reported = heights(app).at(-1) ?? 0
  expect(reported).toBeLessThan(300)
  await app.press('id:subject')
  await app.waitFor('id:subject-menu')
  const menu = bounds(app, 'id:subject-menu')
  expect(menu.y + menu.height).toBeLessThanOrEqual(reported)
})

test('menus: switching the items knob raises the stage so the open menu fits', async () => {
  const app = await open('../menus/App.tsx', {
    clock: {},
    width: 700,
    height: 1200,
    host: {
      params: { stageHeight: 'auto', view: 'props' },
      handlers: POSTS,
    },
  })
  await app.waitFor('id:subject')
  const before = heights(app).at(-1) ?? 0
  await app.press('id:expand')
  await app.waitFor('id:panel')
  await app.press('id:knob-items-groups')
  await app.waitUntil(() => (app.layout('id:stage')?.height ?? 0) >= 500)
  await app.press('id:expand')
  await app.waitFor('id:panel', { state: 'gone' })
  await app.waitUntil(() => (heights(app).at(-1) ?? 0) > before)
  const reported = heights(app).at(-1) ?? 0
  await app.press('id:subject')
  await app.waitFor('id:subject-menu')
  const menu = bounds(app, 'id:subject-menu')
  expect(menu.y + menu.height).toBeLessThanOrEqual(reported)
})

test('menus: a wrapped component example keeps every bottom-hanging menu inside the reported height', async () => {
  for (const width of [700, 856]) {
    const app = await open('../menus/App.tsx', {
      clock: {},
      width,
      height: 1200,
      host: {
        params: { stageHeight: 'auto', view: 'component' },
        handlers: POSTS,
      },
    })
    await app.waitFor('id:example-component')
    const reported = heights(app).at(-1) ?? 0
    await app.press('id:subject-multi')
    await app.waitFor('id:subject-multi-menu')
    const menu = bounds(app, 'id:subject-multi-menu')
    expect(menu.y + menu.height).toBeLessThanOrEqual(reported)
  }
})

test('menus: a long scrollable menu aligned top opens above its trigger', async () => {
  const app = await open('../menus/App.tsx', {
    clock: {},
    width: 700,
    height: 600,
    host: {
      params: {
        bare: '1',
        stageHeight: 'auto',
        view: 'props',
        items: 'long',
        scrollable: 'true',
        align: 'top',
      },
      handlers: POSTS,
    },
  })
  await app.waitFor('id:subject')
  expect(heights(app).at(-1)).toBe(600)
  await app.press('id:subject')
  await app.waitFor('id:subject-menu')
  const trigger = bounds(app, 'id:subject')
  const menu = bounds(app, 'id:subject-menu')
  expect(menu.y + menu.height).toBeLessThanOrEqual(trigger.y)
})

test('menus: an example view resolves the stage for the values it shows', async () => {
  const variant = await open('../menus/App.tsx', {
    clock: {},
    host: {
      params: { bare: '1', stageHeight: 'auto', view: 'variant' },
      handlers: POSTS,
    },
  })
  await variant.waitFor('id:example-variant')
  expect(heights(variant).at(-1) ?? 0).toBeLessThan(300)

  const groups = await open('../menus/App.tsx', {
    clock: {},
    host: {
      params: { bare: '1', stageHeight: 'auto', view: 'groups' },
      handlers: POSTS,
    },
  })
  await groups.waitFor('id:example-groups')
  expect(heights(groups).at(-1) ?? 0).toBeGreaterThanOrEqual(500)

  const align = await open('../menus/App.tsx', {
    clock: {},
    host: {
      params: { bare: '1', stageHeight: 'auto', view: 'align' },
      handlers: POSTS,
    },
  })
  await align.waitFor('id:example-align')
  await align.press('id:subject-top')
  await align.waitFor('id:subject-top-menu')
  const trigger = bounds(align, 'id:subject-top')
  const menu = bounds(align, 'id:subject-top-menu')
  expect(menu.y + menu.height).toBeLessThanOrEqual(trigger.y)
})

test('a cell floor puts every example value on a line of its own, filling that line', async () => {
  const app = await openPlayground('../button-groups/App.tsx', { view: 'size' }, { width: 700 })
  await app.waitFor('id:example-size')
  const row = bounds(app, 'id:example-size')
  const cells = SIZES.map(size => bounds(app, `id:subject-${size}`))
  for (let index = 1; index < cells.length; index++)
    expect(cells[index].y).toBeGreaterThan(cells[index - 1].y)
  expect(cells.every(cell => Math.abs(cell.width - row.width) <= 1)).toBe(true)
})

test('a cell floor shrinks a cell to a narrow row instead of overflowing it', async () => {
  const app = await openPlayground('../button-groups/App.tsx', { view: 'size' }, { width: 300 })
  await app.waitFor('id:example-size')
  const row = bounds(app, 'id:example-size')
  const cells = SIZES.map(size => bounds(app, `id:subject-${size}`))
  for (let index = 1; index < cells.length; index++)
    expect(cells[index].y).toBeGreaterThan(cells[index - 1].y)
  expect(cells.every(cell => cell.x + cell.width <= row.x + row.width + 1)).toBe(true)
})

test('a compact button-group size example wraps inside its row without clipping', async () => {
  const app = await openPlayground('../button-groups/App.tsx', { view: 'size' }, { width: 420 })
  await app.waitFor('id:example-size')
  const row = bounds(app, 'id:example-size')
  const cells = SIZES.map(size => bounds(app, `id:subject-${size}`))
  for (const cell of cells) {
    expect(cell.x).toBeGreaterThanOrEqual(row.x - 1)
    expect(cell.x + cell.width).toBeLessThanOrEqual(row.x + row.width + 1)
  }
  for (let index = 1; index < cells.length; index++)
    expect(cells[index].y).toBeGreaterThan(cells[index - 1].y)
})

test('an overwide filling cell starts at the row edge instead of clipping both sides', async () => {
  const app = await openPlayground('../sliders/App.tsx', { view: 'size' }, { width: 180 })
  await app.waitFor('id:example-size')
  const row = bounds(app, 'id:example-size')
  const subject = bounds(app, 'id:subject-xs')
  // The 160pt cell floor is wider than this row, so the cell overflows it.
  expect(row.width).toBeLessThan(160)
  expect(subject.x).toBeGreaterThanOrEqual(row.x - 1)
})

test('the overflow example keeps its pills apart in a compact window', async () => {
  const app = await openPlayground('../toolbars/App.tsx', { view: 'overflow' }, { width: 420 })
  await app.waitFor('id:example-overflow')
  const row = bounds(app, 'id:example-overflow')
  const pills = ['none', 'menu', 'scroll'].map(id => bounds(app, `id:subject-${id}`))
  for (const pill of pills) {
    expect(pill.x).toBeGreaterThanOrEqual(row.x - 1)
    expect(pill.x + pill.width).toBeLessThanOrEqual(row.x + row.width + 1)
  }
  for (let i = 0; i < pills.length; i++) {
    for (let j = i + 1; j < pills.length; j++)
      expect(overlaps(pills[i], pills[j])).toBe(false)
  }
})

test('the drawer examples keep every 360pt sheet inside the stage and clear of its neighbours', async () => {
  for (const width of [1280, 420]) {
    const selection = await openPlayground('../navigation-drawer/App.tsx', { view: 'selection' }, { width, height: 900 })
    await selection.waitFor('id:example-selection')
    const stage = bounds(selection, 'id:stage')
    const drawers = ['inbox', 'starred', 'trash'].map(id => bounds(selection, `id:subject-${id}-drawer`))
    for (const drawer of drawers) {
      expect(drawer.x).toBeGreaterThanOrEqual(stage.x - 1)
      expect(drawer.x + drawer.width).toBeLessThanOrEqual(stage.x + stage.width + 1)
    }
    for (let i = 0; i < drawers.length; i++) {
      for (let j = i + 1; j < drawers.length; j++)
        expect(overlaps(drawers[i], drawers[j])).toBe(false)
    }
  }

  const variant = await openPlayground('../navigation-drawer/App.tsx', { view: 'variant' }, { width: 420, height: 900 })
  await variant.waitFor('id:example-variant')
  const stage = bounds(variant, 'id:stage')
  const drawers = ['standard', 'dismissible'].map(id => bounds(variant, `id:subject-${id}-drawer`))
  for (const drawer of drawers) {
    expect(drawer.x).toBeGreaterThanOrEqual(stage.x - 1)
    expect(drawer.x + drawer.width).toBeLessThanOrEqual(stage.x + stage.width + 1)
  }
  expect(overlaps(drawers[0], drawers[1])).toBe(false)
})

test('a percent-sized subject fills the knob view, and a hug-sized one stays centred', async () => {
  const app = await openPlayground('../buttons/App.tsx', {}, { width: 1280 })
  const stage = bounds(app, 'id:stage')
  const before = bounds(app, 'id:subject')
  await app.press('id:expand')
  await app.waitFor('id:panel')
  await app.press('id:knob-fullWidth')
  const filled = bounds(app, 'id:subject')
  expect(filled.width).toBe(stage.width - 48)
  expect(Math.abs((before.x + before.width / 2) - (filled.x + filled.width / 2))).toBeLessThanOrEqual(1)
  await app.press('id:knob-fullWidth')
  const restored = bounds(app, 'id:subject')
  expect(restored.width).toBe(before.width)
  expect(Math.abs((restored.x + restored.width / 2) - (before.x + before.width / 2))).toBeLessThanOrEqual(1)
})

test('the pin example gives the badge a painted host box to anchor to', async () => {
  const app = await openPlayground('../badges/App.tsx', { view: 'pin' }, { width: 1280 })
  await app.waitFor('id:example-pin')
  const frame = bounds(app, 'id:subject-on-host')
  const badge = bounds(app, 'id:subject-on')
  const style = app.viewStyle('id:subject-on-host')
  expect(frame.width).toBe(64)
  expect(frame.height).toBe(64)
  expect(style?.backgroundColor).toBeDefined()
  expect(style?.backgroundColor).not.toBe(app.viewStyle('id:stage')?.backgroundColor)
  expect(badge.x).toBeGreaterThan(frame.x + frame.width / 2)
  expect(badge.y).toBeLessThan(frame.y + frame.height / 2)
})

test('a cell floor without fill is refused', () => {
  expect(() => definePlayground({
    id: 'refused',
    section: 'components',
    group: 'Actions',
    title: 'Refused',
    description: '',
    spec: '',
    knobs: ['size'],
    examples: [
      {
        id: 'size',
        title: 'Sizes',
        source: 'catalog',
        knob: 'size',
      },
    ],
  }, {
    knobs: {
      size: choice(['xs', 'sm'], 'sm'),
    },
    render: (_props, ctx) => <View testID={ctx.testID} />,
  }, { cell: 380 })).toThrow('names a cell without fill')
})
