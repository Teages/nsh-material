/**
 * Playground catalog theme scopes: a local `MaterialThemeProvider`'s NEAR-scope
 * override added/removed at runtime, and appearance switching — both read as
 * STATE the fixture itself prints (each probe's Text is `"<scope> <resolved
 * primary>"`), never as a span color compared to a palette value.
 *
 * EVIDENCE BOUNDARY: which role a resolved `sys.color` / `sys.typescale` /
 * `sys.shape` override reaches is DECLARED in the theme layers, so nothing
 * here re-proves override resolution — the token core owns it
 * (`tests/foundation/material-theme.spec.tsx`). What is left is the runtime
 * behaviour: adding an override changes what the nested scope resolves, and
 * removing it inherits the enclosing scheme again.
 */

import { createColorScheme } from '@teages/native-shell-material'

import { open } from 'nsh/test'
import { describe, expect, test } from 'vitest'

const FIXTURE = './playground/tests/fixtures/catalog-theme.tsx'
const OUTER = createColorScheme('#6750a4')

describe('catalog UI under local theme scopes', () => {
  test('a near scope\'s override appears and is removed at runtime', async () => {
    const app = await open(FIXTURE, { clock: {} })
    // Before the toggle the near scope resolves the enclosing scheme.
    expect(app.texts()).toContain(`near ${OUTER.light.primary}`)

    await app.press('id:fx-near-toggle')
    await app.waitFor('text:near #00ff00')

    // Removing the assignment inherits the enclosing scheme again.
    await app.press('id:fx-near-toggle')
    await app.waitFor(`text:near ${OUTER.light.primary}`)
  })

  test('appearance switching re-resolves scoped roles without freezing', async () => {
    const app = await open(FIXTURE, { clock: {} })
    expect(app.texts()).toContain(`outer ${OUTER.light.primary}`)

    await app.setColorScheme('dark')
    await app.waitUntil(() => app.texts().includes(`outer ${OUTER.dark.primary}`))
    // The nested near scope reads its parent's scheme, so its readout follows
    // the same flip instead of holding the light map it first resolved.
    expect(app.texts()).toContain(`near ${OUTER.dark.primary}`)
    expect(app.texts()).not.toContain(`near ${OUTER.light.primary}`)
  })
})
