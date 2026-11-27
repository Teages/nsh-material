/**
 * What a playground's own tests open with: the manual clock, launch parameters
 * and, third, the window's size. The panel is folded unless a test unfolds it
 * (`id:expand`), so the stage's selectors and texts meet the stage alone. The
 * bar, the panel and the stage's own contract is `kit/kit.test.tsx`'s.
 */

import type { open } from 'nsh/test'

import { open as openApp } from 'nsh/test'

/** A playground opened on one view; the parameters are its knobs, the stage's and the scheme. */
export function openPlayground(
  entry: string,
  params: { view?: string } & Record<string, unknown> = {},
  window: { width?: number, height?: number } = {},
): ReturnType<typeof open> {
  return openApp(entry, {
    clock: {},
    ...window,
    host: { params },
  })
}
