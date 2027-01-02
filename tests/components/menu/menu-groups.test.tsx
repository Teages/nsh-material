/**
 * Menu — the M3 Expressive grouped menu contract: the pure positional shape math for
 * `MenuGroup` containers and their rows, the grouped anatomy (separate surfaces separated by
 * a transparent gap), selection/dismissal across groups, keyboard roving focus across group
 * boundaries, the submenu inside a group, and the standard/vibrant plus baseline opt-in paths.
 *
 * Surface fills, shadows and radii are DECLARED in `./tokens.ts` and resolved by
 * `./data.ts`; the shape math is pure and belongs here, the token addresses are guarded by
 * `tests/foundation/token-naming.test.tsx`. Nothing here replays rendered colours or token
 * resolution.
 */

import type { MenuShapeRadii } from '../../../src/components/menu'

import { expect, open, test } from 'nsh/test'
import {
  menuGroupPosition,
  menuGroupRadii,
  menuItemPosition,
  menuItemRadii,
  menuPanelInactive,
} from '../../../src/components/menu'

/** The standard token radii (large 16, small 8, medium 12, extra-small 4), pinned by value. */
const RADII: MenuShapeRadii = {
  container: 16,
  activeContainer: 16,
  inactiveContainer: 8,
  group: 8,
  item: 4,
  selectedItem: 12,
  itemFirstChild: 12,
  itemFirstChildInner: 4,
  itemLastChild: 12,
  itemLastChildInner: 4,
}

test('positional math: group and item slots pick first/middle/last/single and their radii', () => {
  expect([0, 1, 2].map(index => menuGroupPosition(index, 3))).toEqual(['first', 'middle', 'last'])
  expect([0, 1, 2].map(index => menuItemPosition(index, 3))).toEqual(['first', 'middle', 'last'])
  expect(menuGroupPosition(0, 1)).toBe('single')
  expect(menuGroupPosition(0, 0)).toBe('single')
  expect(menuItemPosition(0, 1)).toBe('single')

  expect(menuGroupRadii('single', RADII)).toEqual({ borderRadius: 16 })
  expect(menuGroupRadii('first', RADII)).toEqual({
    borderTopLeftRadius: 16,
    borderTopRightRadius: 16,
    borderBottomLeftRadius: 8,
    borderBottomRightRadius: 8,
  })
  expect(menuGroupRadii('middle', RADII)).toEqual({ borderRadius: 8 })
  expect(menuGroupRadii('last', RADII)).toEqual({
    borderTopLeftRadius: 8,
    borderTopRightRadius: 8,
    borderBottomLeftRadius: 16,
    borderBottomRightRadius: 16,
  })
  // An unfocused group morphs to the inactive container shape while a deeper submenu is open.
  expect(menuGroupRadii('first', RADII, true)).toEqual({ borderRadius: 8 })
  expect(menuGroupRadii('last', RADII, true)).toEqual({ borderRadius: 8 })

  // Default `groupPosition` is 'single': row corners are concentric with the 16dp container.
  const topOuter = {
    borderTopLeftRadius: 12,
    borderTopRightRadius: 12,
    borderBottomLeftRadius: 4,
    borderBottomRightRadius: 4,
  }
  const bottomOuter = {
    borderTopLeftRadius: 4,
    borderTopRightRadius: 4,
    borderBottomLeftRadius: 12,
    borderBottomRightRadius: 12,
  }
  expect(menuItemRadii('single', false, RADII)).toEqual({ borderRadius: 12 })
  expect(menuItemRadii('first', false, RADII)).toEqual(topOuter)
  expect(menuItemRadii('middle', false, RADII)).toEqual({ borderRadius: 4 })
  expect(menuItemRadii('last', false, RADII)).toEqual(bottomOuter)
  // Selected rows take the medium shape regardless of their position in the group.
  expect(menuItemRadii('first', true, RADII)).toEqual({ borderRadius: 12 })
  expect(menuItemRadii('last', true, RADII)).toEqual({ borderRadius: 12 })

  // Full group × item × inactive matrix: rows follow the enclosing group's corners.
  for (const groupPosition of ['single', 'first', 'middle', 'last'] as const) {
    for (const itemPosition of ['single', 'first', 'middle', 'last'] as const) {
      for (const groupInactive of [false, true]) {
        const expected = groupInactive || groupPosition === 'middle'
          ? { borderRadius: 4 }
          : itemPosition === 'single'
            ? (groupPosition === 'single'
                ? { borderRadius: 12 }
                : groupPosition === 'first'
                  ? topOuter
                  : bottomOuter)
            : itemPosition === 'first'
              ? (groupPosition === 'single' || groupPosition === 'first'
                  ? topOuter
                  : { borderRadius: 4 })
              : itemPosition === 'last'
                ? (groupPosition === 'single' || groupPosition === 'last'
                    ? bottomOuter
                    : { borderRadius: 4 })
                : { borderRadius: 4 }
        expect(menuItemRadii(itemPosition, false, RADII, groupPosition, groupInactive))
          .toEqual(expected)
        // Selected rows keep the selected medium shape in every slot and group state.
        expect(menuItemRadii(itemPosition, true, RADII, groupPosition, groupInactive))
          .toEqual({ borderRadius: 12 })
      }
    }
  }
})

