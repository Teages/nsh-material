/**
 * Menu — the composable anchor/scope API: custom `children` (render-prop and
 * static JSX) on the three option fields, controlled open/query, disabled
 * gating and direct `FieldMenuBox` composition.
 *
 * Behaviour only: selection/toggle/query handlers, opening/closing and
 * dismissal, custom empty-state gating, state sync and the accessibility
 * tree's expanded state. Token projections, rendered colours, typography and
 * geometry are the declarations' and the token suites' concern.
 */

import type { LayoutTreeNode } from 'nsh/test'

import { expect, open, test } from 'nsh/test'

const FIXTURE = '../../fixtures/menu-field-composable.tsx'

function openApp(platform?: 'macos') {
  return open(FIXTURE, {
    clock: {},
    height: 1800,
    ...(platform
      ? { platform }
      : {}),
  })
}

function caption(texts: string[], prefix: string): string {
  return texts.find(text => text.startsWith(prefix)) ?? ''
}

function subtreeHas(node: LayoutTreeNode, testID: string): boolean {
  return node.testID === testID || node.children.some(child => subtreeHas(child, testID))
}

function hasScrollAncestor(nodes: LayoutTreeNode[], testID: string): boolean {
  return nodes.some(node =>
    (node.type === 'scroll' && subtreeHas(node, testID))
    || hasScrollAncestor(node.children, testID))
}

test('exposed dropdown custom children: grouped anatomy, scope.select/close and static JSX children', async () => {
  const app = await openApp()
  expect(app.shows('role:combobox[Exposed custom]')).toBe(true)

  await app.press('id:ex-custom')
  await app.waitFor('id:ex-custom-menu')
  expect(app.shows('id:ex-custom-group')).toBe(true)
  expect(app.shows('id:ex-custom-section')).toBe(true)
  expect(app.shows('id:ex-custom-gap')).toBe(true)
  expect(app.texts()).toContain('Quick picks')
  expect(app.texts()).toContain('Crisp')
  // Custom children replace the built-in options rows, even when options are passed.
  expect(app.shows('id:ex-custom-opt-0')).toBe(false)
  expect(app.accessibility('role:combobox[Exposed custom]')?.expanded).toBe(true)

  // scope.select commits through onChange, then closes.
  await app.press('id:ex-custom-banana')
  await app.waitFor('id:ex-custom-menu', { state: 'gone' })
  expect(app.texts()).toContain('ex-custom value: Banana')
  expect(app.texts()).toContain('ex-custom events: open:true|change:Banana|open:false')
  expect(app.accessibility('role:combobox[Exposed custom]')?.expanded).toBe(false)

  // scope.close closes without calling onChange.
  await app.press('id:ex-custom')
  await app.waitFor('id:ex-custom-menu')
  await app.press('id:ex-custom-cancel')
  await app.waitFor('id:ex-custom-menu', { state: 'gone' })
  expect(app.texts()).toContain('ex-custom value: Banana')
  expect(app.texts()).toContain('ex-custom events: open:true|change:Banana|open:false|open:true|open:false')

  // Static JSX children receive no scope argument and render as given.
  await app.press('id:ex-static')
  await app.waitFor('id:ex-static-menu')
  expect(app.shows('id:ex-static-a')).toBe(true)
  expect(app.shows('id:ex-static-b')).toBe(true)
  expect(app.shows('id:ex-static-opt-0')).toBe(false)
  await app.press('id:ex-static-b')
  await app.waitFor('text:ex-static value: Static B')
  expect(app.texts()).toContain('ex-static events: static:B')
  expect(app.shows('id:ex-static-menu')).toBe(true)
  await app.keyboard.press('escape')
  await app.waitFor('id:ex-static-menu', { state: 'gone' })
})

