/**
 * SearchBar — the live input rows report FIRST (controlled typing, the default
 * clear affordance appearing/declining/clearing, submit + the focus report, the
 * explicit-trailing replacement of the auto-clear, the avatar, divided and
 * legacy-hint rows), the platform branches, the container-height override's
 * measured frame, the assertion of WHICH placeholder row the pointer picks, and
 * the token definitions' shape (container / state layers / focus morph / slots /
 * motion / typescale).
 *
 * EVIDENCE BOUNDARY: the bar hosts a REAL text input, so text-bearing behavior
 * is driven directly (type/submit/press) and pinned via captions and app.value.
 * The md.comp.search-bar color rows are DECLARED in
 * `src/components/search-bar/tokens.ts`, so their resolution — light, dark or
 * themed — is the token core's contract
 * (`tests/foundation/component-tokens.test.tsx`, `material-theme.test.tsx`) and
 * the row addresses are guarded by `tests/foundation/token-naming.test.tsx`;
 * the container geometry, the margin morph 24↔12 and the rendered state layers
 * stay with `tools/catalog-visual.mts`.
 */

import { expect, open, test } from 'nsh/test'
import { createThemeSource, lightSys, materialRef } from '../../../src'
import {
  SEARCH_BAR_TOKENS,
  searchBarPlaceholderColor,
} from '../../../src/components/search-bar/tokens'
import { hitSlopForTarget, springTransition } from '../../../src/foundation/style'
import { bezier, cornerRadius, spring, typeStyle } from '../../../src/foundation/theme/static'
import { componentTokenTree } from '../../../src/foundation/token/component-tokens'

/** The baseline layers the pure token reads resolve in (light appearance). */
const BASE = createThemeSource({ reference: materialRef, system: lightSys })

/** The baseline supporting-text role the un-overridden placeholder resolves to. */
const ON_SURFACE_VARIANT = '#49454f'

test('controlled value FIRST: typing reports, the clear affordance appears, clears to "" and disappears', async () => {
  const app = await open('../../../../../playground/tests/fixtures/search-bar.tsx', { clock: {} })
  expect(app.texts()).toContain('query:')
  // Empty query: no clear affordance (the trailing icon default is the
  // legacy auto-clear, visible only while the query is non-empty).
  expect(app.shows('id:bar-clear')).toBe(false)
  // Typing flows through the controlled value (onChange per edit).
  await app.type('id:bar-input', 'ping')
  await app.waitFor('text:query:ping')
  expect(app.value('id:bar-input')).toBe('ping')
  expect(app.shows('id:bar-clear')).toBe(true)
  // The clear affordance reports onChange("") and unmounts.
  await app.press('id:bar-clear')
  await app.waitFor('text:query:')
  expect(app.value('id:bar-input')).toBe('')
  expect(app.shows('id:bar-clear')).toBe(false)
  expect(app.texts()).toContain('clears:1')
})

test('the return key submits and releases focus; CLEAR keeps input focus (the ruling: blurred → clear → refocused)', async () => {
  const app = await open('../../../../../playground/tests/fixtures/search-bar.tsx', { clock: {} })
  // Typing takes the input focus (the fixture captions the report).
  await app.type('id:bar-input', 'hello')
  await app.waitFor('text:focused:yes')
  // The default submitBehavior (blur-and-submit) matches the guideline:
  // "When search results are queried, the input text should remain
  // visible, but not in focus."
  await app.submit('id:bar-input')
  await app.waitFor('text:submitted:hello')
  await app.waitFor('text:focused:no')
  expect(app.value('id:bar-input')).toBe('hello')
  // Clear keeps input focus: from the BLURRED state the affordance empties
  // the query AND re-takes the focus, so the user continues typing. The
  // blurred start makes the assertion discriminate (a focused clear could not
  // distinguish keep from no-op).
  await app.press('id:bar-clear')
  await app.waitFor('text:query:')
  await app.waitFor('text:focused:yes')
  expect(app.value('id:bar-input')).toBe('')
})

