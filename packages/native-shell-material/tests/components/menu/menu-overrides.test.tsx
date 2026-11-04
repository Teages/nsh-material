/**
 * Override coverage for the Menu family's component tokens
 * (playground/tests/fixtures/menu-override.tsx): a theme that registers `menu`
 * retunes the PUBLIC contract's camelCase paths and the change reaches the
 * component's own consumers —
 *
 * 1. a TYPOGRAPHY column override (`listItem.labelText.size`) reaches the
 *    derived `type` aggregate AND the real label Text span, while a DIRECT
 *    aggregate override (`listItem.trailingText.type`) wins over that row's
 *    own columns (the hub's aggregate rule);
 * 2. a state-layer OPACITY row (`listItem.hover.stateLayer.opacity`) changes
 *    the row's hover composite (proven through `menuItemColors`);
 * 3. the icon-slot CONTENT rows reach the resolver the real Icons paint from;
 * 4. the house trailing-text projection stays Menu-owned;
 * 5. the focus-indicator numeric rows — unpublished NULLs by default — WIRE
 *    the ring once a theme assigns them (`menuFocusIndicator`).
 *
 * EVIDENCE BOUNDARY: headless spanStyle reads TEXT only, so the fill, the
 * Icon paints and the outline ride probe Texts bound to the same resolvers;
 * the label/trailing spans ARE the real component's Texts.
 */

import { expect, open, test } from 'nsh/test'

/**
 * The real label/trailing spans carry the overridden typography (the
 * fixture's distinctive values — a dead redirect would read the 16pt
 * body-large List row instead of the overridden 15pt).
 */
test('registered comp.list override reaches the Menu label aggregate and real span', async () => {
  const app = await open('../../../../../playground/tests/fixtures/menu-override.tsx', { clock: {} })
  await app.waitFor('id:mo-menu')
  // The aggregate the resolver reports …
  expect(app.texts()).toContain('15')
  // … and the REAL label span, with the untouched columns at the standalone
  // list's body-large (24 line, w400).
  const label = app.spanStyle('id:mo-row >> text:Override row')
  expect(label.fontSize).toBe(15)
  expect(label.fontWeight).toBe(400)
})

/**
 * A direct `type` override replaces the derived aggregate; the columns stay
 * addressable (the row's own aggregation rule: an assignment wins the leaf).
 */
test('a direct type override wins over the column-derived aggregate', async () => {
  const app = await open('../../../../../playground/tests/fixtures/menu-override.tsx', { clock: {} })
  await app.waitFor('id:mo-menu')
  const trailing = app.spanStyle('id:mo-row >> text:F2')
  expect(trailing.fontSize).toBe(18)
  // The columns were not overridden, so the weight still comes from the
  // house projection's label-large row.
  expect(trailing.fontWeight).toBe(500)
  expect(app.texts()).toContain('18')
})

test('per-state opacity and icon-content rows reach the component resolvers', async () => {
  const app = await open('../../../../../playground/tests/fixtures/menu-override.tsx', { clock: {} })
  await app.waitFor('id:mo-menu')
  // on-surface #1d1b20 @ the overridden 0.2 → #1d1b2033 (the default 0.08
  // would be #1d1b2014).
  expect(app.texts()).toContain('#1d1b2033')
  expect(app.texts()).toContain('#00ff00ff')
  expect(app.texts()).toContain('#ff00ffff')
})

test('the house trailing projection and the wired focus indication are live', async () => {
  const app = await open('../../../../../playground/tests/fixtures/menu-override.tsx', { clock: {} })
  await app.waitFor('id:mo-menu')
  // comp.menu.trailingText.color is the Menu-owned projection, not a
  // deleted list-item row.
  expect(app.spanStyle('id:mo-trailing-text >> text:trailing').color).toBe('#0000ffff')
  // The focus ring is WIRED: the two unpublished sys rows are overridden here,
  // so the component's own style builder now returns a 3pt ring offset 2pt.
  expect(app.texts()).toContain('3/2')
})