test('panel focus: menuPanelInactive marks every panel except the deepest open submenu', () => {
  const sub1 = {}
  const sub2 = {}
  expect(menuPanelInactive(null, [])).toBe(false)
  expect(menuPanelInactive(null, [sub1])).toBe(true)
  expect(menuPanelInactive(sub1, [sub1])).toBe(false)
  expect(menuPanelInactive(sub1, [sub1, sub2])).toBe(true)
  expect(menuPanelInactive(sub2, [sub1, sub2])).toBe(false)
  // With no submenu open every panel is focused, at any depth.
  expect(menuPanelInactive(sub1, [])).toBe(false)
})

test('focus morphing: hovering across groups keeps the root active; an open submenu inactivates the parent panel', async () => {
  const app = await open('../../fixtures/menu-groups.tsx', { clock: {}, platform: 'macos' })
  const corners = (id: string) => app.viewStyle(`id:${id}`)?.cornerRadii
  await app.press('id:dx-groups-open')
  await app.waitFor('id:mx-groups')
  // Root active shapes: group 1 outer top 16 / inner bottom 8; last group 3 the mirror.
  expect(corners('mx-groups-g1')).toEqual([16, 16, 8, 8])
  expect(corners('mx-groups-g3')).toEqual([8, 8, 16, 16])
  // Moving the pointer from group 1 to group 2 with no submenu open keeps the root silhouette.
  await app.hover('id:mx-groups-cut')
  await app.hover('id:mx-groups-rename')
  expect(corners('mx-groups-g1')).toEqual([16, 16, 8, 8])
  expect(corners('mx-groups-g3')).toEqual([8, 8, 16, 16])
  // Opening the cascading submenu in group 2 makes every root group inactive (8dp corners)
  // while the submenu panel stays active.
  await app.hover('id:mx-groups-spacing')
  await app.waitFor('id:mx-groups-sub')
  expect(corners('mx-groups-g1')).toEqual([8, 8, 8, 8])
  expect(corners('mx-groups-g3')).toEqual([8, 8, 8, 8])
  expect(corners('mx-groups-sub')).toEqual([16, 16, 16, 16])
  // Moving onto a plain root row closes the submenu and restores the active root shape.
  await app.hover('id:mx-groups-copy')
  await app.waitUntil(() => !app.shows('id:mx-groups-sub'))
  expect(corners('mx-groups-g1')).toEqual([16, 16, 8, 8])
  expect(corners('mx-groups-g3')).toEqual([8, 8, 16, 16])
})

