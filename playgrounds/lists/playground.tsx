/**
 * Lists — the playground: the `List` and the row under its knobs. A row is
 * anatomy (leading slot, overline/headline/supporting column, trailing meta
 * text and slot), state (selected, disabled, dragged) and action (a press, a
 * long press, or the split multi-action form); `component` swaps the plain row
 * for the family's other two: the folder-like `ListExpandGroup` and a row that
 * `SwipeToDismiss` slides away. Every prop is read through a closure in the
 * family's model (`list/model.ts`), so the knobs follow in place; `expanded`
 * and `selected` remount because both seed a state their caller owns.
 */

import type { IconName, ListItemAction } from 'nsh-material'

import { signal, Text, View } from 'nsh'
import {
  Icon,
  List,
  ListExpandGroup,
  ListItem,
  SwipeToDismiss,
  typeStyleFrom,
  useMaterialTheme,
} from 'nsh-material'
import { choice, definePlayground, text, toggle } from '../kit'
import { entry } from './entry'

const LEADING_ICONS = ['none', 'mail', 'person', 'star'] as const
const TRAILING_ICONS = [
  'none',
  'star',
  'check-circle',
  'arrow-forward',
] as const

/** The trailing action row behind a swiped row: the caller's `background` slot. */
function DismissBackground() {
  const md = useMaterialTheme()
  return (
    <View class="flex-row items-center" style={{ gap: 8 }}>
      <Icon name="delete" size={20} color={md.sys.color.onSurfaceVariant()} />
      <Text style={{
        ...typeStyleFrom(md, 'bodySmall'),
        color: md.sys.color.onSurfaceVariant(),
      }}
      >
        Dismiss
      </Text>
    </View>
  )
}

/** A plain row of the list the driven row sits in; it shows the grouping, not the knobs. */
function renderRestRow(props: {
  headline: string
  leading: IconName
  testID?: string
  selected?: boolean
  onPress?: () => void
  style?: any
}) {
  return (
    <ListItem
      headline={props.headline}
      leading={props.leading}
      selected={props.selected}
      onPress={props.onPress}
      testID={props.testID}
      style={props.style}
    />
  )
}

