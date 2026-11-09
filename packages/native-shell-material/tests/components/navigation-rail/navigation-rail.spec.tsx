/**
 * NavigationRail — presses, dismissal, responsive presentation and branches.
 *
 * The rail's colors, per-interaction state rows, typescales and the
 * collapsed/expanded geometry are DECLARED in `./tokens.ts` (the six pinned
 * `md.comp.nav-rail.*` sets under `comp.navRail.*`), so nothing here replays
 * `comp.navRail.* → md.sys.* → #hex`, the androidx disabled/scrim rows or a
 * theme override: resolution and overrides are the token core's
 * (`tests/foundation/component-tokens.spec.tsx`, `comp-tokens-direct.spec.tsx`,
 * `material-theme.spec.tsx`) and the row ADDRESSES are guarded once, globally,
 * by `tests/foundation/token-naming.spec.tsx`. The `@ts-expect-error` block
 * below stays: it is a compile-time consumer audit of which leaves may take a
 * native node, not a resolution replay.
 *
 * What is left is what a declaration cannot answer: press reporting (positive
 * control FIRST), the dismissible modal's scrim/Escape/inside-press paths, the
 * responsive window-size-class switch through a real viewport resize, bottom
 * alignment's justifyContent mapping, the hitSlop math (its inputs are the
 * declared rows), the orientation branch (horizontal ITEMS take the horizontal
 * set even on a collapsed variant) and `alwaysShowLabel`'s label lifecycle.
 * Geometry claims use the fixture's onLayout frame captions — the headless
 * engine exposes no child bounds reads. Painted pixels stay with
 * `tools/catalog-visual.mts`.
 */

import type { AnimatedNode } from 'nsh'
import type { NavigationRailTokenContract } from '../../../src/components/navigation-rail/tokens'
import type { ComponentOverrides } from '../../../src/foundation/token/define-theme'

import { open } from 'nsh/test'
import { expect, test } from 'vitest'
import { createThemeSource, lightSys, materialRef } from '../../../src'
import { navigationRailJustifyContent } from '../../../src/components/navigation-rail'
import {
  NAVIGATION_RAIL_TOKEN_NAME,
  NAVIGATION_RAIL_TOKENS,
} from '../../../src/components/navigation-rail/tokens'
import { hitSlopForTarget } from '../../../src/foundation/style'
import { componentTokenTree } from '../../../src/foundation/token/component-tokens'

/** The baseline layers the pure token reads resolve in (light appearance). */
const BASE = createThemeSource({ reference: materialRef, system: lightSys })

/** The rail's own definition tree, addressed by the hub namespace. */
function railTokens() {
  return componentTokenTree(NAVIGATION_RAIL_TOKENS, BASE, NAVIGATION_RAIL_TOKEN_NAME)
}

/**
 * Type-only: the REAL NavigationRail contract's app override surface. The rail
 * containers and item labels are the animated leaves (View background / Text
 * color); `item.active.indicator.color`, the icon colors and every state-layer
 * color are composited through `withAlpha`/the Icon paint and therefore stay
 * static.
 */
function railOverrideTypeOnly() {
  type RailOverrides = ComponentOverrides<{ navRail: NavigationRailTokenContract }>
  const node = null as unknown as AnimatedNode
  const ok: RailOverrides = {
    navRail: {
      collapsed: {
        container: { color: node },
      },
      item: {
        active: {
          labelText: { color: node },
        },
      },
    },
  }
  const bad: RailOverrides = {
    navRail: {
      item: {
        active: {
          // @ts-expect-error the indicator is withAlpha-composited: static
          indicator: { color: node },
        },
      },
    },
  }
  const badLayer: RailOverrides = {
    navRail: {
      item: {
        active: {
          hovered: {
            // @ts-expect-error the state-layer colors are withAlpha/ripple inputs: static
            stateLayer: { color: node },
          },
        },
      },
    },
  }
  return { ok, bad, badLayer }
}

/**
 * The width the fixture's onLayout caption reports ("rail 220x844"), or null
 * while the frame has not landed yet.
 */