test('an explicit trailing icon replaces the auto-clear and reports presses', async () => {
  const app = await open('../../../../../playground/tests/fixtures/search-bar.tsx', { clock: {} })
  expect(app.shows('id:bar-trailing-clear')).toBe(false)
  await app.type('id:bar-trailing-input', 'q')
  await app.waitFor('text:trailing-query:q')
  // The named icon fully replaces the clear affordance (no clear button
  // even with a non-empty query — the caller composes their own set).
  expect(app.shows('id:bar-trailing-clear')).toBe(false)
  await app.press('id:bar-trailing-action')
  await app.waitFor('text:actions:1')
  await app.press('id:bar-trailing-action')
  await app.waitFor('text:actions:2')
})

test('avatar and divided rows stay live; the avatar slot mounts its 48dp target', async () => {
  const app = await open('../../../../../playground/tests/fixtures/search-bar.tsx', { clock: {} })
  // The avatar wrapper (the 48dp target the component stages the 30dp
  // round element in) is present.
  expect(app.count('id:bar-avatar-avatar')).toBeGreaterThan(0)
  await app.type('id:bar-avatar-input', 'ab')
  await app.waitFor('text:avatar-query:ab')
  // The divided baseline style keeps the live input (variant changes no
  // behavior contract).
  await app.type('id:bar-divided-input', 'xy')
  await app.waitFor('text:divided-query:xy')
})

test('platform branches: android and web type, clear and press without error (the bar renders no ripple of its own — the actions do)', async () => {
  const android = await open('../../../../../playground/tests/fixtures/search-bar.tsx', { clock: {}, platform: 'android' })
  await android.type('id:bar-input', 'go')
  await android.waitFor('text:query:go')
  await android.press('id:bar-clear')
  await android.waitFor('text:query:')

  const web = await open('../../../../../playground/tests/fixtures/search-bar.tsx', { clock: {}, platform: 'web' })
  await web.type('id:bar-input', 'go')
  await web.waitFor('text:query:go')
  // The hover state-layer path (bar + action) must not throw.
  await web.hover('id:bar')
  await web.press('id:bar-clear')
  await web.waitFor('text:query:')
})

