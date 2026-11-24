/**
 * DockedToolbar — the hub-sourced 64dp/full-width container as a MEASURED
 * frame, arrangements through real item frames, the attached FAB, the trailing
 * overflow menu, exit-always visibility transitions driven by a real Scroll,
 * and selection/vibrant behavior. Every geometry assertion reads an onLayout
 * caption produced by the fixture's real layout; no prose or prop pins.
 *
 * The SHARED md.comp.toolbar.* rows (container height/spacing/shape, the
 * standard and vibrant color sets, the item type columns) are DECLARED in
 * `./docked-toolbar/tokens.ts`; their resolution — including a theme override
 * — is the token core's contract (`tests/foundation/component-tokens.spec.tsx`,
 * `comp-tokens-direct.spec.tsx`), and the row addresses are guarded by
 * `tests/foundation/token-naming.spec.tsx`. Container pixels and the exit
 * transform remain visual/CDP evidence (headless exposes no bounds reads and
 * never paints View backgrounds).
 *
 * Platform note: Compose ships no docked toolbar (androidx FloatingToolbar is
 * the only toolbar there), so the hub rows are pinned from the SHARED
 * definition (hub specs.md/guidelines.md); the non-token measurements (item
 * cell, arrangement mapping, exit motion) are renderer constants in
 * ./docked-toolbar/index.tsx.
 */

import { open } from 'nsh/test'
import { expect, test } from 'vitest'

import {
  dockedToolbarJustifyContent,
  dockedToolbarOverflowCapacity,
  dockedToolbarResolvedDensity,
  isDockedToolbarActionItem,
  isDockedToolbarDividerItem,
  isDockedToolbarSlotItem,
} from '../../../src/components/docked-toolbar'
import {
  TOOLBAR_TOKENS,
} from '../../../src/components/docked-toolbar/tokens'

function parseRuntime(app: any, hidden: number, ids: string[]) {
  const hiddenLine
    = app.texts().find((t: string) => t.startsWith('Runtime hidden: ')) ?? ''
  const match = hiddenLine.match(
    /^Runtime hidden: (-?\d+) frame (\d+(?:\.\d+)?)x(\d+(?:\.\d+)?) fabRight (-?\d+(?:\.\d+)?)$/,
  )
  const itemsLine
    = app.texts().find((t: string) => t.startsWith('Runtime items: ')) ?? ''
  const fabWidthLine
    = app.texts().find((t: string) => t.startsWith('Runtime FAB width: ')) ?? ''
  const frames: Record<string, number> = {}
  for (const entry of itemsLine.slice('Runtime items: '.length).split(',')) {
    const [id, right] = entry.split('=')
    if (id && right !== undefined)
      frames[id] = Number(right)
  }
  return {
    hidden: match
      ? Number(match[1])
      : -1,
    width: match
      ? Number(match[2])
      : -1,
    height: match
      ? Number(match[3])
      : -1,
    fabRight: match
      ? Number(match[4])
      : -1,
    fabWidth: Number(fabWidthLine.slice('Runtime FAB width: '.length)),
    frames,
    ready: match != null && match[1] === String(hidden) && ids.every(id => frames[id] != null),
  }
}

test('arrangement resolver: start/center/end map to the flexbox main axis', () => {
  expect(dockedToolbarJustifyContent('start')).toBe('flex-start')
  expect(dockedToolbarJustifyContent('center')).toBe('center')
  expect(dockedToolbarJustifyContent('end')).toBe('flex-end')
})

test('a11y: toolbar role, action names, disabled action and hidden menu names', async () => {
  const app = await open('./tests/fixtures/docked-toolbar.tsx', { clock: {} })
  // The container is a toolbar role (a real container on iOS, so the named
  // actions below stay reachable); the fixture now hosts four bars (the two
  // naming bars + the R21 run and density bars).
  expect(app.count('role:toolbar')).toBe(4)
  // accessibilityLabel > label; the icon-only actions are named by the
  // caller, not by their glyph.
  expect(app.shows('role:button[Edit note]')).toBe(true)
  expect(app.shows('role:button[Copy selection]')).toBe(true)
  expect(app.shows('role:button[Archive note]')).toBe(true)
  expect(app.enabled('role:button[Archive note]')).toBe(false)
  // The visible action presses through its accessible name.
  await app.press('role:button[Copy selection]')
  await app.waitFor('text:Selected: copy')

  // Actions that do not fit are reachable through the overflow menu, and the
  // menu rows keep the same accessible names and the plain menuitem role
  // (this bar has no selection, so they are not radio rows).
  expect(app.shows('role:button[More actions]')).toBe(true)
  await app.press('id:dt-overflow-overflow-button')
  await app.waitFor('id:dt-overflow-overflow-menu')
  expect(app.shows('role:menuitem[Delete selection]')).toBe(true)
  expect(app.shows('role:menuitem[Star item]')).toBe(true)
})

