/**
 * Desktop multi-selection (`foundation/multi-select`): the pure state
 * transitions, the reactive controller's controlled/uncontrolled and gating
 * behaviour, and the mounted keyboard/pointer modifier walk with roving focus.
 *
 * References:
 * - .agents/skills/material-design/references/foundations/desktop/interaction.md
 *   §"Making multiple selections"
 * - nsh's `Modifiers` (`PressEvent.modifiers`, `KeyEvent.modifiers`)
 */

import type { MultiSelect, MultiSelectItem, MultiSelectState, RovingFocus } from '../../src/index'
import { describe, expect, open, test } from 'nsh/test'
import {
  createMultiSelect,
  isPrimarySelectModifier,
  multiSelectAll,
  multiSelectClear,
  multiSelectClick,
  multiSelectRangeStep,
  multiSelectToggle,
  rovingFirstIndex,
  rovingLastIndex,
  rovingNextIndex,
} from '../../src/index'

const ITEMS: readonly MultiSelectItem<string>[] = [
  { id: 'one' },
  { id: 'two' },
  { id: 'three', disabled: true },
  { id: 'four' },
  { id: 'five' },
]

const PRIMARY = { platform: true }
const CONTROL = { control: true }
const SHIFT = { shift: true }
const PRIMARY_SHIFT = { platform: true, shift: true }
const CONTROL_SHIFT = { control: true, shift: true }

function state(
  selected: string[] = [],
  anchor: string | null = null,
  focused: string | null = null,
): MultiSelectState<string> {
  return {
    selected: new Set(selected),
    anchor,
    focused,
  }
}

/** The selected ids in item order. */
function ordered(result: MultiSelectState<string>): string[] {
  return ITEMS.filter(item => result.selected.has(item.id)).map(item => item.id)
}

describe('isPrimarySelectModifier', () => {
  test('platform (Cmd) or control selects the primary modifier', () => {
    expect(isPrimarySelectModifier({ platform: true })).toBe(true)
    expect(isPrimarySelectModifier({ control: true })).toBe(true)
    expect(isPrimarySelectModifier({ platform: true, control: true })).toBe(true)
  })

  test('shift, alt, an empty state and a missing value are not primary', () => {
    expect(isPrimarySelectModifier({ shift: true })).toBe(false)
    expect(isPrimarySelectModifier({ alt: true })).toBe(false)
    expect(isPrimarySelectModifier({})).toBe(false)
    expect(isPrimarySelectModifier(undefined)).toBe(false)
    expect(isPrimarySelectModifier(null)).toBe(false)
  })
})

