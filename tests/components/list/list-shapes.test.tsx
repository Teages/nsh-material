/**
 * List — the shape-selection and dragged-state rules issue #12 adds, over the pure resolvers
 * the renderer consumes.
 *
 * The token values themselves are declarations (`./tokens.ts`, `ReorderListTokens`) resolved by
 * the token core; what is pinned here is the RULE that picks them: a row's positional rest
 * geometry (16dp outer / 4dp inner), the state ladder that overrides it (16dp selected/dragged,
 * baseline's square rest), the expressive/segmented dragged rows reading `ReorderListTokens`
 * while baseline keeps its hub rows, and the positional registry's dynamic ordering.
 *
 * References:
 * - .agents/skills/material-design/references/components/lists/specs.md (Shape morphing)
 * - .agents/skills/material-implementation/source/androidx-material3/ListItemDefaults.kt
 * - .agents/skills/material-implementation/source/androidx-material3/tokens/ReorderListTokens.kt
 */

import type { ListItemShapeState } from '../../../src/components/list'

import { expect, test } from 'nsh/test'
import { createThemeSource, lightSys, materialRef, themeOf } from '../../../src'
import { listItemColors, listItemCornerRadii, listItemPosition } from '../../../src/components/list'
import { createListRowScope } from '../../../src/components/list/row-position'
import { LIST_TOKEN_NAME, LIST_TOKENS } from '../../../src/components/list/tokens'
import { blend } from '../../../src/foundation/style'
import { componentTokenTree } from '../../../src/foundation/token/component-tokens'

const BASE = createThemeSource({ reference: materialRef, system: lightSys })
const MD = themeOf(BASE)
const TREE = componentTokenTree(LIST_TOKENS, BASE, LIST_TOKEN_NAME)

function corners(state: ListItemShapeState) {
  return listItemCornerRadii(state, TREE, MD)
}

function uniform(radius: number) {
  return {
    borderTopLeftRadius: radius,
    borderTopRightRadius: radius,
    borderBottomRightRadius: radius,
    borderBottomLeftRadius: radius,
  }
}

test('positions: index/count selects single, first, middle and last', () => {
  expect(listItemPosition(0, 1)).toBe('single')
  expect(listItemPosition(0, 2)).toBe('first')
  expect(listItemPosition(1, 2)).toBe('last')
  expect(listItemPosition(0, 3)).toBe('first')
  expect(listItemPosition(1, 3)).toBe('middle')
  expect(listItemPosition(2, 3)).toBe('last')
})

test('shape selection: expressive rest rows take 16dp outer / 4dp inner; selected, dragged and the state rows stay uniform', () => {
  // M3E shape morphing: unselected 4dp inner / 16dp outer; selected 16dp all around.
  expect(corners({ position: 'single' })).toEqual(uniform(16))
  expect(corners({ position: 'first' })).toEqual({
    borderTopLeftRadius: 16,
    borderTopRightRadius: 16,
    borderBottomRightRadius: 4,
    borderBottomLeftRadius: 4,
  })
  expect(corners({ position: 'middle' })).toEqual(uniform(4))
  expect(corners({ position: 'last' })).toEqual({
    borderTopLeftRadius: 4,
    borderTopRightRadius: 4,
    borderBottomRightRadius: 16,
    borderBottomLeftRadius: 16,
  })
  // A standalone row has no list position and keeps the expressive rest corner.
  expect(corners({})).toEqual(uniform(4))
  // Disabled keeps the positional geometry of the rest row.
  expect(corners({ position: 'first', disabled: true })).toEqual({
    borderTopLeftRadius: 16,
    borderTopRightRadius: 16,
    borderBottomRightRadius: 4,
    borderBottomLeftRadius: 4,
  })

  // Selected/dragged/pressed/focused rows use their uniform ladder corners, not the position.
  expect(corners({ position: 'middle', selected: true })).toEqual(uniform(16))
  expect(corners({ position: 'middle', selected: true, disabled: true })).toEqual(uniform(16))
  expect(corners({ position: 'middle', interaction: 'hover' })).toEqual(uniform(12))
  expect(corners({ position: 'middle', interaction: 'focus' })).toEqual(uniform(16))
  expect(corners({ position: 'middle', interaction: 'pressed' })).toEqual(uniform(16))
  expect(corners({ position: 'middle', dragged: true })).toEqual(uniform(16))
  expect(corners({ position: 'first', selected: true, interaction: 'hover' })).toEqual(uniform(16))

  // Baseline keeps its square rest row and corner.large selected row.
  expect(corners({ position: 'first', baseline: true })).toEqual(uniform(0))
  expect(corners({ position: 'last', baseline: true, selected: true })).toEqual(uniform(16))
})

