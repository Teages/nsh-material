/**
 * NavigationRail — presses, dismissal, responsive presentation and branches.
 *
 * The rail's colors, per-interaction state rows, typescales and the
 * collapsed/expanded geometry are DECLARED in `./tokens.ts` (the six pinned
 * `md.comp.nav-rail.*` sets under `comp.navRail.*`), so nothing here replays
 * `comp.navRail.* → md.sys.* → #hex`, the androidx disabled/scrim rows or a
 * theme override: resolution and overrides are the token core's
 * (`tests/foundation/component-tokens.test.tsx`, `comp-tokens-direct.test.tsx`,
 * `material-theme.test.tsx`) and the row ADDRESSES are guarded once, globally,
 * by `tests/foundation/token-naming.test.tsx`. The `@ts-expect-error` block
 * below stays: it is a compile-time consumer audit of which leaves may take a
 * native node, not a resolution replay.
 *
 * What is left is what a declaration cannot answer: the descriptive
 * `accessibilityLabel` a destination is spoken by, the badge's composed name
 * (and the zero-count badge that contributes none), the caller header slot and
 * its FAB, the keyboard paths (the group's ONE Tab stop, the arrows, the
 * overlay's initial focus, its Tab cycle and its focus scope), the overlay
 * slide's spring rows (the pinned modal rail spec), the `dismissible` gate the
 * caller opens, the responsive window-size-class switch through a real
 * viewport resize, the alignment's and hitSlop's pure rows, the compile-time
 * override surface, and the roving's disabled skip. Geometry claims use the
 * fixture's onLayout frame captions — the headless engine exposes no child
 * bounds reads. Painted pixels stay with `tools/screenshots/`. The prop combinations
 * (per-instance press routing, the disabled gate, the expanded and modal
 * presentations, the dismissal paths, the label rule and the alignment and
 * orientation branches) are `./navigation-rail-playground.test.tsx`'s.
 */

import type { AnimatedNode, AnimatedValue } from 'nsh'
import type { AccessibilityNode, App } from 'nsh/test'
import type { NavigationRailTokenContract } from '../../../src/components/navigation-rail/tokens'
import type { SpringPreset } from '../../../src/foundation/motion'
import type { ComponentOverrides } from '../../../src/foundation/token/define-theme'

import { expect, open, test } from 'nsh/test'
import { createThemeSource, lightSys, materialRef, themeOf } from '../../../src'
import { navigationRailJustifyContent } from '../../../src/components/navigation-rail'
import { createRailSlide } from '../../../src/components/navigation-rail/motion'
import {
  NAVIGATION_RAIL_TOKEN_NAME,
  NAVIGATION_RAIL_TOKENS,
} from '../../../src/components/navigation-rail/tokens'
import { springPresetFrom } from '../../../src/foundation/motion'
import { hitSlopForTarget } from '../../../src/foundation/style'
import { componentTokenTree } from '../../../src/foundation/token/component-tokens'

/** The baseline layers the pure token reads resolve in (light appearance). */
const BASE = createThemeSource({ reference: materialRef, system: lightSys })
/** The same layers as a reading theme, for the motion rules. */
const MD = themeOf(BASE)

/** The rail's own definition tree, addressed by the hub namespace. */
function railTokens() {
  return componentTokenTree(NAVIGATION_RAIL_TOKENS, BASE, NAVIGATION_RAIL_TOKEN_NAME)
}