export const playground = definePlayground(entry, {
  knobs: {
    component: choice(['item', 'expand-group', 'swipe-to-dismiss'], 'item'),
    variant: choice(['standard', 'segmented', 'baseline'], 'standard'),
    selectionMode: choice(['none', 'single', 'multiple'], 'none'),
    headline: text('Inbox'),
    supporting: text('Unread messages'),
    overline: text(''),
    leading: choice(LEADING_ICONS, 'mail'),
    trailing: choice(TRAILING_ICONS, 'none'),
    trailingText: text(''),
    actions: choice(['none', 'archive-delete'], 'none'),
    selected: toggle(false, { remount: true }),
    disabled: toggle(false),
    dragged: toggle(false),
    expanded: toggle(false, { remount: true }),
    direction: choice(['either', 'startToEnd', 'endToStart'], 'either'),
  },
  render: (props, ctx) => {
    const md = useMaterialTheme()
    // The expand group's caller owns its open state and the row's own selection:
    // both start from their knob and answer an interaction with the next value.
    const expanded = signal(props.expanded)
    const selected = signal(props.selected)
    const leading = (): IconName | undefined => props.leading === 'none'
      ? undefined
      : props.leading
    const trailing = (): IconName | undefined => props.trailing === 'none'
      ? undefined
      : props.trailing
    const selectionMode = (): 'single' | 'multiple' | undefined => props.selectionMode === 'none'
      ? undefined
      : props.selectionMode
    // The dragged-row example is the baseline set's first row: its level-4 shadow needs the list
    // to let it paint past the top edge, so that one list drops `overflow-hidden` and the first and
    // last rows round their own outer corners to keep the container shape.
    const unclipped = () =>
      props.component === 'item'
      && props.variant === 'baseline'
      && props.dragged
      && !props.disabled
    const restSelected = signal<Record<string, boolean>>({})
    const isRestSelected = (headline: string) => restSelected()[headline] === true
    const toggleRest = (headline: string) => {
      if (selectionMode() === 'single') {
        const next = !isRestSelected(headline)
        restSelected.set(next
          ? { [headline]: true }
          : {})
        selected.set(false)
      }
      else {
        restSelected.update(all => ({ ...all, [headline]: !all[headline] }))
      }
      ctx.emit('onPress', headline)
    }
    const actions = (): ListItemAction[] | undefined => props.actions === 'none'
      ? undefined
      : [
          {
            accessibilityLabel: 'Archive',
            content: 'download',
            onPress: () => ctx.emit('onAction', 'Archive'),
          },
          {
            accessibilityLabel: 'Delete',
            content: 'delete',
            onPress: () => ctx.emit('onAction', 'Delete'),
          },
        ]
    const row = (testID: string, style?: any) => (
      <ListItem
        headline={props.headline}
        supporting={props.supporting === ''
          ? undefined
          : props.supporting}
        overline={props.overline === ''
          ? undefined
          : props.overline}
        leading={leading()}
        trailing={trailing()}
        trailingText={props.trailingText === ''
          ? undefined
          : props.trailingText}
        actions={actions()}
        selected={selected()}
        disabled={props.disabled}
        dragged={props.dragged}
        onPress={() => {
          selected.set(!selected())
          if (selectionMode() === 'single')
            restSelected.set({})
          ctx.emit('onPress')
        }}
        onLongPress={() => ctx.emit('onLongPress')}
        testID={testID}
        style={style}
      />
    )
    return (
      <View class="w-full">
        <List
          variant={props.variant}
          selectionMode={selectionMode()}
          class={unclipped()
            ? undefined
            : 'overflow-hidden'}
          style={{
            borderWidth: 1,
            borderColor: md.sys.color.outlineVariant(),
          }}
          testID={`${ctx.testID}-list`}
        >
          <If when={props.component === 'item'}>
            {() => (
              <>
                {row(ctx.testID, unclipped()
                  ? {
                      borderTopLeftRadius: 16,
                      borderTopRightRadius: 16,
                    }
                  : undefined)}
                {renderRestRow({
                  headline: 'Starred',
                  leading: 'star',
                  testID: `${ctx.testID}-starred`,
                  selected: isRestSelected('Starred'),
                  onPress: selectionMode() === undefined
                    ? undefined
                    : () => toggleRest('Starred'),
                })}
                {renderRestRow({
                  headline: 'Archive',
                  leading: 'download',
                  testID: `${ctx.testID}-archive`,
                  selected: isRestSelected('Archive'),
                  onPress: selectionMode() === undefined
                    ? undefined
                    : () => toggleRest('Archive'),
                  style: unclipped()
                    ? {
                        borderBottomLeftRadius: 16,
                        borderBottomRightRadius: 16,
                      }
                    : undefined,
                })}
              </>
            )}
          </If>
          <If when={props.component === 'expand-group'}>
            {() => (
              <>
                <ListExpandGroup
                  headline={props.headline}
                  supporting={props.supporting === ''
                    ? undefined
                    : props.supporting}
                  leading={leading()}
                  expanded={expanded()}
                  onExpandedChange={(next) => {
                    expanded.set(next)
                    ctx.emit('onExpandedChange', next)
                  }}
                  testID={ctx.testID}
                >
                  <ListItem
                    headline="Documents"
                    onPress={() => ctx.emit('onPress', 'Documents')}
                    testID={`${ctx.testID}-documents`}
                  />
                  <ListItem
                    headline="Movies"
                    onPress={() => ctx.emit('onPress', 'Movies')}
                    testID={`${ctx.testID}-movies`}
                  />
                </ListExpandGroup>
                {renderRestRow({
                  headline: 'Pictures',
                  leading: 'image',
                  testID: `${ctx.testID}-pictures`,
                  selected: isRestSelected('Pictures'),
                  onPress: selectionMode() === undefined
                    ? undefined
                    : () => toggleRest('Pictures'),
                })}
              </>
            )}
          </If>
          <If when={props.component === 'swipe-to-dismiss'}>
            {() => (
              <SwipeToDismiss
                direction={props.direction}
                disabled={props.disabled}
                background={<DismissBackground />}
                onDismiss={direction => ctx.emit('onDismiss', direction)}
                testID={ctx.testID}
              >
                {row(`${ctx.testID}-row`)}
              </SwipeToDismiss>
            )}
          </If>
        </List>
      </View>
    )
  },
}, { fill: true })
