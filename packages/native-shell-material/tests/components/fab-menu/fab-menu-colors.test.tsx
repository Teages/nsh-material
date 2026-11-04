/**
 * COLOR evidence for the migrated FabMenu tree (`comp.fabMenu.*`): the anchor
 * transform and the item rows through the real Text spans AND the exported
 * resolvers (`fabMenuAnchorColors` / `fabMenuItemColors`), the color-set
 * pairing with `fabVariant` (incl. the surface → primary mapping), the shared
 * disabled pair, and reactivity to the system appearance.
 *
 * EVIDENCE BOUNDARY: the headless API reads TEXT
 * spans only. The extended anchor's label span and each item's label span
 * ARE the real component's Texts (content colors; queried on the real
 * testIDs), but container colors are NOT carried by any span of the real
 * nodes — those assertions run through fixture probes bound to
 * `fabMenuAnchorColors`/`fabMenuItemColors` and therefore verify the
 * RESOLVER's values and reactivity, NOT the rendered visuals. Probes carry
 * every resolved value as the probe text's COLOR — the headless engine
 * does not populate span backgroundColor. The
 * anchor's open-state colors, the rotation morph and the stagger springs
 * are Animated/transition values the headless API cannot read — they stay
 * inspection-only here, stated per test.
 */

import { expect, open, test } from 'nsh/test'

import { typeStyle } from '../../../src/foundation/theme/static'

/**
 * baseline data (src/foundation/theme/tokens/color.json) light/dark values the assertions below pin to (spanStyle
 * reports `#rrggbbaa`; the baseline data stores 6-digit hex the engine
 * normalizes).
 */
const LIGHT = {
  primary: '#6750a4ff',
  onPrimary: '#ffffffff',
  secondary: '#625b71ff',
  tertiary: '#7d5260ff',
  primaryContainer: '#eaddffff',
  onPrimaryContainer: '#4f378bff',
  secondaryContainer: '#e8def8ff',
  onSecondaryContainer: '#4a4458ff',
  tertiaryContainer: '#ffd8e4ff',
  onTertiaryContainer: '#633b48ff',
  surfaceContainerHigh: '#ece6f0ff',
  onSurface: '#1d1b20',
}
const DARK = { primaryContainer: '#4f378bff', onPrimaryContainer: '#eaddffff' }

/**
 * on-surface at the disabled opacities (withAlpha rounds the alpha
 * byte): 0.12 → …1f, 0.38 → …61 (md.sys.state defaults — no disabled
 * rows exist in any hub fab-menu set).
 */
const DISABLED = { container: `${LIGHT.onSurface}1f`, content: `${LIGHT.onSurface}61` }

test('anchor colors: the closed label carries the colorway content token (real span)', async () => {
  const app = await open('../../../../../playground/tests/fixtures/fab-menu.tsx', { clock: {} })
  expect(app.spanStyle('id:fm-primary-fab >> text:Create').color).toBe(LIGHT.onPrimaryContainer)
  expect(app.spanStyle('id:fm-secondary-fab >> text:Share').color).toBe(LIGHT.onSecondaryContainer)
  expect(app.spanStyle('id:fm-tertiary-fab >> text:Edit').color).toBe(LIGHT.onTertiaryContainer)
  // The surface colorway's content is plain primary (the FAB's rows).
  expect(app.spanStyle('id:fm-surface-fab >> text:Compose').color).toBe(LIGHT.primary)
})

test('item colors + typescale: the label span carries the set content token at title-medium (real span)', async () => {
  const app = await open('../../../../../playground/tests/fixtures/fab-menu.tsx', { clock: {} })
  await app.press('id:fm-primary-fab')
  await app.waitFor('id:fm-primary-menu')
  // comp.fabMenu.primaryContainer.listItem.labelText.color =
  // on-primary-container; comp.fabMenu.menuItem.labelText = title-medium
  // (16/24, w500) through the DERIVED `type` aggregate.
  const label = app.spanStyle('id:fm-primary-item-post >> text:New post')
  expect(label.color).toBe(LIGHT.onPrimaryContainer)
  expect(label.fontSize).toBe(typeStyle('titleMedium').fontSize)
  expect(label.fontSize).toBe(16)
  expect(label.fontWeight).toBe(500)
  // Close the primary menu, then the other sets resolve their own
  // content colors (real spans).
  await app.press('id:fm-primary-item-story')
  await app.waitFor('id:fm-primary-menu', { state: 'gone' })
  await app.press('id:fm-secondary-fab')
  await app.waitFor('id:fm-secondary-menu')
  expect(app.spanStyle('id:fm-secondary-item-post >> text:New post').color).toBe(
    LIGHT.onSecondaryContainer,
  )
})