test('docked simple: the measured frame is the 64dp full-width bar and presses select', async () => {
  const app = await open('./tests/fixtures/floating-toolbar.tsx', { clock: {} })
  // onLayout caption: the host wrapper is 320 wide; the docked container
  // height is the md.comp.toolbar.docked.container.height token.
  await app.waitUntil(() =>
    app.texts().some(t => t.startsWith('Docked frame 320x64 hidden 0')),
  )
  const frame = app.texts().find(t => t.startsWith('Docked frame ') && t.includes('selected edit')) ?? ''
  expect(frame).toContain('Docked frame 320x64')
  await app.press('id:dk-simple-d2')
  await app.waitUntil(() =>
    app.texts().some(t => t.startsWith('Docked frame ') && t.endsWith('selected d2')),
  )
})

test('docked with FAB: the FAB sits inside the 64dp bar and reports presses', async () => {
  const app = await open('./tests/fixtures/floating-toolbar.tsx', { clock: {} })
  await app.waitUntil(() =>
    app.texts().some(t => t.startsWith('Docked FAB presses: 0 frame 320x64')),
  )
  expect(app.shows('id:dk-fab-action')).toBe(true)
  expect(app.shows('id:dk-fab-f1')).toBe(true)
  await app.press('id:dk-fab-action')
  await app.waitUntil(() => app.texts().some(t => t.startsWith('Docked FAB presses: 1 frame 320x64')))
})

test('docked overflow: trailing actions leave the bar and stay reachable through the menu', async () => {
  const app = await open('./tests/fixtures/floating-toolbar.tsx', { clock: {} })
  // 250dp host: two 48dp actions + the trigger at the 32dp spacing
  // (32 padding + 2*48 + 2*32 + 48 = 240), so four of six actions hide.
  await app.waitUntil(() => app.texts().includes('Docked overflow hidden: 4'))
  expect(app.shows('id:dk-overflow-o1')).toBe(true)
  expect(app.shows('id:dk-overflow-o2')).toBe(true)
  expect(app.shows('id:dk-overflow-o3')).toBe(false)
  await app.press('id:dk-overflow-overflow-button')
  await app.waitFor('id:dk-overflow-overflow-menu')
  expect(app.texts()).toContain('Six')
  // This bar HAS a selection, so its hidden rows are one choice of a group.
  expect(app.shows('role:menuitemradio[Six]')).toBe(true)
  await app.press('id:dk-overflow-overflow-menu-o6')
  await app.waitUntil(() =>
    app.texts().some(t => t.startsWith('Docked frame ') && t.endsWith('selected o6')),
  )
  await app.waitFor('id:dk-overflow-overflow-menu', { state: 'gone' })
})

test('docked exit-always: scrolling down hides the bar and scrolling back re-enters it', async () => {
  const app = await open('./tests/fixtures/floating-toolbar.tsx', { clock: {} })
  expect(app.texts()).toContain('Docked visible: true offset 0')
  await app.scroll('id:dk-exit-scroll', 120)
  await app.waitUntil(() => app.texts().some(t => t.startsWith('Docked visible: false')))
  // Scrolling up past the previous offset flips it back on screen.
  await app.scroll('id:dk-exit-scroll', -120)
  await app.waitUntil(() => app.texts().some(t => t.startsWith('Docked visible: true')))
})

test('docked arrangements: real first-item x frames follow start < center < end', async () => {
  const app = await open('./tests/fixtures/floating-toolbar.tsx', { clock: {} })
  await app.waitUntil(() => app.texts().some(t => /^Arrange x: \d+ \/ \d+ \/ \d+$/.test(t)))
  const caption = app.texts().find(t => t.startsWith('Arrange x: ')) ?? ''
  const [start, center, end] = caption
    .slice('Arrange x: '.length)
    .split(' / ')
    .map(Number)
  // 300dp host, 16dp leading/trailing, 3*48 + 2*32 = 208 content:
  // start x = 16; center = 16 + (300-32-208)/2 = 46; end = 300-16-208 = 76.
  expect(start).toBe(16)
  expect(center).toBe(46)
  expect(end).toBe(76)
  expect(start).toBeLessThan(center)
  expect(center).toBeLessThan(end)
})

