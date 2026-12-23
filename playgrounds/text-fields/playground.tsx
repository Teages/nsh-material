/**
 * Text fields — the playground: `TextField`, `SecureTextField` and
 * `ConnectedTextFields` behind one knob set, a `component` knob selecting
 * which. `value` is the text the field starts with (the caller owns it),
 * `visible` is the secure field's starting visibility and `fields` is the
 * connected group's declaration read once at mount, so the three remount.
 */

import { signal, View } from 'nsh'
import { ConnectedTextFields, SecureTextField, TextField } from 'nsh-material'
import { choice, definePlayground, number, optionalToggle, text, toggle } from '../kit'
import { demoIcon } from '../kit/icons'
import { entry } from './entry'

const CONNECTED_FIELDS: Record<string, readonly {
  label: string
  prefix?: string
  prefixLabel?: string
  suffix?: string
  suffixLabel?: string
}[]> = {
  'amount-currency': [
    { label: 'Amount', prefix: '$', prefixLabel: 'US dollars' },
    { label: 'Currency', suffix: 'USD', suffixLabel: 'US dollars' },
  ],
  'name': [
    { label: 'First name' },
    { label: 'Last name' },
  ],
}

/** The spoken names the prefix/suffix example values stand for (the glyphs stay visible). */
const PREFIX_LABELS: Record<string, string> = {
  '$': 'US dollars',
  '€': 'Euro',
}
const SUFFIX_LABELS: Record<string, string> = {
  'USD': 'US dollars',
  '@example.com': 'email domain',
}

export const playground = definePlayground(entry, {
  knobs: {
    component: choice(['text', 'secure', 'connected'], 'text'),
    variant: choice(['outlined', 'filled'], 'outlined'),
    appearance: choice(['expressive', 'baseline'], 'expressive'),
    label: text('Label'),
    value: text('', { remount: true }),
    placeholder: text(''),
    leadingIcon: choice(['none', 'search', 'mail'], 'none'),
    trailingIcon: choice(['none', 'check', 'close'], 'none'),
    prefix: text(''),
    prefixLabel: text(''),
    suffix: text(''),
    suffixLabel: text(''),
    maxChars: number(0, { min: 0, max: 40, step: 4 }),
    multiline: toggle(false),
    error: toggle(false),
    disabled: toggle(false),
    readOnly: toggle(false),
    density: choice(['default', 'dense'], 'default'),
    supportingText: text(''),
    fields: choice(['amount-currency', 'name'], 'amount-currency', { remount: true }),
    visible: optionalToggle(undefined, { remount: true }),
  },
  render: (props, ctx) => {
    const value = signal(props.value)
    const visible = signal(props.visible)
    const first = signal(props.value)
    const second = signal('')
    return (
      <View class="w-full flex-col">
        <If when={props.component === 'text'}>
          {() => (
            <TextField
              variant={props.variant}
              appearance={props.appearance}
              label={props.label === ''
                ? undefined
                : props.label}
              value={value()}
              placeholder={props.placeholder === ''
                ? undefined
                : props.placeholder}
              leadingIcon={props.leadingIcon === 'none'
                ? undefined
                : demoIcon(props.leadingIcon)}
              trailingIcon={props.trailingIcon === 'none'
                ? undefined
                : demoIcon(props.trailingIcon)}
              prefix={props.prefix === ''
                ? undefined
                : props.prefix}
              prefixLabel={props.prefixLabel === ''
                ? PREFIX_LABELS[props.prefix]
                : props.prefixLabel}
              suffix={props.suffix === ''
                ? undefined
                : props.suffix}
              suffixLabel={props.suffixLabel === ''
                ? SUFFIX_LABELS[props.suffix]
                : props.suffixLabel}
              maxChars={props.maxChars === 0
                ? undefined
                : props.maxChars}
              multiline={props.multiline}
              error={props.error}
              disabled={props.disabled}
              readOnly={props.readOnly}
              density={props.density}
              supportingText={props.supportingText === ''
                ? undefined
                : props.supportingText}
              onChange={(event) => {
                value.set(event.value)
                ctx.emit('onChange', event)
              }}
              testID={ctx.testID}
            />
          )}
        </If>
        <If when={props.component === 'secure'}>
          {() => (
            <SecureTextField
              variant={props.variant}
              appearance={props.appearance}
              label={props.label === ''
                ? undefined
                : props.label}
              value={value()}
              placeholder={props.placeholder === ''
                ? undefined
                : props.placeholder}
              visible={props.visible === undefined
                ? undefined
                : visible()}
              leadingIcon={props.leadingIcon === 'none'
                ? undefined
                : demoIcon(props.leadingIcon)}
              error={props.error}
              disabled={props.disabled}
              readOnly={props.readOnly}
              density={props.density}
              supportingText={props.supportingText === ''
                ? undefined
                : props.supportingText}
              onChange={(event) => {
                value.set(event.value)
                ctx.emit('onChange', event)
              }}
              onVisibleChange={(next) => {
                visible.set(next)
                ctx.emit('onVisibleChange', next)
              }}
              testID={ctx.testID}
            />
          )}
        </If>
        <If when={props.component === 'connected'}>
          {() => (
            <ConnectedTextFields
              fields={CONNECTED_FIELDS[props.fields].map((field, index) => ({
                ...field,
                appearance: props.appearance,
                accessibilityLabel: field.label,
                value: index === 0
                  ? first()
                  : second(),
                disabled: props.disabled,
                error: props.error,
                onChange: (event: { value: string }) => {
                  if (index === 0)
                    first.set(event.value)
                  else
                    second.set(event.value)
                  ctx.emit('onChange', event)
                },
                testID: index === 0
                  ? `${ctx.testID}-first`
                  : `${ctx.testID}-second`,
              }))}
              testID={ctx.testID}
            />
          )}
        </If>
      </View>
    )
  },
}, { fill: true, cell: 280 })