test('token definitions: every hub row is an addressable token leaf', () => {
  // The md.comp.search-bar set (49 rows) is published contract-first: the
  // multi-word hub ids camelCased, one leaf per spec row. Walk the
  // DEFINITION tree so a dropped row fails here.
  const paths: string[] = []
  const kinds: Record<string, string> = {}
  const kind = (value: unknown): string =>
    typeof value === 'function'
      ? 'reference'
      : value !== null && typeof value === 'object' && 'derive' in value
        ? 'derive'
        : 'literal'
  const walk = (group: Record<string, unknown>, prefix: string[]) => {
    for (const key of Object.keys(group)) {
      const value = group[key]
      if (value !== null && typeof value === 'object' && !('derive' in value)) {
        walk(value as Record<string, unknown>, [...prefix, key])
      }
      else {
        const path = prefix.concat(key).join('.')
        paths.push(path)
        kinds[path] = kind(value)
      }
    }
  }
  walk(SEARCH_BAR_TOKENS as Record<string, unknown>, ['comp', 'searchBar'])
  for (const path of [
    'comp.searchBar.container.color',
    'comp.searchBar.container.elevation',
    'comp.searchBar.container.height',
    'comp.searchBar.container.shape',
    'comp.searchBar.hover.stateLayer.color',
    'comp.searchBar.hover.stateLayer.opacity',
    'comp.searchBar.hover.supportingText.color',
    'comp.searchBar.pressed.stateLayer.color',
    'comp.searchBar.pressed.stateLayer.opacity',
    'comp.searchBar.pressed.supportingText.color',
    'comp.searchBar.focus.indicator.color',
    'comp.searchBar.focus.indicator.thickness',
    'comp.searchBar.focus.indicator.outline.offset',
    'comp.searchBar.leadingIcon.color',
    'comp.searchBar.leadingIcon.leadingIconLabelSpace',
    'comp.searchBar.trailingIcon.color',
    'comp.searchBar.trailingIcon.labelTrailingIconSpace',
    'comp.searchBar.icon.size',
    'comp.searchBar.avatar.size',
    'comp.searchBar.avatar.shape',
    'comp.searchBar.supportingText.color',
    'comp.searchBar.inputText.color',
    'comp.searchBar.leadingSpace',
    'comp.searchBar.trailingSpace',
    'comp.searchBar.contained.leadingMargin',
    'comp.searchBar.contained.trailingMargin',
    'comp.searchBar.contained.leadingSpace',
    'comp.searchBar.contained.trailingSpace',
    'comp.searchBar.contained.noActions.leadingSpace',
    'comp.searchBar.contained.noActions.trailingSpace',
    'comp.searchBar.contained.iconLabel.gap',
    'comp.searchBar.contained.avatar.targetSize',
    'comp.searchBar.contained.trailingActions.gap',
    'comp.searchBar.contained.trailingActions.leadingSpace',
    'comp.searchBar.contained.trailingActions.trailingSpace',
    'comp.searchBar.contained.motion.spring',
  ]) {
    expect(paths).toContain(path)
  }
  // The two TYPOGRAPHY rows: five columns + the derived aggregate.
  for (const row of ['supportingText', 'inputText']) {
    for (const column of [
      'font',
      'size',
      'lineHeight',
      'tracking',
      'weight',
      'type',
    ]) {
      expect(paths).toContain(`comp.searchBar.${row}.${column}`)
    }
  }
  // Leaf kinds: sys references for colors/elevation/spring, literal rates
  // and lengths, a literal corner NAME, derived type aggregates.
  expect(kinds['comp.searchBar.container.color']).toBe('reference')
  expect(kinds['comp.searchBar.container.elevation']).toBe('reference')
  expect(kinds['comp.searchBar.container.shape']).toBe('literal')
  expect(kinds['comp.searchBar.container.height']).toBe('literal')
  expect(kinds['comp.searchBar.hover.stateLayer.color']).toBe('reference')
  expect(kinds['comp.searchBar.hover.stateLayer.opacity']).toBe('reference')
  expect(kinds['comp.searchBar.pressed.stateLayer.opacity']).toBe('reference')
  expect(kinds['comp.searchBar.focus.indicator.color']).toBe('reference')
  expect(kinds['comp.searchBar.focus.indicator.thickness']).toBe('reference')
  expect(kinds['comp.searchBar.inputText.color']).toBe('reference')
  expect(kinds['comp.searchBar.inputText.type']).toBe('derive')
  expect(kinds['comp.searchBar.supportingText.type']).toBe('derive')
  expect(kinds['comp.searchBar.contained.motion.spring']).toBe('reference')

  const def = SEARCH_BAR_TOKENS as {
    container: { shape: string, height: number }
    avatar: { size: number, shape: string }
    icon: { size: number }
    leadingSpace: number
    trailingSpace: number
    leadingIcon: { leadingIconLabelSpace: number }
    trailingIcon: { labelTrailingIconSpace: number }
    contained: {
      leadingMargin: number
      trailingMargin: number
      leadingSpace: number
      trailingSpace: number
      noActions: { leadingSpace: number, trailingSpace: number }
      iconLabel: { gap: number }
      avatar: { targetSize: number }
      trailingActions: { gap: number, leadingSpace: number, trailingSpace: number }
    }
  }
  expect(def.container.shape).toBe('full')
  expect(def.container.height).toBe(56)
  expect(def.icon.size).toBe(24)
  expect(def.avatar.size).toBe(30)
  expect(def.avatar.shape).toBe('full')
  expect(def.leadingSpace).toBe(16)
  expect(def.trailingSpace).toBe(16)
  expect(def.leadingIcon.leadingIconLabelSpace).toBe(16)
  expect(def.trailingIcon.labelTrailingIconSpace).toBe(16)
  expect(def.contained.leadingMargin).toBe(24)
  expect(def.contained.trailingMargin).toBe(24)
  expect(def.contained.leadingSpace).toBe(4)
  expect(def.contained.trailingSpace).toBe(4)
  expect(def.contained.noActions.leadingSpace).toBe(16)
  expect(def.contained.noActions.trailingSpace).toBe(16)
  expect(def.contained.iconLabel.gap).toBe(4)
  expect(def.contained.avatar.targetSize).toBe(48)
  expect(def.contained.trailingActions.gap).toBe(0)
  expect(def.contained.trailingActions.leadingSpace).toBe(4)
  expect(def.contained.trailingActions.trailingSpace).toBe(4)
})

