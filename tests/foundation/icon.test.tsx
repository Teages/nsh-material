/**
 * Icon slot tests: the slot contract (`isIconConstructor`), the slot host
 * (`RenderIconSlot`: one mount per slot value, its size, colour and weight
 * hint rebound in place, clean swaps), and the components' slots with both slot
 * forms (a constructor and an element).
 *
 * Evidence boundary: `nsh-material` ships no icon set, so a probe icon stands in
 * for one (`fixtures/icon.tsx`). The tests read what a probe was given and
 * whether it is the same instance as before, never a drawn pixel or a resolved
 * token: sizes and colours are compared with what the same probe read before.
 */

import type { JSX } from 'nsh'
import type { App, LayoutTreeNode } from 'nsh/test'
import type { IconProps } from '../../src'
import { describe, expect, open, test } from 'nsh/test'
import { TOGGLE_SELECTED_STROKE_WIDTH } from '../../src/components/button'
import { isIconConstructor } from '../../src/foundation/icon-slot'

/** A tall window: every section of the fixture is on screen without scrolling. */
function openIcons(): Promise<App> {
  return open('../fixtures/icon.tsx', { clock: {}, height: 2400 })
}

/** The view tree's node named `testID`, if one is on screen. */
function nodeOf(app: App, testID: string): LayoutTreeNode | undefined {
  const find = (node: LayoutTreeNode): LayoutTreeNode | undefined =>
    node.testID === testID
      ? node
      : node.children.map(find).find(hit => hit !== undefined)
  return app.layoutTree().map(find).find(hit => hit !== undefined)
}

/** The types of the views under the view `testID`, depth first. */
function typesUnder(app: App, testID: string): string[] {
  const types: string[] = []
  const walk = (node: LayoutTreeNode) => {
    for (const child of node.children) {
      types.push(child.type)
      walk(child)
    }
  }
  const node = nodeOf(app, testID)
  if (node !== undefined)
    walk(node)
  return types
}

/** The one text on screen that starts with `prefix`. */
function textStarting(app: App, prefix: string): string {
  const text = app.texts().find(t => t.startsWith(prefix))
  if (text === undefined)
    throw new Error(`no text starts with ${JSON.stringify(prefix)}; on screen: ${app.texts().join(' | ')}`)
  return text
}

/** What the probe `label` was given, as its props text reports it (`size|color|strokeWidth`). */
function probeProps(app: App, label: string): { size: string, color: string, strokeWidth: string } {
  const [size, color, strokeWidth] = textStarting(app, `${label}:`).slice(label.length + 1).split('|')
  return { size, color, strokeWidth }
}

/** The probe `label`'s own state: `<label> fresh` until its icon is pressed, `<label> kept` after. */
function probeState(app: App, label: string): string {
  return textStarting(app, `${label} `).slice(label.length + 1)
}

/** How many times the probe `label` was mounted and unmounted so far. */
function probeLife(app: App, label: string): { builds: number, disposed: number } {
  const all = JSON.parse(textStarting(app, 'life ').slice(5)) as Record<string, { builds: number, disposed: number }>
  return all[label] ?? { builds: 0, disposed: 0 }
}

/** A counter caption (`<name> <n>`). */
function counter(app: App, name: string): number {
  return Number(textStarting(app, `${name} `).slice(name.length + 1))
}

describe('isIconConstructor', () => {
  test('a one-argument function is a constructor; a thunk, an element and any other value are not', () => {
    // A view node is an object at runtime; a stand-in object is shaped the same.
    const element = {} as JSX.Element
    expect(isIconConstructor((_props: IconProps) => element)).toBe(true)
    expect(isIconConstructor(() => element)).toBe(false)
    expect(isIconConstructor(element)).toBe(false)
    for (const value of [
      null,
      undefined,
      'favorite',
      24,
      true,
      false,
      { body: '<path/>' },
      [element],
    ])
      expect(isIconConstructor(value)).toBe(false)
  })
})

