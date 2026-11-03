/**
 * Scrollbar — catalog entry. m3.material.io has no page for this topic. The demo
 * mounts the real library `ScrollArea`: a real `<Scroll>` tracks the
 * ScrollEvent content/viewport/offset and overlays the androidx
 * non-interactive scrollbar (4dp outline thumb at 0.7 alpha, visible only
 * while content overflows, fading 400ms after the last scroll). The
 * caption echoes the measured values so the behavior is inspectable.
 */

import type { Entry } from '../../model'

import { ScrollArea, typeStyleFrom, useMaterialTheme } from '@teages/native-shell-material'
import { signal, Text, View } from 'nsh'

function Caption(props: { testID?: string, children?: unknown }) {
  const md = useMaterialTheme()
  return (
    <View testID={props.testID}>
      <Text style={{
        ...typeStyleFrom(md, 'bodySmall'),
        color: md.sys.color.onSurfaceVariant(),
      }}
      >{props.children as never}
      </Text>
    </View>
  )
}

function VerticalDemo() {
  const md = useMaterialTheme()
  const offset = signal(0)
  const content = signal(0)
  const viewport = signal(0)
  const visible = signal(false)
  return (
    <View
      style={{
        borderRadius: md.sys.shape.corner.medium(),
        borderColor: md.sys.color.outlineVariant(),
      }}
      testID="demo-scrollbar"
      class="flex-col items-stretch gap-3 self-stretch border p-4"
    >
      <View style={{
        height: 240,
        borderRadius: 12,
        borderWidth: 1,
        borderColor: md.sys.color.outlineVariant(),
        overflow: 'hidden',
      }}
      >
        <ScrollArea
          testID="demo-scrollbar-area"
          scrollbarTestID="demo-scrollbar-bar"
          onScroll={(e) => {
            offset.set(e.offset.y)
            content.set(e.contentSize.height)
            viewport.set(e.size.height)
          }}
          onScrollbarVisibilityChange={next => visible.set(next)}
        >
          <View class="flex-col gap-2 p-3">
            {Array.from({ length: 30 }, (_, i) => (
              <View
                style={{
                  borderRadius: md.sys.shape.corner.small(),
                  borderColor: md.sys.color.outlineVariant(),
                }}
                class="border p-2"
              >
                <Text>{`Scrollable row ${i + 1}`}</Text>
              </View>
            ))}
          </View>
        </ScrollArea>
      </View>
      <Caption testID="demo-scrollbar offset">
        offset {Math.round(offset())} / content {Math.round(content())} / viewport {Math.round(viewport())} ·
        scrollbar {visible()
          ? 'shown'
          : 'hidden'}
      </Caption>
    </View>
  )
}

export const entry: Entry = {
  id: 'scrollbar',
  section: 'components',
  group: 'Containment',
  title: 'Scrollbar',
  description: 'Scrollbars indicate the position and amount of content in a scrollable area.',
  spec: '',
  catalogOnly: true,
  examples: [
    {
      id: 'vertical',
      title: 'Vertical',
      source: 'catalog',
      Demo: VerticalDemo,
    },
  ],
}