test('anatomy: each group is its own surface separated by a transparent gap, across color styles and baseline', async () => {
  const app = await open('../../fixtures/menu-groups.tsx', { clock: {} })
  await app.press('id:dx-groups-open')
  await app.waitFor('id:mx-groups')
  // Default variant is expressive: the three MenuGroups are mounted with their sections.
  expect(app.count('role:menu')).toBe(1)
  expect(app.shows('id:mx-groups-g1')).toBe(true)
  expect(app.shows('id:mx-groups-g2')).toBe(true)
  expect(app.shows('id:mx-groups-g3')).toBe(true)
  expect(app.shows('id:mx-groups-section-edit')).toBe(true)
  expect(app.shows('id:mx-groups-section-file')).toBe(true)
  expect(app.count('role:menuitemradio')).toBe(1)
  expect(app.shows('role:menuitemradio[Cut]')).toBe(true)
  expect(app.texts()).toContain('Clipboard')
  // The groups stack in order with a positive transparent gap between their surfaces.
  const g1 = app.layout('id:mx-groups-g1')!
  const g2 = app.layout('id:mx-groups-g2')!
  const g3 = app.layout('id:mx-groups-g3')!
  expect(g1.height).toBeGreaterThan(0)
  expect(g2.y).toBeGreaterThan(g1.y + g1.height)
  expect(g3.y).toBeGreaterThan(g2.y + g2.height)
  await app.keyboard.press('escape')
  await app.waitFor('id:mx-groups', { state: 'gone' })

  // Vibrant uses the same grouped contract: two groups, selection reports and closes.
  await app.press('id:dx-vibrant-open')
  await app.waitFor('id:mx-vibrant')
  expect(app.shows('id:mx-vibrant-g1')).toBe(true)
  expect(app.shows('id:mx-vibrant-g2')).toBe(true)
  expect(app.shows('role:menuitemradio[Undo]')).toBe(true)
  await app.press('id:mx-vibrant-share')
  await app.waitFor('id:mx-vibrant', { state: 'gone' })
  expect(app.texts()).toContain('Picked: Share')

  // The baseline opt-in still renders grouped rows and keeps its selection flow.
  await app.press('id:dx-baseline-open')
  await app.waitFor('id:mx-baseline')
  expect(app.shows('id:mx-baseline-g1')).toBe(true)
  expect(app.shows('role:menuitemradio[Alpha]')).toBe(true)
  await app.press('id:mx-baseline-beta')
  await app.waitFor('id:mx-baseline', { state: 'gone' })
  expect(app.texts()).toContain('Picked: Beta')
})

test('selection and dismissal: a group row updates the caller and the reopened panel moves the radio', async () => {
  const app = await open('../../fixtures/menu-groups.tsx', { clock: {} })
  await app.press('id:dx-groups-open')
  await app.waitFor('id:mx-groups')
  await app.press('id:mx-groups-rename')
  await app.waitFor('id:mx-groups', { state: 'gone' })
  expect(app.texts()).toContain('Picked: Rename')
  expect(app.texts()).toContain('open|press:Rename')

  await app.press('id:dx-groups-open')
  await app.waitFor('id:mx-groups')
  expect(app.count('role:menuitemradio')).toBe(1)
  expect(app.shows('role:menuitemradio[Rename]')).toBe(true)
  expect(app.shows('role:menuitem[Cut]')).toBe(true)
  await app.keyboard.press('escape')
  await app.waitFor('id:mx-groups', { state: 'gone' })
  expect(app.texts()).toContain('open|press:Rename|open|dismiss')

  // The in-place outside catcher dismisses a grouped menu too.
  await app.press('id:dx-groups-open')
  await app.waitFor('id:mx-groups')
  await app.press('id:mx-groups-catch')
  await app.waitFor('id:mx-groups', { state: 'gone' })
  expect(app.texts()).toContain('Picked: Rename')
})

