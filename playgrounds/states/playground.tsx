/**
 * States — the playground: the state machinery behind a choice of one component
 * that carries it. `component` swaps the subject (a branch, so a change needs no
 * remount); `variant` is read once in the Button's and the Card's body, so it
 * remounts; `value` seeds the Slider's value, which the caller owns, so it
 * remounts too. The states themselves are the pointer's: hover a subject, focus
 * it from the keyboard, press it, drag the slider.
 */

import { signal, Text, View, windowSize } from 'nsh'
import { Button, Card, Slider, typeStyleFrom, useMaterialTheme } from 'nsh-material'
import { choice, definePlayground, number, text, toggle } from '../kit'
import { entry } from './entry'

/** The state surface is one readable column wide; a narrower window shrinks it. */
const WIDTH = 320

/** The card's body: the surface's own content, so the state layer has something to cover. */
function CardSurface(props: { label: string }) {
  const md = useMaterialTheme()
  return (
    <View class="flex-col gap-1">
      <Text
        style={{
          ...typeStyleFrom(md, 'titleMedium'),
          color: md.sys.color.onSurface(),
        }}
      >
        {props.label}
      </Text>
      <Text
        style={{
          ...typeStyleFrom(md, 'bodySmall'),
          color: md.sys.color.onSurfaceVariant(),
        }}
      >
        Hover, focus or press this surface.
      </Text>
    </View>
  )
}

export const playground = definePlayground(entry, {
  knobs: {
    component: choice(['button', 'card', 'slider'], 'button'),
    variant: choice(['filled', 'elevated', 'outlined'], 'filled', { remount: true }),
    label: text('Show states'),
    value: number(40, {
      min: 0,
      max: 100,
      step: 1,
      remount: true,
    }),
    labeled: toggle(false),
    disabled: toggle(false),
  },
  render: (props, ctx) => {
    // The slider's value is the caller's: a drag moves it and reports where it
    // landed.
    const value = signal(props.value)
    const width = () => Math.min(WIDTH, windowSize().width - 48)
    return (
      <View
        class="flex-col gap-2"
        style={{
          width: width(),
        }}
      >
        <If when={props.component === 'button'}>
          <Button
            variant={props.variant}
            label={props.label}
            disabled={props.disabled}
            onPress={() => ctx.emit('onPress')}
            testID={ctx.testID}
          />
        </If>
        <If when={props.component === 'card'}>
          <Card
            variant={props.variant}
            onPress={() => ctx.emit('onPress')}
            disabled={props.disabled}
            testID={ctx.testID}
          >
            <CardSurface label={props.label} />
          </Card>
        </If>
        <If when={props.component === 'slider'}>
          <Slider
            value={value()}
            labeled={props.labeled}
            disabled={props.disabled}
            accessibilityLabel={props.label}
            onChange={(next) => {
              value.set(next)
              ctx.emit('onChange', next)
            }}
            testID={ctx.testID}
          />
        </If>
      </View>
    )
  },
})
