/**
 * Progress indicators — catalog entry.
 *
 * One demo per family (linear, linear wavy, circular, circular wavy), each
 * showing BOTH the determinate and indeterminate form the description names,
 * plus the embedded linear form (label-colored active indicator, no track).
 */

import type { Entry } from '../../model'

import {
  Button,
  CircularProgress,
  CircularWavyProgress,
  LinearProgress,
  typeStyleFrom,
  useMaterialTheme,
  WavyLinearProgress,
} from '@teages/native-shell-material'
import { signal, Text, View } from 'nsh'

function LinearDemo() {
  const md = useMaterialTheme()
  const value = signal(0.4)
  return (
    <View class="flex-col items-start gap-4">
      <View class="w-full flex-col gap-4">
        <View class="w-full flex-col gap-2">
          <Text style={{
            ...typeStyleFrom(md, 'labelMedium'),
            color: md.sys.color.onSurfaceVariant(),
          }}
          >
            {`Determinate · ${Math.round(value() * 100)}%`}
          </Text>
          <LinearProgress
            value={value()}
            accessibilityLabel="Loading news article"
            testID="demo-progress-linear-determinate"
          />
        </View>
        <View class="w-full flex-col gap-2">
          <Text style={{
            ...typeStyleFrom(md, 'labelMedium'),
            color: md.sys.color.onSurfaceVariant(),
          }}
          >Indeterminate
          </Text>
          <LinearProgress
            accessibilityLabel="Loading my episodes"
            testID="demo-progress-linear-indeterminate"
          />
        </View>
      </View>
      <Button
        variant="outlined"
        label="Advance"
        onPress={() => value.update(v => (v >= 0.95
          ? 0.1
          : Math.round((v + 0.2) * 100) / 100))}
        testID="demo-progress-advance"
      />
    </View>
  )
}

function EmbeddedDemo() {
  const md = useMaterialTheme()
  const host = {
    flexDirection: 'row' as const,
    alignItems: 'center' as const,
    columnGap: 12,
    paddingLeft: 16,
    paddingRight: 16,
    paddingTop: 8,
    paddingBottom: 8,
    borderRadius: 9999,
    backgroundColor: md.sys.color.primary(),
  }
  return (
    <View class="w-full flex-col gap-4">
      <View style={host}>
        <Text style={{
          ...typeStyleFrom(md, 'labelLarge'),
          color: md.sys.color.onPrimary(),
        }}
        >Saving
        </Text>
        <View style={{ flex: 1 }}>
          <LinearProgress
            value={0.4}
            color={md.sys.color.onPrimary()}
            trackColor={null}
            accessibilityLabel="Saving document"
            testID="demo-progress-embedded-determinate"
          />
        </View>
      </View>
      <View style={host}>
        <Text style={{
          ...typeStyleFrom(md, 'labelLarge'),
          color: md.sys.color.onPrimary(),
        }}
        >Loading
        </Text>
        <View style={{ flex: 1 }}>
          <LinearProgress
            color={md.sys.color.onPrimary()}
            trackColor={null}
            accessibilityLabel="Loading page"
            testID="demo-progress-embedded-indeterminate"
          />
        </View>
      </View>
    </View>
  )
}

function LinearWavyDemo() {
  const md = useMaterialTheme()
  return (
    <View class="w-full flex-col gap-4">
      <View class="w-full flex-col gap-2">
        <Text style={{
          ...typeStyleFrom(md, 'labelMedium'),
          color: md.sys.color.onSurfaceVariant(),
        }}
        >Determinate · 60%
        </Text>
        <WavyLinearProgress
          value={0.6}
          accessibilityLabel="Downloading album"
          testID="demo-wavy-linear-determinate"
        />
      </View>
      <View class="w-full flex-col gap-2">
        <Text style={{
          ...typeStyleFrom(md, 'labelMedium'),
          color: md.sys.color.onSurfaceVariant(),
        }}
        >Indeterminate
        </Text>
        <WavyLinearProgress
          accessibilityLabel="Refreshing page"
          testID="demo-wavy-linear-indeterminate"
        />
      </View>
    </View>
  )
}

function CircularDemo() {
  const md = useMaterialTheme()
  return (
    <View class="flex-row flex-wrap items-end gap-8">
      <View class="items-center gap-2">
        <CircularProgress
          value={0.7}
          size={48}
          accessibilityLabel="Downloading file"
          testID="demo-progress-circular-determinate"
        />
        <Text style={{
          ...typeStyleFrom(md, 'labelMedium'),
          color: md.sys.color.onSurfaceVariant(),
        }}
        >Determinate · 70%
        </Text>
      </View>
      <View class="items-center gap-2">
        <CircularProgress
          size={48}
          accessibilityLabel="Loading container"
          testID="demo-progress-circular-indeterminate"
        />
        <Text style={{
          ...typeStyleFrom(md, 'labelMedium'),
          color: md.sys.color.onSurfaceVariant(),
        }}
        >Indeterminate
        </Text>
      </View>
    </View>
  )
}

function CircularWavyDemo() {
  const md = useMaterialTheme()
  return (
    <View class="flex-row flex-wrap items-end gap-8">
      <View class="items-center gap-2">
        <CircularWavyProgress
          indeterminate={false}
          value={0.6}
          accessibilityLabel="Uploading photo"
          testID="demo-wavy-circular-determinate"
        />
        <Text style={{
          ...typeStyleFrom(md, 'labelMedium'),
          color: md.sys.color.onSurfaceVariant(),
        }}
        >Determinate · 60%
        </Text>
      </View>
      <View class="items-center gap-2">
        <CircularWavyProgress
          accessibilityLabel="Refreshing feed"
          testID="demo-wavy-circular-indeterminate"
        />
        <Text style={{
          ...typeStyleFrom(md, 'labelMedium'),
          color: md.sys.color.onSurfaceVariant(),
        }}
        >Indeterminate
        </Text>
      </View>
    </View>
  )
}

export const entry: Entry = {
  id: 'progress-indicators',
  section: 'components',
  group: 'Communication',
  title: 'Progress indicators',
  description: 'Progress indicators show the status of a process in real time.',
  spec: 'components/progress-indicators',
  examples: [
    {
      id: 'linear',
      title: 'Linear',
      description: 'Determinate and indeterminate.',
      source: 'catalog',
      Demo: LinearDemo,
    },
    {
      id: 'embedded',
      title: 'Embedded',
      description: 'Label-colored active indicator with the track removed.',
      source: 'catalog',
      Demo: EmbeddedDemo,
    },
    {
      id: 'linear-wavy',
      title: 'Linear wavy',
      description: 'Determinate and indeterminate.',
      source: 'catalog',
      Demo: LinearWavyDemo,
    },
    {
      id: 'circular',
      title: 'Circular',
      description: 'Determinate and indeterminate.',
      source: 'catalog',
      Demo: CircularDemo,
    },
    {
      id: 'circular-wavy',
      title: 'Circular wavy',
      description: 'Determinate and indeterminate.',
      source: 'catalog',
      Demo: CircularWavyDemo,
    },
  ],
}
