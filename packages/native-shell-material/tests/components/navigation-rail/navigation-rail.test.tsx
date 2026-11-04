/**
 * Targeted validation for the token-stack navigation rail, migrated onto the
 * six pinned `md.comp.nav-rail.*` sets (namespace `comp.navRail.*`): the
 * expressive color rows (active label secondary, state layer
 * on-secondary-container in BOTH states — the legacy-correcting ruling), the
 * per-interaction color+opacity rows, per-variant geometry pinned through the
 * DEFINITION tree (the JSON no longer carries row values), expanded
 * (standard/modal) + wide + header + alignment variants, typescales, presses
 * (positive control FIRST) and the dark scheme. Theme values asserted here
 * come from src/foundation/theme/tokens/color.json — the test fails if either the
 * data pipeline or the baseline color data drifts.
 *
 * The navigation rail exposes four axes: the dismissible modal
 * (scrim/Escape → onDismiss, inside presses do not), the responsive
 * window-size-class switch driven through app.setViewport (a real resize,
 * not a prop flip), bottom alignment and the explicit orientation API
 * (horizontal ITEMS; the rail stays vertical). Geometry claims use the
 * fixture's onLayout frame captions — the headless engine exposes no
 * child bounds reads. Bottom alignment's exact placement is a
 * justifyContent pin plus press behavior; the child frame itself is an
 * evidence boundary (no bounds read), recorded here and in the JSON.
 *
 * The token wave adds: (a) token-path pins for every hub row under its own
 * name, (b) the theme-override fixture proving a derived typography aggregate,
 * a geometry row and an interaction-state row reach REAL consumers, and
 * (c) the JSON provenance-only invariant.
 */

import type { AnimatedNode } from 'nsh'
import type { NavigationRailTokenContract } from '../../../src/components/navigation-rail/tokens'

import type { Derive } from '../../../src/foundation/token/component-tokens'

import type { ComponentOverrides } from '../../../src/foundation/token/define-theme'
import { expect, open, test } from 'nsh/test'
import { createThemeSource, lightSys, materialRef } from '../../../src'
import { navigationRailJustifyContent } from '../../../src/components/navigation-rail'
import {
  NAVIGATION_RAIL_TOKEN_NAME,
  NAVIGATION_RAIL_TOKENS,

} from '../../../src/components/navigation-rail/tokens'
import { hitSlopForTarget } from '../../../src/foundation/style'
import { cornerRadius } from '../../../src/foundation/theme/static'
import { componentTokenTree } from '../../../src/foundation/token/component-tokens'
import { tokenPath } from '../../../src/foundation/token/material-theme'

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
 * baseline data (src/foundation/theme/tokens/color.json) values the assertions below pin to (spanStyle reports
 * `#rrggbbaa`; the baseline data stores 6-digit hex the engine normalizes).
 */
const LIGHT = {
  secondary: '#625b71ff',
  onSurfaceVariant: '#49454fff',
  onSecondaryContainer: '#4a4458ff',
  secondaryContainer: '#e8def8ff',
}
const DARK = {
  secondary: '#ccc2dcff',
  onSurfaceVariant: '#cac4d0ff',
  onSecondaryContainer: '#e8def8ff',
}

test('presses: the enabled rail reports every destination before anything else is asserted', async () => {
  const app = await open('../../../../../playground/tests/fixtures/navigation-rail.tsx', { clock: {} })
  // Positive control first (checkbox false-pass precedent): an enabled
  // destination reports through onChange (its per-section counter
  // increments) and the selection colors follow the presses.
  await app.press('id:r1-starred')
  expect(app.texts()).toContain('1')
  expect(app.spanStyle('id:r1-starred >> text:Starred').color).toBe(LIGHT.secondary)
  expect(app.spanStyle('id:r1-inbox >> text:Inbox').color).toBe(LIGHT.onSurfaceVariant)
  await app.press('id:r1-inbox')
  expect(app.spanStyle('id:r1-inbox >> text:Inbox').color).toBe(LIGHT.secondary)
  expect(app.spanStyle('id:r1-starred >> text:Starred').color).toBe(LIGHT.onSurfaceVariant)
})

