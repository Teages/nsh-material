/**
 * Menus — the playground: the anchored `Menu` (its `MenuItem`, divider, section
 * label, gap and grouped surface), and the three field-triggered forms built on
 * it. `component` and `value` remount: each component seeds its own state from
 * the knob, and a different component owns different state. The rest of the
 * panel's props are read through closures in `model.ts`/`panel.tsx`, so they
 * follow in place.
 */

import type { JSX, ViewRef } from 'nsh'

import type { StageSize } from '../kit'
import type { DemoIconName } from '../kit/icons'
import { signal, View } from 'nsh'
import {
  AutocompleteField,
  Button,
  ExposedDropdown,
  Menu,
  MenuDivider,
  MenuGap,
  MenuGroup,
  MenuItem,
  MenuSectionLabel,
  MultiAutocompleteField,
} from 'nsh-material'
import { choice, definePlayground, number, text, toggle } from '../kit'
import { demoIcon } from '../kit/icons'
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
  'groups',
  'cascade',
  'long',
] as const
const SELECTIONS = ['none', 'first', 'second'] as const

/** The stage size a menu state needs: room for the trigger, its panel and the bottom shadow. */
function stageFor(props: {
  component: (typeof COMPONENTS)[number]
  align: (typeof ALIGNS)[number]
  gap: number
  items: (typeof ITEMS)[number]
  scrollable: boolean
  maxHeight: number
}): StageSize {
  if (props.component === 'multi')
    return { padBottom: 296 }
  if (props.component === 'exposed' || props.component === 'autocomplete')
    return { padBottom: 264 }
  const panel = props.items === 'short' || props.items === 'cascade'
    ? 160
    : props.items === 'media'
      ? 172
      : props.items === 'grouped'
        ? 344
        : props.items === 'groups'
          ? 416
          : props.items === 'long'
            ? props.scrollable
              ? props.maxHeight
              : 416
            : 160
  if (props.align === 'top') {
    return {
      height: Math.min(600, Math.max(420, (panel + props.gap + 20) * 2 + 64)),
    }
  }
  return { padBottom: props.gap + panel }
}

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

/** One row of the menu's item preset: an item, a layering entry, or a grouped container. */
interface RowSpec {
  id: string
  kind: 'item' | 'divider' | 'section' | 'gap' | 'group'
  /** The item's ordinal among the preset's items, for the `selected` knob. */
  at?: number
  label?: string
  supportingText?: string
  icon?: DemoIconName
  trailingText?: string
  submenu?: readonly string[]
  disabled?: boolean
  /** A group's nested rows. */
  rows?: RowSpec[]
}

