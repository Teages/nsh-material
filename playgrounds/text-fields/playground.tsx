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
import { entry } from './entry'

const CONNECTED_FIELDS: Record<string, readonly { label: string, prefix?: string, suffix?: string }[]> = {
  'amount-currency': [
    { label: 'Amount', prefix: '$' },
    { label: 'Currency', suffix: 'USD' },
  ],
  'name': [
    { label: 'First name' },
    { label: 'Last name' },
  ],
}

export const playground = definePlayground(entry, {
  knobs: {
    component: choice(['text', 'secure', 'connected'], 'text'),
    variant: choice(['outlined', 'filled'], 'outlined'),
    label: text('Label'),
    value: text('', { remount: true }),
    placeholder: text(''),
    leadingIcon: choice(['none', 'search', 'mail'], 'none'),
    trailingIcon: choice(['none', 'check', 'close'], 'none'),
    prefix: text(''),
    suffix: text(''),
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
              label={props.label === ''
                ? undefined
                : props.label}
              value={value()}
              placeholder={props.placeholder === ''
                ? undefined
                : props.placeholder}
              leadingIcon={props.leadingIcon === 'none'
                ? undefined
                : props.leadingIcon}
              trailingIcon={props.trailingIcon === 'none'
                ? undefined
                : props.trailingIcon}
              prefix={props.prefix === ''
                ? undefined
                : props.prefix}
              suffix={props.suffix === ''
                ? undefined
                : props.suffix}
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
                : props.leadingIcon}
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
