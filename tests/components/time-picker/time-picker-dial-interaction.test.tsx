/**
 * TimePicker dial interactions driven through the family fixture: the keyboard
 * walk (arrows move focus around the face, Enter selects, the face is one Tab
 * stop), the label focus/hover/press cues, and the reduced-motion phase swap.
 *
 * Fixture: tests/fixtures/time-picker.tsx.
 */

import type { LayoutTreeNode } from 'nsh/test'

import { expect, open, test } from 'nsh/test'

const FIXTURE = '../../fixtures/time-picker.tsx'

function findNode(nodes: LayoutTreeNode[], testID: string): LayoutTreeNode | null {
  for (const node of nodes) {
    if (node.testID === testID)
      return node
    const found = findNode(node.children, testID)
    if (found)
      return found
  }
  return null
}

test('keyboard: arrows move focus around the minute face and Enter selects the focused number', async () => {
  for (const platform of ['macos', 'web'] as const) {
    const app = await open(FIXTURE, { clock: {}, platform })
    await app.keyboard.press('tab') // the hour toggle
    await app.keyboard.press('tab') // the minute toggle
    await app.keyboard.press('enter') // activates it: the minute face is up
    await app.keyboard.press('tab') // first minute number (00)
    await app.keyboard.press('right')
    await app.keyboard.press('enter')
    await app.waitFor('text:Value: 09:05 · Phase: minute')
    // The arrows wrap: 05 → 00 → 55.
    await app.keyboard.press('left')
    await app.keyboard.press('left')
    await app.keyboard.press('enter')
    await app.waitFor('text:Value: 09:55 · Phase: minute')
  }
})

test('keyboard: the active face is ONE Tab stop and Tab leaves it for the next control', async () => {
  const app = await open(FIXTURE, { clock: {}, platform: 'macos' })
  await app.keyboard.press('tab') // the hour toggle
  await app.keyboard.press('tab') // the minute toggle
  await app.keyboard.press('tab') // the hour face's one stop (the phase never moved)
  await app.keyboard.press('tab') // leaves the face: the fixture's Open button
  await app.keyboard.press('enter')
  await app.waitFor('id:tpdialog')
})

test('focus: a keyboard-focused number paints its focus layer', async () => {
  const app = await open(FIXTURE, { clock: {}, platform: 'web' })
  await app.hover('id:tp-caption')
  expect(app.viewStyle('id:tp-dial-minute-0')?.backgroundColor).toBeUndefined()
  await app.keyboard.press('tab') // the hour toggle
  await app.keyboard.press('tab') // the minute toggle
  await app.keyboard.press('enter') // activates it: the minute face is up
  await app.keyboard.press('tab') // the first minute number (00)
  expect(app.viewStyle('id:tp-dial-minute-0')?.backgroundColor).toBeDefined()
})

test('hover: a dial number paints its hover layer and clears it on leave', async () => {
  const app = await open(FIXTURE, { clock: {}, platform: 'web' })
  await app.hover('id:tp-caption')
  expect(app.viewStyle('id:tp-dial-hour-7')?.backgroundColor).toBeUndefined()
  await app.hover('id:tp-dial-hour-7')
  expect(app.viewStyle('id:tp-dial-hour-7')?.backgroundColor).toBeDefined()
  await app.hover('id:tp-caption')
  expect(app.viewStyle('id:tp-dial-hour-7')?.backgroundColor).toBeUndefined()
})

test('press: holding a dial number mounts its pressed ink layer', async () => {
  const app = await open(FIXTURE, { clock: {}, platform: 'web' })
  // The minute toggle's press puts the minute face up (the display fields are toggles, not inputs).
  await app.press('id:tp-minute-field')
  const before = findNode(app.layoutTree(), 'tp-dial-minute-55')!
  expect(before.children.map(child => child.type)).toEqual(['text'])
  await app.dragAndHold('id:tp-dial-minute-55', { x: 0, y: 0 }, { hold: 140 })
  const held = findNode(app.layoutTree(), 'tp-dial-minute-55')!
  expect(held.children.map(child => child.type)).toEqual(['view', 'text'])
  await app.drop()
})

test('reduced motion: selecting an hour swaps the face to minutes at once', async () => {
  const app = await open(FIXTURE, { clock: {}, platform: 'web', reducedMotion: true })
  await app.press('id:tp-dial-hour-7')
  expect(app.texts()).toContain('Value: 07:30 · Phase: minute')
  expect(app.shows('id:tp-dial-hour-7')).toBe(false)
  expect(app.shows('id:tp-dial-minute-30')).toBe(true)
})