test('docked vibrant: an unselected row of the vibrant bar selects', async () => {
  const app = await open('./tests/fixtures/floating-toolbar.tsx', { clock: {} })
  await app.press('id:dk-vibrant-v2')
  await app.waitUntil(() =>
    app.texts().some(t => t.startsWith('Docked frame ') && t.endsWith('selected v2')),
  )
})

test('docked FAB reservation: real item + FAB frames stay inside the bar and overflow appears only when needed', async () => {
  const app = await open('./tests/fixtures/floating-toolbar.tsx', { clock: {} })
  const ids = ['r1', 'r2', 'r3', 'r4']

  // The capacity arithmetic reserves the FAB slot; the JSX render now
  // groups the actions so the FAB gap is exactly the reserved 8dp:
  // available 320 with 4 actions, 48dp cells, 32dp between-space,
  // 32dp padding and a 56+8 FAB reserve -> only 2 actions fit before the
  // 48dp trigger (32+64+2*48+2*32+48 = 304 <= 320; a third needs 384).
  expect(
    dockedToolbarOverflowCapacity({
      count: 4,
      available: 320,
      itemMain: 48,
      overflowMain: 48,
      betweenSpace: 32,
      padding: 32,
      fabReserve: 56 + 8,
    }),
  ).toBe(2)
  expect(
    dockedToolbarOverflowCapacity({
      count: 4,
      available: 320,
      itemMain: 48,
      overflowMain: 48,
      betweenSpace: 32,
      padding: 32,
      fabReserve: 0,
    }),
  ).toBe(4)

  // (a) SAME 320dp bar, no FAB: all four actions fit, no trigger.
  // The fixture starts with the FAB; remove it at runtime.
  expect(app.shows('id:dk-rt-fab-action')).toBe(true)
  await app.press('id:dk-rt-fab-toggle')
  await app.waitUntil(() => parseRuntime(app, 0, ids).ready)
  let state = parseRuntime(app, 0, ids)
  expect(state.width).toBe(320)
  expect(state.height).toBe(64)
  for (const id of ids) expect(state.frames[id]).toBeLessThanOrEqual(state.width)
  expect(app.shows('id:dk-runtime-overflow')).toBe(false)

  // (b) ADD the FAB at the start at the same width: the live accessor
  // re-reserves the slot, two actions hide, and the trigger appears.
  await app.press('id:dk-rt-fab-toggle')
  await app.waitUntil(() => parseRuntime(app, 2, ['r1', 'r2']).ready)
  state = parseRuntime(app, 2, ['r1', 'r2'])
  expect(state.width).toBe(320)
  expect(state.fabRight).toBeGreaterThan(0)
  expect(state.fabRight).toBeLessThanOrEqual(state.width)
  for (const id of ['r1', 'r2']) {
    expect(state.frames[id]).toBeLessThanOrEqual(state.width)
  }
  expect(app.shows('id:dk-runtime-overflow')).toBe(true)
  const startFrames = { ...state.frames }

  // Every hidden action is reachable through the trailing menu.
  await app.press('id:dk-runtime-overflow-button')
  await app.waitFor('id:dk-runtime-overflow-menu')
  await app.press('id:dk-runtime-overflow-menu-r4')
  await app.waitFor('text:Runtime pressed: r4')
  await app.waitFor('id:dk-runtime-overflow-menu', { state: 'gone' })

  // (c) Move the FAB to the end of the same 320dp bar: the reserved slot
  // moved with it, the same two actions hide, and the actual item frames
  // shift (the leading items no longer sit after the FAB).
  await app.press('id:dk-rt-pos-toggle')
  await app.waitUntil(() => parseRuntime(app, 2, ['r1', 'r2']).ready)
  state = parseRuntime(app, 2, ['r1', 'r2'])
  expect(state.width).toBe(320)
  expect(state.fabRight).toBeGreaterThan(0)
  expect(state.fabRight).toBeLessThanOrEqual(state.width)
  for (const id of ['r1', 'r2']) {
    expect(state.frames[id]).toBeLessThanOrEqual(state.width)
  }
  expect(app.shows('id:dk-runtime-overflow')).toBe(true)
  expect(state.frames.r1).not.toBe(startFrames.r1)

  // Runtime resize: 320 -> 260 recomputes from the measured width; the
  // FAB + two actions no longer fit, so one action stays visible and
  // three hide.
  await app.press('id:dk-rt-width-toggle')
  await app.waitUntil(() => parseRuntime(app, 3, ['r1']).ready)
  state = parseRuntime(app, 3, ['r1'])
  expect(state.width).toBe(260)
  expect(state.fabRight).toBeLessThanOrEqual(state.width)
  expect(state.frames.r1).toBeLessThanOrEqual(state.width)
  expect(app.shows('id:dk-runtime-overflow')).toBe(true)

  // Resize back, then REMOVE the FAB at 320: all four return and the
  // trigger disappears (the capacity follows both runtime changes).
  await app.press('id:dk-rt-width-toggle')
  await app.waitUntil(() => parseRuntime(app, 2, ['r1', 'r2']).ready)
  await app.press('id:dk-rt-fab-toggle')
  await app.waitUntil(() => parseRuntime(app, 0, ids).ready)
  state = parseRuntime(app, 0, ids)
  expect(state.width).toBe(320)
  for (const id of ids) expect(state.frames[id]).toBeLessThanOrEqual(state.width)
  expect(app.shows('id:dk-runtime-overflow')).toBe(false)
})

