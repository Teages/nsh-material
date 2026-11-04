/**
 * `IndexPage` — a section's index (§4.1): one `List` per group, headed by the
 * group title, each row a `ListItem` whose headline is the entry title and
 * whose supporting line is the one-line description. The trailing slot is a
 * right-aligned meta stack: derived coverage above the status chip. Coverage
 * lives here, not in the supporting line, because ListItem's supporting line
 * is spec-one-line and ellipsizes it away at 360pt.
 *
 * `SectionOverview` is the expanded layout's empty detail column (§5):
 * the section's coverage and its incomplete entries (partial or missing).
 *
 * Every number and status word comes from `model.ts`; the pages never spell
 * one out. Rows are plain registry data, so they are built once per page
 * mount. Rows carry `entry-<id>` on the index and `overview-entry-<id>` on
 * the overview, so one entry never answers to two test ids at once (the
 * expanded layout shows both columns).
 */

import type { CatalogGroup, Entry, SectionId } from '../model'

import { List, ListItem, typeStyleFrom, useMaterialTheme } from '@teages/native-shell-material'
import { Scroll, Text, View } from 'nsh'
import {

  computeStatus,
  coverageLabel,

  incompleteEntries,
  sectionCoverageLabel,

} from '../model'
import { entriesOf, groupsOf, sectionById } from '../registry'
import { StatusChip } from './status-chip'

/** The groups of a section that hold entries (P1: only Actions does). */
function filledGroups(section: SectionId): CatalogGroup[] {
  return groupsOf(section).filter(group => group.entries.length > 0)
}

function EntryRow(props: {
  entry: Entry
  testID: string
  selected?: () => string | null
  onSelect: (id: string) => void
}) {
  const md = useMaterialTheme()
  return (
    <ListItem
      headline={props.entry.title}
      supporting={props.entry.description}
      trailing={(
        <View class="items-end gap-0.5">
          <Text
            style={{
              ...typeStyleFrom(md, 'labelSmall'),
              color: md.sys.color.onSurfaceVariant(),
              numberOfLines: 1,
            }}
          >
            {coverageLabel(props.entry)}
          </Text>
          <StatusChip status={computeStatus(props.entry)} catalogOnly={props.entry.catalogOnly} />
        </View>
      )}
      selected={props.selected
        ? props.selected() === props.entry.id
        : false}
      onPress={() => props.onSelect(props.entry.id)}
      testID={props.testID}
    />
  )
}

export function IndexPage(props: {
  section: SectionId
  /** The entry the shell has open (expanded: the highlighted row). */
  selected?: () => string | null
  onSelect: (id: string) => void
}) {
  const md = useMaterialTheme()
  return (
    <Scroll class="flex-1" contentClass="p-4 gap-5" testID="index-page">
      <View class="flex-col gap-1">
        <Text style={{
          ...typeStyleFrom(md, 'headlineSmall'),
          color: md.sys.color.onSurface(),
        }}
        >
          {sectionById(props.section).title}
        </Text>
        <Text
          style={{
            ...typeStyleFrom(md, 'bodySmall'),
            color: md.sys.color.onSurfaceVariant(),
          }}
          testID="section-coverage"
        >
          {sectionCoverageLabel(entriesOf(props.section))}
        </Text>
      </View>
      {filledGroups(props.section).map(group => (
        <View class="flex-col gap-1" testID={`group-${group.id}`}>
          <Text style={{
            ...typeStyleFrom(md, 'titleSmall'),
            color: md.sys.color.onSurface(),
          }}
          >
            {group.title}
          </Text>
          <List>
            {group.entries.map(entry => (
              <EntryRow
                entry={entry}
                testID={`entry-${entry.id}`}
                selected={props.selected}
                onSelect={props.onSelect}
              />
            ))}
          </List>
        </View>
      ))}
    </Scroll>
  )
}

/** The expanded layout's detail column while no entry is selected. */
export function SectionOverview(props: { section: SectionId, onSelect: (id: string) => void }) {
  const md = useMaterialTheme()
  const entries = entriesOf(props.section)
  const missing = incompleteEntries(entries)
  return (
    <Scroll class="flex-1" contentClass="p-6 gap-4" testID="section-overview">
      <View class="flex-col gap-1">
        <Text style={{
          ...typeStyleFrom(md, 'headlineMedium'),
          color: md.sys.color.onSurface(),
        }}
        >
          {sectionById(props.section).title}
        </Text>
        <Text
          style={{
            ...typeStyleFrom(md, 'bodyMedium'),
            color: md.sys.color.onSurfaceVariant(),
          }}
          testID="overview-coverage"
        >
          {sectionCoverageLabel(entries)}
        </Text>
      </View>
      <Text style={{
        ...typeStyleFrom(md, 'titleSmall'),
        color: md.sys.color.onSurface(),
      }}
      >
        Incomplete entries
      </Text>
      <If when={missing.length > 0}>
        <List>
          {missing.map(entry => (
            <EntryRow entry={entry} testID={`overview-entry-${entry.id}`} onSelect={props.onSelect} />
          ))}
        </List>
      </If>
    </Scroll>
  )
}
