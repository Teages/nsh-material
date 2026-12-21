/**
 * Menus — the playground: the anchored `Menu` (its `MenuItem`, divider, section
 * label and gap), and the three field-triggered forms built on it. `component`
 * and `value` remount: each component seeds its own state from the knob, and a
 * different component owns different state. The rest of the panel's props are
 * read through closures in `model.ts`/`panel.tsx`, so they follow in place.
 */

import type { JSX, ViewRef } from 'nsh'
import type { IconName } from 'nsh-material'

import { signal, View } from 'nsh'
import {
  AutocompleteField,
  Button,
  ExposedDropdown,
  Menu,
  MenuDivider,
  MenuGap,
  MenuItem,
  MenuSectionLabel,
  MultiAutocompleteField,
} from 'nsh-material'
import { choice, definePlayground, number, text, toggle } from '../kit'
import { entry } from './entry'

const COMPONENTS = [
  'menu',
  'exposed',
  'autocomplete',
  'multi',
] as const
const VARIANTS = ['baseline', 'expressive'] as const
const COLORS = ['standard', 'vibrant'] as const
const ALIGNS = ['bottom', 'top'] as const
const ITEMS = [
  'short',
  'media',
  'grouped',
  'cascade',
  'long',
] as const
const SELECTIONS = ['none', 'first', 'second'] as const

/** The field components' option lists. */
const FRUIT = [
  'Apple',
  'Apricot',
  'Banana',
  'Blueberry',
  'Cherry',
]
const PLACES = [
  'Berlin',
  'Lisbon',
  'London',
  'Madrid',
  'Paris',
  'Rome',
]
const TYPEFACES = Array.from({ length: 14 }, (_, index) => `Typeface ${String(index + 1).padStart(2, '0')}`)

/** One row of the menu's item preset: an item, or one of the layering entries around it. */
interface RowSpec {
  id: string
  kind: 'item' | 'divider' | 'section' | 'gap'
  /** The item's ordinal among the preset's items, for the `selected` knob. */
  at?: number
  label?: string
  supportingText?: string
  icon?: IconName
  trailingText?: string
  submenu?: readonly string[]
  disabled?: boolean
}

/** The `items` presets, shaped by the expressive sections and the `disabled` knob. */
function rowSpecs(preset: string, expressive: boolean, disabled: boolean): RowSpec[] {
  const rows: RowSpec[] = []
  let at = 0
  const item = (spec: Omit<RowSpec, 'kind' | 'at'>): void => {
    rows.push({ ...spec, kind: 'item', at: at++ })
  }
  switch (preset) {
    case 'media':
      item({
        id: 'share',
        label: 'Share',
        icon: 'share',
        trailingText: '⌘S',
      })
      item({
        id: 'rename',
        label: 'Rename',
        icon: 'edit',
        supportingText: 'Keep the old name as a reference',
      })
      item({
        id: 'delete',
        label: 'Delete',
        icon: 'delete',
        trailingText: '⌫',
      })
      break
    case 'grouped':
      if (expressive) {
        rows.push({
          id: 'section-edit',
          kind: 'section',
          label: 'Edit',
          supportingText: 'Clipboard',
        })
      }
      item({ id: 'cut', label: 'Cut', trailingText: '⌘X' })
      item({ id: 'copy', label: 'Copy', trailingText: '⌘C' })
      item({ id: 'paste', label: 'Paste', trailingText: '⌘V' })
      if (expressive)
        rows.push({ id: 'gap', kind: 'gap' })
      rows.push({ id: 'divider', kind: 'divider' })
      if (expressive)
        rows.push({ id: 'section-file', kind: 'section', label: 'File' })
      item({ id: 'rename', label: 'Rename', trailingText: 'F2' })
      item({ id: 'delete', label: 'Delete', trailingText: '⌫' })
      break
    case 'cascade':
      item({
        id: 'spacing',
        label: 'Line spacing',
        submenu: ['1.0', '1.2', '2.0'],
      })
      rows.push({ id: 'divider', kind: 'divider' })
      item({ id: 'copy', label: 'Copy', trailingText: '⌘C' })
      break
    case 'long':
      for (const typeface of TYPEFACES) {
        item({
          id: typeface.replaceAll(' ', '-').toLowerCase(),
          label: typeface,
        })
      }
      break
    default:
      item({ id: 'cut', label: 'Cut' })
      item({ id: 'copy', label: 'Copy' })
      item({ id: 'paste', label: 'Paste' })
  }
  // The `disabled` knob dims the preset's last row: a menu has no disabled state of its own.
  const last = rows.filter(row => row.kind === 'item').at(-1)
  if (disabled && last)
    last.disabled = true
  return rows
}