test('resolver probes: anchor closed/open/disabled + item containers follow the hub sets (evidence boundary: the RESOLVER, not the nodes)', async () => {
  const app = await open('../../../../../playground/tests/fixtures/fab-menu.tsx', { clock: {} })
  // Closed anchor = the FAB colorway containers (../fab's token rows).
  expect(app.spanStyle('id:probe-primary-anchor-closed-container >> text:probe-primary-anchor-closed-container').color).toBe(LIGHT.primaryContainer)
  expect(app.spanStyle('id:probe-secondary-anchor-closed-container >> text:probe-secondary-anchor-closed-container').color).toBe(LIGHT.secondaryContainer)
  expect(app.spanStyle('id:probe-tertiary-anchor-closed-container >> text:probe-tertiary-anchor-closed-container').color).toBe(LIGHT.tertiaryContainer)
  expect(app.spanStyle('id:probe-surface-anchor-closed-container >> text:probe-surface-anchor-closed-container').color).toBe(LIGHT.surfaceContainerHigh)
  // Open anchor = the close-button sets (plain colors — "Contrasting
  // close button and item colors"); surface maps to the primary set.
  expect(app.spanStyle('id:probe-primary-anchor-open-container >> text:probe-primary-anchor-open-container').color).toBe(LIGHT.primary)
  expect(app.spanStyle('id:probe-secondary-anchor-open-container >> text:probe-secondary-anchor-open-container').color).toBe(LIGHT.secondary)
  expect(app.spanStyle('id:probe-tertiary-anchor-open-container >> text:probe-tertiary-anchor-open-container').color).toBe(LIGHT.tertiary)
  expect(app.spanStyle('id:probe-surface-anchor-open-container >> text:probe-surface-anchor-open-container').color).toBe(LIGHT.primary)
  expect(app.spanStyle('id:probe-primary-anchor-open-content >> text:probe-primary-anchor-open-content').color).toBe(LIGHT.onPrimary)
  // Disabled = the md.sys.state defaults (both elements).
  expect(app.spanStyle('id:probe-anchor-disabled-container >> text:probe-anchor-disabled-container').color).toBe(DISABLED.container)
  expect(app.spanStyle('id:probe-anchor-disabled-content >> text:probe-anchor-disabled-content').color).toBe(DISABLED.content)
  // A disabled anchor that is nevertheless OPEN still reports the close set's
  // pressed state-layer row (the ripple color the host would take).
  expect(app.spanStyle('id:probe-anchor-disabled-state-layer >> text:probe-anchor-disabled-state-layer').color).toBe(LIGHT.onPrimary)
  // Item rows = the *-container sets; surface maps to primary-container.
  expect(app.spanStyle('id:probe-primary-item-container >> text:probe-primary-item-container').color).toBe(LIGHT.primaryContainer)
  expect(app.spanStyle('id:probe-secondary-item-container >> text:probe-secondary-item-container').color).toBe(LIGHT.secondaryContainer)
  expect(app.spanStyle('id:probe-tertiary-item-container >> text:probe-tertiary-item-container').color).toBe(LIGHT.tertiaryContainer)
  expect(app.spanStyle('id:probe-surface-item-container >> text:probe-surface-item-container').color).toBe(LIGHT.primaryContainer)
  expect(app.spanStyle('id:probe-primary-item-content >> text:probe-primary-item-content').color).toBe(LIGHT.onPrimaryContainer)
  expect(app.spanStyle('id:probe-item-disabled-container >> text:probe-item-disabled-container').color).toBe(DISABLED.container)
  expect(app.spanStyle('id:probe-item-disabled-content >> text:probe-item-disabled-content').color).toBe(DISABLED.content)
})

test('theme switching: the resolvers (and the real spans) are reactive to the system appearance', async () => {
  const app = await open('../../../../../playground/tests/fixtures/fab-menu.tsx', { clock: {} })
  expect(app.spanStyle('id:fm-primary-fab >> text:Create').color).toBe(LIGHT.onPrimaryContainer)
  await app.setColorScheme('dark')
  await app.waitUntil(
    () => app.spanStyle('id:fm-primary-fab >> text:Create').color === DARK.onPrimaryContainer,
  )
  await app.waitUntil(
    () =>
      app.spanStyle('id:probe-primary-item-container >> text:probe-primary-item-container')
        .color === DARK.primaryContainer,
  )
  await app.setColorScheme('light')
})

test('resolver probes: the state layer rides the content color in the item and close-button sets', async () => {
  const app = await open('../../../../../playground/tests/fixtures/fab-menu.tsx', { clock: {} })
  const color = (id: string) => app.spanStyle(`id:${id} >> text:${id}`).color
  // The hub state rule: icon.color = label-text.color and the state layer
  // repeats it in every set (comp.fabMenu.<set>.closeButton / <set>Container.
  // listItem — the resolver's stateLayer is the set's PRESSED row).
  expect(color('probe-primary-anchor-open-state-layer')).toBe(LIGHT.onPrimary)
  expect(color('probe-primary-item-state-layer')).toBe(LIGHT.onPrimaryContainer)
  // The list-item set publishes icon.color AND labelText.color as separate
  // rows; both resolve to the set's content color (and the label Text reads
  // the latter — the real span assertion above).
  expect(color('probe-primary-item-content')).toBe(LIGHT.onPrimaryContainer)
  expect(color('probe-primary-item-label')).toBe(LIGHT.onPrimaryContainer)
})
