/**
 * `DetailPage` — one entry's page (§4.2).
 *
 * Header: title, status chip, description, the entry's `note` when it has
 * one, the m3 mirror reference and the coverage line. When the whole entry
 * is missing, the page-level placeholder sits under the header; either way
 * the COMPLETE example checklist renders below it, one `DemoPanel` per
 * example — with the demo when the example has one, with the dashed
 * example-level placeholder when it does not.
 *
 * The page is a keyed mount (the shell rebuilds it per entry), so it reads
 * plain registry data; nothing here writes a status label or a count.
 */

import type { Entry } from '../model'

import { typeStyleFrom, useMaterialTheme } from '@teages/native-shell-material'
import { Scroll, Text, View } from 'nsh'
import { computeStatus, coverageLabel } from '../model'
import { DemoPanel } from './demo-panel'
import { PagePlaceholder } from './placeholder'
import { SpecRef } from './spec-ref'
import { StatusChip } from './status-chip'

export function DetailPage(props: { entry: Entry }) {
  const md = useMaterialTheme()
  return (
    <Scroll class="flex-1" contentClass="p-4 gap-6" testID="detail-page">
      <View class="flex-col gap-2">
        <View class="flex-row flex-wrap items-center gap-2">
          <Text style={{
            ...typeStyleFrom(md, 'headlineMedium'),
            color: md.sys.color.onSurface(),
          }}
          >
            {props.entry.title}
          </Text>
          <StatusChip status={computeStatus(props.entry)} catalogOnly={props.entry.catalogOnly} />
        </View>
        <Text style={{
          ...typeStyleFrom(md, 'bodyMedium'),
          color: md.sys.color.onSurfaceVariant(),
        }}
        >
          {props.entry.description}
        </Text>
        <If when={props.entry.note}>
          <View
            class="p-3"
            style={{
              borderRadius: md.sys.shape.corner.medium(),
              backgroundColor: md.sys.color.surfaceContainerHigh(),
            }}
          >
            <Text style={{
              ...typeStyleFrom(md, 'bodySmall'),
              color: md.sys.color.onSurface(),
            }}
            >
              {props.entry.note}
            </Text>
          </View>
        </If>
        <SpecRef spec={props.entry.spec} />
        <Text
          style={{
            ...typeStyleFrom(md, 'bodySmall'),
            color: md.sys.color.onSurfaceVariant(),
          }}
          testID="entry-coverage"
        >
          {coverageLabel(props.entry)}
        </Text>
      </View>
      <If when={computeStatus(props.entry) === 'missing'}>
        <PagePlaceholder />
      </If>
      <View class="flex-col gap-6">
        {props.entry.examples.map(example => (
          <DemoPanel
            title={example.title}
            description={example.description}
            demo={example.Demo}
            testID={`example-${props.entry.id}-${example.id}`}
            placeholderID={`not-implemented-${props.entry.id}-${example.id}`}
          />
        ))}
      </View>
    </Scroll>
  )
}