test('presses: each destination counts its own presses only', async () => {
  const app = await open('../../../../../playground/tests/fixtures/navigation-rail.tsx', { clock: {} })
  await app.press('id:r1-starred')
  await app.press('id:r1-starred')
  await app.press('id:r1-settings')
  // texts: the counter spans render "2" (starred) and "1" (settings),
  // inbox stays unpressed.
  expect(app.texts()).toContain('2')
  expect(app.texts()).toContain('1')
  // the single selection moved to settings — starred rides the unselected
  // color again, settings the selected one
  expect(app.spanStyle('id:r1-starred >> text:Starred').color).toBe(LIGHT.onSurfaceVariant)
  expect(app.spanStyle('id:r1-settings >> text:Settings').color).toBe(LIGHT.secondary)
})

test('colors: the expressive rows — active label secondary, on-secondary-container state layers, secondary-container indicator', async () => {
  const app = await open('../../../../../playground/tests/fixtures/navigation-rail.tsx', { clock: {} })
  // Resolver probes (icons/indicators are Canvas/Views — span-unreadable).
  expect(app.spanStyle('id:p-vs-icon >> text:p-vs-icon').color).toBe(LIGHT.onSecondaryContainer)
  expect(app.spanStyle('id:p-vs-label >> text:p-vs-label').color).toBe(LIGHT.secondary)
  expect(app.spanStyle('id:p-vs-indicator >> text:p-vs-indicator').color).toBe(LIGHT.secondaryContainer)
  expect(app.spanStyle('id:p-vs-state >> text:p-vs-state').color).toBe(LIGHT.onSecondaryContainer)
  // Inactive items ride the SAME state-layer color (the expressive row the
  // legacy build got wrong with on-surface) and on-surface-variant content.
  expect(app.spanStyle('id:p-vi-icon >> text:p-vi-icon').color).toBe(LIGHT.onSurfaceVariant)
  expect(app.spanStyle('id:p-vi-label >> text:p-vi-label').color).toBe(LIGHT.onSurfaceVariant)
  expect(app.spanStyle('id:p-vi-state >> text:p-vi-state').color).toBe(LIGHT.onSecondaryContainer)
  // Horizontal (expanded) items: the active label rides the indicator's
  // content color (hub color-roles figure), composed from the active icon row.
  expect(app.spanStyle('id:p-hs-label >> text:p-hs-label').color).toBe(LIGHT.onSecondaryContainer)
  expect(app.spanStyle('id:p-hi-label >> text:p-hi-label').color).toBe(LIGHT.onSurfaceVariant)
  // Real spans agree with the resolver (vertical label = secondary).
  expect(app.spanStyle('id:r1-inbox >> text:Inbox').color).toBe(LIGHT.secondary)
  expect(app.spanStyle('id:r3-inbox >> text:Inbox').color).toBe(LIGHT.onSecondaryContainer)
})

test('colors: the per-interaction rows compose at their OWN token opacities', async () => {
  const app = await open('../../../../../playground/tests/fixtures/navigation-rail.tsx', { clock: {} })
  // The hub prints the opacity row once per interaction state; both selection
  // states read it while each keeps its own color leaf.
  // active: on-secondary-container #4a4458 @ hover 0.08 / focus 0.10 /
  // pressed 0.10.
  expect(app.spanStyle('id:p-vs-hover >> text:p-vs-hover').color).toBe('#4a445814')
  expect(app.spanStyle('id:p-vs-focus >> text:p-vs-focus').color).toBe('#4a44581a')
  expect(app.spanStyle('id:p-vs-ripple >> text:p-vs-ripple').color).toBe('#4a44581a')
  // inactive: same color rows → the same composed values.
  expect(app.spanStyle('id:p-vi-hover >> text:p-vi-hover').color).toBe('#4a445814')
  expect(app.spanStyle('id:p-vi-focus >> text:p-vi-focus').color).toBe('#4a44581a')
  expect(app.spanStyle('id:p-vi-ripple >> text:p-vi-ripple').color).toBe('#4a44581a')
})

test('typescale: vertical items use label-medium, expanded items label-large', async () => {
  const app = await open('../../../../../playground/tests/fixtures/navigation-rail.tsx', { clock: {} })
  const vertical = app.spanStyle('id:r1-inbox >> text:Inbox')
  expect(vertical.fontSize).toBe(12)
  expect(vertical.fontWeight).toBe(500)
  const horizontal = app.spanStyle('id:r3-inbox >> text:Inbox')
  expect(horizontal.fontSize).toBe(14)
  expect(horizontal.fontWeight).toBe(500)
})