test('keyboard: roving focus crosses group boundaries, skips non-rows and honours disabled rows', async () => {
  const app = await open('../../fixtures/menu-groups.tsx', { clock: {}, platform: 'macos' })
  await app.press('id:dx-groups-open')
  await app.waitFor('id:mx-groups')
  // The open pass focuses Cut in group 1; three Downs cross into group 2 and land on
  // Rename (sections and group containers are not rows).
  for (let index = 0; index < 3; index++)
    await app.keyboard.press('down')
  await app.keyboard.press('enter')
  await app.waitFor('id:mx-groups', { state: 'gone' })
  expect(app.texts()).toContain('Picked: Rename')

  // Reopen: type-ahead jumps to Line spacing in group 2; Right opens its submenu.
  await app.press('id:dx-groups-open')
  await app.waitFor('id:mx-groups')
  await app.keyboard.press('l')
  await app.keyboard.press('right')
  await app.waitFor('id:mx-groups-sub')
  await app.keyboard.press('down')
  await app.keyboard.press('enter')
  await app.waitFor('id:mx-groups', { state: 'gone' })
  expect(app.texts()).toContain('Picked: 1.2')

  // Reopen: the disabled Delete row in group 2 stays in the chain, Enter does nothing,
  // and Down continues into group 3's lone row.
  await app.press('id:dx-groups-open')
  await app.waitFor('id:mx-groups')
  for (let index = 0; index < 5; index++)
    await app.keyboard.press('down')
  await app.keyboard.press('enter')
  expect(app.shows('id:mx-groups')).toBe(true)
  expect(app.texts()).toContain('Picked: 1.2')
  await app.keyboard.press('down')
  await app.keyboard.press('enter')
  await app.waitFor('id:mx-groups', { state: 'gone' })
  expect(app.texts()).toContain('Picked: Details')
})

test('submenu inside a group: press, Escape and Left/Right traverse the nested panel and close the menu', async () => {
  // Pointer press on a touch screen opens the group row's submenu; Escape closes the chain.
  const touch = await open('../../fixtures/menu-groups.tsx', { clock: {} })
  await touch.press('id:dx-groups-open')
  await touch.waitFor('id:mx-groups')
  await touch.press('id:mx-groups-spacing')
  await touch.waitFor('id:mx-groups-sub')
  expect(touch.count('role:menu')).toBe(2)
  expect(touch.shows('role:menuitem[1.0]')).toBe(true)
  await touch.keyboard.press('escape')
  await touch.waitFor('id:mx-groups', { state: 'gone' })
  expect(touch.shows('id:mx-groups-sub')).toBe(false)

  // Desktop keyboard: Left closes the submenu and returns focus to its row; Up/Enter
  // activates that row. Reopened, Right/Down/Enter selects the submenu leaf through it.
  const app = await open('../../fixtures/menu-groups.tsx', { clock: {}, platform: 'macos' })
  await app.press('id:dx-groups-open')
  await app.waitFor('id:mx-groups')
  await app.keyboard.press('l')
  await app.keyboard.press('right')
  await app.waitFor('id:mx-groups-sub')
  await app.keyboard.press('left')
  await app.waitFor('id:mx-groups-sub', { state: 'gone' })
  expect(app.shows('id:mx-groups')).toBe(true)
  await app.keyboard.press('r')
  await app.keyboard.press('enter')
  await app.waitFor('id:mx-groups', { state: 'gone' })
  expect(app.texts()).toContain('Picked: Rename')

  await app.press('id:dx-groups-open')
  await app.waitFor('id:mx-groups')
  await app.keyboard.press('l')
  await app.keyboard.press('right')
  await app.waitFor('id:mx-groups-sub')
  await app.keyboard.press('down')
  await app.keyboard.press('enter')
  await app.waitFor('id:mx-groups', { state: 'gone' })
  expect(app.texts()).toContain('Picked: 1.2')
})