function captionWidth(texts: string[], prefix: string): number | null {
  const line = texts.find(t => t.startsWith(prefix))
  if (line === undefined)
    return null
  const width = Number(line.slice(prefix.length).split('x')[0])
  return Number.isNaN(width)
    ? null
    : width
}

test('presses: every enabled destination reports through onChange, each into its own counter', async () => {
  const app = await open('./tests/fixtures/navigation-rail.tsx', { clock: {} })
  // Positive control first (checkbox false-pass precedent): each enabled
  // destination reports through onChange — its own per-section counter
  // leaves its resting 0 and the untouched ones stay there.
  const resting = app.count('text:0')
  expect(resting).toBeGreaterThan(0)
  await app.press('id:r1-starred')
  expect(app.count('text:0')).toBe(resting - 1)
  await app.press('id:r1-inbox')
  expect(app.count('text:0')).toBe(resting - 2)
})

test('presses: each destination counts its own presses only', async () => {
  const app = await open('./tests/fixtures/navigation-rail.tsx', { clock: {} })
  await app.press('id:r1-starred')
  await app.press('id:r1-starred')
  await app.press('id:r1-settings')
  // texts: the counter spans render "2" (starred) and "1" (settings),
  // inbox stays unpressed.
  expect(app.texts()).toContain('2')
  expect(app.texts()).toContain('1')
})

test('a11y: descriptive item labels are the spoken destination names', async () => {
  const app = await open('./tests/fixtures/navigation-rail.tsx', { clock: {} })
  // The item label override is the spoken destination name
  // (accessibility.md §Labeling elements: ambiguous visible text gets a more
  // descriptive accessibility label).
  expect(app.shows('role:tab[Recent images]')).toBe(true)
  expect(app.shows('role:tab[Archived]')).toBe(true)
})

test('android back dismisses the dismissible modal rail', async () => {
  const app = await open('./tests/fixtures/navigation-rail.tsx', {
    platform: 'android',
    clock: {},
    width: 1000,
    height: 844,
  })
  await app.press('id:mx-open')
  await app.waitFor('id:mx-scrim')
  await app.back()
  await app.waitFor('id:mx-scrim', { state: 'gone' })
})

test('expanded: presses land on the side-by-side item group', async () => {
  const app = await open('./tests/fixtures/navigation-rail.tsx', { clock: {} })
  await app.press('id:r3-starred')
  expect(app.texts()).toContain('1')
  // Modal rail renders its destinations.
  expect(app.shows('id:r4-inbox')).toBe(true)
})

test('header callback: the caller runs its own collapsed↔extended transition from the rail expansion', async () => {
  const app = await open('./tests/fixtures/navigation-rail.tsx', { clock: {} })
  // The callback receives the EFFECTIVE expansion (`variant === 'expanded'`):
  // collapsed at first, with no FAB state owned by the rail.
  expect(app.shows('text:collapsed')).toBe(true)
  expect(app.shows('text:extended')).toBe(false)
  // The caller's own toggle flips the variant; the callback element is
  // re-rendered from the same signal (nothing is cached across renders).
  await app.press('id:r8-toggle')
  await app.waitFor('text:extended')
  expect(app.shows('text:collapsed')).toBe(false)
  // The destinations under the caller's header still press while expanded.
  await app.press('id:r8-cb-inbox')
  await app.waitFor('text:r8 picked:inbox')
  // And back: the callback reports the collapsed state again.
  await app.press('id:r8-toggle')
  await app.waitFor('text:collapsed')
})

test('wide rail: the header FAB reports and the destinations under it still take presses', async () => {
  const app = await open('./tests/fixtures/navigation-rail.tsx', { clock: {} })
  // Header slot (FAB) reports its own presses…
  await app.press('id:r2-fab')
  expect(app.texts()).toContain('1')
  // …and the destination below the header is enabled and receives its press
  // (nothing occludes it — the step rejects if the item is unreachable).
  expect(app.enabled('id:r2-settings')).toBe(true)
  await app.press('id:r2-settings')
})