describe('multiSelectClick', () => {
  test('plain click selects only the target and anchors on it', () => {
    const next = multiSelectClick(ITEMS, state(['one', 'two'], 'one', 'two'), 'four')
    expect(ordered(next)).toEqual(['four'])
    expect(next.anchor).toBe('four')
    expect(next.focused).toBe('four')
  })

  test('primary-modifier click toggles the target and anchors on it', () => {
    const added = multiSelectClick(ITEMS, state(['one'], 'one', 'one'), 'four', PRIMARY)
    expect(ordered(added)).toEqual(['one', 'four'])
    expect(added.anchor).toBe('four')
    expect(added.focused).toBe('four')
    const removed = multiSelectClick(ITEMS, added, 'one', CONTROL)
    expect(ordered(removed)).toEqual(['four'])
    expect(removed.anchor).toBe('one')
    expect(removed.focused).toBe('one')
  })

  test('a disabled or missing target is a no-op', () => {
    const before = state(['one'], 'one', 'one')
    expect(multiSelectClick(ITEMS, before, 'three')).toBe(before)
    expect(multiSelectClick(ITEMS, before, 'three', SHIFT)).toBe(before)
    expect(multiSelectClick(ITEMS, before, 'three', PRIMARY_SHIFT)).toBe(before)
    expect(multiSelectClick(ITEMS, before, 'missing')).toBe(before)
    expect(multiSelectClick(ITEMS, before, 'missing', SHIFT)).toBe(before)
  })

  test('Shift-click replaces the selection with the enabled range and keeps the anchor', () => {
    const forward = multiSelectClick(ITEMS, state(['five'], 'one', 'five'), 'four', SHIFT)
    // The disabled 'three' is skipped; the prior selection is replaced.
    expect(ordered(forward)).toEqual(['one', 'two', 'four'])
    expect(forward.anchor).toBe('one')
    expect(forward.focused).toBe('four')

    const backward = multiSelectClick(ITEMS, state([], 'four', 'four'), 'one', CONTROL_SHIFT)
    expect(ordered(backward)).toEqual(['one', 'two', 'four'])
    expect(backward.anchor).toBe('four')
    expect(backward.focused).toBe('one')
  })

  test('Shift-click falls back to the focused item, then the target, when there is no anchor', () => {
    const fromFocused = multiSelectClick(ITEMS, state([], null, 'two'), 'four', SHIFT)
    expect(ordered(fromFocused)).toEqual(['two', 'four'])
    expect(fromFocused.anchor).toBe('two')
    expect(fromFocused.focused).toBe('four')

    const fromTarget = multiSelectClick(ITEMS, state([], null, null), 'two', SHIFT)
    expect(ordered(fromTarget)).toEqual(['two'])
    expect(fromTarget.anchor).toBe('two')
    expect(fromTarget.focused).toBe('two')

    const staleAnchor = multiSelectClick(ITEMS, state([], 'gone', 'two'), 'four', SHIFT)
    expect(ordered(staleAnchor)).toEqual(['two', 'four'])
    expect(staleAnchor.anchor).toBe('two')
  })

  test('primary-modifier + Shift-click adds the enabled range onto the selection', () => {
    const platform = multiSelectClick(ITEMS, state(['one'], 'two', 'two'), 'four', PRIMARY_SHIFT)
    expect(ordered(platform)).toEqual(['one', 'two', 'four'])
    expect(platform.anchor).toBe('two')
    expect(platform.focused).toBe('four')

    const control = multiSelectClick(ITEMS, state(['five'], 'one', 'one'), 'four', CONTROL_SHIFT)
    expect(ordered(control)).toEqual(['one', 'two', 'four', 'five'])
    expect(control.anchor).toBe('one')
    expect(control.focused).toBe('four')
  })
})

describe('multiSelectRangeStep', () => {
  test('Shift extends the enabled range from the anchor in either direction', () => {
    const forward = multiSelectRangeStep(ITEMS, state([], 'one', 'one'), 'four', SHIFT)
    expect(ordered(forward)).toEqual(['one', 'two', 'four'])
    expect(forward.anchor).toBe('one')
    expect(forward.focused).toBe('four')

    const backward = multiSelectRangeStep(ITEMS, state([], 'four', 'four'), 'one', SHIFT)
    expect(ordered(backward)).toEqual(['one', 'two', 'four'])
    expect(backward.anchor).toBe('four')
    expect(backward.focused).toBe('one')
  })

  test('Shift with no anchor falls back to the focused item', () => {
    const next = multiSelectRangeStep(ITEMS, state([], null, 'two'), 'five', SHIFT)
    expect(ordered(next)).toEqual(['two', 'four', 'five'])
    expect(next.anchor).toBe('two')
    expect(next.focused).toBe('five')
  })

  test('plain step moves the focus without touching the selection or anchor', () => {
    const next = multiSelectRangeStep(ITEMS, state(['one', 'five'], 'one', 'two'), 'four')
    expect(ordered(next)).toEqual(['one', 'five'])
    expect(next.anchor).toBe('one')
    expect(next.focused).toBe('four')
  })

  test('a disabled or missing next item is a no-op, with and without Shift', () => {
    const before = state(['one'], 'one', 'one')
    expect(multiSelectRangeStep(ITEMS, before, 'three')).toBe(before)
    expect(multiSelectRangeStep(ITEMS, before, 'three', SHIFT)).toBe(before)
    expect(multiSelectRangeStep(ITEMS, before, 'missing', SHIFT)).toBe(before)
  })
})

