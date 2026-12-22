/**
 * Bottom sheets — the playground: the `BottomSheet` behind its knobs. The entry's examples each
 * sweep one of them.
 *
 * The modal is an overlay, so its subject is the trigger button (`ctx.testID`) and the sheet it
 * opens (`${ctx.testID}-sheet`); the standard dock is inline and shows without a trigger. `open`
 * and `expanded` remount: both are the state the subject starts in and the caller owns, held in
 * signals created here, so a later knob change could not reach the running sheet.
 * `onHandlePress` stays unwired — it replaces the handle press, and the anchors and the
 * dismissal that press then performs are what the knobs are there to show.
 */

import { Scroll, signal, Text, View } from 'nsh'
import {
  BottomSheet,
  Button,
  List,
  ListItem,
  typeStyleFrom,
  useMaterialTheme,
} from 'nsh-material'
import { choice, definePlayground, number, optionalToggle, toggle } from '../kit'
import { demoIcon } from '../kit/icons'
import { entry } from './entry'

const CONTENT = ['text', 'list', 'scrolling'] as const

const SCROLL_ROWS = [
  'Inbox',
  'Starred',
  'Snoozed',
  'Sent',
  'Drafts',
  'Archive',
  'Spam',
  'Trash',
  'Labels',
  'Settings',
] as const

export const playground = definePlayground(entry, {
  knobs: {
    open: toggle(false, { remount: true }),
    variant: choice(['modal', 'standard'], 'modal'),
    dragHandle: toggle(true),
    peekHeight: number(0, { min: 0, max: 200, step: 4 }),
    expanded: optionalToggle(undefined, { remount: true }),
    children: choice(CONTENT, 'list', { label: 'Content' }),
  },
  render: (props, ctx) => {
    const md = useMaterialTheme()
    const open = signal(props.open)
    const expanded = signal(props.expanded ?? false)
    return (
      <View class="w-full flex-col items-center gap-3">
        <If when={props.variant === 'modal'}>
          <Button
            variant="tonal"
            label="Open sheet"
            onPress={() => open.set(true)}
            testID={ctx.testID}
          />
        </If>
        <BottomSheet
          open={open()}
          variant={props.variant}
          dragHandle={props.dragHandle}
          peekHeight={props.peekHeight > 0
            ? props.peekHeight
            : undefined}
          expanded={props.expanded === undefined
            ? undefined
            : expanded()}
          onExpandedChange={(next) => {
            expanded.set(next)
            ctx.emit('onExpandedChange', next)
          }}
          onDismiss={() => {
            open.set(false)
            ctx.emit('onDismiss')
          }}
          testID={`${ctx.testID}-sheet`}
        >
          <If when={props.children === 'text'}>
            <View class="flex-col gap-1 px-4 pb-4">
              <Text style={{
                ...typeStyleFrom(md, 'titleMedium'),
                color: md.sys.color.onSurface(),
              }}
              >
                Actions
              </Text>
              <Text style={{
                ...typeStyleFrom(md, 'bodyMedium'),
                color: md.sys.color.onSurfaceVariant(),
              }}
              >
                The sheet is a surface for the caller's content: a title and a line of text.
              </Text>
            </View>
          </If>
          <If when={props.children === 'list'}>
            <List>
              <ListItem headline="Share" leading={demoIcon('share')} />
              <ListItem headline="Edit" leading={demoIcon('edit')} />
              <ListItem headline="Delete" leading={demoIcon('delete')} />
            </List>
          </If>
          <If when={props.children === 'scrolling'}>
            <Scroll class="h-56" contentClass="gap-0">
              <List>
                {SCROLL_ROWS.map(row => <ListItem headline={row} leading={demoIcon('mail')} />)}
              </List>
            </Scroll>
          </If>
        </BottomSheet>
      </View>
    )
  },
}, { fill: true })
