/**
 * What a library suite opens a family's playground with: the manual clock, the
 * combination as launch parameters (`view`, the knobs' names), the
 * `playground.event` posts captured, and the window and platform. An address
 * is the playground's own: its directory id plus its declared knob names,
 * never a test-only one.
 */

import type { App } from 'nsh/test'

import { open } from 'nsh/test'

export interface PlaygroundEvent {
  name: string
  detail?: unknown
  /** The instance's caption in an example; absent in the knob view. */
  instance?: string
}

/**
 * The playground `id` (`playgrounds/<id>/`) opened on one combination. `open()`
 * resolves an entry against the running TEST FILE, not this module, so the
 * path assumes a suite in `tests/components/<family>/`; a suite elsewhere
 * passes `root`, its own path to the repository root.
 */
export function openPlayground(
  id: string,
  params: { view?: string } & Record<string, unknown> = {},
  options: {
    width?: number
    height?: number
    platform?: 'android' | 'ios' | 'web' | 'macos' | 'windows' | 'linux'
    root?: string
  } = {},
): Promise<App> {
  const { root = '../../../', ...window } = options
  return open(`${root}playgrounds/${id}/App.tsx`, {
    clock: {},
    height: 1200,
    ...window,
    host: {
      params,
      handlers: { 'playground.event': null },
    },
  })
}

/** Every callback the subject reported, in order; `name` keeps one callback's. */
export function events(app: App, name?: string): PlaygroundEvent[] {
  return app.host.posts()
    .filter(post => post.name === 'playground.event')
    .map(post => post.data as PlaygroundEvent)
    .filter(event => name === undefined || event.name === name)
}
