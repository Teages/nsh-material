/**
 * Snackbar — the playground: a trigger that shows one pill (`Snackbar`) or files
 * an entry into the queueing host (`SnackbarHost`), behind the knobs. The entry's
 * examples each sweep one. `kind` chooses the component, so it remounts; the
 * message, action, duration and content are read while the pill is up, so they
 * follow live. `maxVisible` is the host's and the content slot the pill's.
 *
 * The open flag and the host's queue are the state the components need from
 * their caller, so they live here: a dismissal closes the pill or drops the
 * entry, and an action (indefinite by default) does the same after it is
 * reported. The strip records what the component reported.
 *
 * A snackbar that auto-dismisses leaves nothing behind, so the stage keeps a
 * status line under the trigger: it names the message while the snackbar is
 * shown and restates it once the snackbar is dismissed or its action is
 * pressed (accessibility.md: repeating a transient message in place).
 */

import type { SnackbarEntry } from 'nsh-material'

import { signal, Text, View } from 'nsh'
import { Button, Snackbar, SnackbarHost, typeStyleFrom, useMaterialTheme } from 'nsh-material'
import { choice, definePlayground, number, text, toggle } from '../kit'
import { entry } from './entry'

const KINDS = ['snackbar', 'host'] as const
const DURATIONS = [
  'default',
  'short',
  'long',
  'indefinite',
] as const

export const playground = definePlayground(entry, {
  knobs: {
    kind: choice(KINDS, 'snackbar', { remount: true }),
    message: text('Draft saved'),
    actionLabel: text(''),
    actionOnNewLine: toggle(false),
    withDismissAction: toggle(false),
    duration: choice(DURATIONS, 'default'),
    content: choice(['message', 'custom'], 'message'),
    maxVisible: number(1, { min: 1, max: 3, step: 1 }),
  },
  render: (props, ctx) => {
    const md = useMaterialTheme()
    const open = signal(false)
    const queue = signal<SnackbarEntry[]>([])
    const status = signal('')
    let next = 1
    const duration = () => (props.duration === 'default'
      ? undefined
      : props.duration)
    const entryOf = (id: string): SnackbarEntry => ({
      id,
      message: props.message,
      actionLabel: props.actionLabel === ''
        ? undefined
        : props.actionLabel,
      actionOnNewLine: props.actionOnNewLine,
      withDismissAction: props.withDismissAction,
      duration: duration(),
    })
    const statusOf = (event: string) => props.message === ''
      ? `Snackbar ${event}`
      : `Snackbar ${event}: ${props.message}`
    const show = () => {
      if (props.kind === 'host') {
        queue.update(list => [
          ...list,
          entryOf(String(next++)),
        ])
      }
      else {
        open.set(true)
      }
      status.set(statusOf('shown'))
    }
    const close = () => open.set(false)
    const custom = (
      <View class="flex-row items-center gap-3">
        <Text style={{
          ...typeStyleFrom(md, 'bodyMedium'),
          color: md.sys.color.inverseOnSurface(),
        }}
        >
          Upload complete
        </Text>
        <View
          role="button"
          class="px-2 py-1"
          style={{
            borderRadius: md.sys.shape.corner.small(),
          }}
          onPress={() => {
            ctx.emit('onCustomAction')
            close()
            status.set(statusOf('action pressed'))
          }}
          testID={`${ctx.testID}-custom-action`}
        >
          <Text style={{
            ...typeStyleFrom(md, 'labelLarge'),
            color: md.sys.color.inversePrimary(),
          }}
          >
            Undo
          </Text>
        </View>
      </View>
    )
    return (
      <View
        class="w-full items-center pt-6"
        style={{ height: 240, position: 'relative' }}
      >
        <Button
          label="Show snackbar"
          variant="tonal"
          onPress={show}
          testID={ctx.testID}
        />
        <If when={status() !== ''}>
          {() => (
            <Text
              testID={`${ctx.testID}-status`}
              style={{
                ...typeStyleFrom(md, 'labelSmall'),
                color: md.sys.color.onSurfaceVariant(),
                marginTop: 8,
              }}
            >
              {status()}
            </Text>
          )}
        </If>
        {props.kind === 'host'
          ? (
              <SnackbarHost
                queue={queue()}
                onDismiss={(id) => {
                  queue.update(list => list.filter(item => item.id !== id))
                  ctx.emit('onDismiss', id)
                  status.set(statusOf('dismissed'))
                }}
                onAction={(id) => {
                  queue.update(list => list.filter(item => item.id !== id))
                  ctx.emit('onAction', id)
                  status.set(statusOf('action pressed'))
                }}
                maxVisible={props.maxVisible}
                testID={`${ctx.testID}-host`}
              />
            )
          : (
              <Snackbar
                open={open()}
                message={props.message}
                actionLabel={props.actionLabel === ''
                  ? undefined
                  : props.actionLabel}
                actionOnNewLine={props.actionOnNewLine}
                withDismissAction={props.withDismissAction}
                duration={duration()}
                onAction={() => {
                  ctx.emit('onAction')
                  close()
                  status.set(statusOf('action pressed'))
                }}
                onDismiss={() => {
                  ctx.emit('onDismiss')
                  close()
                  status.set(statusOf('dismissed'))
                }}
                testID={`${ctx.testID}-pill`}
              >
                {props.content === 'custom'
                  ? custom
                  : undefined}
              </Snackbar>
            )}
      </View>
    )
  },
}, { fill: true })
