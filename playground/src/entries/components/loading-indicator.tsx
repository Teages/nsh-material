/**
 * Loading indicator — catalog entry. All four examples are live: the indeterminate
 * Expressive shape-morph (plain + contained, the hub's TWO configurations)
 * and the determinate overload (plain + contained) — androidx's
 * determinate overloads rendered as the optional `progress` prop: the
 * morph freezes AT the value (static Circle → SoftBurst geometry,
 * −progress·180° counterclockwise rotation, no looping) and the value is
 * announced through the progressbar semantics. The hub variant table
 * itself stays indeterminate-only; the determinate rows are the androidx
 * evidence applied per the token data (tokens
 * loading-indicator.json `determinate`; guidelines: 'Don't transition a
 * loading indicator into a progress indicator' — recorded as the usage
 * rule it is).
 *
 * The determinate Advance pattern mirrors the
 * progress-indicators entry.
 */

import type { Entry } from '../../model'

import {
  Button,
  ContainedLoadingIndicator,
  LoadingIndicator,
  typeStyleFrom,
  useMaterialTheme,
} from '@teages/native-shell-material'
import { signal, Text, View } from 'nsh'

/**
 * The shared determinate step: +0.2 per press, wrapping 1.0 → 0.1 (the
 * progress-indicators entry's Advance logic — the 0.95 threshold keeps
 * the round() arithmetic inside 0..1).
 */
function advance(value: { update: (fn: (v: number) => number) => void }) {
  value.update(v => (v >= 0.95
    ? 0.1
    : Math.round((v + 0.2) * 100) / 100))
}

/**
 * Guidelines: don't transition a loading indicator into a progress
 * indicator. The determinate rows freeze a known value; they are not
 * that transition.
 */
const DETERMINATE_USAGE = 'Known progress freezes the shape. Material 3 does not recommend transitioning a loading indicator into a progress indicator.'

function Caption(props: { text: string }) {
  const md = useMaterialTheme()
  return (
    <Text style={{
      ...typeStyleFrom(md, 'bodyMedium'),
      color: md.sys.color.onSurfaceVariant(),
    }}
    >
      {props.text}
    </Text>
  )
}

function IndeterminateDemo() {
  const shown = signal(true)
  return (
    <View class="flex-col items-start gap-3">
      <View class="h-20 w-full flex-row items-center justify-center gap-4">
        <If when={shown()}>
          <View class="flex-row items-center gap-4">
            <LoadingIndicator
              accessibilityLabel="Loading the indeterminate example"
              testID="demo-loading-plain"
            />
            <LoadingIndicator
              size={32}
              accessibilityLabel="Loading the small indeterminate example"
              testID="demo-loading-plain-small"
            />
          </View>
        </If>
        <If when={!shown()}>
          <Caption text="Indicator hidden" />
        </If>
      </View>
      <Button
        variant="outlined"
        label={shown()
          ? 'Hide indicator'
          : 'Show indicator'}
        onPress={() => shown.update(v => !v)}
        testID="demo-loading-toggle"
      />
    </View>
  )
}

function ContainedDemo() {
  const shown = signal(true)
  return (
    <View class="flex-col items-start gap-3">
      <View class="h-20 w-full flex-row items-center justify-center gap-4">
        <If when={shown()}>
          <View class="flex-row items-center gap-4">
            <ContainedLoadingIndicator
              accessibilityLabel="Loading the contained example"
              testID="demo-loading-contained"
            />
            <ContainedLoadingIndicator
              size={32}
              accessibilityLabel="Loading the small contained example"
              testID="demo-loading-contained-small"
            />
          </View>
        </If>
        <If when={!shown()}>
          <Caption text="Indicator hidden" />
        </If>
      </View>
      <Button
        variant="outlined"
        label={shown()
          ? 'Hide indicator'
          : 'Show indicator'}
        onPress={() => shown.update(v => !v)}
        testID="demo-loading-contained-toggle"
      />
    </View>
  )
}

function DeterminateDemo() {
  const value = signal(0.4)
  return (
    <View class="flex-col items-start gap-3">
      <View class="h-20 w-full flex-row items-center justify-center gap-4">
        <LoadingIndicator
          progress={value()}
          accessibilityLabel="Loading the determinate example"
          testID="demo-loading-determinate"
        />
        <LoadingIndicator
          size={32}
          progress={value()}
          accessibilityLabel="Loading the small determinate example"
          testID="demo-loading-determinate-small"
        />
      </View>
      <Caption text={`Determinate · ${Math.round(value() * 100)}%`} />
      <Caption text={DETERMINATE_USAGE} />
      <Button
        variant="outlined"
        label="Advance"
        onPress={() => advance(value)}
        testID="demo-loading-determinate-advance"
      />
    </View>
  )
}

function DeterminateContainedDemo() {
  const value = signal(0.4)
  return (
    <View class="flex-col items-start gap-3">
      <View class="h-20 w-full flex-row items-center justify-center gap-4">
        <ContainedLoadingIndicator
          progress={value()}
          accessibilityLabel="Loading the contained determinate example"
          testID="demo-loading-determinate-contained"
        />
        <ContainedLoadingIndicator
          size={32}
          progress={value()}
          accessibilityLabel="Loading the small contained determinate example"
          testID="demo-loading-determinate-contained-small"
        />
      </View>
      <Caption text={`Determinate · ${Math.round(value() * 100)}%`} />
      <Caption text={DETERMINATE_USAGE} />
      <Button
        variant="outlined"
        label="Advance"
        onPress={() => advance(value)}
        testID="demo-loading-determinate-contained-advance"
      />
    </View>
  )
}

export const entry: Entry = {
  id: 'loading-indicator',
  section: 'components',
  group: 'Communication',
  title: 'Loading indicator',
  description: 'Loading indicators show the progress of a short wait.',
  spec: 'components/loading-indicator',
  examples: [
    {
      id: 'indeterminate',
      title: 'Indeterminate',
      source: 'catalog',
      Demo: IndeterminateDemo,
    },
    {
      id: 'contained',
      title: 'Contained',
      source: 'catalog',
      Demo: ContainedDemo,
    },
    {
      id: 'determinate',
      title: 'Determinate',
      source: 'catalog',
      Demo: DeterminateDemo,
    },
    {
      id: 'determinate-contained',
      title: 'Determinate contained',
      source: 'catalog',
      Demo: DeterminateContainedDemo,
    },
  ],
}
