/**
 * Selection — the playground: `createMultiSelect` and `rovingFocus` over a
 * small collection of selectable rows or chips. `kind` swaps the layout and
 * arrow orientation (rows use Up/Down, chips use Left/Right), so it remounts;
 * the `disabledItems` preset changes which item is disabled, so it remounts
 * too. Clicks, modifier clicks and the selection shortcuts report every
 * transition to the summary and the event strip.
 */

import type { MultiSelect, MultiSelectItem } from 'nsh-material'

import { cleanup, effect, keymap, signal, Text, View } from 'nsh'
import { createMultiSelect, rovingFocus, typeStyleFrom, useMaterialTheme } from 'nsh-material'
import { choice, definePlayground } from '../kit'
import { DemoIcon } from '../kit/icons'
import { entry } from './entry'

interface Row {
  id: string
  label: string
}

const ROWS: readonly Row[] = [
  { id: 'design', label: 'Design' },
  { id: 'research', label: 'Research' },
  { id: 'writing', label: 'Writing' },
  { id: 'review', label: 'Review' },
  { id: 'archive', label: 'Archive' },
]

type DisabledPreset = 'none' | 'middle' | 'last'

/** The item a disabled preset switches off (the middle or last row). */
function disabledId(preset: DisabledPreset): string | undefined {
  if (preset === 'middle')
    return ROWS[2].id
  if (preset === 'last')
    return ROWS[ROWS.length - 1].id
  return undefined
}

function itemsFor(preset: DisabledPreset): readonly MultiSelectItem<string>[] {
  const disabled = disabledId(preset)
  return ROWS.map(row => ({
    id: row.id,
    disabled: row.id === disabled,
  }))
}

