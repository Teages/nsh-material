/**
 * SplitButton — both segments' 48dp targets on the real hit surface, and the menu's anchor on the
 * press host itself.
 *
 * Each segment is the drawn box grown by `hitSlop` (4pt for `sm`'s 40dp, 8pt for `xs`'s 32dp), so a
 * press in the ring around a segment is that segment's press. The trailing toggle is drawn after the
 * leading action, so where their rings meet in the 2dp gap the toggle wins.
 *
 * The rows that matter for the attached menu are the ones with it OPEN: pressing the toggle again
 * must close it (one toggle), pressing the leading action must fire the action AND close it, and a
 * press far outside must close it. If the overlay's anchor were outside the pressed view the toggle's
 * press would read as an outside press, dismiss, and then re-open on its own `onPress` — the panel
 * would stay up. `dismissThenToggle` below asserts it does not.
 *
 * Run: `nsh test tests/components/split-button/split-button-web-hit.test.tsx`
 *      `nsh test tests/components/split-button/split-button-web-hit.test.tsx --target web`
 *      `nsh test tests/components/split-button/split-button-web-hit.test.tsx --target macos`
 *
 * Release: a press in a ring is a down AND an up there, which is the release-inside-the-slop rule.
 * The runtime cancels a press once the pointer is more than 10pt from where it went down, so the
 * ring rows stay within it. A held press (`dragAndHold`, the playground suite's row) cannot run
 * here: that step is headless, Linux and iOS only, and no playground opens on a target host anyway.
 */

import type { App } from 'nsh/test'

import { expect, open, test } from 'nsh/test'

const FIXTURE = '../../fixtures/split-button-web-hit.tsx'

/** The fixture's caption, as numbers. */
function counts(app: App): Record<string, number> {
  const line = app.texts().find(text => text.startsWith('smAction=')) ?? ''
  const out: Record<string, number> = {}
  for (const part of line.split(' ')) {
    const [key, value] = part.split('=')
    out[key] = Number(value)
  }
  return out
}

/** Who a step reached, as the counters that moved: `xsAction+1`, two of them joined, or `none`. */
function moved(before: Record<string, number>, after: Record<string, number>): string {
  return Object.keys(after)
    .filter(key => after[key] !== before[key])
    .map(key => `${key}+${after[key] - before[key]}`)
    .join(' ') || 'none'
}

/** A layout as `x,y wxh`, for comparing boxes as one string. */
function box(layout: { x: number, y: number, width: number, height: number } | null): string {
  return layout == null
    ? 'none'
    : `${layout.x},${layout.y} ${layout.width}x${layout.height}`
}

