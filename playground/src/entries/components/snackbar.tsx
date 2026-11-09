/**
 * Snackbar — catalog entry.
 *
 * Each demo mounts its own trigger and its own snackbar host inside a
 * relative, clipped stage (the pill positions itself absolutely against
 * the stage).
 * The "Custom" example fills the library's `children` slot — caller
 * content inside the spec surface (androidx SnackbarHost's snackbar
 * slot) — styled with the inverse family and owning its own affordances.
 * It opens on mount (indefinite) so the slot is visible without a press.
 */

import type { SnackbarTokenContract } from '@teages/native-shell-material'
import type { JSX } from 'nsh'

import type { Entry } from '../../model'
import {
  Button,
  Icon,
  Snackbar,
  SNACKBAR_TOKENS,
  snackbarColors,

  typeStyleFrom,
  useCompTokens,
  useMaterialTheme,
} from '@teages/native-shell-material'
import { signal, Text, View } from 'nsh'

function Stage(props: { children?: JSX.Element }) {
  const md = useMaterialTheme()
  return (
    <View
      style={{
        borderRadius: md.sys.shape.corner.medium(),
        borderColor: md.sys.color.outlineVariant(),
      }}
      class="relative h-64 w-full overflow-hidden border"
    >
      <View class="flex-1 flex-col items-center justify-center gap-3 px-4">{props.children}</View>
    </View>
  )
}

function SimpleDemo() {
  const md = useMaterialTheme()
  const open = signal(false)
  return (
    <Stage>
      <Text style={{
        ...typeStyleFrom(md, 'bodyMedium'),
        color: md.sys.color.onSurfaceVariant(),
      }}
      >A brief confirmation
      </Text>
      <Button
        variant="tonal"
        label="Show snackbar"
        onPress={() => open.set(true)}
        testID="demo-snackbar-simple-open"
      />
      <Snackbar
        open={open()}
        message="Draft saved"
        duration={4000}
        onDismiss={() => open.set(false)}
        testID="demo-snackbar-simple"
      />
    </Stage>
  )
}

function WithActionDemo() {
  const md = useMaterialTheme()
  const open = signal(false)
  const undos = signal(0)
  return (
    <Stage>
      <Text style={{
        ...typeStyleFrom(md, 'bodyMedium'),
        color: md.sys.color.onSurfaceVariant(),
      }}
      >{`Undone ${undos()} times`}
      </Text>
      <Button
        variant="tonal"
        label="Show snackbar"
        onPress={() => open.set(true)}
        testID="demo-snackbar-action-open"
      />
      <Snackbar
        open={open()}
        message="Photo archived"
        actionLabel="Undo"
        duration={4000}
        onAction={() => {
          undos.update(n => n + 1)
          open.set(false)
        }}
        onDismiss={() => open.set(false)}
        testID="demo-snackbar-action"
      />
    </Stage>
  )
}

function IndefiniteDemo() {
  const md = useMaterialTheme()
  const open = signal(false)
  return (
    <Stage>
      <Text style={{
        ...typeStyleFrom(md, 'bodyMedium'),
        color: md.sys.color.onSurfaceVariant(),
      }}
      >
        Stays until it is dismissed — no timer runs
      </Text>
      <View class="flex-row flex-wrap items-center justify-center gap-3">
        <Button
          variant="tonal"
          label="Show snackbar"
          onPress={() => open.set(true)}
          testID="demo-snackbar-indefinite-open"
        />
        <Button
          variant="outlined"
          label="Dismiss"
          onPress={() => open.set(false)}
          testID="demo-snackbar-indefinite-close"
        />
      </View>
      <Snackbar
        open={open()}
        message="Uploading…"
        duration="indefinite"
        onDismiss={() => open.set(false)}
        testID="demo-snackbar-indefinite"
      />
    </Stage>
  )
}

function MultiLineDemo() {
  const md = useMaterialTheme()
  const open = signal(false)
  return (
    <Stage>
      <Text style={{
        ...typeStyleFrom(md, 'bodyMedium'),
        color: md.sys.color.onSurfaceVariant(),
      }}
      >A message that wraps
      </Text>
      <Button
        variant="tonal"
        label="Show snackbar"
        onPress={() => open.set(true)}
        testID="demo-snackbar-multiline-open"
      />
      <Snackbar
        open={open()}
        message="Five files were moved to the archive. You can restore them from the archive for thirty days."
        duration={6000}
        onDismiss={() => open.set(false)}
        testID="demo-snackbar-multiline"
      />
    </Stage>
  )
}

