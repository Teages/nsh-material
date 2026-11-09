/**
 * Segmented buttons — the keyboard contract
 * (segmented-buttons/accessibility.md: "For keyboard navigation, Tab navigates
 * to the button, and arrow keys navigate between the individual segments";
 * Space/Enter select the focused segment).
 *
 * What is pinned: ONE Tab stop per group (the initial-stop RULE: the selected
 * segment for a single-select group, the first enabled one for a multi-select
 * group), Left/Right moving the focus WITHOUT selecting, disabled segments
 * skipped, and Space/Enter selecting the focused segment — all through the
 * fixture's own captions (a11y/perceivable state, not colours or geometry).
 */

import { open } from 'nsh/test'
import { expect, test } from 'vitest'

async function openKeyboardFixture() {
  return open('./tests/fixtures/segmented-button-keyboard.tsx', {
    clock: {},
    platform: 'macos',
  })
}

test('keyboard: ONE Tab stop per group, on the selected segment (single) / first enabled (multi)', async () => {
  const app = await openKeyboardFixture()
  // First Tab: the first group's ONLY stop is its selected segment ('days').
  await app.keyboard.press('tab')
  await app.keyboard.press('enter')
  await app.waitFor('text:Pick: days')
  // Second Tab: the next group's stop is its SELECTED segment — the LAST one
  // ('months'), not the first: from there a Right step clamps (no wrap) and
  // Enter keeps 'months', while a Left step reaches 'weeks' — which proves
  // where the stop was.
  await app.keyboard.press('tab')
  await app.keyboard.press('right')
  await app.keyboard.press('enter')
  await app.waitFor('text:Last: months')
  await app.keyboard.press('left')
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
  // The initial stop is the selected 'days'.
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