describe('multiSelectToggle / multiSelectAll / multiSelectClear', () => {
  test('toggle flips the item and anchors on it, skipping disabled items', () => {
    const on = multiSelectToggle(ITEMS, state(['one'], 'one', 'one'), 'four')
    expect(ordered(on)).toEqual(['one', 'four'])
    expect(on.anchor).toBe('four')
    expect(on.focused).toBe('four')
    const off = multiSelectToggle(ITEMS, on, 'one')
    expect(ordered(off)).toEqual(['four'])
    expect(off.anchor).toBe('one')
    expect(off.focused).toBe('one')
    const before = state(['one'], 'one', 'one')
    expect(multiSelectToggle(ITEMS, before, 'three')).toBe(before)
    expect(multiSelectToggle(ITEMS, before, 'missing')).toBe(before)
  })

  test('select all takes every enabled item and skips disabled ones', () => {
    const next = multiSelectAll(ITEMS, state(['two'], 'two', 'two'))
    expect(ordered(next)).toEqual(['one', 'two', 'four', 'five'])
    expect(next.anchor).toBe('two')
    expect(next.focused).toBe('two')
  })

  test('select all over an empty or all-disabled collection selects nothing', () => {
    expect(multiSelectAll([], state()).selected.size).toBe(0)
    const allDisabled: readonly MultiSelectItem<string>[] = [
      { id: 'a', disabled: true },
      { id: 'b', disabled: true },
    ]
    expect(multiSelectAll(allDisabled, state()).selected.size).toBe(0)
  })

  test('clear empties the selection and resets the anchor, leaving the focus', () => {
    const next = multiSelectClear(state(['one', 'four'], 'one', 'four'))
    expect(next.selected.size).toBe(0)
    expect(next.anchor).toBeNull()
    expect(next.focused).toBe('four')
    const empty = state()
    expect(multiSelectClear(empty)).toBe(empty)
  })

  test('an empty or all-disabled collection ignores clicks, steps and toggles', () => {
    const allDisabled: readonly MultiSelectItem<string>[] = [
      { id: 'a', disabled: true },
      { id: 'b', disabled: true },
    ]
    const before = state()
    expect(multiSelectClick(allDisabled, before, 'a', SHIFT)).toBe(before)
    expect(multiSelectRangeStep(allDisabled, before, 'b', SHIFT)).toBe(before)
    expect(multiSelectToggle(allDisabled, before, 'a')).toBe(before)
    expect(multiSelectClick([], before, 'a')).toBe(before)
    expect(multiSelectRangeStep([], before, 'a')).toBe(before)
    expect(multiSelectToggle([], before, 'a')).toBe(before)
  })
})