test('autocomplete custom children: reactive groups, zero-match empty state stays open, select commits, built-in options auto-hide', async () => {
  const app = await openApp()
  expect(app.shows('role:combobox[Autocomplete custom]')).toBe(true)

  await app.press('id:ac-custom')
  await app.waitFor('id:ac-custom-menu')
  expect(app.shows('id:ac-custom-group-fruit')).toBe(true)
  expect(app.shows('id:ac-custom-group-herbs')).toBe(true)
  expect(app.shows('id:ac-custom-apple')).toBe(true)
  expect(app.shows('id:ac-custom-basil')).toBe(true)
  expect(app.shows('id:ac-custom-empty')).toBe(false)
  expect(app.shows('id:ac-custom-opt-0')).toBe(false)

  await app.type('id:ac-custom-field', 'ap')
  await app.waitUntil(() => app.shows('id:ac-custom-apple') && !app.shows('id:ac-custom-basil'))
  expect(app.shows('id:ac-custom-group-herbs')).toBe(false)
  expect(app.shows('id:ac-custom-menu')).toBe(true)
  expect(app.value('id:ac-custom-field')).toBe('ap')

  // Zero matches keep the custom panel open and show the caller's empty-state row.
  await app.type('id:ac-custom-field', 'zzz')
  await app.waitUntil(() => app.shows('id:ac-custom-empty'))
  expect(app.shows('id:ac-custom-menu')).toBe(true)
  expect(app.count('role:menu')).toBe(1)
  expect(app.shows('id:ac-custom-apple')).toBe(false)

  await app.clear('id:ac-custom-field')
  await app.type('id:ac-custom-field', 'ap')
  await app.waitUntil(() => app.shows('id:ac-custom-apple'))
  await app.press('id:ac-custom-apple')
  await app.waitFor('id:ac-custom-menu', { state: 'gone' })
  expect(app.texts()).toContain('ac-custom selected: Apple')
  const events = caption(app.texts(), 'ac-custom events:')
  expect(events).toContain('select:Apple')
  expect(events).not.toContain('change:Apple')
  expect(app.value('id:ac-custom-field')).toBe('Apple')

  // Built-in options still auto-hide on zero matches and return when cleared.
  await app.press('id:ac-builtin')
  await app.waitFor('id:ac-builtin-menu')
  await app.type('id:ac-builtin-field', 'zzz')
  await app.waitFor('id:ac-builtin-menu', { state: 'gone' })
  expect(app.shows('role:menu')).toBe(false)
  await app.clear('id:ac-builtin-field')
  await app.waitFor('id:ac-builtin-menu')
  expect(app.count('role:menu')).toBe(1)
  await app.keyboard.press('escape')
  await app.waitFor('id:ac-builtin-menu', { state: 'gone' })
})

test('multi autocomplete custom children: query/toggle/clear, controlled query sync, chip deletion, uncontrolled fallback', async () => {
  const app = await openApp()
  await app.press('id:multi')
  await app.waitFor('id:multi-menu')
  expect(app.shows('id:multi-group')).toBe(true)
  expect(app.shows('id:multi-chip-0')).toBe(true)

  // scope.toggle adds and removes while keeping the menu open.
  await app.press('id:multi-opt-lisbon')
  expect(app.shows('id:multi-menu')).toBe(true)
  expect(app.texts()).toContain('multi values: Paris,Lisbon')
  await app.press('id:multi-opt-lisbon')
  expect(app.shows('id:multi-menu')).toBe(true)
  expect(app.texts()).toContain('multi values: Paris')
  await app.press('id:multi-opt-lisbon')
  expect(app.texts()).toContain('multi values: Paris,Lisbon')

  // Controlled query updates through onQueryChange and filters the custom groups.
  await app.type('id:multi-field', 'Rom')
  await app.waitUntil(() => app.texts().includes('multi query: Rom'))
  expect(app.value('id:multi-field')).toBe('Rom')
  expect(app.shows('id:multi-opt-rome')).toBe(true)
  expect(app.shows('id:multi-opt-lisbon')).toBe(false)
  expect(app.shows('id:multi-clear')).toBe(true)
  expect(caption(app.texts(), 'multi events:')).toContain('query:Rom')

  // scope.clearQuery syncs back through onQueryChange.
  await app.press('id:multi-clear')
  await app.waitUntil(() => app.texts().includes('multi query: (empty)'))
  expect(app.value('id:multi-field')).toBe('')
  expect(app.shows('id:multi-opt-lisbon')).toBe(true)
  expect(app.shows('id:multi-menu')).toBe(true)
  expect(caption(app.texts(), 'multi events:')).toContain('query:')

  await app.keyboard.press('escape')
  await app.waitFor('id:multi-menu', { state: 'gone' })

  // Chip deletion follows the same onChange path as scope.toggle.
  await app.press('id:multi-chip-0-delete')
  await app.waitFor('text:multi values: Lisbon')
  expect(caption(app.texts(), 'multi events:')).toContain('values:Lisbon')
  expect(app.shows('id:multi-chip-1')).toBe(false)

  // Uncontrolled query: scope.setQuery/clearQuery drive the internal signal.
  await app.press('id:multi-free')
  await app.waitFor('id:multi-free-menu')
  expect(app.shows('id:multi-free-opt-lisbon')).toBe(true)
  await app.press('id:multi-free-set-rome')
  expect(app.value('id:multi-free-field')).toBe('Rome')
  expect(app.shows('id:multi-free-opt-rome')).toBe(true)
  expect(app.shows('id:multi-free-opt-lisbon')).toBe(false)
  expect(app.shows('id:multi-free-menu')).toBe(true)
  await app.press('id:multi-free-opt-rome')
  expect(app.shows('id:multi-free-menu')).toBe(true)
  expect(app.texts()).toContain('multi-free values: Lisbon,Rome')
  await app.press('id:multi-free-clear')
  expect(app.value('id:multi-free-field')).toBe('')
  expect(app.shows('id:multi-free-opt-lisbon')).toBe(true)
})

