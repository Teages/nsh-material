/**
 * Text fields — catalog entry.
 *
 * The two variants come first, then the feature checklist that §6 lists
 * once for both styles: each feature demo shows the filled and the
 * outlined form where it applies. Every checklist row renders: `password`
 * rides SecureTextField (the Input primitive's `masked` channel plus the
 * visibility toggle) and `connected-fields` rides the ConnectedTextFields
 * composition (one shared outline across the joined outlined fields).
 *
 */

import type { JSX } from 'nsh'
import type { Entry } from '../../model'

import { ConnectedTextFields, Icon, SecureTextField, TextField, typeStyleFrom, useMaterialTheme } from '@teages/native-shell-material'
import { signal, Text, View } from 'nsh'

function FieldColumn(props: { children?: JSX.Element }) {
  return <View class="w-full flex-col gap-4">{props.children}</View>
}

function FilledDemo() {
  const md = useMaterialTheme()
  const name = signal('')
  return (
    <FieldColumn>
      <TextField
        variant="filled"
        label="Name"
        accessibilityLabel="Name"
        value={name()}
        onChange={({ value }) => name.set(value)}
        supportingText="A filled field with a floating label"
        testID="demo-textfield-filled"
      />
      <Text style={{
        ...typeStyleFrom(md, 'bodySmall'),
        color: md.sys.color.onSurfaceVariant(),
      }}
      >
        {`Typed: ${name() || '—'}`}
      </Text>
    </FieldColumn>
  )
}

function OutlinedDemo() {
  const md = useMaterialTheme()
  const name = signal('')
  return (
    <FieldColumn>
      <TextField
        variant="outlined"
        label="Name"
        accessibilityLabel="Name"
        value={name()}
        onChange={({ value }) => name.set(value)}
        supportingText="An outlined field with a floating label"
        testID="demo-textfield-outlined"
      />
      <Text style={{
        ...typeStyleFrom(md, 'bodySmall'),
        color: md.sys.color.onSurfaceVariant(),
      }}
      >
        {`Typed: ${name() || '—'}`}
      </Text>
    </FieldColumn>
  )
}

function IconsDemo() {
  const md = useMaterialTheme()
  const email = signal('')
  const ready = () => email().includes('@')
  return (
    <FieldColumn>
      <TextField
        variant="outlined"
        label="Email"
        accessibilityLabel="Email"
        value={email()}
        onChange={({ value }) => email.set(value)}
        leadingIcon={<Icon name="mail" size={24} color={md.sys.color.onSurfaceVariant()} />}
        trailingIcon={(
          <Icon
            name={ready()
              ? 'check-circle'
              : 'mail'}
            size={24}
            color={ready()
              ? md.sys.color.primary()
              : md.sys.color.onSurfaceVariant()}
          />
        )}
        supportingText={ready()
          ? 'Looks like a valid address'
          : 'Include an @ sign'}
        testID="demo-textfield-icons-outlined"
      />
      <TextField
        variant="filled"
        label="Search"
        accessibilityLabel="Search"
        value=""
        leadingIcon={<Icon name="search" size={24} color={md.sys.color.onSurfaceVariant()} />}
        supportingText="Leading and trailing icon slots"
        testID="demo-textfield-icons-filled"
      />
    </FieldColumn>
  )
}

function PlaceholderDemo() {
  return (
    <FieldColumn>
      <TextField
        variant="outlined"
        label="Email"
        accessibilityLabel="Email"
        value=""
        placeholder="name@example.com"
        testID="demo-textfield-placeholder-outlined"
      />
      <TextField
        variant="filled"
        label="Phone"
        accessibilityLabel="Phone"
        value=""
        placeholder="+1 555 0100"
        testID="demo-textfield-placeholder-filled"
      />
    </FieldColumn>
  )
}

function PrefixAndSuffixDemo() {
  const rent = signal('')
  const domain = signal('')
  return (
    <FieldColumn>
      <TextField
        variant="outlined"
        label="Rent"
        accessibilityLabel="Rent"
        value={rent()}
        onChange={({ value }) => rent.set(value)}
        prefix="$"
        suffix=" USD"
        supportingText="Prefix and suffix ride the input-text color rows"
        testID="demo-textfield-prefix"
      />
      <TextField
        variant="filled"
        label="Username"
        accessibilityLabel="Username"
        value={domain()}
        onChange={({ value }) => domain.set(value)}
        suffix="@example.com"
        supportingText="A static suffix"
        testID="demo-textfield-suffix"
      />
    </FieldColumn>
  )
}

function SupportingTextDemo() {
  return (
    <FieldColumn>
      <TextField
        variant="outlined"
        label="Full name"
        accessibilityLabel="Full name"
        value=""
        supportingText="As it appears on your ID"
        testID="demo-textfield-supporting-outlined"
      />
      <TextField
        variant="filled"
        label="Full name"
        accessibilityLabel="Full name"
        value=""
        supportingText="As it appears on your ID"
        testID="demo-textfield-supporting-filled"
      />
    </FieldColumn>
  )
}