describe('createMultiSelect', () => {
  test('uncontrolled: starts from the initial state and reports every selection change', () => {
    const changes: string[][] = []
    const ms = createMultiSelect<string>({
      items: () => ITEMS,
      initialSelected: ['one'],
      initialAnchor: 'one',
      initialFocused: 'one',
      onSelectionChange: (selected) => {
        changes.push(ITEMS.filter(item => selected.has(item.id)).map(item => item.id))
      },
    })
    expect(ms.isSelected('one')).toBe(true)
    expect(ms.anchor()).toBe('one')
    expect(ms.focused()).toBe('one')

    expect(ms.handlePress('four', { modifiers: SHIFT })).toBe(true)
    expect(ITEMS.filter(item => ms.isSelected(item.id)).map(item => item.id)).toEqual(['one', 'two', 'four'])
    expect(ms.anchor()).toBe('one')
    expect(ms.focused()).toBe('four')
    expect(changes).toEqual([
      ['one', 'two', 'four'],
    ])

    // A repeat of the same transition is not reported again.
    expect(ms.rangeStep('four', { shift: true })).toBe(false)
    expect(changes).toHaveLength(1)

    expect(ms.selectAll()).toBe(true)
    expect(changes[changes.length - 1]).toEqual(['one', 'two', 'four', 'five'])
    expect(ms.clear()).toBe(true)
    expect(changes[changes.length - 1]).toEqual([])
    expect(ms.anchor()).toBeNull()
    expect(ms.focused()).toBe('four')

    expect(ms.toggle('two')).toBe(true)
    expect(ms.isSelected('two')).toBe(true)
    expect(ms.anchor()).toBe('two')
    expect(ms.focused()).toBe('two')
  })

  test('controlled: reads the selected accessor and reports through onSelectionChange', () => {
    let controlled = new Set<string>()
    const changes: string[][] = []
    const ms = createMultiSelect<string>({
      items: () => ITEMS,
      selected: () => controlled,
      onSelectionChange: (selected) => {
        changes.push(ITEMS.filter(item => selected.has(item.id)).map(item => item.id))
        controlled = new Set(selected)
      },
    })
    expect(ms.handlePress('one', { modifiers: {} })).toBe(true)
    expect(controlled.has('one')).toBe(true)
    expect(ms.isSelected('one')).toBe(true)
    expect(ms.anchor()).toBe('one')
    expect(ms.focused()).toBe('one')
    expect(changes).toEqual([
      ['one'],
    ])

    // Range step: anchor stays on the controlled state; the selection replaces.
    expect(ms.handlePress('four', { modifiers: PRIMARY_SHIFT })).toBe(true)
    expect([...controlled].sort()).toEqual(['four', 'one', 'two'])
    expect(ms.anchor()).toBe('one')
    expect(ms.focused()).toBe('four')
    expect(changes).toHaveLength(2)
  })

  test('controlled without a parent update keeps reporting the controlled value', () => {
    const fixed = new Set(['five'])
    const reported: string[][] = []
    const ms = createMultiSelect<string>({
      items: () => ITEMS,
      selected: () => fixed,
      onSelectionChange: (selected) => {
        reported.push(ITEMS.filter(item => selected.has(item.id)).map(item => item.id))
      },
    })
    expect(ms.handlePress('one')).toBe(true)
    expect(ms.isSelected('one')).toBe(false)
    expect(ms.isSelected('five')).toBe(true)
    expect(ms.anchor()).toBe('one')
    expect(ms.focused()).toBe('one')
    expect(reported).toEqual([
      ['one'],
    ])
  })

  test('accepts arrays for initialSelected and the controlled accessor', () => {
    const uncontrolled = createMultiSelect<string>({
      items: () => ITEMS,
      initialSelected: ['two'],
    })
    expect(uncontrolled.isSelected('two')).toBe(true)
    const controlled = createMultiSelect<string>({
      items: () => ITEMS,
      selected: () => ['four'],
    })
    expect(controlled.isSelected('four')).toBe(true)
    expect(controlled.selected().has('four')).toBe(true)
  })

  test('enabled gating blocks every mutator, key and key binding', () => {
    let enabled = false
    const ms = createMultiSelect<string>({
      items: () => ITEMS,
      initialSelected: ['one'],
      initialAnchor: 'one',
      initialFocused: 'one',
      enabled: () => enabled,
      orientation: 'vertical',
    })
    const bindings = ms.keyBindings()
    expect(ms.handlePress('two')).toBe(false)
    expect(ms.toggle('two')).toBe(false)
    expect(ms.selectAll()).toBe(false)
    expect(ms.clear()).toBe(false)
    expect(ms.rangeStep('two', { shift: true })).toBe(false)
    expect(ms.handleKey({
      key: 'ArrowDown',
      modifiers: { shift: true },
    })).toBe(false)
    expect(ms.handleKey({
      key: 'a',
      modifiers: { platform: true },
    })).toBe(false)
    expect(ms.handleKey({ key: ' ' })).toBe(false)
    expect(ms.handleKey({ key: 'Escape' })).toBe(false)
    bindings['shift+down']?.()
    bindings['mod+a']?.()
    bindings.space?.()
    bindings.escape?.()
    expect(ms.isSelected('one')).toBe(true)
    expect(ms.isSelected('two')).toBe(false)
    expect(ms.anchor()).toBe('one')

    enabled = true
    expect(ms.handlePress('two')).toBe(true)
    expect(ms.isSelected('two')).toBe(true)
  })

  test('handleKey: Shift+Arrow/Home/End extends the range, Mod+A selects all, Space toggles, Escape clears', () => {
    const ms = createMultiSelect<string>({
      items: () => ITEMS,
      initialAnchor: 'one',
      initialFocused: 'one',
      orientation: 'vertical',
    })
    expect(ms.handleKey({ key: 'ArrowDown', modifiers: SHIFT })).toBe(true)
    expect(ITEMS.filter(item => ms.isSelected(item.id)).map(item => item.id)).toEqual(['one', 'two'])
    expect(ms.focused()).toBe('two')

    expect(ms.handleKey({ key: 'ArrowDown', modifiers: SHIFT })).toBe(true)
    expect(ITEMS.filter(item => ms.isSelected(item.id)).map(item => item.id)).toEqual(['one', 'two', 'four'])
    expect(ms.focused()).toBe('four')

    expect(ms.handleKey({ key: 'ArrowUp', modifiers: SHIFT })).toBe(true)
    expect(ITEMS.filter(item => ms.isSelected(item.id)).map(item => item.id)).toEqual(['one', 'two'])
    expect(ms.focused()).toBe('two')

    expect(ms.handleKey({ key: 'ArrowRight', modifiers: SHIFT })).toBe(false)
    expect(ms.handleKey({ key: 'End', modifiers: SHIFT })).toBe(true)
    expect(ITEMS.filter(item => ms.isSelected(item.id)).map(item => item.id)).toEqual(['one', 'two', 'four', 'five'])
    expect(ms.focused()).toBe('five')
    expect(ms.handleKey({ key: 'Home', modifiers: SHIFT })).toBe(true)
    expect(ITEMS.filter(item => ms.isSelected(item.id)).map(item => item.id)).toEqual(['one'])
    expect(ms.focused()).toBe('one')

    expect(ms.handleKey({ key: ' ', modifiers: {} })).toBe(true)
    expect(ms.isSelected('one')).toBe(false)
    expect(ms.anchor()).toBe('one')
    expect(ms.handleKey({ key: 'space', modifiers: {} })).toBe(true)
    expect(ms.isSelected('one')).toBe(true)

    expect(ms.handleKey({ key: 'a', modifiers: PRIMARY })).toBe(true)
    expect(ITEMS.filter(item => ms.isSelected(item.id)).map(item => item.id)).toEqual(['one', 'two', 'four', 'five'])
    expect(ms.handleKey({ key: 'Escape', modifiers: {} })).toBe(true)
    expect(ms.selected().size).toBe(0)
    expect(ms.anchor()).toBeNull()
    expect(ms.handleKey({ key: 'a', modifiers: CONTROL })).toBe(true)
    expect(ms.isSelected('four')).toBe(true)
    // Plain arrows and Shift+A are not this controller's commands.
    expect(ms.handleKey({ key: 'ArrowDown', modifiers: {} })).toBe(false)
    expect(ms.handleKey({ key: 'A', modifiers: PRIMARY_SHIFT })).toBe(false)
  })

  test('horizontal orientation answers Shift+Left/Right and ignores Shift+Up/Down', () => {
    const ms = createMultiSelect<string>({
      items: () => ITEMS,
      initialAnchor: 'one',
      initialFocused: 'one',
      orientation: 'horizontal',
    })
    expect(ms.handleKey({ key: 'ArrowDown', modifiers: SHIFT })).toBe(false)
    expect(ms.handleKey({ key: 'ArrowRight', modifiers: SHIFT })).toBe(true)
    expect(ms.isSelected('two')).toBe(true)
    const bindings = ms.keyBindings()
    expect(Object.keys(bindings)).not.toContain('shift+down')
    expect(Object.keys(bindings)).toContain('shift+right')
    bindings['shift+right']?.()
    expect(ms.isSelected('four')).toBe(true)
    bindings['shift+left']?.()
    expect(ms.isSelected('four')).toBe(false)
    const grid = ms.keyBindings({ orientation: 'grid' })
    for (const key of [
      'shift+down',
      'shift+up',
      'shift+left',
      'shift+right',
      'shift+home',
      'shift+end',
      'mod+a',
      'space',
      'escape',
    ])
      expect(Object.keys(grid)).toContain(key)
  })

  test('keyBindings handlers drive the controller without roving (walks enabled items, clamping at the ends)', () => {
    const ms = createMultiSelect<string>({
      items: () => ITEMS,
      initialAnchor: 'one',
      initialFocused: 'one',
      orientation: 'vertical',
    })
    const bindings = ms.keyBindings()
    bindings['shift+down']?.()
    expect(ITEMS.filter(item => ms.isSelected(item.id)).map(item => item.id)).toEqual(['one', 'two'])
    // The disabled 'three' is skipped, landing on 'four'.
    bindings['shift+down']?.()
    bindings['shift+down']?.()
    expect(ITEMS.filter(item => ms.isSelected(item.id)).map(item => item.id)).toEqual(['one', 'two', 'four', 'five'])
    expect(ms.focused()).toBe('five')
    bindings['shift+end']?.()
    expect(ms.focused()).toBe('five')
    bindings['shift+home']?.()
    expect(ms.focused()).toBe('one')
    expect(ITEMS.filter(item => ms.isSelected(item.id)).map(item => item.id)).toEqual(['one'])
    bindings['mod+a']?.()
    expect(ITEMS.filter(item => ms.isSelected(item.id)).map(item => item.id)).toEqual(['one', 'two', 'four', 'five'])
    bindings.space?.()
    expect(ms.isSelected('one')).toBe(false)
    bindings.escape?.()
    expect(ms.selected().size).toBe(0)
    expect(ms.anchor()).toBeNull()
  })

  // A minimal roving handle whose `move/home/end` fires the caller's
  // `onActivate` synchronously, like the real `rovingFocus` does.
  function wiredRoving(msRef: { current?: MultiSelect<string> }) {
    let active = 0
    const movement = {
      wrap: false,
      disabled: (index: number) => ITEMS[index]?.disabled === true,
    }
    const focusAt = (index: number) => {
      if (index < 0)
        return
      active = index
      const item = ITEMS[index]
      if (item !== undefined)
        msRef.current?.rangeStep(item.id, {})
    }
    const key = (index: number) => `#${index}`
    const roving: RovingFocus = {
      active: () => active,
      activeKey: () => key(active),
      key,
      isStop: (index: number) => index === active,
      itemProps: () => ({
        ref: () => {},
        onFocus: () => {},
        onBlur: () => {},
      }),
      node: () => undefined,
      move: delta => focusAt(rovingNextIndex(active, delta, ITEMS.length, movement)),
      home: () => focusAt(rovingFirstIndex(ITEMS.length, movement)),
      end: () => focusAt(rovingLastIndex(ITEMS.length, movement)),
    }
    return { roving, focusAt }
  }

  test('Shift+Down with roving and no anchor keeps the starting focus as the anchor', () => {
    const holder: { current?: MultiSelect<string> } = {}
    const wired = wiredRoving(holder)
    holder.current = createMultiSelect<string>({
      items: () => ITEMS,
      roving: wired.roving,
      orientation: 'vertical',
    })
    const ms = holder.current
    // Tab onto 'one' without toggling: focused is set, anchor is still absent.
    wired.focusAt(0)
    expect(ms.anchor()).toBeNull()
    expect(ms.focused()).toBe('one')
    expect(ms.handleKey({ key: 'ArrowDown', modifiers: SHIFT })).toBe(true)
    expect(ordered(ms.state())).toEqual(['one', 'two'])
    expect(ms.anchor()).toBe('one')
    expect(ms.focused()).toBe('two')
  })

  test('Shift+End with roving and no anchor keeps the current focus as the anchor', () => {
    const holder: { current?: MultiSelect<string> } = {}
    const wired = wiredRoving(holder)
    holder.current = createMultiSelect<string>({
      items: () => ITEMS,
      roving: wired.roving,
      orientation: 'vertical',
    })
    const ms = holder.current
    wired.focusAt(0)
    // Plain Down moves the roving focus to 'two' without touching anchor.
    wired.roving.move(1)
    expect(ms.anchor()).toBeNull()
    expect(ms.focused()).toBe('two')
    expect(ms.handleKey({ key: 'End', modifiers: SHIFT })).toBe(true)
    expect(ordered(ms.state())).toEqual(['two', 'four', 'five'])
    expect(ms.anchor()).toBe('two')
    expect(ms.focused()).toBe('five')
    expect(ms.handleKey({ key: 'Home', modifiers: SHIFT })).toBe(true)
    expect(ordered(ms.state())).toEqual(['one', 'two'])
    expect(ms.anchor()).toBe('two')
    expect(ms.focused()).toBe('one')
  })

  test('Shift+Home with roving and no anchor keeps the starting focus as the anchor', () => {
    const holder: { current?: MultiSelect<string> } = {}
    const wired = wiredRoving(holder)
    holder.current = createMultiSelect<string>({
      items: () => ITEMS,
      roving: wired.roving,
      orientation: 'vertical',
    })
    const ms = holder.current
    wired.focusAt(4)
    expect(ms.anchor()).toBeNull()
    expect(ms.focused()).toBe('five')
    expect(ms.handleKey({ key: 'Home', modifiers: SHIFT })).toBe(true)
    expect(ordered(ms.state())).toEqual(['one', 'two', 'four', 'five'])
    expect(ms.anchor()).toBe('five')
    expect(ms.focused()).toBe('one')
  })

  test('plain range steps move through the roving-followed collection and stop at the ends', () => {
    const ms = createMultiSelect<string>({
      items: () => ITEMS,
      initialFocused: 'one',
    })
    expect(ms.rangeStep('two', {})).toBe(true)
    expect(ms.focused()).toBe('two')
    // A disabled or missing next item is ignored.
    expect(ms.rangeStep('three', {})).toBe(false)
    expect(ms.rangeStep('missing', {})).toBe(false)
    expect(ms.focused()).toBe('two')
  })
})

