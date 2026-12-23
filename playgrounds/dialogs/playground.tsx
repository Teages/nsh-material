/**
 * Dialogs — the playground: the basic `Dialog` and `FullScreenDialog` behind one set of knobs,
 * with `component` choosing which one shows. The entry's examples each sweep one of them.
 *
 * An overlay's subject is the trigger button (`ctx.testID`), and the dialog it opens is
 * `${ctx.testID}-dialog` / `${ctx.testID}-full-screen`; a press on an action is reported and the
 * dialog closes, since an open flag is the caller's state. `open` remounts: it is the state the
 * dialog starts in, held in a signal created here. `initialFocus` and `onDividerLayout` are left
 * unwired: the first is a ref the playground has no honest source for, the second reports a
 * measurement rather than an interaction.
 */

import type { ViewRef } from 'nsh'

import { signal, Text, View } from 'nsh'
import {
  Button,
  Dialog,
  FullScreenDialog,
  TextField,
  typeStyleFrom,
  useMaterialTheme,
} from 'nsh-material'
import { choice, definePlayground, text, toggle } from '../kit'
import { demoIcon } from '../kit/icons'
import { entry } from './entry'

const ICONS = [
  'none',
  'check',
  'share',
  'warning',
  'info',
] as const

export const playground = definePlayground(entry, {
  knobs: {
    component: choice(['dialog', 'full-screen'], 'dialog'),
    open: toggle(false, { remount: true }),
    icon: choice(ICONS, 'none'),
    headline: text('Delete item?'),
    children: text('This permanently removes the item from your library. This cannot be undone.', { label: 'Body' }),
    form: choice(['none', 'field'], 'none'),
    divider: toggle(false),
    confirm: text('Delete'),
    dismiss: text('Cancel'),
  },
  render: (props, ctx) => {
    const md = useMaterialTheme()
    const open = signal(props.open)
    const name = signal('')
    // The trigger the dialog returns keyboard focus to after it closes.
    let trigger: ViewRef | undefined
    const close = () => {
      open.set(false)
      ctx.emit('onDismiss')
    }
    // A dialog action is a label plus the caller's handler: an empty label leaves the action out.
    const confirm = () => (props.confirm === ''
      ? undefined
      : {
          label: props.confirm,
          onPress: () => {
            open.set(false)
            ctx.emit('confirm')
          },
        })
    const dismiss = () => (props.dismiss === ''
      ? undefined
      : {
          label: props.dismiss,
          onPress: () => {
            open.set(false)
            ctx.emit('dismiss')
          },
        })
    const field = () => (
      <TextField
        variant="outlined"
        label="Display name"
        value={name()}
        onChange={({ value }) => name.set(value)}
        testID={`${ctx.testID}-field`}
      />
    )
    return (
      <View class="flex-col items-center">
        <Button
          ref={node => (trigger = node)}
          variant="tonal"
          label="Open dialog"
          onPress={() => open.set(true)}
          testID={ctx.testID}
        />
        <If when={props.component === 'dialog'}>
          <Dialog
            open={open()}
            onDismiss={close}
            returnFocus={() => trigger?.focus()}
            icon={props.icon === 'none'
              ? undefined
              : demoIcon(props.icon)}
            headline={props.headline}
            form={props.form === 'field'
              ? field()
              : undefined}
            divider={props.divider}
            confirm={confirm()}
            dismiss={dismiss()}
            testID={`${ctx.testID}-dialog`}
          >
            {props.children}
          </Dialog>
        </If>
        <If when={props.component === 'full-screen'}>
          <FullScreenDialog
            open={open()}
            onDismiss={close}
            returnFocus={() => trigger?.focus()}
            headline={props.headline}
            divider={props.divider}
            confirm={confirm()}
            testID={`${ctx.testID}-full-screen`}
          >
            <View class="flex-col gap-4">
              <Text style={{
                ...typeStyleFrom(md, 'bodyMedium'),
                color: md.sys.color.onSurfaceVariant(),
              }}
              >
                {props.children}
              </Text>
              <If when={props.form === 'field'}>
                {() => field()}
              </If>
            </View>
          </FullScreenDialog>
        </If>
      </View>
    )
  },
})