export const playground = definePlayground(entry, {
  knobs: {
    kind: choice(['rows', 'chips'], 'rows', {
      labels: {
        rows: 'Rows',
        chips: 'Chips',
      },
      remount: true,
    }),
    disabledItems: choice(['none', 'middle', 'last'], 'middle', {
      label: 'Disabled items',
      labels: {
        none: 'None',
        middle: 'Middle',
        last: 'Last',
      },
      remount: true,
    }),
  },
  render: (props, ctx) => {
    const md = useMaterialTheme()
    const kind = props.kind
    const orientation = kind === 'chips'
      ? 'horizontal'
      : 'vertical'
    const items = itemsFor(props.disabledItems)

    const labelOf = (id: string | null) => id === null
      ? 'none'
      : (ROWS.find(row => row.id === id)?.label ?? id)
    const selectionText = (selected: ReadonlySet<string>) => {
      const labels = ROWS.filter(row => selected.has(row.id)).map(row => row.label)
      return labels.length === 0
        ? 'none'
        : labels.join(', ')
    }

    const holder: { controller?: MultiSelect<string> } = {}
    const roving = rovingFocus({
      count: () => items.length,
      id: index => items[index]?.id,
      orientation,
      wrap: false,
      disabled: index => items[index]?.disabled === true,
      onActivate: (index) => {
        const item = items[index]
        if (item !== undefined)
          holder.controller?.rangeStep(item.id, {})
      },
    })
    const ms = createMultiSelect<string>({
      items: () => items,
      roving,
      orientation,
      initialSelected: ['design'],
      initialAnchor: 'design',
      initialFocused: 'design',
      onSelectionChange: (selected) => {
        ctx.emit('onSelectionChange', selectionText(selected))
      },
    })
    holder.controller = ms

    const groupFocused = signal(false)
    effect(() => {
      if (!groupFocused())
        return
      const unbind = keymap.bind(ms.keyBindings(), { repeat: true, forFocus: true })
      cleanup(unbind)
    })

    const arrowKeys = orientation === 'vertical'
      ? 'Up/Down'
      : 'Left/Right'
    const shape = () => props.kind === 'chips'
      ? {
          flexDirection: 'row' as const,
          flexWrap: 'wrap' as const,
          columnGap: 8,
          rowGap: 8,
        }
      : {
          flexDirection: 'column' as const,
          rowGap: 8,
        }

    return (
      <View class="w-full flex-col gap-3" testID={ctx.testID}>
        <View
          role="listbox"
          accessibilityLabel={`Selectable items (${props.kind})`}
          class="w-full"
          style={shape()}
          testID={`${ctx.testID}-list`}
        >
          <Each of={ROWS} key={row => row.id}>
            {(row, index) => {
              const item = row()
              const at = index()
              const id = item.id
              const disabled = items[at]?.disabled === true
              const binding = roving.itemProps(at)
              const selected = () => ms.isSelected(id)
              const contentColor = () => disabled
                ? md.sys.color.onSurfaceVariant()
                : selected()
                  ? md.sys.color.onSecondaryContainer()
                  : md.sys.color.onSurface()
              return (
                <View
                  ref={binding.ref}
                  role="option"
                  focusable={roving.isStop(at)}
                  accessible
                  disabled={disabled}
                  accessibilityLabel={item.label}
                  accessibilityState={{
                    selected: selected(),
                    disabled,
                  }}
                  testID={`${ctx.testID}-item-${id}`}
                  onPress={(event) => {
                    if (disabled)
                      return
                    ms.handlePress(id, event)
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
                  style={{
                    flexDirection: 'row',
                    alignItems: 'center',
                    justifyContent: props.kind === 'chips'
                      ? 'center'
                      : 'flex-start',
                    columnGap: 8,
                    paddingTop: props.kind === 'chips'
                      ? 8
                      : 12,
                    paddingBottom: props.kind === 'chips'
                      ? 8
                      : 12,
                    paddingStart: props.kind === 'chips'
                      ? 14
                      : 16,
                    paddingEnd: props.kind === 'chips'
                      ? 14
                      : 16,
                    borderRadius: props.kind === 'chips'
                      ? 999
                      : md.sys.shape.corner.medium(),
                    backgroundColor: selected()
                      ? md.sys.color.secondaryContainer()
                      : md.sys.color.surfaceContainerLow(),
                    opacity: disabled
                      ? 0.38
                      : 1,
                  }}
                  focusVisibleStyle={{
                    outlineWidth: md.sys.state.focusIndicator.thickness() ?? 0,
                    outlineColor: md.sys.color.secondary(),
                    outlineOffset: md.sys.state.focusIndicator.outerOffset() ?? 0,
                    outlineStyle: 'solid',
                  }}
                >
                  <View style={{
                    width: 18,
                    height: 18,
                    alignItems: 'center',
                    justifyContent: 'center',
                  }}
                  >
                    <If when={selected()}>
                      <DemoIcon name="check" size={18} color={contentColor()} />
                    </If>
                  </View>
                  <Text style={{
                    ...typeStyleFrom(md, 'labelLarge'),
                    color: contentColor(),
                  }}
                  >
                    {item.label}
                  </Text>
                </View>
              )
            }}
          </Each>
        </View>

        <Text
          testID={`${ctx.testID}-summary`}
          style={{
            ...typeStyleFrom(md, 'bodyMedium'),
            color: md.sys.color.onSurface(),
          }}
        >
          {`Selected ${ms.selected().size} of ${ROWS.length}: ${selectionText(ms.selected())}`}
        </Text>
        <Text
          testID={`${ctx.testID}-focus`}
          style={{
            ...typeStyleFrom(md, 'labelMedium'),
            color: md.sys.color.onSurfaceVariant(),
          }}
        >
          {`Anchor: ${labelOf(ms.anchor())} · Focus: ${labelOf(ms.focused())}`}
        </Text>
        <Text
          testID={`${ctx.testID}-hint`}
          style={{
            ...typeStyleFrom(md, 'labelSmall'),
            color: md.sys.color.onSurfaceVariant(),
          }}
        >
          {`Click to select one · Ctrl/Cmd+click toggles · Shift+click selects a range · Shift+${arrowKeys}/Home/End extends · Ctrl/Cmd+A selects all · Escape clears`}
        </Text>
      </View>
    )
  },
}, {
  fill: true,
  cell: 360,
})
