/**
 * Loading indicator — the prop combinations, driven through the
 * loading-indicator playground.
 *
 * The playground's knobs are the indicator's props, so a combination is an
 * address (`kind=contained`) rather than a fixture row. What a playground can
 * express of this component is its platform branches: both forms mount as one
 * busy progressbar on the android and web canvas paths. The rest stays on
 * `tests/fixtures/loading-indicator.tsx` — the caller's label on the announced
 * node (the playground has no label knob), the press hosts' own requested size
 * and progress steps, and the caller-owned JSX slot that swaps a form (the
 * playground's `kind` knob remounts instead). The playground's own wiring is
 * `playgrounds/loading-indicator/loading-indicator.test.tsx`'s.
 */

import { expect, test } from 'nsh/test'
import { openPlayground } from '../../playground'

const KINDS = ['plain', 'contained'] as const

test('platform branches: android and web mount each form as one busy progressbar', async () => {
  for (const platform of ['android', 'web'] as const) {
    for (const kind of KINDS) {
      const app = await openPlayground('loading-indicator', { kind }, { platform })
      const node = app.accessibility('id:subject')
      expect(node?.role).toBe('progressbar')
      expect(node?.busy).toBe(true)
    }
  }
})
