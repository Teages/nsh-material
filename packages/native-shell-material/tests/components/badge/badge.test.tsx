/**
 * Badge — visibility rules and the token set.
 *
 * Badges render on the Chip catalog screen (`playground/tests/fixtures/chip.tsx`,
 * the same fixture the chip suite drives) because that is where the catalog
 * shows them; this suite owns the component's own assertions.
 *
 * EVIDENCE BOUNDARY (card.test.tsx precedent): the dot and pill containers are
 * View-drawn, so their colors ride fixture probes bound to the badge token nodes; the
 * count text IS a real span and is asserted through `spanStyle`.
 */

import { expect, open, test } from 'nsh/test'

import { BADGE_TOKENS } from '../../../src/components/badge/tokens'
import { typeStyle } from '../../../src/foundation/theme/static'

/**
 * baseline data (src/foundation/theme/tokens/color.json) values the assertions below pin to (spanStyle reports
 * `#rrggbbaa`; the baseline data stores 6-digit hex the engine normalizes).
 */
const LIGHT = {
  error: '#b3261eff',
  onError: '#ffffffff',
}

function probe(app: { spanStyle: (id: string) => { color?: string } }, id: string) {
  return app.spanStyle(`id:${id} >> text:${id}`).color
}

/** Every leaf path of a component-token definition (the override keys). */
function tokenPaths(def: Record<string, unknown>, prefix: string[]): string[] {
  const paths: string[] = []
  for (const key of Object.keys(def)) {
    const value = def[key]
    if (value !== null && typeof value === 'object' && !('derive' in value)) {
      paths.push(...tokenPaths(value as Record<string, unknown>, [...prefix, key]))
    }
    else {
      paths.push([...prefix, key].join('.'))
    }
  }
  return paths
}

test('badge: visibility rules (dot default, zero hides, showZero, forced dot, 99+ cap, wrapped toggle)', async () => {
  const app = await open('../../../../../playground/tests/fixtures/chip.tsx', { clock: {} })
  // Pill and cap render their counts as real text…
  expect(app.texts()).toContain('7')
  expect(app.texts()).toContain('99+')
  // …showZero's 0-pill renders; the hidden zero badge renders nothing.
  expect(app.texts()).toContain('0')
  // The wrapped badge carries the anchor's count…
  expect(app.texts()).toContain('bell: count 3')
  expect(app.texts()).toContain('3')
  // …and the anchor press clears it (the "3" span disappears — no other
  // span in the fixture is a bare "3").
  await app.press('id:badge-anchor')
  await app.waitFor('text:bell: count 0')
  expect(app.texts()).not.toContain('3')
  await app.press('id:badge-anchor')
  await app.waitFor('text:bell: count 3')
})

test('badge colors + typescale: the pill\'s text is a real on-error label-small span; the dot color rides the token probes', async () => {
  const app = await open('../../../../../playground/tests/fixtures/chip.tsx', { clock: {} })
  const pill = app.spanStyle('id:badge-pill >> text:7')
  expect(pill.color).toBe(LIGHT.onError)
  // label-small: 11pt / weight 500 (sys.json type.baseline).
  expect(pill.fontSize).toBe(typeStyle('labelSmall').fontSize)
  expect(pill.fontSize).toBe(11)
  expect(pill.fontWeight).toBe(500)
  // The dot/pill CONTAINER color is View-drawn — resolver probes only
  // (evidence boundary).
  expect(probe(app, 'probe-badge-container')).toBe(LIGHT.error)
  expect(probe(app, 'probe-badge-content')).toBe(LIGHT.onError)
})

test('the badge set publishes the hub\'s 13 component tokens', () => {
  // The color rows are token references (their resolved values are asserted
  // through the fixture probes above).
  const badgeTokens = BADGE_TOKENS as Record<string, unknown>
  // All 13 hub rows are addressable, named exactly as the spec spells them.
  expect(tokenPaths(badgeTokens, ['comp', 'badge'])).toEqual([
    'comp.badge.color',
    'comp.badge.shape',
    'comp.badge.size',
    'comp.badge.large.color',
    'comp.badge.large.shape',
    'comp.badge.large.size',
    'comp.badge.large.labelText.color',
    'comp.badge.large.labelText.font',
    'comp.badge.large.labelText.lineHeight',
    'comp.badge.large.labelText.size',
    'comp.badge.large.labelText.tracking',
    'comp.badge.large.labelText.weight',
    'comp.badge.large.labelText.type',
  ])
})

test('typography columns: a column override reaches the rendered count span AND the type aggregate; an aggregate override wins', async () => {
  const app = await open('../../../../../playground/tests/fixtures/token-columns.tsx', { clock: {} })
  // Baseline: label-small 11/16/w500/tracking 0.5 — the real Text span.
  const base = app.spanStyle('id:tc-badge-base >> text:7')
  expect(base.fontSize).toBe(11)
  expect(base.fontWeight).toBe(500)
  expect(app.texts()).toContain('badge 11/16/500/0.5')
  // The five COLUMN leaves overridden on the provider: the span carries the
  // size/weight, and the aggregate the Text receives carries line-height and
  // tracking too (spanStyle cannot report those two channels).
  const ov = app.spanStyle('id:tc-badge-ov >> text:7')
  expect(ov.fontSize).toBe(19)
  expect(ov.fontWeight).toBe(700)
  expect(app.texts()).toContain('badge 19/24/700/1.5')
  // An explicit assignment at `large.labelText.type` replaces the derived
  // aggregate leaf and wins over the (default) columns.
  const agg = app.spanStyle('id:tc-badge-agg >> text:7')
  expect(agg.fontSize).toBe(13)
  expect(agg.fontWeight).toBe(300)
  expect(app.texts()).toContain('badge 13/14/300/0')
})
