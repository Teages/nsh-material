/**
 * Side sheets — the playground: a trigger `Button` that opens the `SideSheet`
 * behind its knobs — docked inline (`standard`) or over a scrim (`modal`). `open`
 * is the state the caller owns: the knob seeds it (so a change remounts) and the
 * trigger sets it, while a dismissal (the close icon or the scrim) clears it and
 * is reported. The other props are read through closures in
 * `side-sheet/model.ts`, so they follow in place. A standard dock needs a host
 * with a real height, which is also where its 100% height comes from.
 */

import type { SideSheetAction, SideSheetVariant } from 'nsh-material'

import { signal, Text, View } from 'nsh'
import { Button, SideSheet, typeStyleFrom, useMaterialTheme } from 'nsh-material'
import { choice, definePlayground, number, text, toggle } from '../kit'
import { demoIcon } from '../kit/icons'
import { entry } from './entry'

/** The standard dock's height:100% needs a determinate host, or the body has no space. */
const HOST_HEIGHT = 320

export const playground = definePlayground(entry, {
  knobs: {
    variant: choice(['standard', 'modal'], 'standard'),
    open: toggle(false, { remount: true }),
    headline: text('Filters'),
    leadingIcon: choice(['none', 'settings', 'image'], 'settings'),
    actions: choice(['none', 'apply-reset', 'cancel-save'], 'apply-reset'),
    divider: toggle(true),
    width: number(256, { min: 256, max: 400, step: 16 }),
  },
  render: (props, ctx) => {
    const md = useMaterialTheme()
    const open = signal(props.open)
    const dismiss = () => {
      open.set(false)
      ctx.emit('onDismiss')
    }
    const leading = () => props.leadingIcon === 'none'
      ? undefined
      : demoIcon(props.leadingIcon)
    const actions = (): SideSheetAction[] | undefined => {
      switch (props.actions) {
        case 'apply-reset':
          return [
            {
              label: 'Reset',
              onPress: () => ctx.emit('onAction', 'Reset'),
            },
            {
              label: 'Apply',
              onPress: () => ctx.emit('onAction', 'Apply'),
            },
          ]
        case 'cancel-save':
          // accessibility.md's initial focus: the dismissive action (Cancel) first.
          return [
            {
              label: 'Cancel',
              onPress: () => ctx.emit('onAction', 'Cancel'),
            },
            {
              label: 'Save',
              onPress: () => ctx.emit('onAction', 'Save'),
            },
          ]
        default:
          return undefined
      }
    }
    const sheet = (variant: SideSheetVariant) => (
      <SideSheet
        variant={variant}
        open={open()}
        headline={props.headline}
        leadingIcon={leading()}
        actions={actions()}
        divider={props.divider}
        width={props.width}
        onDismiss={dismiss}
        testID={`${ctx.testID}-sheet`}
      >
        <View class="flex-col gap-2">
          <Text style={{
            ...typeStyleFrom(md, 'bodyMedium'),
            color: md.sys.color.onSurface(),
          }}
          >
            Choose the photos and albums this view should include.
          </Text>
          <Text style={{
            ...typeStyleFrom(md, 'bodySmall'),
            color: md.sys.color.onSurfaceVariant(),
          }}
          >
            The close affordance stays in the header, as the accessibility guidance requires.
          </Text>
        </View>
      </SideSheet>
    )
    return (
      <View class="w-full flex-col items-center gap-4">
        <Button
          variant="tonal"
          label={props.variant === 'modal'
            ? 'Open modal side sheet'
            : 'Open standard side sheet'}
          onPress={() => {
            open.set(true)
            ctx.emit('onPress')
          }}
          testID={ctx.testID}
        />
        <If when={props.variant === 'standard'}>
          {() => (
            <If when={open()}>
              {() => (
                <View
                  class="flex-row"
                  style={{ width: props.width, height: HOST_HEIGHT }}
                >
                  {sheet('standard')}
                </View>
              )}
            </If>
          )}
        </If>
        <If when={props.variant === 'modal'}>
          {() => sheet('modal')}
        </If>
      </View>
    )
  },
})
