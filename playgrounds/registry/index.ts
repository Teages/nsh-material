/**
 * Catalog registry — the single data source of the playgrounds and the docs:
 * section order, group order, entry order.
 *
 * This file only *orders* the group modules. Groups own their entries, so
 * adding an entry touches exactly one `group-*.ts` file. Every display
 * order comes from the arrays here and in the groups — never sorted at
 * render time.
 */

import type { CatalogGroup, CatalogSection, Entry, SectionId } from './model'

import { GROUP as actions } from './group-actions'
import { GROUP as color } from './group-color'
import { GROUP as communication } from './group-communication'
import { GROUP as containment } from './group-containment'
import { GROUP as elevation } from './group-elevation'
import { GROUP as icons } from './group-icons'
import { GROUP as interaction } from './group-interaction'
import { GROUP as layout } from './group-layout'
import { GROUP as motion } from './group-motion'
import { GROUP as navigation } from './group-navigation'
import { GROUP as selection } from './group-selection'
import { GROUP as shape } from './group-shape'
import { GROUP as spacing } from './group-spacing'
import { GROUP as textInputs } from './group-text-inputs'
import { GROUP as typography } from './group-typography'

// The types a consumer of the registry names: the docs' theme imports them from here.
export type { CatalogExample, CatalogGroup, CatalogSection, Entry, ExampleSource, ExampleValue, SectionId } from './model'

/**
 * Every group, in section order (Foundations → Styles → Components) and,
 * inside a section, in the m3 left-nav order.
 */
export const GROUPS: CatalogGroup[] = [
  // Foundations
  layout,
  interaction,
  // Styles
  color,
  elevation,
  icons,
  motion,
  shape,
  spacing,
  typography,
  // Components
  actions,
  communication,
  containment,
  navigation,
  selection,
  textInputs,
]

/** The three top-level destinations, in display order. */
export const SECTIONS: CatalogSection[] = [
  { id: 'foundations', title: 'Foundations', icon: 'info' },
  { id: 'styles', title: 'Styles', icon: 'palette' },
  { id: 'components', title: 'Components', icon: 'image' },
]

/** Every entry of the registry, in display order (groups flattened). */
export const ALL_ENTRIES: Entry[] = (() => {
  const out: Entry[] = []
  for (const group of GROUPS) {
    for (const entry of group.entries) out.push(entry)
  }
  return out
})()

/** The groups of a section, in display order. */
export function groupsOf(section: SectionId): CatalogGroup[] {
  return GROUPS.filter(group => group.section === section)
}

/** The entries of a section, in display order. */
export function entriesOf(section: SectionId): Entry[] {
  const out: Entry[] = []
  for (const group of groupsOf(section)) {
    for (const entry of group.entries) out.push(entry)
  }
  return out
}

/** The entry with that id, or undefined. */
export function findEntry(id: string): Entry | undefined {
  return ALL_ENTRIES.find(entry => entry.id === id)
}

/** The entry with that id; throws (a playground's definition, tests) when it is unknown. */
export function entryById(id: string): Entry {
  const entry = findEntry(id)
  if (!entry)
    throw new Error(`unknown catalog entry: ${id}`)
  return entry
}

/** The section with that id. */
export function sectionById(id: SectionId): CatalogSection {
  return SECTIONS.find(section => section.id === id) ?? SECTIONS[0]
}