describe('RenderIconSlot', () => {
  test('mounts a constructor once and rebinds its size, colour and weight hint in place', async () => {
    const app = await openIcons()
    expect(probeProps(app, 'a')).toEqual({ size: '24', color: '#444444', strokeWidth: '-' })
    expect(probeLife(app, 'a')).toEqual({ builds: 1, disposed: 0 })

    // The probe's own state: only a remount gives it back.
    await app.press('id:a-icon')
    expect(probeState(app, 'a')).toBe('kept')

    await app.press('id:grow')
    await app.press('id:recolor')
    await app.press('id:embolden')
    expect(probeProps(app, 'a')).toEqual({ size: '32', color: '#bb0000', strokeWidth: '2.5' })
    // The sized square follows the size it was given.
    expect(app.layout('id:a-icon')?.width).toBe(32)
    // The same instance: it was not built again and its state survived.
    expect(probeLife(app, 'a')).toEqual({ builds: 1, disposed: 0 })
    expect(probeState(app, 'a')).toBe('kept')
  })

  test('swaps between constructors, an element and nothing, mounting again only then', async () => {
    const app = await openIcons()

    // Constructor A → constructor B.
    await app.press('id:set-b')
    expect(app.shows('id:a-icon')).toBe(false)
    expect(app.shows('id:b-icon')).toBe(true)
    expect(probeLife(app, 'a')).toEqual({ builds: 1, disposed: 1 })
    expect(probeLife(app, 'b')).toEqual({ builds: 1, disposed: 0 })

    // A dynamic value still reaches the new constructor.
    await app.press('id:recolor')
    expect(probeProps(app, 'b').color).toBe('#bb0000')

    // Constructor B → the caller's element, placed as it is.
    await app.press('id:set-plain')
    expect(app.shows('id:b-icon')).toBe(false)
    expect(app.shows('id:plain-icon')).toBe(true)
    expect(probeLife(app, 'b')).toEqual({ builds: 1, disposed: 1 })

    // Element → nothing.
    await app.press('id:set-none')
    expect(app.shows('id:plain-icon')).toBe(false)
    expect(typesUnder(app, 'host')).toEqual([])

    // Nothing → constructor A again: a new instance.
    await app.press('id:set-a')
    expect(probeState(app, 'a')).toBe('fresh')
    expect(probeLife(app, 'a')).toEqual({ builds: 2, disposed: 1 })
  })

  test('an `<If>` given as a slot is mounted as it is and keeps its own reactivity', async () => {
    const app = await openIcons()
    // The shape the discrimination relies on: a dynamic node is a 0-argument function.
    expect(app.texts()).toContain('memo function:0:false')

    await app.press('id:set-thunk')
    expect(app.shows('id:thunk-else')).toBe(true)
    expect(app.shows('id:thunk-then')).toBe(false)
    expect(app.shows('id:a-icon')).toBe(false)

    await app.press('id:flip')
    expect(app.shows('id:thunk-then')).toBe(true)
    expect(app.shows('id:thunk-else')).toBe(false)
    await app.press('id:flip')
    expect(app.shows('id:thunk-else')).toBe(true)
    expect(app.shows('id:thunk-then')).toBe(false)

    // A slot swap still replaces it.
    await app.press('id:set-none')
    expect(app.shows('id:thunk-else')).toBe(false)
  })

  test('a ternary slot follows its condition', async () => {
    const app = await openIcons()
    expect(app.shows('id:either-no')).toBe(true)
    await app.press('id:flip-either')
    expect(app.shows('id:either-no')).toBe(false)
    expect(app.shows('id:either-yes')).toBe(true)
    await app.press('id:flip-either')
    expect(app.shows('id:either-yes')).toBe(false)
    expect(app.shows('id:either-no')).toBe(true)
  })
})

describe('Button and IconButton', () => {
  test('a constructor icon takes the toggle weight hint when selected without a selected icon, and stays mounted', async () => {
    const app = await openIcons()
    const resting = probeProps(app, 'button')
    expect(resting.strokeWidth).toBe('-')
    await app.press('id:button-icon')
    expect(probeState(app, 'button')).toBe('kept')

    await app.press('id:btn-select')
    expect(probeProps(app, 'button').strokeWidth).toBe(String(TOGGLE_SELECTED_STROKE_WIDTH))

    // Disabled content is another colour, delivered to the same instance.
    await app.press('id:btn-disable')
    expect(probeProps(app, 'button').color).not.toBe(resting.color)
    expect(probeProps(app, 'button').strokeWidth).toBe(String(TOGGLE_SELECTED_STROKE_WIDTH))
    expect(app.enabled('id:btn')).toBe(false)

    await app.press('id:btn-select')
    expect(probeProps(app, 'button').strokeWidth).toBe('-')
    await app.press('id:btn-disable')
    expect(probeProps(app, 'button').color).toBe(resting.color)

    expect(probeLife(app, 'button')).toEqual({ builds: 1, disposed: 0 })
    expect(probeState(app, 'button')).toBe('kept')
  })

  test('a supplied selected icon takes over, without the hint', async () => {
    const app = await openIcons()
    expect(app.shows('id:unselected-icon')).toBe(false)
    expect(app.shows('id:selected-icon')).toBe(true)
    expect(probeProps(app, 'selected').strokeWidth).toBe('-')
  })

  test('an element icon is placed as it is, and either form leaves the press intact', async () => {
    const app = await openIcons()
    expect(app.shows('id:btn-element-icon')).toBe(true)
    expect(app.shows('id:button-icon')).toBe(true)
    await app.press('id:btn')
    await app.press('id:btn-element')
    await app.press('id:ib')
    expect(counter(app, 'button pressed')).toBe(3)
  })

  test('while loading, a constructor icon keeps its place under the spinner and the press is gated', async () => {
    const app = await openIcons()
    await app.press('id:btn-loading')
    expect(counter(app, 'button pressed')).toBe(1)
    await app.press('id:btn-load')
    // Kept mounted, hidden: the button does not widen to the spinner alone.
    expect(app.shows('id:loading-icon')).toBe(true)
    expect(app.shows('label:Loading')).toBe(true)
    // A loading button is no press target at all.
    await expect(app.press('id:btn-loading')).rejects.toMatchObject({ code: 'ERR_NSH_TEST_NOT_FOUND' })
    await app.press('id:btn-load')
    expect(app.shows('id:loading-icon')).toBe(true)
    await app.press('id:btn-loading')
    expect(counter(app, 'button pressed')).toBe(2)
  })

  test('IconButton gives a selected constructor the weight hint and a resting one none', async () => {
    const app = await openIcons()
    expect(probeProps(app, 'icon-button').strokeWidth).toBe('-')
    await app.press('id:ib-select')
    expect(probeProps(app, 'icon-button').strokeWidth).toBe(String(TOGGLE_SELECTED_STROKE_WIDTH))
    await app.press('id:ib-select')
    expect(probeProps(app, 'icon-button').strokeWidth).toBe('-')
    expect(probeLife(app, 'icon-button')).toEqual({ builds: 1, disposed: 0 })
  })
})