/**
 * Type-only: the REAL NavigationRail contract's app override surface. The rail
 * containers and item labels are the animated leaves (View background / Text
 * color); `item.active.indicator.color`, the icon colors and every state-layer
 * color are composited through `withAlpha`/the slot's icon color and therefore stay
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

test('a11y: descriptive item labels are the spoken destination names', async () => {
  const app = await open('../../fixtures/navigation-rail.tsx', { clock: {} })
  // The item label override is the spoken destination name
  // (accessibility.md §Labeling elements: ambiguous visible text gets a more
  // descriptive accessibility label).
  expect(app.shows('role:tab[Recent images]')).toBe(true)
  expect(app.shows('role:tab[Archived]')).toBe(true)
})

test('header callback: the caller runs its own collapsed↔extended transition from the rail expansion', async () => {
  const app = await open('../../fixtures/navigation-rail.tsx', { clock: {} })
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
  const app = await open('../../fixtures/navigation-rail.tsx', { clock: {} })
  // Header slot (FAB) reports its own presses…
  await app.press('id:r2-fab')
  expect(app.texts()).toContain('1')
  // …and the destination below the header is enabled and receives its press
  // (nothing occludes it — the step rejects if the item is unreachable).
  expect(app.enabled('id:r2-settings')).toBe(true)
  await app.press('id:r2-settings')
})

test('width: the default collapsed rail is wide (96dp); narrow is an explicit 80dp opt-in', async () => {
  const app = await open('../../fixtures/navigation-rail.tsx', { clock: {} })
  await app.waitUntil(() =>
    (app.layout('id:r1')?.width ?? 0) > 0
    && (app.layout('id:r2')?.width ?? 0) > 0
    && (app.layout('id:rn')?.width ?? 0) > 0)
  const def = app.layout('id:r1')!
  const explicitWide = app.layout('id:r2')!
  const narrow = app.layout('id:rn')!
  expect(def.width).toBe(explicitWide.width)
  expect(narrow.width).toBeLessThan(def.width)
})

test('header FAB resting elevation: a FAB nested in the rail rests at level 0; a sibling FAB keeps its own', async () => {
  const app = await open('../../fixtures/navigation-rail.tsx', { clock: {} })
  // guidelines.md §Floating action button: "When nested within another
  // component, such as the navigation rail, the FAB's resting elevation should
  // be level 0."
  const nested = app.viewStyle('id:r2-fab')
  expect(nested).not.toBeNull()
  expect(nested?.boxShadow ?? []).toEqual([])
  // The lowered elevation is scoped to the rail header, not the whole app.
  expect(app.viewStyle('id:r2-outside-fab')?.boxShadow?.length).toBeGreaterThan(0)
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

test('responsive: window-size-class changes switch the presentation reactively', async () => {
  const app = await open('../../fixtures/navigation-rail.tsx', { clock: {} })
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

test('arrangements: the alignment row resolves top/center/bottom to the flexbox ends', () => {
  // The bottom-aligned group's reachability is
  // `./navigation-rail-playground.test.tsx`'s; the exact child y-offset has no
  // headless bounds read, so the justifyContent pin is the observable
  // placement (the fixture keeps the header outside the destination group, so
  // it remains top-aligned in every arrangement — hub guidelines: menu/FAB
  // always top).
  expect(navigationRailJustifyContent('top')).toBe('flex-start')
  expect(navigationRailJustifyContent('center')).toBe('center')
  expect(navigationRailJustifyContent('bottom')).toBe('flex-end')
})

test('the app override surface accepts a native node on rail containers/labels but not the static channels', () => {
  // Compile-time only: `nsh check` reads railOverrideTypeOnly's body, proving
  // the REAL rail table's override types agree with the per-leaf consumer audit.
  expect(typeof railOverrideTypeOnly).toBe('function')
})

test('badge destinations: the spoken badge follows the destination in the item\'s ONE name', async () => {
  const app = await open('../../fixtures/navigation-rail.tsx', { clock: {} })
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
  const app = await open('../../fixtures/navigation-rail.tsx', { clock: {}, platform: 'macos' })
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
  const app = await open('../../fixtures/navigation-rail.tsx', { clock: {}, platform: 'macos' })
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
  const app2 = await open('../../fixtures/navigation-rail.tsx', { clock: {}, platform: 'macos' })
  await app2.keyboard.press('tab')
  await app2.keyboard.press('tab')
  await app2.keyboard.press('enter')
  expect(app2.texts()).toContain('1') // the FAB counter
})

test('initial focus: the built-in menu takes it in the overlay; the first enabled destination otherwise', async () => {
  const app = await open('../../fixtures/navigation-rail.tsx', { clock: {}, platform: 'macos' })
  await app.press('id:rm-open')
  await app.waitFor('id:rm-scrim')
  // accessibility.md §Initial focus: the menu is the first interactive item.
  expect(app.shows('role:button[Menu]')).toBe(true)
  await app.keyboard.press('enter')
  await app.waitFor('text:menu presses:1')

  const app2 = await open('../../fixtures/navigation-rail.tsx', {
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
  const app = await open('../../fixtures/navigation-rail.tsx', { clock: {}, platform: 'macos' })
  await app.press('id:rh-open')
  await app.waitFor('id:rh-scrim')
  // accessibility.md §Initial focus: the caller's header FAB is the first
  // interactive item when no built-in menu exists; the rail focuses it through
  // the caller's own `headerRef` (it never invents a header element).
  expect(app.shows('role:button[Compose]')).toBe(true)
  expect(app.texts()).toContain('rh-focus:yes')
  await app.keyboard.press('enter')
  await app.waitFor('text:header presses:1')

  const app2 = await open('../../fixtures/navigation-rail.tsx', {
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

test('hideOnCollapse=false: the collapsed rail stays inline, the overlay opens over it without reflow, and dismissal returns to it', async () => {
  const app = await open('../../fixtures/navigation-rail.tsx', { clock: {}, platform: 'macos' })
  // Default dismissible modal (hideOnCollapse=true) hides completely when
  // closed; the persistent-collapsed row starts inline at 96dp.
  expect(app.shows('id:mx-inbox')).toBe(false)
  expect(app.shows('id:pm-scrim')).toBe(false)
  expect(app.shows('id:pm-inbox')).toBe(true)
  await app.waitUntil(() =>
    (app.layout('id:pm')?.width ?? 0) > 0
    && (app.layout('id:pm-body')?.width ?? 0) > 0)
  const collapsed = app.layout('id:pm')!
  const body = app.layout('id:pm-body')!

  // The trigger mounts the expanded modal overlay; the inline rail becomes a
  // placeholder, so the body's layout does not move.
  await app.press('id:pm-open')
  await app.waitFor('id:pm-scrim')
  await app.waitUntil(() => (app.layout('id:pm')?.width ?? 0) > collapsed.width)
  expect(app.layout('id:pm')!.width).toBeGreaterThan(collapsed.width)
  const openBody = app.layout('id:pm-body')!
  expect(openBody.x).toBe(body.x)
  expect(openBody.width).toBe(body.width)

  // The open pass focuses the first enabled destination (Inbox); Enter selects.
  await app.keyboard.press('enter')
  await app.waitFor('text:pm picked:inbox dismisses:0 probe:no')
  await app.keyboard.press('down')
  await app.keyboard.press('enter')
  await app.waitFor('text:pm picked:starred dismisses:0 probe:no')
  // The background probe is not a Tab stop while the overlay is open.
  for (let i = 0; i < 8; i++)
    await app.keyboard.press('tab')
  expect(app.texts()).toContain('pm picked:starred dismisses:0 probe:no')

  // Escape dismisses to the still-inline collapsed rail; destinations press.
  await app.keyboard.press('escape')
  await app.waitFor('id:pm-scrim', { state: 'gone' })
  await app.waitFor('text:pm picked:starred dismisses:1 probe:no')
  await app.press('id:pm-settings')
  await app.waitFor('text:pm picked:settings dismisses:1 probe:no')
  expect(app.layout('id:pm-body')!.x).toBe(body.x)

  // Reopen and dismiss from the scrim's uncovered side.
  await app.press('id:pm-open')
  await app.waitFor('id:pm-scrim')
  await app.press('id:pm-scrim', {
    position: { x: 300, y: 400 },
  })
  await app.waitFor('id:pm-scrim', { state: 'gone' })
  await app.waitFor('text:pm picked:settings dismisses:2 probe:no')
  expect(app.shows('id:pm-inbox')).toBe(true)
})

test('modal: the background is not a Tab stop while the overlay is open (macOS)', async () => {
  const app = await open('../../fixtures/navigation-rail.tsx', {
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

/** The destination the `rail`'s destination group reports as selected, by its name. */
function selectedDestination(app: App, rail: string): string | undefined {
  const walk = (node: AccessibilityNode): string | undefined => {
    if (node.role === 'tab' && node.selected)
      return node.name
    for (const child of node.children) {
      const found = walk(child)
      if (found !== undefined)
        return found
    }
    return undefined
  }
  const tree = app.accessibility(`id:${rail}`)
  return tree === null
    ? undefined
    : walk(tree)
}

