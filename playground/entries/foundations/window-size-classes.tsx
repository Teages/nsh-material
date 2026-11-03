/**
 * Window size classes — catalog entry. The live readout reads nsh's reactive `windowSize()`
 * inside JSX, so resizing the window (or a test viewport) re-renders the
 * width and its class. The 600/840 breakpoints are the shell's own.
 */

import type { Entry } from '../../model'

import { Card, typeStyleFrom, useMaterialTheme } from '@teages/native-shell-material'
import { computed, Text, View, windowSize } from 'nsh'

type WindowClass = 'Compact' | 'Medium' | 'Expanded'

const BREAKPOINTS: { label: WindowClass, range: string }[] = [
  { label: 'Compact', range: 'under 600pt' },
  { label: 'Medium', range: '600–839pt' },
  { label: 'Expanded', range: '840pt and above' },
]

/** The M3 window size class of a width — the same cutoffs as the shell. */
function classOf(width: number): WindowClass {
  if (width < 600)
    return 'Compact'
  if (width < 840)
    return 'Medium'
  return 'Expanded'
}

function WindowSizeClassesDemo() {
  const md = useMaterialTheme()
  const width = computed(() => windowSize().width)

  return (
    <View class="w-full flex-col gap-3">
      <Card variant="filled" testID="demo-wsc-readout">
        <View class="flex-col gap-1">
          <Text style={{
            ...typeStyleFrom(md, 'bodySmall'),
            color: md.sys.color.onSurfaceVariant(),
          }}
          >
            Live window width
          </Text>
          <Text
            style={{
              ...typeStyleFrom(md, 'headlineLarge'),
              color: md.sys.color.onSurface(),
            }}
            testID="demo-wsc-width"
          >
            {`${width()}pt`}
          </Text>
          <Text
            style={{
              ...typeStyleFrom(md, 'titleMedium'),
              color: md.sys.color.primary(),
            }}
            testID="demo-wsc-class"
          >
            {`Class: ${classOf(width())}`}
          </Text>
        </View>
      </Card>
      <View class="flex-row flex-wrap gap-2">
        {BREAKPOINTS.map(breakpoint => (
          <View
            class="rounded-full px-3 py-1"
            style={{
              backgroundColor:
                classOf(width()) === breakpoint.label
                  ? md.sys.color.primaryContainer()
                  : md.sys.color.surfaceContainerHigh(),
            }}
            testID={`demo-wsc-class-${breakpoint.label.toLowerCase()}`}
          >
            <Text
              style={{
                ...typeStyleFrom(md, 'labelLarge'),
                color:
                  classOf(width()) === breakpoint.label
                    ? md.sys.color.onPrimaryContainer()
                    : md.sys.color.onSurfaceVariant(),
              }}
            >
              {`${breakpoint.label} (${breakpoint.range})`}
            </Text>
          </View>
        ))}
      </View>
      <Text style={{
        ...typeStyleFrom(md, 'bodySmall'),
        color: md.sys.color.onSurfaceVariant(),
      }}
      >
        Compact is under 600pt, medium is 600–839pt, expanded is 840pt and above.
      </Text>
    </View>
  )
}

export const entry: Entry = {
  id: 'window-size-classes',
  section: 'foundations',
  group: 'Layout',
  title: 'Window size classes',
  description:
    'Window size classes are breakpoints that describe how much room an app has: compact, medium, expanded, large and extra-large.',
  spec: 'foundations/layout/breakpoints',
  examples: [
    {
      id: 'live-readout',
      title: 'Live readout',
      description: 'The class of the current window width, updated as the window resizes.',
      source: 'spec',
      Demo: WindowSizeClassesDemo,
    },
  ],
}