test('both segments are drawn boxes grown by hitSlop, and the menu hangs from the toggle', async () => {
  const app = await open(FIXTURE, { clock: {}, width: 420, height: 400 })

  // The drawn boxes: the hosts are the segments (not a grown 48dp frame), and each ink layer is the
  // same box (the outlined border is 0, so the clip fills the host exactly).
  const smAction = app.layout('id:sm-action')!
  const smMenu = app.layout('id:sm-menu')!
  const xsAction = app.layout('id:xs-action')!
  const xsMenu = app.layout('id:xs-menu')!
  // The heights and the toggle's width are token rows; the action's width hugs its label, which each
  // host measures for itself, so only the row's shape is pinned.
  expect(smAction.height).toBe(40)
  expect(smMenu.width).toBe(48)
  expect(smMenu.height).toBe(40)
  expect(smMenu.x).toBe(smAction.x + smAction.width + 2)
  expect(xsAction.height).toBe(32)
  expect(xsAction.y).toBe(160)
  expect(xsMenu.width).toBe(48)
  expect(xsMenu.height).toBe(32)
  expect(xsMenu.x).toBe(xsAction.x + xsAction.width + 2)
  expect(box(app.layout('id:sm-action-face'))).toBe(box(smAction))
  expect(box(app.layout('id:sm-menu-face'))).toBe(box(smMenu))

  const rows: { name: string, actual: string }[] = []
  const states: { name: string, actual: string }[] = []
  const press = async (name: string, x: number, y: number) => {
    const before = counts(app)
    await app.press('id:area', {
      position: { x, y },
    })
    rows.push({
      name,
      actual: moved(before, counts(app)),
    })
    return rows[rows.length - 1].actual
  }
  const opened = (id: string) => `panel open=${app.shows(`id:${id}-panel`)}`
  const state = (name: string, id: string) => {
    states.push({
      name,
      actual: opened(id),
    })
  }

  // Calibration: a press on the AREA inside a segment reaches the segment on a host with a hit test;
  // headless hands it to the area the step named.
  const hitTest = await press('xs-action-box', 60, 216) === 'xsAction+1'

  if (hitTest) {
    const xs = { action: xsAction, menu: xsMenu, slop: 8 }
    const sm = { action: smAction, menu: smMenu, slop: 4 }
    // `xs` first: its panel opens over empty area, the `sm` one lands over the `xs` button.
    for (const [tag, seg] of [
      ['xs', xs],
      ['sm', sm],
    ] as const) {
      const actionMid = seg.action.x + seg.action.width / 2
      const menuMid = seg.menu.x + seg.menu.width / 2
      const bottom = seg.action.y + seg.action.height
      const ring = tag === 'xs'
        ? 5
        : 2
      const past = seg.slop + 2

      // The action's ring takes a press; past it the area does.
      expect(await press(`${tag}-action-ring`, actionMid, bottom + ring)).toBe(`${tag}Action+1`)
      expect(await press(`${tag}-action-past`, actionMid, bottom + past)).toBe('area+1')
      state(`${tag}-action-past-keeps`, tag)

      // The toggle's ring opens the menu, and the same point again closes it: ONE toggle, no
      // dismiss-then-reopen (a wrong anchor would leave the panel up).
      expect(await press(`${tag}-menu-ring`, menuMid, bottom + ring)).toBe('none')
      state(`${tag}-menu-ring-opens`, tag)
      expect(await press(`${tag}-menu-ring-again`, menuMid, bottom + ring)).toBe('none')
      state(`${tag}-menu-ring-closes`, tag)

      // The 2dp gap, 1pt past the action's right edge: the toggle's ring is drawn after and wins.
      expect(await press(`${tag}-gap`, seg.action.x + seg.action.width + 1, seg.action.y + 4)).toBe('none')
      state(`${tag}-gap-opens`, tag)

      // With the menu open: the toggle's own box toggles it shut, the leading action fires and the
      // overlay dismisses (the action is outside the toggle's anchor), and a far press dismisses.
      expect(await press(`${tag}-menu-box`, menuMid, seg.menu.y + seg.menu.height / 2)).toBe('none')
      state(`${tag}-menu-box-closes`, tag)
      expect(await press(`${tag}-menu-box-reopen`, menuMid, seg.menu.y + seg.menu.height / 2)).toBe('none')
      state(`${tag}-menu-box-reopens`, tag)
      expect(await press(`${tag}-action-while-open`, actionMid, seg.action.y + seg.action.height / 2)).toBe(`${tag}Action+1`)
      state(`${tag}-action-while-open-closed`, tag)
      expect(await press(`${tag}-far`, seg.action.x, seg.action.y - 40)).toBe('area+1')
      state(`${tag}-far-keeps`, tag)
    }
  }
  else {
    // Headless: the selectors are the wiring, and every step lands in the drawn box.
    const beforeWiring = counts(app)
    await app.press('id:sm-action')
    await app.press('id:xs-action')
    await app.press('id:xs-menu')
    await app.press('id:xs-menu')
    rows.push({
      name: 'wiring',
      actual: moved(beforeWiring, counts(app)),
    })
    expect(rows[rows.length - 1].actual).toBe('smAction+1 xsAction+1')
  }

  const expected = hitTest
    ? [
        'xs-action-box=xsAction+1',
        'xs-action-ring=xsAction+1',
        'xs-action-past=area+1',
        'xs-menu-ring=none',
        'xs-menu-ring-again=none',
        'xs-gap=none',
        'xs-menu-box=none',
        'xs-menu-box-reopen=none',
        'xs-action-while-open=xsAction+1',
        'xs-far=area+1',
        'sm-action-ring=smAction+1',
        'sm-action-past=area+1',
        'sm-menu-ring=none',
        'sm-menu-ring-again=none',
        'sm-gap=none',
        'sm-menu-box=none',
        'sm-menu-box-reopen=none',
        'sm-action-while-open=smAction+1',
        'sm-far=area+1',
      ]
    : ['xs-action-box=area+1', 'wiring=smAction+1 xsAction+1']
  expect(rows.map(row => `${row.name}=${row.actual}`).join(' ')).toBe(expected.join(' '))

  // The panel had to follow the presses that open and close it, and STAY closed on a toggle.
  const expectedStates = hitTest
    ? [
        'xs-action-past-keeps=panel open=false',
        'xs-menu-ring-opens=panel open=true',
        'xs-menu-ring-closes=panel open=false',
        'xs-gap-opens=panel open=true',
        'xs-menu-box-closes=panel open=false',
        'xs-menu-box-reopens=panel open=true',
        'xs-action-while-open-closed=panel open=false',
        'xs-far-keeps=panel open=false',
        'sm-action-past-keeps=panel open=false',
        'sm-menu-ring-opens=panel open=true',
        'sm-menu-ring-closes=panel open=false',
        'sm-gap-opens=panel open=true',
        'sm-menu-box-closes=panel open=false',
        'sm-menu-box-reopens=panel open=true',
        'sm-action-while-open-closed=panel open=false',
        'sm-far-keeps=panel open=false',
      ]
    : []
  expect(states.map(s => `${s.name}=${s.actual}`).join(' ')).toBe(expectedStates.join(' '))
})