test('controlled open/onOpenChange on option fields: external open/close, Escape and disabled gating', async () => {
  const app = await openApp('macos')

  // Exposed: trigger open notifies true; Escape notifies false.
  await app.press('id:ctrl-ex')
  await app.waitFor('id:ctrl-ex-menu')
  expect(caption(app.texts(), 'ctrl events:')).toBe('ctrl events: ex:true')
  expect(app.accessibility('role:combobox[Controlled exposed]')?.expanded).toBe(true)
  await app.keyboard.press('escape')
  await app.waitFor('id:ctrl-ex-menu', { state: 'gone' })
  expect(caption(app.texts(), 'ctrl events:')).toBe('ctrl events: ex:true|ex:false')
  expect(app.accessibility('role:combobox[Controlled exposed]')?.expanded).toBe(false)

  // Autocomplete: trigger open notifies true; Escape notifies false.
  await app.press('id:ctrl-ac')
  await app.waitFor('id:ctrl-ac-menu')
  expect(caption(app.texts(), 'ctrl events:')).toBe('ctrl events: ex:true|ex:false|ac:true')
  await app.keyboard.press('escape')
  await app.waitFor('id:ctrl-ac-menu', { state: 'gone' })
  expect(caption(app.texts(), 'ctrl events:')).toBe('ctrl events: ex:true|ex:false|ac:true|ac:false')

  // Multi: trigger open notifies true; Escape notifies false.
  await app.press('id:ctrl-multi')
  await app.waitFor('id:ctrl-multi-menu')
  expect(caption(app.texts(), 'ctrl events:')).toBe('ctrl events: ex:true|ex:false|ac:true|ac:false|multi:true')
  await app.keyboard.press('escape')
  await app.waitFor('id:ctrl-multi-menu', { state: 'gone' })
  expect(caption(app.texts(), 'ctrl events:')).toBe('ctrl events: ex:true|ex:false|ac:true|ac:false|multi:true|multi:false')

  // External open and close follow the controlled prop for each field.
  await app.press('id:ctrl-ex-open')
  await app.waitFor('id:ctrl-ex-menu')
  await app.press('id:ctrl-ex-close')
  await app.waitFor('id:ctrl-ex-menu', { state: 'gone' })
  await app.press('id:ctrl-ac-open')
  await app.waitFor('id:ctrl-ac-menu')
  await app.press('id:ctrl-ac-close')
  await app.waitFor('id:ctrl-ac-menu', { state: 'gone' })
  await app.press('id:ctrl-multi-open')
  await app.waitFor('id:ctrl-multi-menu')
  await app.press('id:ctrl-multi-close')
  await app.waitFor('id:ctrl-multi-menu', { state: 'gone' })

  // Disabled gating: external open cannot expand and a trigger press is rejected.
  await app.press('id:ctrl-dis-open')
  expect(app.shows('id:ctrl-dis-menu')).toBe(false)
  expect(app.accessibility('role:combobox[Disabled exposed]')?.expanded).toBe(false)
  await expect(() => app.press('id:ctrl-dis')).rejects.toMatchObject({ code: 'ERR_NSH_TEST_DISABLED' })
  expect(app.shows('id:ctrl-dis-menu')).toBe(false)
  expect(caption(app.texts(), 'ctrl events:')).not.toContain('dis:')
})

test('FieldMenuBox direct: custom trigger/group, menu passthrough, expanded state sync and Escape', async () => {
  const app = await openApp()
  expect(app.accessibility('id:box-trigger')?.expanded).toBe(false)
  expect(app.shows('id:box-state')).toBe(true)

  await app.press('id:box-trigger')
  await app.waitFor('id:box-menu')
  expect(app.accessibility('id:box-trigger')?.expanded).toBe(true)
  expect(app.texts()).toContain('box open')
  // menu options pass through: panelLabel names the landmark. `scrollable` is passed
  // too, but two rows fit this viewport: a menu that fits mounts no Scroll, so
  // nothing clips its group's shadow (the overflow gate is
  // ./menu-field-scroll.test.tsx's).
  expect(app.shows('role:menu[Composable menu]')).toBe(true)
  expect(app.shows('id:box-group')).toBe(true)
  expect(app.shows('id:box-one')).toBe(true)
  expect(app.shows('id:box-two')).toBe(true)
  expect(hasScrollAncestor(app.layoutTree(), 'box-one')).toBe(false)

  await app.press('id:box-one')
  await app.waitFor('id:box-menu', { state: 'gone' })
  expect(app.accessibility('id:box-trigger')?.expanded).toBe(false)
  expect(app.texts()).toContain('box closed')

  await app.press('id:box-trigger')
  await app.waitFor('id:box-menu')
  await app.keyboard.press('escape')
  await app.waitFor('id:box-menu', { state: 'gone' })
  expect(app.accessibility('id:box-trigger')?.expanded).toBe(false)

  // tokenScope="none" with static children.
  expect(app.accessibility('id:box-none-trigger')?.expanded).toBe(false)
  await app.press('id:box-none-trigger')
  await app.waitFor('id:box-none-menu')
  expect(app.accessibility('id:box-none-trigger')?.expanded).toBe(true)
  expect(app.shows('id:box-none-row')).toBe(true)
  await app.keyboard.press('escape')
  await app.waitFor('id:box-none-menu', { state: 'gone' })
  expect(app.accessibility('id:box-none-trigger')?.expanded).toBe(false)
})

