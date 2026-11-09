/**
 * Divider — the two orientation frames, the inset-margin rules and the catalog
 * demo.
 *
 * `comp.divider.color` and `comp.divider.thickness` are DECLARED in
 * `src/components/divider/tokens.ts`; that declaration IS the specification,
 * so nothing here re-resolves `comp.divider.color → md.sys.color.outlineVariant
 * → #hex` (the token core owns resolution:
 * `tests/foundation/component-tokens.spec.tsx`, `material-theme.spec.tsx`) and
 * the row addresses are walked once, globally, by
 * `tests/foundation/token-naming.spec.tsx`. The painted rule stays with
 * `tools/catalog-visual.mts`.
 *
 * What is left is what a declaration cannot answer: the frame the component
 * derives per orientation from the thickness it reads (androidx
 * VerticalDivider's `fillMaxHeight().width(thickness)` → `alignSelf:"stretch"`,
 * Compose's `fillMaxHeight` needing bounded constraints the same way), the
 * four inset-margin rules (pure math, no theme read), and that the rules stay
 * decorative (no role, no label, no Tab stop) when mounted. The rendered
 * stretch itself (alignSelf against a row parent) is not headlessly
 * measurable — the catalog mount plus inspection covers it.
 */

import { open } from 'nsh/test'
import { expect, test } from 'vitest'

import { dividerInsetMargins, dividerOrientationStyle } from '../../../src/components/divider'

test('orientation layout: vertical maps to a full-height 1dp column, horizontal to a 1dp row', () => {
  // The helper takes the thickness the component reads from its token and
  // returns the frame: the same helper with another thickness (a stub input)
  // transposes both orientations, which is the component's branch, not a token
  // read.
  expect(dividerOrientationStyle('vertical', 1)).toEqual({ width: 1, alignSelf: 'stretch' })
  // The default and the explicit horizontal stay the legacy row.
  expect(dividerOrientationStyle(undefined, 1)).toEqual({ height: 1 })
  expect(dividerOrientationStyle('horizontal', 1)).toEqual({ height: 1 })
  expect(dividerOrientationStyle('vertical', 3)).toEqual({ width: 3, alignSelf: 'stretch' })
  expect(dividerOrientationStyle(undefined, 3)).toEqual({ height: 3 })
  expect(dividerOrientationStyle('horizontal', 3)).toEqual({ height: 3 })
})

test('divider: the inset margins follow the hub measurements (pure data helper)', () => {
  // dividerInsetMargins is pure math (no theme reads) — safe to call from test
  // code.
  expect(dividerInsetMargins(undefined)).toEqual({ marginLeft: 0, marginRight: 0 })
  expect(dividerInsetMargins('none')).toEqual({ marginLeft: 0, marginRight: 0 })
  // "start" = the hub's inset (left 16 / right 0).
  expect(dividerInsetMargins('start')).toEqual({ marginLeft: 16, marginRight: 0 })
  // "both" = the hub's middle-inset (16/16).
  expect(dividerInsetMargins('both')).toEqual({ marginLeft: 16, marginRight: 16 })
  // "end" = the recorded mirror (0/16 — no explicit hub row).
  expect(dividerInsetMargins('end')).toEqual({ marginLeft: 0, marginRight: 16 })
})

test('a11y: the divider is decorative — no role, no label and no Tab stop', async () => {
  // accessibility.md: "Dividers are decorative elements, which have no
  // contrast minimums." The rule is a plain View (no role, label, pressable
  // or focusable), so it stays out of the tree and the Tab order. The exact
  // text list also proves no rule contributes a label.
  const app = await open('./tests/fixtures/divider.tsx', { clock: {}, platform: 'macos' })
  expect(app.count('role:button')).toBe(2)
  expect(app.texts()).toEqual([
    'Pressed: none',
    'Before',
    'Left',
    'Right',
    'After',
  ])

  // The first Tab lands on "Before"; the second must skip every rule and land
  // on "After". If a divider took a stop, the second Enter would press
  // nothing and "Pressed: before" would remain.
  await app.keyboard.press('tab')
  await app.keyboard.press('enter')
  expect(app.texts()).toContain('Pressed: before')
  await app.keyboard.press('tab')
  await app.keyboard.press('enter')
  expect(app.texts()).toContain('Pressed: after')
})