/* ─── mounted: keyboard modifiers, pointer modifiers and roving focus ─── */

type MountedApp = Awaited<ReturnType<typeof open>>

function caption(app: { texts: () => string[] }): string {
  return app.texts().find(text => text.startsWith('ms sel=')) ?? ''
}

async function reads(app: MountedApp, tail: string) {
  await app.waitUntil(() => caption(app) === `ms sel=${tail}`)
  expect(caption(app)).toBe(`ms sel=${tail}`)
}

test('mounted keyboard: Tab focuses the first stop, Space toggles, Shift+Arrow/Home/End ranges through roving focus', async () => {
  const app = await open('../fixtures/multi-select.tsx', { platform: 'macos', clock: {} })
  expect(caption(app)).toBe('ms sel=— anchor=— focus=—')
  await app.keyboard.press('tab')
  await reads(app, '— anchor=— focus=one')
  // Space toggles the focused row and anchors on it.
  await app.keyboard.press('space')
  await reads(app, 'one anchor=one focus=one')
  // Shift+Down: the range grows from the anchor, skipping the disabled row.
  await app.keyboard.press('shift+down')
  await reads(app, 'one,two anchor=one focus=two')
  await app.keyboard.press('shift+down')
  await reads(app, 'one,two,four anchor=one focus=four')
  // A plain arrow moves the roving focus without changing the selection.
  await app.keyboard.press('down')
  await reads(app, 'one,two,four anchor=one focus=five')
  // Shift+End from the anchor reaches the last enabled row; Shift+Home returns to the first.
  await app.keyboard.press('shift+end')
  await reads(app, 'one,two,four,five anchor=one focus=five')
  await app.keyboard.press('shift+home')
  await reads(app, 'one anchor=one focus=one')
  // Space toggles the focused row off again and leaves the anchor there.
  await app.keyboard.press('space')
  await reads(app, '— anchor=one focus=one')
  await app.keyboard.press('space')
  await reads(app, 'one anchor=one focus=one')
})