/** The `items` presets, shaped by the expressive sections and the `disabled` knob. */
function rowSpecs(preset: string, expressive: boolean, disabled: boolean): RowSpec[] {
  const rows: RowSpec[] = []
  let at = 0
  const item = (target: RowSpec[], spec: Omit<RowSpec, 'kind' | 'at'>): void => {
    target.push({ ...spec, kind: 'item', at: at++ })
  }
  switch (preset) {
    case 'media':
      item(rows, {
        id: 'share',
        label: 'Share',
        icon: 'share',
        trailingText: '⌘S',
      })
      item(rows, {
        id: 'rename',
        label: 'Rename',
        icon: 'edit',
        supportingText: 'Keep the old name as a reference',
      })
      item(rows, {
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
      item(rows, { id: 'cut', label: 'Cut', trailingText: '⌘X' })
      item(rows, { id: 'copy', label: 'Copy', trailingText: '⌘C' })
      item(rows, { id: 'paste', label: 'Paste', trailingText: '⌘V' })
      if (expressive)
        rows.push({ id: 'gap', kind: 'gap' })
      rows.push({ id: 'divider', kind: 'divider' })
      if (expressive)
        rows.push({ id: 'section-file', kind: 'section', label: 'File' })
      item(rows, { id: 'rename', label: 'Rename', trailingText: 'F2' })
      item(rows, { id: 'delete', label: 'Delete', trailingText: '⌫' })
      break
    case 'groups': {
      const edit: RowSpec[] = []
      if (expressive) {
        edit.push({
          id: 'section-edit',
          kind: 'section',
          label: 'Edit',
          supportingText: 'Clipboard',
        })
      }
      item(edit, { id: 'cut', label: 'Cut', trailingText: '⌘X' })
      item(edit, { id: 'copy', label: 'Copy', trailingText: '⌘C' })
      item(edit, { id: 'paste', label: 'Paste', trailingText: '⌘V' })
      rows.push({ id: 'group-edit', kind: 'group', rows: edit })
      const file: RowSpec[] = []
      if (expressive)
        file.push({ id: 'section-file', kind: 'section', label: 'File' })
      item(file, { id: 'rename', label: 'Rename', trailingText: 'F2' })
      item(file, {
        id: 'spacing',
        label: 'Line spacing',
        submenu: ['1.0', '1.2', '2.0'],
      })
      item(file, { id: 'delete', label: 'Delete', trailingText: '⌫' })
      rows.push({ id: 'group-file', kind: 'group', rows: file })
      const view: RowSpec[] = []
      item(view, { id: 'details', label: 'Details' })
      rows.push({ id: 'group-view', kind: 'group', rows: view })
      break
    }
    case 'cascade':
      item(rows, {
        id: 'spacing',
        label: 'Line spacing',
        submenu: ['1.0', '1.2', '2.0'],
      })
      rows.push({ id: 'divider', kind: 'divider' })
      item(rows, { id: 'copy', label: 'Copy', trailingText: '⌘C' })
      break
    case 'long':
      for (const typeface of TYPEFACES) {
        item(rows, {
          id: typeface.replaceAll(' ', '-').toLowerCase(),
          label: typeface,
        })
      }
      break
    default:
      item(rows, { id: 'cut', label: 'Cut' })
      item(rows, { id: 'copy', label: 'Copy' })
      item(rows, { id: 'paste', label: 'Paste' })
  }
  // The `disabled` knob dims the preset's last row: a menu has no disabled state of its own.
  const lastItem = (entries: readonly RowSpec[]): RowSpec | undefined => {
    for (let index = entries.length - 1; index >= 0; index--) {
      const row = entries[index]
      if (row.kind === 'item')
        return row
      if (row.kind === 'group') {
        const nested = lastItem(row.rows ?? [])
        if (nested)
          return nested
      }
    }
    return undefined
  }
  const last = lastItem(rows)
  if (disabled && last)
    last.disabled = true
  return rows
}

export const playground = definePlayground(entry, {
  knobs: {
    component: choice(COMPONENTS, 'menu', { remount: true }),
    variant: choice(VARIANTS, 'expressive'),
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
    const renderRows = (entries: readonly RowSpec[]): JSX.Element => (
      <Each of={entries} key={row => row.id}>
        {(accessor) => {
          const row = accessor()
          if (row.kind === 'group') {
            return (
              <MenuGroup testID={`${ctx.testID}-${row.id}`}>
                {renderRows(row.rows ?? [])}
              </MenuGroup>
            )
          }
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
              supportingText={row.supportingText}
              icon={row.icon === undefined
                ? undefined
                : demoIcon(row.icon)}
              trailingText={row.trailingText}
              selected={row.at === selectedAt()
                ? true
                : undefined}
              disabled={row.disabled}
              submenu={row.submenu
                ? () => submenu(row.submenu ?? [])
                : undefined}
              submenuTestID={`${ctx.testID}-submenu`}
              onPress={pick(row.label ?? '')}
              testID={`${ctx.testID}-item-${row.id}`}
            />
          )
        }}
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
          {renderRows(rows())}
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
}, { stage: stageFor })
