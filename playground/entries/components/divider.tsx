/**
 * Divider — catalog entry.
 * Full-width, the three
 * inset modes and the vertical orientation all have demos (vertical =
 * the library's `orientation="vertical"`: the same 1pt outline-variant
 * rule at a fixed width, stretching with the parent row — androidx
 * VerticalDivider).
 */

import type { Entry } from '../../model'

import { Divider, typeStyleFrom, useMaterialTheme } from '@teages/native-shell-material'
import { Text, View } from 'nsh'

function FullWidthDividerDemo() {
  const md = useMaterialTheme()
  return (
    <View class="w-full flex-col gap-3">
      <Text style={{
        ...typeStyleFrom(md, 'bodyMedium'),
        color: md.sys.color.onSurface(),
      }}
      >
        Content above a full-width divider.
      </Text>
      <Divider testID="demo-divider-full" />
      <Text style={{
        ...typeStyleFrom(md, 'bodyMedium'),
        color: md.sys.color.onSurface(),
      }}
      >
        Content below it — the rule spans the whole width.
      </Text>
    </View>
  )
}

function InsetDividerDemo() {
  const md = useMaterialTheme()
  return (
    <View class="w-full flex-col gap-3">
      <Text style={{
        ...typeStyleFrom(md, 'bodyMedium'),
        color: md.sys.color.onSurface(),
      }}
      >
        Content above a start-inset divider (16dp on the leading edge).
      </Text>
      <Divider inset="start" testID="demo-divider-inset-start" />
      <Text style={{
        ...typeStyleFrom(md, 'bodyMedium'),
        color: md.sys.color.onSurface(),
      }}
      >
        And a middle-inset rule, aligned on both sides.
      </Text>
      <Divider inset="both" testID="demo-divider-inset-both" />
      <Text style={{
        ...typeStyleFrom(md, 'bodyMedium'),
        color: md.sys.color.onSurface(),
      }}
      >
        The inset keeps the rule aligned with a list's leading content.
      </Text>
    </View>
  )
}

function VerticalDividerDemo() {
  const md = useMaterialTheme()
  return (
    <View class="w-full flex-col gap-3">
      <Text style={{
        ...typeStyleFrom(md, 'bodyMedium'),
        color: md.sys.color.onSurface(),
      }}
      >
        A vertical rule separates side-by-side content and stretches with the row.
      </Text>
      <View class="flex-row gap-4">
        <View class="flex-1 flex-col gap-2">
          <Text style={{
            ...typeStyleFrom(md, 'bodyMedium'),
            color: md.sys.color.onSurface(),
          }}
          >Paragraph
          </Text>
          <Text style={{
            ...typeStyleFrom(md, 'bodySmall'),
            color: md.sys.color.onSurfaceVariant(),
          }}
          >
            The leading column wraps running text.
          </Text>
        </View>
        <Divider orientation="vertical" testID="demo-divider-vertical" />
        <View class="flex-1 flex-col gap-2">
          <Text style={{
            ...typeStyleFrom(md, 'bodyMedium'),
            color: md.sys.color.onSurface(),
          }}
          >Media
          </Text>
          <Text style={{
            ...typeStyleFrom(md, 'bodySmall'),
            color: md.sys.color.onSurfaceVariant(),
          }}
          >
            The trailing column holds imagery or a player.
          </Text>
        </View>
      </View>
    </View>
  )
}

export const entry: Entry = {
  id: 'divider',
  section: 'components',
  group: 'Containment',
  title: 'Divider',
  description: 'Dividers are thin lines that group content in lists or other containers.',
  spec: 'components/divider',
  examples: [
    {
      id: 'horizontal-full-width',
      title: 'Horizontal full-width',
      source: 'catalog',
      Demo: FullWidthDividerDemo,
    },
    {
      id: 'inset',
      title: 'Inset',
      source: 'catalog',
      Demo: InsetDividerDemo,
    },
    {
      id: 'vertical',
      title: 'Vertical',
      source: 'catalog',
      Demo: VerticalDividerDemo,
    },
  ],
}