test('mounted keyboard: Shift+Down on a freshly Tab-focused row anchors on that row', async () => {
  const app = await open('../fixtures/multi-select.tsx', { platform: 'macos', clock: {} })
  await app.keyboard.press('tab')
  await reads(app, '— anchor=— focus=one')
  await app.keyboard.press('shift+down')
  await reads(app, 'one,two anchor=one focus=two')
})

test('mounted keyboard: Shift+End without a prior anchor anchors on the current focus', async () => {
  const app = await open('../fixtures/multi-select.tsx', { platform: 'macos', clock: {} })
  await app.keyboard.press('tab')
  await reads(app, '— anchor=— focus=one')
  await app.keyboard.press('down')
  await reads(app, '— anchor=— focus=two')
  await app.keyboard.press('shift+end')
  await reads(app, 'two,four,five anchor=two focus=five')
})

test('mounted keyboard: Cmd+A selects all enabled rows, Escape clears', async () => {
  const app = await open('../fixtures/multi-select.tsx', { platform: 'macos', clock: {} })
  await app.keyboard.press('tab')
  await reads(app, '— anchor=— focus=one')
  await app.keyboard.press('cmd+a')
  await reads(app, 'one,two,four,five anchor=— focus=one')
  await app.keyboard.press('escape')
  await reads(app, '— anchor=— focus=one')
  await app.keyboard.press('space')
  await reads(app, 'one anchor=one focus=one')
})