/**
 * The sys spring row the bar's `contained.motion.spring` token references
 * (`md.sys.motion.spring.fast.spatial`).
 */
const SEARCH_BAR_SPRING = 'fastSpatial' as const

test('the resolution math agrees with the theme helpers (radius, typescale, spring projection, a11y target)', () => {
  const def = SEARCH_BAR_TOKENS as {
    container: { shape: 'full', height: number }
  }
  // corner full at 56dp = the pinned 28pt pill radius.
  expect(cornerRadius(def.container.shape, def.container.height)).toBe(28)
  // body-large: 16/24, weight 400, tracking 0.5 (input + placeholder)
  // through the token columns' sys typescale source.
  expect(typeStyle('bodyLarge')).toEqual({
    fontSize: 16,
    lineHeight: 24,
    fontWeight: 400,
    letterSpacing: 0.5,
  })
  // The motion row is the sys fast-spatial spring; its LayoutAnimation
  // projection (damping fraction + ±2% settle) matches the recorded 240 ms.
  const springRow = spring(SEARCH_BAR_SPRING)
  const t = springTransition(springRow, bezier('standard'))
  expect(Math.abs(Number(t.transitionDuration) - 240) <= 10).toBe(true)
  expect(springRow.damping).toBeLessThanOrEqual(1)
  // The 48dp action target meets the a11y minimum: no hitSlop needed.
  expect(hitSlopForTarget(48, 48)).toBe(undefined)
})

test('override: a container-height override reaches the REAL bar\'s layout under the exported namespace', async () => {
  const app = await open('../../../../../playground/tests/fixtures/search-bar-override.tsx', { clock: {} })
  await app.clock.runFor(300)
  // The wrapper's onLayout frame around each REAL bar: the container row is
  // the bar View's height (56 default / 72 overridden).
  const frame = (prefix: string) =>
    app
      .texts()
      .find(t => t.startsWith(prefix))!
      .split(' ')[1]
      .split('x')
      .map(Number)
  const [, defaultHeight] = frame('default ')
  const [overrideWidth, overrideHeight] = frame('override ')
  expect(defaultHeight).toBe(56)
  expect(overrideHeight).toBe(72)
  // The width is unchanged (only the height row was overridden).
  expect(overrideWidth).toBe(320)
  // The probe reads the same tree in the overriding scope, documenting that
  // `comp.searchBar` (SEARCH_BAR_TOKEN_NAME) is the registration key — a
  // legacy `"search-bar"` string would leave this at 56.
  expect(app.texts()).toContain('72')
})

/* ─── the hint's hover row (searchBarPlaceholderColor) ─── */

/* The hint IS the platform input's placeholder (a native slot no headless read
 * can see), so the renderer's part — WHICH row the current pointer state picks
 * — is pinned as a pure read: the same function the renderer calls, over a
 * scope that overrides both rows to different colors. */
test('the placeholder follows hover.supportingText.color while hovered, and supportingText.color at rest', () => {
  const tree = componentTokenTree(
    SEARCH_BAR_TOKENS,
    createThemeSource({
      reference: materialRef,
      system: lightSys,
      components: {
        searchBar: {
          supportingText: { color: '#654321' },
          hover: {
            supportingText: { color: '#123456' },
          },
        },
      },
    }),
    'searchBar',
  )
  // Rest → the enabled supporting-text row; hover → the hover row. Same values
  // in the set (on-surface-variant), so only an override can tell them apart —
  // which is exactly what this pins.
  expect(searchBarPlaceholderColor(tree, false)).toBe('#654321')
  expect(searchBarPlaceholderColor(tree, true)).toBe('#123456')
  // The un-overridden baseline resolves both rows to the same role, so the
  // default render is unchanged by the wiring.
  const baseline = componentTokenTree(SEARCH_BAR_TOKENS, BASE, 'searchBar')
  expect(searchBarPlaceholderColor(baseline, true)).toBe(
    searchBarPlaceholderColor(baseline, false),
  )
  expect(searchBarPlaceholderColor(baseline, false)).toBe(ON_SURFACE_VARIANT)
})
