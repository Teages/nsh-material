/**
 * The two "Not implemented" treatments (§4.3).
 *
 * - `PagePlaceholder` — the whole entry is missing: a
 *   surface-container-highest card with an icon, under the detail header.
 *   The example checklist still renders below it, one example-level
 *   placeholder each.
 * - `ExamplePlaceholder` — one example is missing: a dashed outline-variant
 *   panel with the same minimum height as a demo panel, so the page keeps
 *   its rhythm.
 *
 * Both carry the fixed test ids of B.6 (`not-implemented-page`,
 * `not-implemented-<entry>-<example>`, built by the detail page); the
 * wording is fixed too — this is the only place that spells "Not
 * implemented" for a placeholder.
 */

import { Icon, typeStyleFrom, useMaterialTheme } from '@teages/native-shell-material'

import { Text, View } from 'nsh'

export function PagePlaceholder() {
  const md = useMaterialTheme()
  return (
    <View
      class="w-full flex-col gap-2 p-4"
      style={{
        borderRadius: md.sys.shape.corner.medium(),
        backgroundColor: md.sys.color.surfaceContainerHighest(),
      }}
      testID="not-implemented-page"
    >
      <View class="flex-row items-center gap-2">
        <Icon name="info" size={20} color={md.sys.color.onSurfaceVariant()} />
        <Text style={{
          ...typeStyleFrom(md, 'titleMedium'),
          color: md.sys.color.onSurface(),
        }}
        >
          Not implemented
        </Text>
      </View>
      <Text style={{
        ...typeStyleFrom(md, 'bodySmall'),
        color: md.sys.color.onSurfaceVariant(),
      }}
      >
        This component is part of Material 3 but not yet in this library.
      </Text>
    </View>
  )
}

export function ExamplePlaceholder(props: { testID: string }) {
  const md = useMaterialTheme()
  return (
    <View
      class="w-full flex-col items-center justify-center border"
      style={{
        borderRadius: md.sys.shape.corner.medium(),
        borderColor: md.sys.color.outlineVariant(),
        borderStyle: 'dashed',
        minHeight: 160,
      }}
      testID={props.testID}
    >
      <Text style={{
        ...typeStyleFrom(md, 'bodyMedium'),
        color: md.sys.color.onSurfaceVariant(),
      }}
      >
        Not implemented
      </Text>
    </View>
  )
}