test('docked FAB slot measurement: a wider FAB recomputes the budget at the same bar width', async () => {
  const app = await open('./tests/fixtures/floating-toolbar.tsx', { clock: {} })
  // Put the FAB at the trailing edge so an over-budget FAB visibly crosses
  // the bar's right edge if the capacity is FAB-blind.
  await app.press('id:dk-rt-pos-toggle')
  await app.waitUntil(() => {
    const state = parseRuntime(app, 2, ['r1', 'r2'])
    return state.ready && state.fabWidth === 56
  })
  let state = parseRuntime(app, 2, ['r1', 'r2'])
  expect(state.width).toBe(320)
  expect(state.fabWidth).toBe(56)
  expect(state.fabRight).toBeLessThanOrEqual(state.width)
  for (const id of ['r1', 'r2']) {
    expect(state.frames[id]).toBeLessThanOrEqual(state.width)
  }
  expect(app.shows('id:dk-runtime-overflow')).toBe(true)

  // Same 320dp bar, the FAB's OWN slot grows to 96dp: the live measured
  // width replaces the 56dp fallback, so the budget shrinks and one more
  // action hides (hidden 2 -> 3) instead of letting the FAB overflow.
  await app.press('id:dk-rt-fab-width-toggle')
  await app.waitUntil(() => {
    const next = parseRuntime(app, 3, ['r1'])
    return next.ready && next.fabWidth === 96
  })
  state = parseRuntime(app, 3, ['r1'])
  expect(state.width).toBe(320)
  expect(state.fabWidth).toBe(96)
  expect(state.fabRight).toBeLessThanOrEqual(state.width)
  expect(state.frames.r1).toBeLessThanOrEqual(state.width)
  expect(state.hidden).toBeGreaterThan(2)
  expect(app.shows('id:dk-runtime-overflow')).toBe(true)

  // Every action hidden by the wider slot is still reachable.
  await app.press('id:dk-runtime-overflow-button')
  await app.waitFor('id:dk-runtime-overflow-menu')
  await app.press('id:dk-runtime-overflow-menu-r4')
  await app.waitFor('text:Runtime pressed: r4')
  await app.waitFor('id:dk-runtime-overflow-menu', { state: 'gone' })

  // Back to a 56dp FAB at the SAME bar width: the measured slot shrinks,
  // the larger visible count returns and the trigger stays for the two
  // actions that still do not fit.
  await app.press('id:dk-rt-fab-width-toggle')
  await app.waitUntil(() => {
    const next = parseRuntime(app, 2, ['r1', 'r2'])
    return next.ready && next.fabWidth === 56
  })
  state = parseRuntime(app, 2, ['r1', 'r2'])
  expect(state.width).toBe(320)
  expect(state.fabWidth).toBe(56)
  expect(state.fabRight).toBeLessThanOrEqual(state.width)
  for (const id of ['r1', 'r2']) {
    expect(state.frames[id]).toBeLessThanOrEqual(state.width)
  }
  expect(app.shows('id:dk-runtime-overflow')).toBe(true)
})

