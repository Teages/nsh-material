/**
 * Segmented buttons — the keyboard contract
 * (segmented-buttons/accessibility.md: "For keyboard navigation, Tab navigates
 * to the button, and arrow keys navigate between the individual segments";
 * Space/Enter select the focused segment).
 *
 * What is pinned: ONE Tab stop per group (accessibility.md "Initial focus":
 * the first enabled segment, selected or not, for both selection modes),
 * Left/Right moving the focus WITHOUT selecting, disabled segments skipped,
 * and Space/Enter selecting the focused segment — all through the fixture's
 * own captions (a11y/perceivable state, not colours or geometry). On web the
 * arrow must leave the DOM focus on the target, or Enter never selects it.
 */

import { expect, open, test } from 'nsh/test'

async function openKeyboardFixture() {
  return open('../../fixtures/segmented-button-keyboard.tsx', {
    clock: {},
    platform: 'macos',
  })
}

test('keyboard: ONE Tab stop per group, on the first enabled segment regardless of selection', async () => {
  const app = await openKeyboardFixture()
  // First Tab: the first group's only stop is its first segment ('days').
  await app.keyboard.press('tab')
  await app.keyboard.press('enter')
  await app.waitFor('text:Pick: days')
  // Second Tab: the next group is selected on its LAST segment ('months'),
  // but the stop is the FIRST ('days'). Enter selects it; a Right step then
  // reaches 'weeks' — which proves where the stop was.
  await app.keyboard.press('tab')
  await app.keyboard.press('enter')
  await app.waitFor('text:Last: days')
  await app.keyboard.press('right')
  await app.keyboard.press('enter')
  await app.waitFor('text:Last: weeks')
  // Third Tab: the multi-select group enters on its first enabled segment
  // ('low'); one Space selects exactly that one.
  await app.keyboard.press('tab')
  await app.keyboard.press('space')
  await app.waitFor('text:Filters: low')
})

test('keyboard: the arrows move the FOCUS but never change the selection', async () => {
  const app = await openKeyboardFixture()
  await app.keyboard.press('tab')
  // The initial stop is the first segment ('days'), which is also selected.
  await app.keyboard.press('right')
  // The disabled 'weeks' is skipped: the focus is now on 'months', while the
  // SELECTION still reads 'days' (the page selects with Space/Enter).
  expect(app.texts()).toContain('Pick: days')
  await app.keyboard.press('left')
  expect(app.texts()).toContain('Pick: days')
  // Enter then commits the segment the focus is on (back on 'days' after the
  // two-step walk — Right past the disabled one, Left back over it).
  await app.keyboard.press('enter')
  await app.waitFor('text:Pick: days')
  // One more Right + Enter reaches 'months' (the disabled middle skipped).
  await app.keyboard.press('right')
  await app.keyboard.press('enter')
  await app.waitFor('text:Pick: months')
})

test('keyboard: Space selects the focused segment in a single-select group too', async () => {
  const app = await openKeyboardFixture()
  await app.keyboard.press('tab')
  await app.keyboard.press('right')
  await app.keyboard.press('space')
  await app.waitFor('text:Pick: months')
  // Space again on an already-selected single-select segment keeps exactly
  // one id (the group is single-select, not a toggle-off set).
  await app.keyboard.press('space')
  expect(app.texts()).toContain('Pick: months')
})

test('keyboard: the projected focus ring frames the focused segment and clears on blur', async () => {
  const app = await openKeyboardFixture()
  const near = (actual: number, expected: number) => {
    expect(Math.abs(actual - expected)).toBeLessThanOrEqual(1)
  }
  // Tab lands on the first group's first segment: the ring coincides with the group's outer box
  // on the segment's outer side and with the segment edge on its square side.
  await app.keyboard.press('tab')
  await app.waitFor('id:sbk-single-focus-ring')
  const group = app.layout('id:sbk-single')!
  const first = app.layout('id:sbk-single-days')!
  const ring = app.layout('id:sbk-single-focus-ring')!
  near(ring.x, group.x)
  near(ring.y, group.y)
  near(ring.width, first.x + first.width - group.x)
  near(ring.height, group.height)
  // Move to the multi-select group's middle segment: the ring follows the focused segment.
  await app.keyboard.press('tab')
  await app.keyboard.press('tab')
  await app.waitFor('id:sbk-multi-focus-ring')
  await app.keyboard.press('right')
  await app.waitUntil(() => app.texts().includes('Filters: —')
    && app.layout('id:sbk-multi-focus-ring')?.x === app.layout('id:sbk-multi-mid')?.x)
  const multi = app.layout('id:sbk-multi')!
  const mid = app.layout('id:sbk-multi-mid')!
  const midRing = app.layout('id:sbk-multi-focus-ring')!
  near(midRing.x, mid.x)
  near(midRing.y, multi.y)
  near(midRing.width, mid.width)
  near(midRing.height, multi.height)
  // Tab out of the group blurs the segment: the projected ring is gone.
  await app.keyboard.press('tab')
  await app.waitUntil(() => !app.shows('id:sbk-multi-focus-ring'))
})

test('keyboard: on web, an arrow keeps focus so Enter selects that segment', async () => {
  const app = await open('../../fixtures/segmented-button-keyboard.tsx', {
    clock: {},
    platform: 'web',
  })
  await app.keyboard.press('tab')
  // Right skips the disabled middle segment. Enter must select 'months';
  // a dropped DOM focus would leave the selection on 'days'.
  await app.keyboard.press('right')
  await app.keyboard.press('enter')
  await app.waitFor('text:Pick: months')
})
