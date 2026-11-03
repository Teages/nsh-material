/**
 * `StatusChip` — the trailing status pill of an index row (§4.1).
 *
 * Text-only, and its labels come from `statusLabel` / the `catalogOnly`
 * flag: nothing here writes a status word itself. A ready entry shows no
 * chip at all, so the whole row stays one trailing column.
 */

import type { Status } from '../model'

import { typeStyleFrom, useMaterialTheme } from '@teages/native-shell-material'
import { Text, View } from 'nsh'
import { statusLabel } from '../model'

function Pill(props: { label: string }) {
  const md = useMaterialTheme()
  return (
    <View
      class="rounded-full border px-2 py-1"
      style={{
        borderColor: md.sys.color.outlineVariant(),
      }}
    >
      <Text style={{
        ...typeStyleFrom(md, 'labelSmall'),
        color: md.sys.color.onSurfaceVariant(),
      }}
      >
        {props.label}
      </Text>
    </View>
  )
}

export function StatusChip(props: { status: Status, catalogOnly?: boolean }) {
  return (
    <If when={props.status !== 'ready' || props.catalogOnly === true}>
      <View class="flex-row items-center gap-1">
        <If when={props.status !== 'ready'}>
          <Pill label={statusLabel(props.status)} />
        </If>
        <If when={props.catalogOnly === true}>
          <Pill label="Catalog only" />
        </If>
      </View>
    </If>
  )
}