test('appearance: dark scheme re-resolves the reactive spans', async () => {
  const app = await open('../../../../../playground/tests/fixtures/navigation-rail.tsx', { clock: {} })
  await app.setColorScheme('dark')
  expect(app.spanStyle('id:r1-inbox >> text:Inbox').color).toBe(DARK.secondary)
  expect(app.spanStyle('id:r1-starred >> text:Starred').color).toBe(DARK.onSurfaceVariant)
  // The state layer follows the scheme through the resolver probes.
  expect(app.spanStyle('id:p-vi-state >> text:p-vi-state').color).toBe(DARK.onSecondaryContainer)
  expect(app.spanStyle('id:p-vi-hover >> text:p-vi-hover').color).toBe('#e8def814')
  expect(app.spanStyle('id:p-vi-focus >> text:p-vi-focus').color).toBe('#e8def81a')
  expect(app.spanStyle('id:p-vs-label >> text:p-vs-label').color).toBe(DARK.secondary)
})

test('expanded: presses land and the modal container tokens pin', async () => {
  const app = await open('../../../../../playground/tests/fixtures/navigation-rail.tsx', { clock: {} })
  await app.press('id:r3-starred')
  expect(app.texts()).toContain('1')
  expect(app.spanStyle('id:r3-starred >> text:Starred').color).toBe(LIGHT.onSecondaryContainer)
  // Modal container rows (the modal look itself is runtime verification:
  // surface-container fill, level-2 shadow, 16dp corners).
  const t = railTokens()
  expect(tokenPath(t.expanded.modal.container.color)).toBe(
    'comp.navRail.expanded.modal.container.color',
  )
  expect(t.expanded.modal.container.elevation().dp).toBe(3)
  expect(t.expanded.modal.container.shape()).toBe('large')
  expect(cornerRadius(t.expanded.modal.container.shape(), t.expanded.container.width.minimum())).toBe(16)
  expect(typeof t.expanded.modal.container.elevation().boxShadow).toBe('string')
  expect(t.expanded.container.width.minimum()).toBe(220)
  expect(t.expanded.container.width.maximum()).toBe(360)
  // Modal rail renders its destinations.
  expect(app.shows('id:r4-inbox')).toBe(true)
})

test('wide rail: 96dp container pin, the header FAB works, item presses land past the header', async () => {
  const app = await open('../../../../../playground/tests/fixtures/navigation-rail.tsx', { clock: {} })
  const t = railTokens()
  expect(t.collapsed.container.width()).toBe(96)
  expect(t.collapsed.narrow.container.width()).toBe(80)
  // Header slot (FAB) reports its own presses…
  await app.press('id:r2-fab')
  expect(app.texts()).toContain('1')
  // …and the destinations under it still receive theirs.
  await app.press('id:r2-settings')
  expect(app.spanStyle('id:r2-settings >> text:Settings').color).toBe(LIGHT.secondary)
})

test('alwaysShowLabel=false: labels still resolve per state (the fade is runtime-verified)', async () => {
  const app = await open('../../../../../playground/tests/fixtures/navigation-rail.tsx', { clock: {} })
  // Headless text-span registration is not gated by opacity (fab-menu
  // precedent), so presence holds; colors still follow selection.
  expect(app.texts()).toContain('Settings')
  expect(app.spanStyle('id:r6-inbox >> text:Inbox').color).toBe(LIGHT.secondary)
  expect(app.spanStyle('id:r6-starred >> text:Starred').color).toBe(LIGHT.onSurfaceVariant)
})