test('alwaysShowLabel=false: the labels stay mounted while unselected (the fade is runtime-verified)', async () => {
  const app = await open('./tests/fixtures/navigation-rail.tsx', { clock: {} })
  // Headless text-span registration is not gated by opacity (fab-menu
  // precedent): the rail FADES the unselected labels (opacity 0, positions
  // kept) instead of unmounting them, so every span stays registered.
  expect(app.shows('id:r6 >> text:Settings')).toBe(true)
  expect(app.shows('id:r6 >> text:Starred')).toBe(true)
  expect(app.shows('id:r6 >> text:Inbox')).toBe(true)
})

test('touch targets: the 80×64 item already meets the 48dp minimum (no hitSlop)', () => {
  const t = railTokens()
  expect(
    hitSlopForTarget(t.collapsed.narrow.container.width(), t.item.container.height()),
  ).toBe(undefined)
  expect(
    hitSlopForTarget(
      t.item.horizontal.fullWidth.leadingSpace() + t.item.icon.size() + t.item.horizontal.fullWidth.trailingSpace(),
      t.item.horizontal.activeIndicator.height(),
    ),
  ).toBe(undefined)
})

test('dismissible modal: the scrim and Escape walk onDismiss; a press inside the rail does not', async () => {
  const app = await open('./tests/fixtures/navigation-rail.tsx', { clock: {} })
  // Wide viewport so the scrim's middle (what app.press targets) is not
  // under the docked 220–360dp rail.
  await app.setViewport(1000, 844)
  expect(app.shows('id:mx')).toBe(false)
  await app.press('id:mx-open')
  await app.waitFor('id:mx-scrim')
  // Role semantics: the rail is the tablist surface; the scrim is a
  // labeled dismiss button (focusable through the framework's role).
  expect(app.shows('id:mx')).toBe(true)
  expect(app.shows('role:tablist')).toBe(true)
  expect(app.shows('role:button[Dismiss navigation rail]')).toBe(true)
  expect(app.enabled('id:mx-scrim')).toBe(true)
  // A destination press selects and leaves the modal open (androidx:
  // the caller owns open; the scrim/Escape are the dismissal paths).
  await app.press('id:mx-starred')
  expect(app.shows('id:mx-scrim')).toBe(true)
  expect(app.texts()).toContain('dismissals 0')
  // Scrim tap:
  await app.press('id:mx-scrim')
  expect(app.texts()).toContain('dismissals 1')
  await app.waitFor('id:mx-scrim', { state: 'gone' })
  // Escape (the when:"always" keymap binding, mounted only while open):
  await app.press('id:mx-open')
  await app.waitFor('id:mx-scrim')
  await app.keyboard.press('escape')
  expect(app.texts()).toContain('dismissals 2')
  await app.waitFor('id:mx-scrim', { state: 'gone' })
})

test('responsive: window-size-class changes switch the presentation reactively', async () => {
  const app = await open('./tests/fixtures/navigation-rail.tsx', { clock: {} })
  // Compact (under 600dp): the inline rail is hidden; the caller's menu
  // trigger opens the modal overlay instead. 500dp rather than the default
  // 390 keeps the scrim's press point clear of the 220dp panel (the native
  // modal's press-target guard), while staying in the compact class.
  await app.setViewport(500, 844)
  expect(app.shows('id:rc-inbox')).toBe(false)
  await app.press('id:rc-menu')
  await app.waitFor('id:rc-scrim')
  await app.press('id:rc-scrim')
  await app.waitFor('id:rc-scrim', { state: 'gone' })
  // Medium 700 → a collapsed inline rail. The frame is the fixture's
  // onLayout caption (real layout, not a prop).
  await app.setViewport(700, 844)
  await app.waitFor('id:rc-inbox')
  const narrow = captionWidth(app.texts(), 'rail ') ?? 0
  expect(narrow).toBeGreaterThan(0)
  // Expanded 1000 → the expanded container: the rail widens past the
  // collapsed presentation's frame.
  await app.setViewport(1000, 844)
  await app.waitUntil(() => (captionWidth(app.texts(), 'rail ') ?? 0) > narrow)
  // Back to compact: the rail hides again (the threshold reads live).
  await app.setViewport(500, 844)
  expect(app.shows('id:rc-inbox')).toBe(false)
})

