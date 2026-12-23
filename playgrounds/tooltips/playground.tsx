/**
 * Tooltips — the playground: the plain and the rich tooltip behind their knobs.
 * The entry's examples each sweep one. `kind` mounts one of the components, so
 * it remounts; `open` is the state the caller owns, so its starting value
 * remounts too. The trigger, the wrapper, the caret, `reveal`, `persistent` and the rich
 * content are read while the tooltip is up and follow live. `label`, `reveal` and
 * `persistent` are the plain tooltip's; `headline`, `text`, the actions and `autoHideMs` are the
 * rich card's.
 *
 * The subject is the anchor Button: a controlled tooltip toggles it on a press,
 * and a gesture-driven one reveals on a long press (or a tap, for the rich
 * tooltip) of it — so the Button only takes presses when the tooltip is
 * controlled, leaving the gesture to the wrapper around it. The Button is built
 * under the tooltip provider so the neutral wrapper can describe it with the
 * mounted pill (`accessibilityDescribedBy`). Room is reserved around the anchor
 * so the pill fits inside the stage on every caret side — more for the rich card
 * than for the short label pill.
 */

import type { TooltipCaretPlacement } from 'nsh-material'

import { signal, View } from 'nsh'
import { Button, RichTooltip, Tooltip } from 'nsh-material'
import { choice, definePlayground, number, text, toggle } from '../kit'
import { demoIcon } from '../kit/icons'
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
    // A function child so Button is created under the tooltip's description scope (a prebuilt
    // const would run before the provider and miss `accessibilityDescribedBy`).
    const anchor = () => {
      const button = (testID: string | undefined) => (
        <Button
          variant="tonal"
          icon={demoIcon('image')}
          label="Show tooltip"
          onPress={controlled()
            ? press
            : undefined}
          // Gesture-driven mode leaves the pointer to the wrapper: Button's touch handlers would
          // otherwise claim the press before the wrapper's long press.
          style={{
            pointerEvents: controlled()
              ? 'auto'
              : 'none',
          }}
          testID={testID}
        />
      )
      return controlled()
        ? button(ctx.testID)
        : (
            // The wrapper carries the testID so the gesture starts on the wrapper's long press
            // (the inner Button is pointer-transparent in this mode).
            <View testID={ctx.testID}>{button(undefined)}</View>
          )
    }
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