function WithDismissActionDemo() {
  const md = useMaterialTheme()
  const open = signal(false)
  return (
    <Stage>
      <Text style={{
        ...typeStyleFrom(md, 'bodyMedium'),
        color: md.sys.color.onSurfaceVariant(),
      }}
      >A trailing close affordance
      </Text>
      <Button
        variant="tonal"
        label="Show snackbar"
        onPress={() => open.set(true)}
        testID="demo-snackbar-dismiss-open"
      />
      <Snackbar
        open={open()}
        message="Message archived"
        duration="indefinite"
        withDismissAction
        onDismiss={() => open.set(false)}
        testID="demo-snackbar-dismiss"
      />
    </Stage>
  )
}

function LongActionDemo() {
  const md = useMaterialTheme()
  const open = signal(false)
  const actions = signal(0)
  return (
    <Stage>
      <Text style={{
        ...typeStyleFrom(md, 'bodyMedium'),
        color: md.sys.color.onSurfaceVariant(),
      }}
      >{`Long action pressed ${actions()} times`}
      </Text>
      <Button
        variant="tonal"
        label="Show snackbar"
        onPress={() => open.set(true)}
        testID="demo-snackbar-long-action-open"
      />
      <Snackbar
        open={open()}
        message="Nine photos were moved to the archive"
        actionLabel="Restore all archived photos"
        actionOnNewLine
        withDismissAction
        duration="indefinite"
        onAction={() => actions.update(n => n + 1)}
        onDismiss={() => open.set(false)}
        testID="demo-snackbar-long-action"
      />
    </Stage>
  )
}

function CustomDemo() {
  const md = useMaterialTheme()
  const open = signal(true)
  // The demo reads the pill's icon row through the component's own token
  // tree (snackbarColors takes the tree the resolver reads).
  const snackbarTokens = useCompTokens<SnackbarTokenContract>('snackbar', SNACKBAR_TOKENS)
  return (
    <Stage>
      <Text style={{
        ...typeStyleFrom(md, 'bodyMedium'),
        color: md.sys.color.onSurfaceVariant(),
      }}
      >
        Caller content inside the spec surface
      </Text>
      <Button
        variant="tonal"
        label="Show snackbar"
        onPress={() => open.set(true)}
        testID="demo-snackbar-custom-open"
      />
      <Snackbar
        open={open()}
        duration="indefinite"
        onDismiss={() => open.set(false)}
        testID="demo-snackbar-custom"
      >
        <View class="flex-row items-center gap-3">
          <Icon name="check-circle" size={20} color={snackbarColors(snackbarTokens).icon} />
          <Text
            style={{
              ...typeStyleFrom(md, 'bodyMedium'),
              color: md.sys.color.inverseOnSurface(),
            }}
            class="flex-1"
          >Upload complete
          </Text>
          <View
            style={{
              borderRadius: md.sys.shape.corner.medium(),
            }}
            role="button"
            class="px-2 py-1"
            onPress={() => open.set(false)}
            testID="demo-snackbar-custom-undo"
          >
            <Text style={{
              ...typeStyleFrom(md, 'bodyMedium'),
              color: md.sys.color.inversePrimary(),
            }}
            >Undo
            </Text>
          </View>
        </View>
      </Snackbar>
    </Stage>
  )
}

export const entry: Entry = {
  id: 'snackbar',
  section: 'components',
  group: 'Communication',
  title: 'Snackbar',
  description: 'Snackbars show short updates about app processes at the bottom of the screen.',
  spec: 'components/snackbar',
  examples: [
    {
      id: 'simple',
      title: 'Simple',
      source: 'catalog',
      Demo: SimpleDemo,
    },
    {
      id: 'with-action',
      title: 'With action',
      source: 'catalog',
      Demo: WithActionDemo,
    },
    {
      id: 'indefinite',
      title: 'Indefinite',
      source: 'catalog',
      Demo: IndefiniteDemo,
    },
    {
      id: 'multi-line',
      title: 'Multi-line',
      source: 'catalog',
      Demo: MultiLineDemo,
    },
    {
      id: 'with-dismiss-action',
      title: 'With dismiss action',
      source: 'catalog',
      Demo: WithDismissActionDemo,
    },
    {
      id: 'long-action',
      title: 'Long action',
      description: 'The action moves to its own third line.',
      source: 'catalog',
      Demo: LongActionDemo,
    },
    {
      id: 'custom',
      title: 'Custom',
      source: 'catalog',
      Demo: CustomDemo,
    },
  ],
}