test('dragged state: expressive rows pick ReorderListTokens; baseline keeps the hub rows; disabled wins', () => {
  const reorder = TREE.reorder.item
  expect(reorder.shape()).toBe('large')

  const expressive = listItemColors({ dragged: true }, TREE)
  expect(expressive.container).toBe(reorder.container.color())
  expect(expressive.headline).toBe(reorder.labelText.color())
  expect(expressive.supporting).toBe(reorder.supportingText.color())
  expect(expressive.overline).toBe(reorder.overline.color())
  expect(expressive.leadingIcon).toBe(reorder.leadingIcon.color())
  expect(expressive.trailingIcon).toBe(reorder.trailingIcon.color())
  expect(expressive.trailingText).toBe(reorder.trailingSupportingText.color())

  // Dragged wins over selected on the expressive set (androidx checks dragged before selected).
  const selected = listItemColors({ dragged: true, selected: true }, TREE)
  expect(selected.container).toBe(reorder.container.color())
  expect(selected.headline).toBe(reorder.labelText.color())
  expect(selected.leadingIcon).toBe(reorder.leadingIcon.color())

  // Baseline keeps the hub's dragged state layer over its rest/selected container.
  const baseline = TREE.listItem.dragged
  const baselineDragged = listItemColors({ dragged: true, baseline: true }, TREE)
  expect(baselineDragged.container).toBe(blend(
    TREE.listItem.container.color(),
    baseline.stateLayer.color(),
    baseline.stateLayer.opacity(),
  ))
  const baselineSelected = listItemColors({ dragged: true, baseline: true, selected: true }, TREE)
  expect(baselineSelected.container).toBe(blend(
    TREE.listItem.selected.container.color(),
    TREE.listItem.selected.dragged.stateLayer.color(),
    TREE.listItem.selected.dragged.stateLayer.opacity(),
  ))
  expect(baselineSelected.headline).toBe(TREE.listItem.selected.dragged.labelText.color())

  // A disabled row is never dragged.
  expect(listItemColors({ dragged: true, disabled: true }, TREE).container)
    .toBe(TREE.listItem.container.color())
})

test('row positions: registration order follows mount/unmount, layout moves and duplicate-frame fallback', () => {
  const scope = createListRowScope()
  const first = scope.register()
  const middle = scope.register()
  const last = scope.register()
  expect([
    first.index(),
    middle.index(),
    last.index(),
  ]).toEqual([0, 1, 2])
  expect([
    first.count(),
    middle.count(),
    last.count(),
  ]).toEqual([3, 3, 3])

  // Distinct layout frames reorder the rows by their visible y.
  first.reportLayout(112)
  middle.reportLayout(56)
  last.reportLayout(0)
  expect([
    last.index(),
    middle.index(),
    first.index(),
  ]).toEqual([0, 1, 2])

  // Equal local frames (wrappers reporting 0) fall back to registration/tree order.
  last.reportLayout(0)
  middle.reportLayout(0)
  first.reportLayout(0)
  expect([
    first.index(),
    middle.index(),
    last.index(),
  ]).toEqual([0, 1, 2])

  // Removing a row recomputes the count and the remaining indices reactively.
  middle.dispose()
  expect([
    first.index(),
    last.index(),
  ]).toEqual([0, 1])
  expect([
    first.count(),
    last.count(),
  ]).toEqual([2, 2])

  // A new row joins at the end and updates every count.
  const extra = scope.register()
  expect([
    first.index(),
    last.index(),
    extra.index(),
  ]).toEqual([0, 1, 2])
  expect([
    first.count(),
    last.count(),
    extra.count(),
  ]).toEqual([3, 3, 3])
})