test('geometry: every hub row is a field-exact token in the comp.navRail tree', () => {
  // Every geometry row the hub publishes is a TOKEN under its own name.
  const t = railTokens()
  // md.comp.nav-rail.collapsed.*
  expect(t.collapsed.container.width()).toBe(96)
  expect(t.collapsed.narrow.container.width()).toBe(80)
  expect(t.collapsed.container.elevation().dp).toBe(0)
  expect(t.collapsed.container.shape()).toBe('none')
  expect(t.collapsed.topSpace()).toBe(44)
  expect(t.collapsed.item.verticalSpace()).toBe(4)
  // md.comp.nav-rail.expanded.*
  expect(t.expanded.container.width.minimum()).toBe(220)
  expect(t.expanded.container.width.maximum()).toBe(360)
  expect(t.expanded.container.elevation().dp).toBe(0)
  expect(t.expanded.container.shape()).toBe('none')
  expect(t.expanded.topSpace()).toBe(44)
  expect(t.expanded.betweenItemSpace()).toBe(0)
  // The hub row annotated "Token moved to nav rail item horizontal set":
  // addressable, transcribed, not applied.
  expect(t.expanded.vertical.trailingSpace()).toBe(20)
  // md.comp.nav-rail.item.* (common)
  expect(t.item.icon.size()).toBe(24)
  expect(t.item.activeIndicator.shape()).toBe('full')
  expect(t.item.activeIndicator.leadingSpace()).toBe(16)
  expect(t.item.activeIndicator.iconLabelSpace()).toBe(8)
  expect(t.item.activeIndicator.trailingSpace()).toBe(16)
  expect(t.item.container.height()).toBe(64)
  expect(t.item.container.shape()).toBe('none')
  expect(t.item.container.verticalSpace()).toBe(6)
  expect(t.item.short.container.height()).toBe(56)
  expect(t.item.headerSpaceMinimum()).toBe(40)
  // md.comp.nav-rail.item.vertical.*
  expect(t.item.vertical.activeIndicator.height()).toBe(32)
  expect(t.item.vertical.activeIndicator.width()).toBe(56)
  expect(t.item.vertical.labelText.type().fontSize).toBe(12)
  expect(t.item.vertical.labelText.type().lineHeight).toBe(16)
  expect(t.item.vertical.iconLabelSpace()).toBe(4)
  expect(t.item.vertical.leadingSpace()).toBe(16)
  expect(t.item.vertical.trailingSpace()).toBe(16)
  // md.comp.nav-rail.item.horizontal.*
  expect(t.item.horizontal.labelText.type().fontSize).toBe(14)
  expect(t.item.horizontal.labelText.type().lineHeight).toBe(20)
  expect(t.item.horizontal.activeIndicator.height()).toBe(56)
  expect(t.item.horizontal.fullWidth.leadingSpace()).toBe(16)
  expect(t.item.horizontal.fullWidth.trailingSpace()).toBe(16)
  expect(t.item.horizontal.iconLabelSpace()).toBe(8)
  // Indicator shape: corner full of the published pill heights.
  expect(cornerRadius(t.item.activeIndicator.shape(), t.item.vertical.activeIndicator.height())).toBe(16)
  expect(cornerRadius(t.item.activeIndicator.shape(), t.item.horizontal.activeIndicator.height())).toBe(28)
})