export const playground = definePlayground(entry, {
  knobs: {
    component: choice(COMPONENTS, 'menu', { remount: true }),
    variant: choice(VARIANTS, 'baseline'),
    color: choice(COLORS, 'standard'),
    align: choice(ALIGNS, 'bottom'),
    gap: number(8, { min: 0, max: 32, step: 4 }),
    items: choice(ITEMS, 'short'),
    selected: choice(SELECTIONS, 'none'),
    scrollable: toggle(false),
    maxHeight: number(240, { min: 120, max: 480, step: 60 }),
    focusOnOpen: toggle(true),
    label: text('Fruit'),
    disabled: toggle(false),
    value: text('Apple', { remount: true }),
  },
  render: (props, ctx) => {
    const open = signal(false)
    const spacing = signal('1.2')
    const field = signal(props.value)
    const query = signal(props.value)
    const picked = signal<string | undefined>(undefined)
    // The multi field lists PLACES, not the fruit set the other fields share: its label and
    // starting chip follow a place unless the knobs already name one.
    const multiLabel = () => (props.label === 'Fruit'
      ? 'Destination'
      : props.label)
    const multiSeed = () => (PLACES.includes(props.value)
      ? props.value
      : 'Paris')
    const values = signal<string[]>([
      multiSeed(),
    ])
    /** The trigger's wrapper: the menu's overlay anchor. */
    let host: ViewRef | undefined

    const rows = () => rowSpecs(props.items, props.variant === 'expressive', props.disabled)
    const selectedAt = () => props.selected === 'first'
      ? 0
      : props.selected === 'second'
        ? 1
        : -1
    const pick = (label: string) => () => {
      ctx.emit('onPress', label)
      open.set(false)
    }
    const submenu = (lines: readonly string[]): JSX.Element => (
      <Each of={lines} key={line => line}>
        {line => (
          <MenuItem
            label={line()}
            selected={line() === spacing()
              ? true
              : undefined}
            onPress={() => {
              spacing.set(line())
              pick(line())()
            }}
            testID={`${ctx.testID}-submenu-${line()}`}
          />
        )}
      </Each>
    )

    const menu = (
      <View style={{ position: 'relative' }} ref={node => (host = node)}>
        <Button
          variant="outlined"
          label="Open menu"
          onPress={() => open.set(true)}
          testID={ctx.testID}
        />
        <Menu
          anchor={host}
          open={open()}
          variant={props.variant}
          color={props.color}
          align={props.align}
          gap={props.gap}
          scrollable={props.scrollable}
          maxHeight={props.maxHeight}
          focusOnOpen={props.focusOnOpen}
          onDismiss={() => {
            open.set(false)
            ctx.emit('onDismiss')
          }}
          testID={`${ctx.testID}-menu`}
        >
          <Each of={rows()} key={row => row.id}>
            {(accessor) => {
              const row = accessor()
              if (row.kind === 'divider')
                return <MenuDivider testID={`${ctx.testID}-divider`} />
              if (row.kind === 'gap')
                return <MenuGap />
              if (row.kind === 'section') {
                return (
                  <MenuSectionLabel
                    label={row.label ?? ''}
                    supportingText={row.supportingText}
                    testID={`${ctx.testID}-${row.id}`}
                  />
                )
              }
              return (
                <MenuItem
                  label={row.label ?? ''}
                  supportingText={accessor().supportingText}
                  icon={accessor().icon}
                  trailingText={accessor().trailingText}
                  selected={accessor().at === selectedAt()
                    ? true
                    : undefined}
                  disabled={accessor().disabled}
                  submenu={accessor().submenu
                    ? () => submenu(accessor().submenu ?? [])
                    : undefined}
                  submenuTestID={`${ctx.testID}-submenu`}
                  onPress={pick(accessor().label ?? '')}
                  testID={`${ctx.testID}-item-${row.id}`}
                />
              )
            }}
          </Each>
        </Menu>
      </View>
    )

    return (
      <>
        <If when={props.component === 'menu'}>
          {menu}
        </If>
        <If when={props.component === 'exposed'}>
          <ExposedDropdown
            label={props.label}
            value={field()}
            options={FRUIT}
            disabled={props.disabled}
            onChange={(next) => {
              field.set(next)
              ctx.emit('onChange', next)
            }}
            testID={ctx.testID}
          />
        </If>
        <If when={props.component === 'autocomplete'}>
          <AutocompleteField
            label={props.label}
            placeholder="Type to filter"
            value={query()}
            selected={picked()}
            options={FRUIT}
            disabled={props.disabled}
            onChange={(next) => {
              query.set(next)
              ctx.emit('onChange', next)
            }}
            onSelect={(next) => {
              query.set(next)
              picked.set(next)
              ctx.emit('onSelect', next)
            }}
            testID={ctx.testID}
          />
        </If>
        <If when={props.component === 'multi'}>
          <MultiAutocompleteField
            label={multiLabel()}
            values={values()}
            options={PLACES}
            disabled={props.disabled}
            onChange={(next) => {
              values.set(next)
              ctx.emit('onChange', next.join(', '))
            }}
            testID={ctx.testID}
          />
        </If>
      </>
    )
  },
})
