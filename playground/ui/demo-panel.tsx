/**
 * `DemoPanel` — one example section of a detail page (§4.2), the successor
 * of the old DemoSection.
 *
 * The frame is the example's title (and optional description); the body is
 * either the demo on `surface-container-low` (so demos that paint their own
 * surface tokens still read against the page) or the example-level dashed
 * placeholder. The section itself owns the example's test id
 * (`example-<entry>-<example>`).
 */

import type { Component, JSX } from 'nsh'
import { typeStyleFrom, useMaterialTheme } from '@teages/native-shell-material'

import { Text, View } from 'nsh'
import { ExamplePlaceholder } from './placeholder'

/**
 * Calls the example's demo. A component is a plain function, so one demo
 * type covers every example and each mounts (and disposes) with its panel.
 */
function DemoSurface(props: { demo: Component }) {
  const md = useMaterialTheme()
  return (
    <View
      class="w-full flex-col gap-4 p-4"
      style={{
        borderRadius: md.sys.shape.corner.medium(),
        backgroundColor: md.sys.color.surfaceContainerLow(),
      }}
    >
      {props.demo({})}
    </View>
  )
}

export function DemoPanel(props: {
  title: string
  description?: string
  /** The example's test id (`example-<entry>-<example>`). */
  testID: string
  /** The demo; without it the panel is the example-level placeholder. */
  demo?: Component
  /** The placeholder's test id (`not-implemented-<entry>-<example>`). */
  placeholderID?: string
  children?: JSX.Element
}) {
  const md = useMaterialTheme()
  return (
    <View class="flex-col gap-3" testID={props.testID}>
      <Text style={{
        ...typeStyleFrom(md, 'titleMedium'),
        color: md.sys.color.onSurface(),
      }}
      >
        {props.title}
      </Text>
      <If when={props.description}>
        <Text style={{
          ...typeStyleFrom(md, 'bodySmall'),
          color: md.sys.color.onSurfaceVariant(),
        }}
        >
          {props.description}
        </Text>
      </If>
      <If when={props.demo} else={<ExamplePlaceholder testID={props.placeholderID ?? ''} />}>
        {demo => <DemoSurface demo={demo()} />}
      </If>
    </View>
  )
}