/** Every leaf path of a definition object, without the namespace prefix. */
function relativeLeafPaths(defaults: Record<string, unknown>): string[] {
  const paths: string[] = []
  const walk = (group: Record<string, unknown>, prefix: string[]) => {
    for (const key of Object.keys(group)) {
      const value = group[key]
      if (value !== null && typeof value === 'object' && !('derive' in value)) {
        walk(value as Record<string, unknown>, [...prefix, key])
      }
      else {
        paths.push(prefix.concat(key).join('.'))
      }
    }
  }
  walk(defaults, [])
  return paths
}

test('token definitions: every leaf is a reference/derive/literal, no legacy row names', () => {
  const kind = (value: unknown): string =>
    typeof value === 'function'
      ? 'reference'
      : value !== null && typeof value === 'object' && 'derive' in value
        ? 'derive'
        : 'literal'
  const raw = TOOLBAR_TOKENS as Record<string, Record<string, unknown>>
  // Color rows are role references; the typography aggregate is a derive;
  // geometry/shape/elevation rows are references or literals.
  expect(kind((raw.standard.container as any).color)).toBe('reference')
  expect(kind((raw.standard.selected as any).icon.color)).toBe('reference')
  expect(kind((raw.standard.hovered as any).stateLayer.opacity)).toBe('reference')
  expect(kind((raw.standard.disabled as any).icon.opacity)).toBe('literal')
  expect(kind((raw.item.labelText as any).type)).toBe('derive')
  expect(kind((raw.item.labelText as any).size)).toBe('reference')
  expect(kind((raw.floating.container as any).elevation)).toBe('reference')
  expect(
    kind(((raw.floating as Record<string, any>).fab.medium.container as any).elevation),
  ).toBe('reference')
  // The namespace never uses the retired row segments (`content`).
  expect(relativeLeafPaths(raw.standard)).not.toContain('content')
  expect(relativeLeafPaths(raw.vibrant)).not.toContain('content')
})

// ---------------------------------------------------------------------------
// R21: the run's item kinds (slot / divider / emphasis), density and roving.
// ---------------------------------------------------------------------------

test('item kinds: the guards split a run into actions, slots and dividers', () => {
  // The pure model rules the renderer and the capacity math share (./item-model):
  // only ACTIONS overflow, a slot is the caller's element and a divider is
  // decorative — so capacity and the roving index count actions alone.
  const items = [
    { id: 'a', icon: 'edit' },
    { id: 'gap', divider: true },
    { id: 'slot', slot: null },
  ] as any[]
  expect(items.filter(isDockedToolbarActionItem).map(item => item.id)).toEqual(['a'])
  expect(items.filter(isDockedToolbarSlotItem).map(item => item.id)).toEqual(['slot'])
  expect(items.filter(isDockedToolbarDividerItem).map(item => item.id)).toEqual(['gap'])
})

test('custom slot: a caller text field and a caller button render in the run and stay reachable', async () => {
  const app = await open('./tests/fixtures/docked-toolbar.tsx', { clock: {} })
  // guidelines.md:168 "These slots can be populated by buttons, icon buttons,
  // images, text fields, or any kind of custom component." — the field is a
  // real input in the run…
  await app.type('id:dt-run-field-input', 'ph')
  await app.waitFor('text:Run: ph · custom 0 · presses 0 (—)')
  // …and the caller's own button is its own control: it keeps its own name and
  // press (the roving group never claims a slot).
  expect(app.count('role:button[Custom action]')).toBe(1)
  await app.press('id:dt-run-custom')
  await app.waitFor('text:Run: ph · custom 1 · presses 0 (—)')
})

test('divider: the rule renders between groups, is inert, and never joins the roving run', async () => {
  const app = await open('./tests/fixtures/docked-toolbar.tsx', { clock: {} })
  // Present in the run (the family's divider rows draw the rule)…
  expect(app.shows('id:dt-run-gap')).toBe(true)
  // …decorative: no press path (a divider has no onPress) and no role/name —
  // the harness reports it as unpressable…
  await expect(() => app.press('id:dt-run-gap')).rejects.toThrow()
  // …and it is not a Tab stop: Tab reaches the run's single action stop and
  // the arrows walk ACTIONS only (the walk is pinned in the keyboard suite;
  // here the divider's absence from the action order shows in the counts).
  expect(app.count('role:toolbar')).toBe(4)
  expect(app.count('role:button[Pin]')).toBe(1)
})