function ErrorDemo() {
  const md = useMaterialTheme()
  const email = signal('')
  const invalid = () => email().length > 0 && !email().includes('@')
  return (
    <FieldColumn>
      <TextField
        variant="outlined"
        label="Email"
        accessibilityLabel="Email"
        value={email()}
        onChange={({ value }) => email.set(value)}
        error={invalid()}
        supportingText={invalid()
          ? 'Enter a valid email address'
          : 'We only use this for receipts'}
        testID="demo-textfield-error-outlined"
      />
      <TextField
        variant="filled"
        label="Email"
        accessibilityLabel="Email"
        value={email()}
        onChange={({ value }) => email.set(value)}
        error={invalid()}
        supportingText={invalid()
          ? 'Enter a valid email address'
          : 'We only use this for receipts'}
        testID="demo-textfield-error-filled"
      />
      <Text
        style={{
          ...typeStyleFrom(md, 'bodySmall'),
          color: md.sys.color.onSurfaceVariant(),
        }}
        testID="demo-textfield-error-caption"
      >
        {invalid()
          ? 'Error state active'
          : 'No error'}
      </Text>
    </FieldColumn>
  )
}

function PasswordDemo() {
  const md = useMaterialTheme()
  const password = signal('')
  const revealed = signal(false)
  return (
    <FieldColumn>
      <SecureTextField
        variant="outlined"
        label="Password"
        accessibilityLabel="Password"
        value={password()}
        onChange={({ value }) => password.set(value)}
        visible={revealed()}
        onVisibleChange={next => revealed.set(next)}
        supportingText="The entry stays masked until the toggle reveals it"
        testID="demo-textfield-password"
      />
      <Text
        style={{
          ...typeStyleFrom(md, 'bodySmall'),
          color: md.sys.color.onSurfaceVariant(),
        }}
        testID="demo-textfield-password-caption"
      >
        {revealed()
          ? 'Visible'
          : 'Masked'} · {password().length} characters
      </Text>
    </FieldColumn>
  )
}

function MultiLineDemo() {
  const note = signal('')
  return (
    <FieldColumn>
      <TextField
        variant="outlined"
        label="Note"
        accessibilityLabel="Note"
        value={note()}
        onChange={({ value }) => note.set(value)}
        multiline
        supportingText="The container grows past its 56dp minimum"
        testID="demo-textfield-multiline-outlined"
      />
      <TextField
        variant="filled"
        label="Note"
        accessibilityLabel="Note"
        value={note()}
        onChange={({ value }) => note.set(value)}
        multiline
        supportingText="A filled multi-line field"
        testID="demo-textfield-multiline-filled"
      />
    </FieldColumn>
  )
}

function CharacterCounterDemo() {
  const caption = signal('')
  return (
    <FieldColumn>
      <TextField
        variant="outlined"
        label="Caption"
        accessibilityLabel="Caption"
        value={caption()}
        onChange={({ value }) => caption.set(value)}
        maxChars={40}
        supportingText="A character counter sits after the supporting text"
        testID="demo-textfield-counter-outlined"
      />
      <TextField
        variant="filled"
        label="Caption"
        accessibilityLabel="Caption"
        value={caption()}
        onChange={({ value }) => caption.set(value)}
        maxChars={40}
        testID="demo-textfield-counter-filled"
      />
    </FieldColumn>
  )
}

function ConnectedFieldsDemo() {
  const md = useMaterialTheme()
  const amount = signal('')
  const code = signal('')
  return (
    <FieldColumn>
      <ConnectedTextFields
        testID="demo-textfield-connected"
        fields={[
          {
            label: 'Amount',
            accessibilityLabel: 'Amount',
            value: amount(),
            onChange: ({ value }) => amount.set(value),
            prefix: '$',
            testID: 'demo-textfield-connected-amount',
          },
          {
            label: 'Currency',
            accessibilityLabel: 'Currency',
            value: code(),
            onChange: ({ value }) => code.set(value),
            suffix: ' USD',
            testID: 'demo-textfield-connected-currency',
          },
        ]}
      />
      <Text
        style={{
          ...typeStyleFrom(md, 'bodySmall'),
          color: md.sys.color.onSurfaceVariant(),
        }}
        testID="demo-textfield-connected-caption"
      >
        {`One outline · ${amount() || '0'} ${code() || 'USD'}`}
      </Text>
    </FieldColumn>
  )
}

export const entry: Entry = {
  id: 'text-fields',
  section: 'components',
  group: 'Text inputs',
  title: 'Text fields',
  description: 'Text fields let people enter text into a UI.',
  spec: 'components/text-fields',
  examples: [
    {
      id: 'filled',
      title: 'Filled',
      source: 'catalog',
      Demo: FilledDemo,
    },
    {
      id: 'outlined',
      title: 'Outlined',
      source: 'catalog',
      Demo: OutlinedDemo,
    },
    {
      id: 'icons',
      title: 'Icons',
      source: 'catalog',
      Demo: IconsDemo,
    },
    {
      id: 'placeholder',
      title: 'Placeholder',
      source: 'catalog',
      Demo: PlaceholderDemo,
    },
    {
      id: 'prefix-and-suffix',
      title: 'Prefix and suffix',
      source: 'catalog',
      Demo: PrefixAndSuffixDemo,
    },
    {
      id: 'supporting-text',
      title: 'Supporting text',
      source: 'catalog',
      Demo: SupportingTextDemo,
    },
    {
      id: 'error',
      title: 'Error',
      source: 'catalog',
      Demo: ErrorDemo,
    },
    {
      id: 'password',
      title: 'Password',
      source: 'catalog',
      Demo: PasswordDemo,
    },
    {
      id: 'multi-line',
      title: 'Multi-line (text area)',
      source: 'catalog',
      Demo: MultiLineDemo,
    },
    {
      id: 'character-counter',
      title: 'Character counter',
      source: 'catalog',
      Demo: CharacterCounterDemo,
    },
    {
      id: 'connected-fields',
      title: 'Connected fields',
      source: 'spec',
      Demo: ConnectedFieldsDemo,
    },
  ],
}
