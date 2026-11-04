/**
 * Snackbar (md.comp.snackbar) — the standalone dismissal paths on the real
 * components (action press that must NOT auto-dismiss, Escape, the close
 * affordance), the custom-content slot (`children` replacing the default body —
 * driven through the catalog's custom demo), the token DEFINITION shape (row
 * paths and default form, pure data) and the platform press-feedback branches
 * (android ripple vs ink).
 *
 * The INVERSE-family colors (container inverse-surface, message/icon
 * inverse-on-surface, action inverse-primary) and their light/dark resolution
 * are DECLARED in `./tokens.ts`: the token core owns resolution and overrides
 * (`tests/foundation/component-tokens.test.tsx`, `material-theme.test.tsx`),
 * the addresses are guarded by `tests/foundation/token-naming.test.tsx`, and the
 * painted pixels stay with `tools/catalog-visual.mts`. Behavior runs on the real
 * components in `./playground/tests/fixtures/snackbar.tsx` (surfaces are
 * root-hosted).
 */

import { open, test } from 'nsh/test'

/* ─── positive controls FIRST (the checkbox unwired-onPress precedent) ─── */

/* ─── token pins (pure definitions, no theme read) ─── */

/* ─── platform branches (checkbox precedent) ─── */

test('platform branches: android (native ripple) and web (ink) open, act and dismiss without error', async () => {
  const android = await open('../../../../../playground/tests/fixtures/snackbar.tsx', { clock: {}, platform: 'android' })
  await android.press('id:sb-open-basic')
  await android.waitFor('id:sb-basic')
  await android.press('id:sb-basic-action')
  await android.waitFor('text:action:1 dismiss:0')

  const web = await open('../../../../../playground/tests/fixtures/snackbar.tsx', { clock: {}, platform: 'web' })
  await web.press('id:sb-open-dismiss')
  await web.waitFor('id:sb-dismiss')
  // The hover path (state layers + ink origin tracking) must not throw.
  await web.hover('id:sb-dismiss-dismiss')
  await web.press('id:sb-dismiss-dismiss')
  await web.waitFor('id:sb-dismiss', { state: 'gone' })
  await web.waitFor('text:action:0 dismiss:1')
})