test('tokens: the expressive rows are addressable under the hub\'s own row names', () => {
  // The VALUES are asserted through the fixture probes above (the evidence
  // boundary: a token has no value at module scope); the definition's paths
  // and default forms are the data pinned here.
  const t = railTokens()
  expect(tokenPath(t.collapsed.container.color)).toBe('comp.navRail.collapsed.container.color')
  expect(tokenPath(t.collapsed.container.width)).toBe('comp.navRail.collapsed.container.width')
  expect(tokenPath(t.collapsed.narrow.container.width)).toBe(
    'comp.navRail.collapsed.narrow.container.width',
  )
  expect(tokenPath(t.expanded.container.color)).toBe('comp.navRail.expanded.container.color')
  expect(tokenPath(t.expanded.modal.container.color)).toBe(
    'comp.navRail.expanded.modal.container.color',
  )
  expect(tokenPath(t.expanded.container.width.minimum)).toBe(
    'comp.navRail.expanded.container.width.minimum',
  )
  expect(tokenPath(t.item.active.icon.color)).toBe('comp.navRail.item.active.icon.color')
  expect(tokenPath(t.item.active.labelText.color)).toBe(
    'comp.navRail.item.active.labelText.color',
  )
  expect(tokenPath(t.item.active.indicator.color)).toBe(
    'comp.navRail.item.active.indicator.color',
  )
  expect(tokenPath(t.item.inactive.labelText.color)).toBe(
    'comp.navRail.item.inactive.labelText.color',
  )
  // Every interaction state of either selection state owns its own color row;
  // the active rows additionally own the opacity row the hub prints there.
  for (const row of [t.item.active, t.item.inactive]) {
    for (const state of [row.hovered, row.focused, row.pressed]) {
      expect(tokenPath(state.stateLayer.color)).toMatch(
        /^comp\.navRail\.item\.(active|inactive)\.(hovered|focused|pressed)\.stateLayer\.color$/,
      )
    }
  }
  for (const state of [t.item.active.hovered, t.item.active.focused, t.item.active.pressed]) {
    expect(tokenPath(state.stateLayer.opacity)).toMatch(
      /^comp\.navRail\.item\.active\.(hovered|focused|pressed)\.stateLayer\.opacity$/,
    )
  }
  // The label TYPOGRAPHY rows: the aggregate derives from the five columns.
  expect(tokenPath(t.item.vertical.labelText.type)).toBe(
    'comp.navRail.item.vertical.labelText.type',
  )
  expect(tokenPath(t.item.vertical.labelText.size)).toBe(
    'comp.navRail.item.vertical.labelText.size',
  )
  expect(tokenPath(t.item.horizontal.labelText.type)).toBe(
    'comp.navRail.item.horizontal.labelText.type',
  )
  // The androidx-extension scrim leaf.
  expect(tokenPath(t.scrim.color)).toBe('comp.navRail.scrim.color')
  // Reference leaves are node-returning functions; the scrim is an explicit
  // derive(...) (scrim @ 0.32 — the recorded androidx addition).
  const collapsedDefaults = NAVIGATION_RAIL_TOKENS.collapsed as {
    container: { color: unknown }
  }
  expect(typeof collapsedDefaults.container.color).toBe('function')
  const scrimDefaults = NAVIGATION_RAIL_TOKENS.scrim as { color: unknown }
  expect(typeof (scrimDefaults.color as Derive<string>).derive).toBe('function')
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
  const app = await open('../../../../../playground/tests/fixtures/navigation-rail.tsx', { clock: {} })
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
  expect(app.spanStyle('id:mx-starred >> text:Starred').color).toBe(LIGHT.onSecondaryContainer)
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
  const app = await open('../../../../../playground/tests/fixtures/navigation-rail.tsx', { clock: {} })
  // The default headless viewport is 390×844 → compact: the inline rail is
  // hidden. The caller's menu trigger opens the modal overlay instead.
  expect(app.shows('id:rc-inbox')).toBe(false)
  await app.press('id:rc-menu')
  await app.waitFor('id:rc-scrim')
  // The compact overlay is the expanded (horizontal-item) rail: label-large.
  expect(app.spanStyle('id:rc-inbox >> text:Inbox').fontSize).toBe(14)
  await app.press('id:rc-scrim')
  await app.waitFor('id:rc-scrim', { state: 'gone' })
  // Medium 700 → collapsed inline rail, label-medium, 80dp frame. The
  // frame is the fixture's onLayout caption (real layout, not a prop).
  await app.setViewport(700, 844)
  await app.waitFor('id:rc-inbox')
  expect(app.spanStyle('id:rc-inbox >> text:Inbox').fontSize).toBe(12)
  const mediumFrame = app.texts().find(t => t.startsWith('rail '))
  expect(mediumFrame?.startsWith('rail 80x')).toBe(true)
  // Expanded 1000 → expanded inline rail: label-large and the 220dp
  // minimum container width from the token rows.
  await app.setViewport(1000, 844)
  await app.waitFor('id:rc-inbox')
  expect(app.spanStyle('id:rc-inbox >> text:Inbox').fontSize).toBe(14)
  const expandedFrame = app.texts().find(t => t.startsWith('rail '))
  const expandedWidth = Number(expandedFrame?.slice('rail '.length).split('x')[0])
  const t = railTokens()
  expect(expandedWidth).toBeGreaterThanOrEqual(t.expanded.container.width.minimum())
  expect(expandedWidth).toBeLessThanOrEqual(t.expanded.container.width.maximum())
  // Back to compact: the rail hides again (the threshold reads live).
  await app.setViewport(500, 844)
  expect(app.shows('id:rc-inbox')).toBe(false)
})

