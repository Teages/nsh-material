/**
 * `ChipGroup`: a set of chips with ONE Tab stop, the arrow keys roving between them, and the
 * appearance and selection model it hands down — a single-select group is a `radiogroup` whose
 * selectable chips are radios, with the selected chip as its Tab stop.
 *
 * References:
 * - .agents/skills/material-design/references/components/chips/
 *   {specs,guidelines,overview,accessibility}.md
 * - .agents/skills/material-design/references/components/radio-button/accessibility.md
 * - .agents/skills/material-implementation/source/androidx-material3/Chip.kt
 * - .agents/skills/material-implementation/source/androidx-material3/tokens/
 *   {Assist,Filter,Input,Suggestion}ChipTokens.kt
 * - .agents/skills/material-implementation/source/androidx-material3/tokens/ChipsTokens.kt
 */

import type { ChipGroupContextValue } from './context'
import type { ChipGroupProps } from './types'
import { View } from 'nsh'
import { rovingFocus, rovingWebHandoff } from '../../foundation/roving-focus'
import { Chip } from './chip'
import { chipGroupContext } from './context'

/** The hub's "Padding between elements 8dp" as the group's default gap. */
const CHIP_GROUP_GAP = 8

/** A group of chips with ONE Tab stop: the arrow keys move focus and the group never selects. */
export function ChipGroup(props: ChipGroupProps) {
  const orientation = () => props.orientation ?? 'horizontal'
  const single = () => props.selectionMode === 'single'
  const roving = rovingFocus({
    count: () => props.items.length,
    // The chip's identity — the same value `Each` keys the rows by, so a
    // re-ordered group keeps the stop and the focus on the same chip.
    id: index => props.items[index]?.id ?? props.items[index]?.label,
    orientation: orientation(),
    wrap: props.wrap ?? false,
    disabled: index => props.items[index]?.disabled === true,
    // A single-select set keeps the radio convention (radio-button/accessibility.md §Keyboard
    // navigation): Tab enters on the SELECTED chip, the first when none is. A multiple group
    // enters at its first enabled chip.
    initial: () => single()
      ? props.items.findIndex(item => item.selected === true)
      : -1,
  })
  const handoff = rovingWebHandoff(roving)
  const sharing: ChipGroupContextValue = {
    appearance: () => props.appearance,
    selectionMode: () => props.selectionMode,
  }
  // `group` and `radiogroup` are both container roles on every platform (nsh's accessibility
  // doc: "A labelled container stays a container"), so the name never collapses the chips.
  return (
    <chipGroupContext.Provider value={sharing}>
      <View
        role={single()
          ? 'radiogroup'
          : 'group'}
        accessibilityLabel={props.label}
        testID={props.testID}
        class={props.class}
        style={[
          {
            flexDirection: orientation() === 'vertical'
              ? 'column'
              : 'row',
            // accessibility.md §Horizontal overflow: the group wraps; a caller can override with `style`.
            flexWrap: 'wrap',
            alignItems: 'center',
            columnGap: CHIP_GROUP_GAP,
            rowGap: CHIP_GROUP_GAP,
          },
          props.style,
        ]}
      >
        <Each of={props.items} key={item => item.id ?? item.label}>
          {(itemAccessor, index) => {
            const item = itemAccessor
            /**
             * A row of `Each` is built once per key (nsh: its item signal changes, the row does not
             * run again), so every prop is bound straight to the item accessor, never copied out
             * of `item()` or spread as a snapshot: the chip's `selected`, `disabled`, label and
             * handlers must follow the row's updated item. The item's `id` is the row key and
             * `ref`/`focusable`/focus callbacks belong to the group's roving channel.
             */
            const rovingItem = handoff.itemProps(index(), {
              onFocus: () => item().onFocus?.(),
              onBlur: () => item().onBlur?.(),
            })
            return (
              <Chip
                variant={item().variant}
                label={item().label}
                icon={item().icon}
                avatar={item().avatar}
                selected={item().selected}
                appearance={item().appearance}
                selectionRole={item().selectionRole}
                elevated={item().elevated}
                trailingIcon={item().trailingIcon}
                onDelete={item().onDelete}
                deleteLabel={item().deleteLabel}
                disabled={item().disabled}
                onPress={item().onPress}
                ref={(node) => {
                  rovingItem.ref(node)
                  // The item's own `ref` as it is now (the chip's `ref` is the group's channel).
                  const callerRef = item().ref
                  if (typeof callerRef === 'function')
                    callerRef(node)
                }}
                focusable={roving.isStop(index())}
                onFocus={rovingItem.onFocus}
                onBlur={rovingItem.onBlur}
                testID={item().testID}
                class={item().class}
                shapes={item().shapes}
                style={item().style}
              />
            )
          }}
        </Each>
      </View>
    </chipGroupContext.Provider>
  )
}