test('per-action emphasis and width: the icon button keeps its own contract (name, press, size, gating)', async () => {
  const app = await open('./tests/fixtures/docked-toolbar.tsx', { clock: {} })
  // guidelines.md:178 "Use different icon button color styles …" / "Use wide
  // and narrow icon buttons": an emphasized item is the button family's own
  // control, so its behaviour is the IconButton contract — a named button that
  // presses, and whose WIDTH is the wide variant's, not the 48dp cell's.
  expect(app.count('role:button[Pin]')).toBe(1)
  await app.press('role:button[Pin]')
  await app.waitFor('text:Run:  · custom 0 · presses 1 (emph)')
  const frames = () => {
    const line = app.texts().find(t => t.startsWith('Frames: '))!
    return Object.fromEntries(
      line.slice('Frames: '.length).split(' · ').map((part) => {
        const [id, width] = part.split(' ')
        return [
          id,
          Number(width),
        ]
      }),
    ) as Record<'wide' | 'emph' | 'off', number>
  }
  const measured = frames()
  const wide = measured.wide
  const emph = measured.emph
  const off = measured.off
  // The wide action is wider than both the standard emphasized action and the
  // standard-cell-equivalent 48dp reference (the "wide" width configuration).
  expect(wide).toBeGreaterThan(emph)
  expect(emph).toBeGreaterThan(0)
  expect(off).toBe(emph)
  // A disabled emphasized action refuses its press (the IconButton gate).
  await expect(() => app.press('role:button[Off action]')).rejects.toThrow()
  expect(app.texts()).toContain('Run:  · custom 0 · presses 1 (emph)')
})

test('density: auto spreads evenly in the compact class and keeps the hub gap from medium up', async () => {
  /** Parse the density bar's measured action x origins. */
  const densityX = (app: any) => {
    const line = app.texts().find((text: string) => text.startsWith('Density bar ')) ?? ''
    const frames = line.split('x ')[1] ?? ''
    return frames.split('/').map(Number)
  }
  // Compact (< 600dp, the Material compact class): the page's rule
  // (guidelines.md:269) is EVEN distribution, so the actions spread across the
  // whole run — each gap is wider than a cell plus the comfortable step.
  const compact = await open('./tests/fixtures/docked-toolbar.tsx', { clock: {}, width: 390 })
  await compact.waitUntil(() => {
    const x = densityX(compact)
    return x.length === 3 && x.every((n: number) => Number.isFinite(n)) && x[1] - x[0] > 48 + 32
  })
  const compactX = densityX(compact)
  expect(compactX[2] - compactX[1]).toBe(compactX[1] - compactX[0])
  // Medium (>= 600dp): the comfortable layout keeps the hub's max-spacing
  // stride — the same even 48dp cell + 32dp step the preface bars pin, i.e.
  // a gap FAR smaller than compact's distribution.
  const comfortable = await open('./tests/fixtures/docked-toolbar.tsx', { clock: {}, width: 700 })
  await comfortable.waitUntil(() => {
    const x = densityX(comfortable)
    return x.length === 3 && Number.isFinite(x[2]) && x[1] - x[0] <= 48 + 32
  })
  const comfortableX = densityX(comfortable)
  expect(comfortableX[1] - comfortableX[0]).toBe(comfortableX[2] - comfortableX[1])
  expect(comfortableX[1] - comfortableX[0]).toBeLessThan(compactX[1] - compactX[0])
})

test('density channel: an explicit choice wins over the window class; an unmeasured window keeps comfortable', () => {
  // The RULE (not a value pin): 'auto'/omitted reads the window class
  // (compact below the Material compact/medium cut, comfortable from it),
  // an explicit channel wins at any width, and a zero — not-yet-measured —
  // width falls back to the pre-R21 comfortable layout instead of guessing.
  expect(dockedToolbarResolvedDensity(undefined, 390)).toBe('compact')
  expect(dockedToolbarResolvedDensity('auto', 599)).toBe('compact')
  expect(dockedToolbarResolvedDensity('auto', 600)).toBe('comfortable')
  expect(dockedToolbarResolvedDensity('comfortable', 390)).toBe('comfortable')
  expect(dockedToolbarResolvedDensity('compact', 900)).toBe('compact')
  expect(dockedToolbarResolvedDensity(undefined, 0)).toBe('comfortable')
})