test('arrangements: bottom is reachable and pins the destination group to the end; the header stays top', async () => {
  const app = await open('../../../../../playground/tests/fixtures/navigation-rail.tsx', { clock: {} })
  // The alignment row resolves top/center/bottom to the flexbox ends.
  expect(navigationRailJustifyContent('top')).toBe('flex-start')
  expect(navigationRailJustifyContent('center')).toBe('center')
  expect(navigationRailJustifyContent('bottom')).toBe('flex-end')
  // The bottom-aligned rail is mounted and interactive (the fixture keeps
  // the header outside the destination group, so it remains top-aligned in
  // every arrangement — hub guidelines: menu/FAB always top).
  expect(app.shows('id:r8-inbox')).toBe(true)
  await app.press('id:r8-settings')
  expect(app.spanStyle('id:r8-settings >> text:Settings').color).toBe(LIGHT.secondary)
  // Evidence boundary: the exact child y-offset has no headless bounds
  // read; the group's justifyContent pin is the observable placement.
})

test('orientation: horizontal items take the horizontal set and the expanded container on a collapsed variant', async () => {
  const app = await open('../../../../../playground/tests/fixtures/navigation-rail.tsx', { clock: {} })
  // token rows (specs.md item.horizontal): 56dp indicator, 16/16 full-width
  // spaces, 8dp icon-label space, label-large.
  const t = railTokens()
  expect(t.item.horizontal.activeIndicator.height()).toBe(56)
  expect(t.item.horizontal.fullWidth.leadingSpace()).toBe(16)
  expect(t.item.horizontal.fullWidth.trailingSpace()).toBe(16)
  expect(t.item.horizontal.iconLabelSpace()).toBe(8)
  expect(t.item.horizontal.labelText.type().fontSize).toBe(14)
  // The real collapsed-variant + orientation="horizontal" rail renders the
  // horizontal item set (label-large) and the expanded container width —
  // the old code derived "horizontal" from variant === "expanded" and
  // would have rendered 80dp/label-medium here.
  expect(app.spanStyle('id:r7-inbox >> text:Inbox').fontSize).toBe(14)
  const frame = app.texts().find(t => t.startsWith('ori '))
  const width = Number(frame?.slice('ori '.length).split('x')[0])
  expect(width).toBeGreaterThanOrEqual(t.expanded.container.width.minimum())
  expect(width).toBeLessThanOrEqual(t.expanded.container.width.maximum())
  await app.press('id:r7-starred')
  expect(app.spanStyle('id:r7-starred >> text:Starred').color).toBe(LIGHT.onSecondaryContainer)
  // The vertical collapsed rail is unchanged: label-medium at 80dp.
  expect(app.spanStyle('id:r1-inbox >> text:Inbox').fontSize).toBe(12)
})

test('override: a derived label aggregate, a container row and a state row reach REAL consumers', async () => {
  const app = await open('../../../../../playground/tests/fixtures/navigation-rail-override.tsx', { clock: {} })
  // The derived aggregate sees the overridden size column …
  expect(app.texts()).toContain('17')
  // … and the REAL label span carries it while the untouched columns stay at
  // their sys rows (label-medium 12/16, w500).
  const span = app.spanStyle('id:nro >> text:Home')
  expect(span.fontSize).toBe(17)
  expect(span.fontWeight).toBe(500)
  // The geometry row reaches the rail's own layout: collapsed.narrow
  // .container.width = 120 is the rendered View width (the onLayout frame).
  const frame = app.texts().find(t => t.startsWith('rail '))
  expect(Number(frame?.slice('rail '.length).split('x')[0])).toBe(120)
  // The interaction row's opacity composes at THAT row's alpha:
  // on-secondary-container #4a4458 @0.2 = #4a445833.
  expect(app.texts()).toContain('#4a445833')
})

test('the app override surface accepts a native node on rail containers/labels but not the static channels', () => {
  // Compile-time only: `nsh check` reads railOverrideTypeOnly's body, proving
  // the REAL rail table's override types agree with the per-leaf consumer audit.
  expect(typeof railOverrideTypeOnly).toBe('function')
})