/* ─── click to focus: the field box is the innermost pressable and opens the menu ─── */

test('option fields: a press on the field box opens the menu on all three forms', async () => {
  const app = await openApp()
  const forms = [
    { box: 'id:ex-static-field', menu: 'id:ex-static-menu' },
    { box: 'id:ac-builtin-field-field', menu: 'id:ac-builtin-menu' },
    { box: 'id:multi-field-field', menu: 'id:multi-menu' },
  ]
  for (const form of forms) {
    // 4pt inside the box: its padding, outside the input row.
    await app.press(form.box, {
      position: { x: 4, y: 4 },
    })
    await app.waitFor(form.menu)
    expect(app.shows(form.menu)).toBe(true)
    await app.keyboard.press('escape')
    await app.waitFor(form.menu, { state: 'gone' })
  }
})

test('option fields: Escape closes, then a press on the input itself reopens the menu', async () => {
  const forms = [
    { box: 'id:ex-static-field', input: 'id:ex-static-input', menu: 'id:ex-static-menu' },
    { box: 'id:ac-builtin-field-field', input: 'id:ac-builtin-field-input', menu: 'id:ac-builtin-menu' },
  ]
  for (const form of forms) {
    const app = await openApp()
    await app.press(form.box, {
      position: { x: 4, y: 4 },
    })
    await app.waitFor(form.menu)
    await app.keyboard.press('escape')
    await app.waitFor(form.menu, { state: 'gone' })
    // The input's own press is forwarded to the menu's openMenu (before the wiring nsh routed
    // it to the input alone).
    await app.press(form.input)
    await app.waitFor(form.menu)
    expect(app.shows(form.menu)).toBe(true)
  }
})

test('controlled option fields: a press on the already-focused input reopens the externally closed menu', async () => {
  const app = await openApp('macos')
  const countIn = (captionText: string, token: string) => captionText.split(token).length - 1

  // Box press opens ExposedDropdown, external close closes it without dismissing the keyboard.
  await app.press('id:ctrl-ex-field', {
    position: { x: 4, y: 4 },
  })
  await app.waitFor('id:ctrl-ex-menu')
  await app.press('id:ctrl-ex-close')
  await app.waitFor('id:ctrl-ex-menu', { state: 'gone' })
  const exClosed = caption(app.texts(), 'ctrl events:')
  await app.press('id:ctrl-ex-input')
  await app.waitFor('id:ctrl-ex-menu')
  const exReopened = caption(app.texts(), 'ctrl events:')
  expect(countIn(exReopened, 'ex:true')).toBe(countIn(exClosed, 'ex:true') + 1)
  await app.keyboard.press('escape')
  await app.waitFor('id:ctrl-ex-menu', { state: 'gone' })

  // Same for AutocompleteField: the focused input's press reopens the closed menu.
  await app.press('id:ctrl-ac-field-field', {
    position: { x: 4, y: 4 },
  })
  await app.waitFor('id:ctrl-ac-menu')
  await app.press('id:ctrl-ac-close')
  await app.waitFor('id:ctrl-ac-menu', { state: 'gone' })
  const acClosed = caption(app.texts(), 'ctrl events:')
  await app.press('id:ctrl-ac-field-input')
  await app.waitFor('id:ctrl-ac-menu')
  const acReopened = caption(app.texts(), 'ctrl events:')
  expect(countIn(acReopened, 'ac:true')).toBe(countIn(acClosed, 'ac:true') + 1)
})

test('option fields: the disabled field box rejects a press and stays closed', async () => {
  const app = await openApp()
  await expect(() => app.press('id:ctrl-dis-field', {
    position: { x: 4, y: 4 },
  }))
    .rejects
    .toMatchObject({ code: 'ERR_NSH_TEST_DISABLED' })
  expect(app.shows('id:ctrl-dis-menu')).toBe(false)
  expect(caption(app.texts(), 'ctrl events:')).not.toContain('dis:')
})