test('overlay Tab cycle (macOS): the caller\'s header and the destination group wrap into each other, and a re-open takes the open pass again', async () => {
  const app = await open('../../fixtures/navigation-rail.tsx', { clock: {}, platform: 'macos' })
  await app.press('id:rh-open')
  await app.waitFor('id:rh-scrim')
  // The open pass: the header's FAB (the first interactive item, no menu here).
  await app.keyboard.press('enter')
  await app.waitFor('text:header presses:1')
  // Forward: the destination group is the overlay's next (and last) stop; Enter on it selects.
  await app.keyboard.press('tab')
  await app.keyboard.press('enter')
  await app.waitUntil(() => selectedDestination(app, 'rh') === 'Inbox')
  expect(app.texts()).toContain('bg-focus:no')
  // Past the group, Tab wraps to the header; Shift+Tab from the header wraps back to the group.
  await app.keyboard.press('tab')
  await app.keyboard.press('enter')
  await app.waitFor('text:header presses:2')
  await app.keyboard.press('shift+tab')
  await app.keyboard.press('down')
  await app.keyboard.press('enter')
  await app.waitUntil(() => selectedDestination(app, 'rh') === 'Starred')
  expect(app.texts()).toContain('bg-focus:no')
  // Closed, then opened again: a fresh overlay, a fresh open pass.
  await app.keyboard.press('escape')
  await app.waitFor('id:rh-scrim', { state: 'gone' })
  // The overlay took Escape over the app's earlier global binding; once gone, the app's fires.
  expect(app.texts()).toContain('global-escapes:0')
  await app.keyboard.press('escape')
  await app.waitFor('text:global-escapes:1')
  await app.press('id:rh-open')
  await app.waitFor('id:rh-scrim')
  await app.keyboard.press('enter')
  await app.waitFor('text:header presses:3')
})

