/**
 * Progress indicators — the prop combinations, driven through the
 * progress-indicators playground.
 *
 * The playground's knobs are the four public forms' props, so a combination is
 * an address (`kind=circular-wavy&determinate=true`) rather than a fixture row.
 * What is asserted is the components': every form flips between its loop and its
 * value-driven shape on one mounted subject, and each form mounts and draws on
 * the android and web branches. What the playground cannot hold stays on
 * `tests/fixtures/progress.tsx`: the caller's label on the announced node and a
 * press host's own value cycle (the indicators are display-only). The
 * playground's own wiring is
 * `playgrounds/progress-indicators/progress-indicators.test.tsx`'s.
 */

import type { App } from 'nsh/test'

import { expect, test } from 'nsh/test'
import { openPlayground } from '../../playground'

const KINDS = [
  'linear',
  'linear-wavy',
  'circular',
  'circular-wavy',
] as const

function openProgress(
  params: Record<string, unknown> = {},
  options: { platform?: 'android' | 'web' } = {},
): Promise<App> {
  return openPlayground('progress-indicators', params, options)
}

/** What the one subject announces: its role and whether its loop runs. */
async function announced(app: App): Promise<{ role?: string | null, busy: boolean } | undefined> {
  const node = app.accessibility('id:subject')
  return node === null
    ? undefined
    : { role: node.role, busy: node.busy }
}

test('determinate: every form loops until the knob freezes it on the same subject', async () => {
  for (const kind of KINDS) {
    const app = await openProgress({ kind })
    expect(await announced(app)).toEqual({ role: 'progressbar', busy: true })
    await app.press('id:expand')
    await app.waitFor('id:panel')
    await app.press('id:knob-determinate')
    expect(await announced(app)).toEqual({ role: 'progressbar', busy: false })
  }
})

test('platform branches: android and web mount every form as one progressbar', async () => {
  for (const platform of ['android', 'web'] as const) {
    for (const kind of KINDS) {
      const app = await openProgress({ kind }, { platform })
      expect(await announced(app)).toEqual({ role: 'progressbar', busy: true })
    }
  }
})
