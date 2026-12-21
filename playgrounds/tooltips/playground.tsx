/**
 * Tooltips — the playground: the plain and the rich tooltip behind their knobs.
 * The entry's examples each sweep one. `kind` mounts one of the components, so
 * it remounts; `open` is the state the caller owns, so its starting value
 * remounts too. The trigger, the wrapper, the caret, `reveal`, `persistent` and the rich
 * content are read while the tooltip is up and follow live. `label`, `reveal` and
 * `persistent` are the plain tooltip's; `headline`, `text`, the actions and `autoHideMs` are the
 * rich card's.
 *
 * The subject is the anchor tile: a controlled tooltip toggles it on a press,
 * and a gesture-driven one reveals on a long press (or a tap, for the rich
 * tooltip) of it — so the tile only takes presses when the tooltip is
 * controlled, leaving the gesture to the wrapper around it. Room is reserved
 * around the anchor so the pill fits inside the stage on every caret side — more
 * for the rich card than for the short label pill.
 */

import type { TooltipCaretPlacement } from 'nsh-material'

import { signal, Text, View } from 'nsh'
import { Icon, RichTooltip, stateLayerBackground, Tooltip, typeStyleFrom, useMaterialTheme } from 'nsh-material'
import { choice, definePlayground, number, text, toggle } from '../kit'
import { entry } from './entry'

const KINDS = ['plain', 'rich'] as const
const TRIGGERS = ['longpress', 'controlled'] as const
const WRAPPERS = ['anchor', 'neutral'] as const
const CARETS = [
  'none',
  'above',
  'below',
  'start',
  'end',
] as const
const ACTIONS = ['none', 'undo'] as const

export const playground = definePlayground(entry, {
  knobs: {
    kind: choice(KINDS, 'plain', { remount: true }),
    trigger: choice(TRIGGERS, 'controlled'),
    wrapper: choice(WRAPPERS, 'neutral'),
    caret: choice(CARETS, 'none'),
    open: toggle(false, { remount: true }),
    label: text('Loved it'),
    reveal: toggle(false),
    persistent: toggle(false),
    headline: text('Photo archived'),
    text: text('Moved to your archive. Changed your mind?'),
    action: choice(ACTIONS, 'none'),
    secondaryAction: toggle(false),
    link: toggle(false),
    autoHideMs: number(1500, { min: 0, max: 4000, step: 250 }),
  },
  render: (props, ctx) => {
    const md = useMaterialTheme()
    const open = signal(props.open)
    const controlled = () => props.trigger === 'controlled'
    const caret = (): TooltipCaretPlacement | undefined => (props.caret === 'none'
      ? undefined
      : props.caret)
    const press = () => {
      if (controlled())
        open.update(shown => !shown)
    }
    const dismiss = () => {
      if (controlled())
        open.set(false)
      ctx.emit('onDismiss')
    }
    const focusRing = () => {
      const thickness = md.sys.state.focusIndicator.thickness()
      const offset = md.sys.state.focusIndicator.outerOffset()
      if (thickness === null || offset === null)
        return {}
      return {
        outlineWidth: thickness,
        outlineColor: md.sys.color.secondary(),
        outlineOffset: offset,
        outlineStyle: 'solid' as const,
      }
    }
    const anchor = (
      <View
        role="button"
        class="flex-row items-center gap-2 self-start px-4 py-2"
        style={{
          borderRadius: 9999,
          backgroundColor: md.sys.color.secondaryContainer(),
        }}
        focusVisibleStyle={{
          backgroundColor: stateLayerBackground(
            md.sys.color.secondaryContainer(),
            md.sys.color.onSecondaryContainer(),
            md.sys.state.focus.stateLayerOpacity(),
          ),
          ...focusRing(),
        }}
        onPress={controlled()
          ? press
          : undefined}
        testID={ctx.testID}
      >
        <Icon name="image" size={24} color={md.sys.color.onSecondaryContainer()} />
        <Text style={{
          ...typeStyleFrom(md, 'labelLarge'),
          color: md.sys.color.onSecondaryContainer(),
        }}
        >
          Show tooltip
        </Text>
      </View>
    )
    return (
      <View
        class="items-center"
        style={{
          paddingTop: props.kind === 'rich'
            ? 168
            : 72,
          paddingBottom: props.kind === 'rich'
            ? 172
            : 80,
          paddingLeft: 16,
          paddingRight: 16,
        }}
      >
        {props.kind === 'rich'
          ? (
              <RichTooltip
                headline={props.headline === ''
                  ? undefined
                  : props.headline}
                text={props.text}
                action={props.action === 'none'
                  ? undefined
                  : {
                      label: 'Undo',
                      onPress: () => ctx.emit('onAction'),
                    }}
                secondaryAction={props.secondaryAction
                  ? {
                      label: 'Done',
                      onPress: () => ctx.emit('onSecondaryAction'),
                    }
                  : undefined}
                link={props.link
                  ? {
                      label: 'Learn more',
                      onPress: () => ctx.emit('onLink'),
                    }
                  : undefined}
                caret={caret()}
                trigger={props.trigger}
                wrapper={props.wrapper}
                open={open()}
                autoHideMs={props.autoHideMs}
                onDismiss={dismiss}
                testID={`${ctx.testID}-anchor`}
              >
                {anchor}
              </RichTooltip>
            )
          : (
              <Tooltip
                label={props.label}
                caret={caret()}
                trigger={props.trigger}
                wrapper={props.wrapper}
                open={open()}
                reveal={props.reveal}
                persistent={props.persistent}
                onDismiss={dismiss}
                testID={`${ctx.testID}-anchor`}
              >
                {anchor}
              </Tooltip>
            )}
      </View>
    )
  },
})
