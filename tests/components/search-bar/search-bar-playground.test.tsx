/**
 * SearchBar — the prop combinations, driven through the search playground.
 *
 * The playground's knobs are the bar's props and its examples sweep one of them
 * with the others held, so a combination is an address
 * (`component=bar&variant=divided&query=mars`) rather than a fixture row. What
 * is asserted is the component's: the controlled query through typing, clear
 * and submit, the focus report each leaves, the trailing slot's auto-clear
 * boundary, the trailing actions' names and presses, the disabled gate and the
 * platform branches. The playground's own wiring is
 * `playgrounds/search/search.test.tsx`'s.
 */

import type { App } from 'nsh/test'

import { expect, test } from 'nsh/test'
import { events, openPlayground } from '../../playground'

const VARIANTS = ['contained', 'divided'] as const
const ACTION_NAMES = ['Voice search', 'More search options'] as const

function openSearch(params: Record<string, unknown> = {}, options: { platform?: 'android' | 'web' } = {}): Promise<App> {
  return openPlayground('search', { component: 'bar', ...params }, options)
}

/** Waits until the subject has reported `name` `count` times, then returns those events. */
async function reported(app: App, name: string, count = 1) {
  await app.waitUntil(() => events(app, name).length >= count)
  return events(app, name)
}

/** The query the bar last asked the caller for. */
function reportedQuery(app: App): string | undefined {
  const changes = events(app, 'onChange')
  const last = changes[changes.length - 1]
  return last === undefined
    ? undefined
    : (last.detail as { value: string }).value
}

test('every variant: typing reports, the clear appears, empties the query and unmounts', async () => {
  for (const variant of VARIANTS) {
    const app = await openSearch({ variant })
    expect(app.shows('id:subject-clear')).toBe(false)
    await app.type('id:subject-input', 'ping')
    await app.waitFor('id:subject-clear')
    expect(app.value('id:subject-input')).toBe('ping')
    expect(reportedQuery(app)).toBe('ping')
    await app.press('id:subject-clear')
    await app.waitFor('id:subject-clear', { state: 'gone' })
    expect(app.value('id:subject-input')).toBe('')
    expect(reportedQuery(app)).toBe('')
  }
})

test('every placeholder names the search field, and the clear is a named enabled button', async () => {
  for (const placeholder of ['Search planets', 'Search']) {
    const app = await openSearch({ placeholder })
    expect(app.shows(`role:search[${placeholder}]`)).toBe(true)
    await app.type('id:subject-input', 'p')
    await app.waitFor('id:subject-clear')
    expect(app.shows('role:button[Clear search]')).toBe(true)
    expect(app.enabled('id:subject-clear')).toBe(true)
    await app.press('id:subject-clear')
    expect(app.value('id:subject-input')).toBe('')
  }
})

test('the return key submits and blurs; the clear re-takes the focus', async () => {
  const app = await openSearch()
  await app.type('id:subject-input', 'hello')
  await reported(app, 'onFocusChange', 1)
  await app.submit('id:subject-input')
  await reported(app, 'onFocusChange', 2)
  expect(events(app, 'onSubmit').map(event => event.detail)).toEqual(['hello'])
  expect(app.value('id:subject-input')).toBe('hello')
  await app.press('id:subject-clear')
  expect((await reported(app, 'onFocusChange', 3)).map(event => event.detail)).toEqual([true, false, true])
  expect(app.value('id:subject-input')).toBe('')
})

test('the trailing slot: an explicit icon or none replaces the auto-clear, and a press reports', async () => {
  const auto = await openSearch({ query: 'q' })
  expect(auto.shows('id:subject-clear')).toBe(true)
  expect(auto.shows('id:subject-action')).toBe(false)

  const empty = await openSearch({ query: 'q', trailingIcon: 'none' })
  expect(empty.shows('id:subject-clear')).toBe(false)
  expect(empty.shows('id:subject-action')).toBe(false)

  const named = await openSearch({ query: 'q', trailingIcon: 'star' })
  expect(named.shows('id:subject-clear')).toBe(false)
  expect(named.shows('role:button[Search action]')).toBe(true)
  await named.press('id:subject-action')
  await named.press('id:subject-action')
  expect(events(named, 'onTrailingIconPress')).toHaveLength(2)
})

test('disabled: the field takes no text, and neither the clear nor an action reports', async () => {
  for (const variant of VARIANTS) {
    const app = await openSearch({
      variant,
      disabled: true,
      query: 'locked',
      trailingActions: 'two',
    })
    expect(app.enabled('id:subject-input')).toBe(false)
    await expect(() => app.type('id:subject-input', 'nope')).rejects.toThrow('not editable')
    expect(app.value('id:subject-input')).toBe('locked')
    expect(app.shows('id:subject-clear')).toBe(true)
    expect(app.enabled('id:subject-clear')).toBe(false)
    await expect(() => app.press('id:subject-clear')).rejects.toThrow()
    for (const name of ACTION_NAMES) {
      expect(app.enabled(`role:button[${name}]`)).toBe(false)
      await expect(() => app.press(`role:button[${name}]`)).rejects.toThrow()
    }
    expect(events(app)).toEqual([])
  }

  const named = await openSearch({ disabled: true, trailingIcon: 'star' })
  expect(named.enabled('id:subject-action')).toBe(false)
  await expect(() => named.press('id:subject-action')).rejects.toThrow()
  expect(events(named)).toEqual([])
})

test('the trailing actions: each is its own named button and press, and the clear joins them', async () => {
  const sets: Record<string, readonly string[]> = {
    none: [],
    voice: ['Voice search'],
    two: [...ACTION_NAMES],
  }
  for (const [actions, names] of Object.entries(sets)) {
    const app = await openSearch({ trailingActions: actions })
    for (const name of ACTION_NAMES) {
      expect(app.count(`role:button[${name}]`)).toBe(names.includes(name)
        ? 1
        : 0)
    }
  }

  const app = await openSearch({ trailingActions: 'two' })
  await app.press('id:subject-action-0')
  await app.press('id:subject-action-1')
  expect(events(app, 'onPress').map(event => event.detail)).toEqual([...ACTION_NAMES])
  await app.type('id:subject-input', 'q')
  await app.waitFor('id:subject-clear')
  await app.press('id:subject-clear')
  expect(reportedQuery(app)).toBe('')
  for (const name of ACTION_NAMES)
    expect(app.count(`role:button[${name}]`)).toBe(1)
})

test('platform branches: android and web type, hover and clear every variant', async () => {
  for (const platform of ['android', 'web'] as const) {
    for (const variant of VARIANTS) {
      const app = await openSearch({ variant }, { platform })
      await app.type('id:subject-input', 'go')
      await app.waitFor('id:subject-clear')
      if (platform === 'web')
        await app.hover('id:subject')
      await app.press('id:subject-clear')
      await app.waitFor('id:subject-clear', { state: 'gone' })
      expect(app.value('id:subject-input')).toBe('')
    }
  }
})

test('the search role node itself is named, above the native field', async () => {
  for (const variant of VARIANTS) {
    const app = await openSearch({ variant, placeholder: 'Search planets' }, { platform: 'web' })
    const node = app.accessibility('role:search[Search planets]')
    expect(node?.role).toBe('search')
    expect(node?.label).toBe('Search planets')
    expect(node?.children.some(child => child.label === 'Search planets')).toBe(true)
  }
})
