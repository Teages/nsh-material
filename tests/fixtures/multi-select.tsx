/**
 * Desktop multi-selection fixture: one option group driven by
 * `createMultiSelect` and `rovingFocus`, with a disabled item in the middle.
 *
 * The rows are a single Tab stop (roving focus: arrows move focus, skipping
 * the disabled item), presses report `PressEvent.modifiers` through
 * `handlePress`, and the selection shortcuts (Shift+Arrow/Home/End, Mod+A,
 * Space, Escape) are bound through `keyBindings` while the group has focus.
 * The caption reports the selection, anchor and focused item as text.
 */

import type { MultiSelect, MultiSelectItem } from '../../src/index'

import { cleanup, effect, keymap, mount, signal, Text, View } from 'nsh'
import { createMultiSelect, rovingFocus } from '../../src/index'

const ITEMS: readonly MultiSelectItem<string>[] = [
  { id: 'one' },
  { id: 'two' },
  { id: 'three', disabled: true },
  { id: 'four' },
  { id: 'five' },
]

function MultiSelectFixture() {
  const groupFocused = signal(false)
  const holder: { controller?: MultiSelect<string> } = {}
  const roving = rovingFocus({
    count: () => ITEMS.length,
    orientation: 'vertical',
    wrap: false,
    disabled: index => ITEMS[index]?.disabled === true,
    onActivate: (index) => {
      const item = ITEMS[index]
      if (item !== undefined)
        holder.controller?.rangeStep(item.id, {})
    },
  })
  const ms = createMultiSelect<string>({
    items: () => ITEMS,
    roving,
    orientation: 'vertical',
  })
  holder.controller = ms
  effect(() => {
    if (!groupFocused())
      return
    const unbind = keymap.bind(ms.keyBindings(), { repeat: true, forFocus: true })
    cleanup(unbind)
  })
  const selectedIds = () =>
    ITEMS.filter(item => ms.isSelected(item.id)).map(item => item.id).join(',') || '—'

  return (
    <View style={{
      flex: 1,
      backgroundColor: '#ffffff',
      padding: 12,
      rowGap: 8,
    }}
    >
      <View role="listbox" accessibilityLabel="Items" style={{ rowGap: 4 }}>
        <Each of={ITEMS} key={item => item.id}>
          {(item, index) => {
            const binding = roving.itemProps(index())
            const id = item().id
            const disabled = item().disabled === true
            return (
              <View
                ref={binding.ref}
                role="option"
                focusable={roving.isStop(index())}
                accessible
                disabled={disabled}
                accessibilityLabel={id}
                accessibilityState={{
                  selected: ms.isSelected(id),
                  disabled,
                }}
                testID={`ms-${id}`}
                onPress={(e) => {
                  if (disabled)
                    return
                  ms.handlePress(id, e)
                  // Keep the roving stop and the keymap scope on the pressed row.
                  binding.onFocus()
                  groupFocused.set(true)
                }}
                onFocus={() => {
                  binding.onFocus()
                  ms.rangeStep(id, {})
                  groupFocused.set(true)
                }}
                onBlur={() => {
                  binding.onBlur()
                  groupFocused.set(false)
                }}
                style={{ padding: 12 }}
              >
                <Text>{ms.isSelected(id)
                  ? `[x] ${id}`
                  : `[ ] ${id}`}
                </Text>
              </View>
            )
          }}
        </Each>
      </View>
      <Text testID="ms-caption">
        {`ms sel=${selectedIds()} anchor=${ms.anchor() ?? '—'} focus=${ms.focused() ?? '—'}`}
      </Text>
    </View>
  )
}

mount(() => <MultiSelectFixture />)