test('arrangements: bottom is reachable and pins the destination group to the end; the header stays top', async () => {
  const app = await open('./tests/fixtures/navigation-rail.tsx', { clock: {} })
  // The alignment row resolves top/center/bottom to the flexbox ends.
  expect(navigationRailJustifyContent('top')).toBe('flex-start')
  expect(navigationRailJustifyContent('center')).toBe('center')
  expect(navigationRailJustifyContent('bottom')).toBe('flex-end')
  // The bottom-aligned rail is mounted and interactive (the fixture keeps
  // the header outside the destination group, so it remains top-aligned in
  // every arrangement — hub guidelines: menu/FAB always top).
  expect(app.shows('id:r8-inbox')).toBe(true)
  expect(app.enabled('id:r8-settings')).toBe(true)
  await app.press('id:r8-settings')
  // Evidence boundary: the exact child y-offset has no headless bounds
  // read; the group's justifyContent pin is the observable placement.
})

test('orientation: a collapsed variant with horizontal items still renders its destinations and takes presses', async () => {
  const app = await open('./tests/fixtures/navigation-rail.tsx', { clock: {} })
  // The collapsed-variant + orientation="horizontal" rail is the branch under
  // test (the old code derived "horizontal" from variant === "expanded"): it
  // must render the horizontal item set's destinations live, not a vertical
  // group. WHICH typescale row that set binds is a declaration (see the suite
  // header), not a span read.
  expect(app.shows('id:r7-inbox >> text:Inbox')).toBe(true)
  expect(app.enabled('id:r7-starred')).toBe(true)
  await app.press('id:r7-starred')
})

test('the app override surface accepts a native node on rail containers/labels but not the static channels', () => {
  // Compile-time only: `nsh check` reads railOverrideTypeOnly's body, proving
  // the REAL rail table's override types agree with the per-leaf consumer audit.
  expect(typeof railOverrideTypeOnly).toBe('function')
})

test('badge destinations: the spoken badge follows the destination in the item\'s ONE name', async () => {
  const app = await open('./tests/fixtures/navigation-rail.tsx', { clock: {} })
  // badges/accessibility.md §Labeling elements: "The accessibility label for
  // a badge item will be read after its navigation destination." The same
  // composed name holds for the collapsed icon-corner badge and the expanded
  // label-side badge.
  expect(app.count('role:tab[Inbox, 7]')).toBe(2)
  expect(app.count('role:tab[Starred, New notification]')).toBe(2)
  expect(app.count('id:rb >> role:tab[Settings]')).toBe(1)
  expect(app.count('id:rbx >> role:tab[Settings]')).toBe(1)
  // A badge that draws nothing contributes nothing to the name.
  expect(app.count('role:tab[Settings, ]')).toBe(0)
  // The drawn count is still a visible span; its own subtree is the hidden
  // one (the item's name above carries it).
  expect(app.texts()).toContain('7')
})

test('disabled: the row is inert, spoken disabled, and skipped by the arrows', async () => {
  const app = await open('./tests/fixtures/navigation-rail.tsx', { clock: {}, platform: 'macos' })
  await app.press('id:rd-open')
  await app.waitFor('id:rd-scrim')
  // NavigationRail.kt:161-180 `enabled=false` — disabled to accessibility
  // services and not responding to input.
  expect(app.enabled('id:rd-archived')).toBe(false)
  await expect(() => app.press('id:rd-archived')).rejects.toThrow()
  // The overlay's initial focus is the first ENABLED destination (Inbox);
  // Down skips the disabled Archived and lands on Settings.
  await app.keyboard.press('down')
  await app.keyboard.press('enter')
  await app.waitFor('text:rd picked:settings')
})