test('mounted keyboard: Ctrl+A selects all enabled rows off macOS', async () => {
  const app = await open('../fixtures/multi-select.tsx', { platform: 'linux', clock: {} })
  await app.press('id:ms-two')
  await reads(app, 'two anchor=two focus=two')
  await app.keyboard.press('ctrl+a')
  await reads(app, 'one,two,four,five anchor=two focus=two')
})

test('mounted pointer: modifier-held presses toggle, range and add ranges; disabled rows ignore presses', async () => {
  const app = await open('../fixtures/multi-select.tsx', { platform: 'macos', clock: {} })
  await app.press('id:ms-one')
  await reads(app, 'one anchor=one focus=one')
  // Shift+click: replaces the selection with the enabled range from the anchor.
  await app.keyboard.down('shift')
  await app.press('id:ms-four')
  await app.keyboard.up('shift')
  await reads(app, 'one,two,four anchor=one focus=four')
  // Mod+click (Cmd on macOS): toggles the row off and re-anchors on it.
  await app.keyboard.down('mod')
  await app.press('id:ms-two')
  await app.keyboard.up('mod')
  await reads(app, 'one,four anchor=two focus=two')
  // Mod+Shift+click: adds the range from the anchor onto the selection.
  await app.keyboard.down('mod+shift')
  await app.press('id:ms-five')
  await app.keyboard.up('mod+shift')
  await reads(app, 'one,two,four,five anchor=two focus=five')
  // A disabled row is not pressable and leaves the selection untouched.
  await expect(() => app.press('id:ms-three')).rejects.toThrow()
  expect(caption(app)).toBe('ms sel=one,two,four,five anchor=two focus=five')
  // A plain click replaces the whole selection with the clicked row.
  await app.press('id:ms-one')
  await reads(app, 'one anchor=one focus=one')
})