/** A channel that records what moved it: a `set` lands at once, a `spring` states its row. */
function recordingChannel() {
  const moves: Array<{ to: number, set: boolean, spring?: SpringPreset }> = []
  const channel = {
    set(to: number) {
      moves.push({ to, set: true })
    },
    spring(to: number, spring: SpringPreset) {
      moves.push({ to, set: false, spring })
      return Promise.resolve({ finished: true })
    },
  } as unknown as AnimatedValue
  return { moves, channel }
}

test('the overlay slide: DefaultSpatial to the dock AND back to the park (the pinned modal rail spec); reduced motion lands at once', async () => {
  // WideNavigationRail.kt:745 + WideNavigationRailState.kt:166-224: `expand()` and `collapse()`
  // share one spec, DefaultSpatial — the row is read from the theme, never typed.
  const { moves, channel } = recordingChannel()
  const slide = createRailSlide(channel, MD, 360, () => false)
  await slide.enter()
  await slide.exit()
  expect(moves).toEqual([
    {
      to: 0,
      set: false,
      spring: springPresetFrom(MD, 'defaultSpatial'),
    },
    {
      to: -360,
      set: false,
      spring: springPresetFrom(MD, 'defaultSpatial'),
    },
  ])
  const reduced = recordingChannel()
  const still = createRailSlide(reduced.channel, MD, 360, () => true)
  await still.enter()
  await still.exit()
  expect(reduced.moves).toEqual([
    { to: 0, set: true },
    { to: -360, set: true },
  ])
})