test('arrow roving: the destinations are ONE Tab stop; arrows move the focus and wrap', async () => {
  const app = await open('./tests/fixtures/navigation-rail.tsx', { clock: {}, platform: 'macos' })
  // accessibility.md: "Tab / Arrows | Navigate between interactive elements."
  // The first Tab stop is the first rail's first destination (the group's one
  // stop); Down moves the keyboard focus to the next destination and Enter
  // presses it.
  await app.keyboard.press('tab')
  await app.keyboard.press('down')
  await app.keyboard.press('enter')
  expect(app.texts()).toContain('1') // the starred counter
  // Down twice more wraps to the first destination (the group's wrap).
  await app.keyboard.press('down')
  await app.keyboard.press('down')
  await app.keyboard.press('enter')
  expect(app.count('text:1')).toBe(2) // starred + inbox each pressed once

  // The group contributes exactly ONE Tab stop: the next Tab leaves the rail
  // for the following focusable (the wide rail's header FAB).
  const app2 = await open('./tests/fixtures/navigation-rail.tsx', { clock: {}, platform: 'macos' })
  await app2.keyboard.press('tab')
  await app2.keyboard.press('tab')
  await app2.keyboard.press('enter')
  expect(app2.texts()).toContain('1') // the FAB counter
})

test('initial focus: the built-in menu takes it in the overlay; the first enabled destination otherwise', async () => {
  const app = await open('./tests/fixtures/navigation-rail.tsx', { clock: {}, platform: 'macos' })
  await app.press('id:rm-open')
  await app.waitFor('id:rm-scrim')
  // accessibility.md §Initial focus: the menu is the first interactive item.
  expect(app.shows('role:button[Menu]')).toBe(true)
  await app.keyboard.press('enter')
  await app.waitFor('text:menu presses:1')

  const app2 = await open('./tests/fixtures/navigation-rail.tsx', {
    clock: {},
    platform: 'macos',
    width: 1000,
    height: 844,
  })
  await app2.press('id:mx-open')
  await app2.waitFor('id:mx-scrim')
  // No menu: the first enabled destination takes it.
  await app2.keyboard.press('enter')
  await app2.waitFor('text:picked inbox')
})

test('initial focus: a caller-supplied header takes it before the first destination, the built-in menu still wins', async () => {
  const app = await open('./tests/fixtures/navigation-rail.tsx', { clock: {}, platform: 'macos' })
  await app.press('id:rh-open')
  await app.waitFor('id:rh-scrim')
  // accessibility.md §Initial focus: the caller's header FAB is the first
  // interactive item when no built-in menu exists; the rail focuses it through
  // the caller's own `headerRef` (it never invents a header element).
  expect(app.shows('role:button[Compose]')).toBe(true)
  expect(app.texts()).toContain('rh-focus:yes')
  await app.keyboard.press('enter')
  await app.waitFor('text:header presses:1')

  const app2 = await open('./tests/fixtures/navigation-rail.tsx', {
    clock: {},
    platform: 'macos',
  })
  await app2.press('id:rhm-open')
  await app2.waitFor('id:rhm-scrim')
  // Both channels: the menu is the first item, the header second.
  expect(app2.texts()).toContain('rhm-focus:no')
  await app2.keyboard.press('enter')
  await app2.waitFor('text:both menu presses:1')
})

test('modal: the background is not a Tab stop while the overlay is open (macOS)', async () => {
  const app = await open('./tests/fixtures/navigation-rail.tsx', {
    clock: {},
    platform: 'macos',
    width: 1000,
    height: 844,
  })
  await app.press('id:mx-open')
  await app.waitFor('id:mx-scrim')
  expect(app.texts()).toContain('bg-focus:no')
  // The native layer's focus scope: Tab cycles its own stops and never reaches
  // the background probe.
  for (let i = 0; i < 8; i++)
    await app.keyboard.press('tab')
  expect(app.texts()).toContain('bg-focus:no')
})