describe('TopAppBar', () => {
  test('a leading constructor is the bar\'s own button: "Navigation" unnamed, the caller\'s label otherwise', async () => {
    const app = await openIcons()
    expect(app.shows('id:bar-leading')).toBe(true)
    expect(app.shows('id:leading-icon')).toBe(true)
    expect(app.accessibility('id:bar-leading')?.label).toBe('Navigation')
    expect(app.accessibility('id:bar-named-leading')?.label).toBe('Back')
    await app.press('id:bar-leading')
    await app.press('id:bar-named-leading')
    expect(counter(app, 'leading pressed')).toBe(2)
  })

  test('a leading element is placed as it is and keeps its own press', async () => {
    const app = await openIcons()
    // No bar button wraps it.
    expect(app.shows('id:bar-custom-leading')).toBe(false)
    expect(app.shows('id:bar-custom-element')).toBe(true)
    await app.press('id:bar-custom-element')
    expect(counter(app, 'element pressed')).toBe(1)
    expect(counter(app, 'leading pressed')).toBe(0)
  })

  test('an icon slot action is the bar\'s button, named by actionLabels and else "Action n"; a descriptor keeps its own press', async () => {
    const app = await openIcons()
    expect(app.shows('id:action-icon')).toBe(true)
    expect(app.shows('id:raw-icon')).toBe(true)
    expect(app.accessibility('id:bar-action-0')?.label).toBe('Star')
    expect(app.accessibility('id:bar-action-1')?.label).toBe('Share')
    // Without actionLabels: a descriptor's own name, else the index.
    expect(app.accessibility('id:bar-named-action-0')?.label).toBe('Action 1')
    expect(app.accessibility('id:bar-named-action-1')?.label).toBe('Action 2')

    await app.press('id:bar-action-0')
    await app.press('id:bar-named-action-0')
    expect(counter(app, 'action pressed')).toBe(2)
  })
})

describe('default glyphs', () => {
  test('SearchBar draws the house search glyph without a slot, the slot with one, and nothing for null', async () => {
    const app = await openIcons()
    expect(typesUnder(app, 'search-default')).toContain('canvas')
    expect(typesUnder(app, 'search')).not.toContain('canvas')
    expect(app.shows('id:search-icon')).toBe(true)
    expect(typesUnder(app, 'search-none')).not.toContain('canvas')
    expect(app.shows('id:search-none-icon')).toBe(false)
  })

  test('SearchBar\'s clear affordance is the house close glyph', async () => {
    const app = await openIcons()
    await app.type('id:search-default', 'a')
    expect(app.shows('id:search-default-clear')).toBe(true)
    expect(typesUnder(app, 'search-default-clear')).toContain('canvas')
  })

  test('the rail menu draws the house menu glyph without a slot, and the slots with them', async () => {
    const app = await openIcons()
    // No slot: the house glyph, still the caller's button.
    expect(typesUnder(app, 'rail-menu')).toEqual(['canvas'])
    expect(app.accessibility('id:rail-menu')?.label).toBe('Menu')
    await app.press('id:rail-menu')
    expect(counter(app, 'menu clicked')).toBe(1)
    // A slot replaces the glyph, and the expanded rail takes expandedIcon.
    expect(typesUnder(app, 'rail-icon-menu')).not.toContain('canvas')
    expect(app.shows('id:menu-icon')).toBe(true)
    expect(typesUnder(app, 'rail-slot-menu')).not.toContain('canvas')
    expect(app.shows('id:menu-expanded-icon')).toBe(true)
    expect(app.count('id:menu-icon')).toBe(1)
    // A destination icon is an ordinary slot.
    expect(app.count('id:destination-icon')).toBe(3)
  })
})
