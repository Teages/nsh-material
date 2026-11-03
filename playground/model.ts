/**
 * Catalog model — the data shapes and the derived helpers the whole
 * catalog reads.
 *
 * Pure data: no JSX and no registry data lives here, so `registry.test.ts`
 * can import it (and build synthetic fixtures) without mounting the app.
 * `Entry.status` and every count the UI prints are never written by hand:
 * `computeStatus`, `demoCount`, `coverageLabel` and `sectionCoverageLabel`
 * derive them from `examples` (`section A` §3: all examples with a `Demo` →
 * ready, some → partial, none → missing).
 */

import type { IconName } from '@teages/native-shell-material'

import type { Component } from 'nsh'

/** The three top-level destinations, in the shell's display order. */
export type SectionId = 'foundations' | 'styles' | 'components'

/** Where a checklist row comes from: this catalog or the m3 mirror. */
export type ExampleSource = 'catalog' | 'spec'

/** How much of an entry actually renders. */
export type Status = 'ready' | 'partial' | 'missing'

/** One section of a detail page: one demo, or one "Not implemented" slot. */
export interface CatalogExample {
  /** kebab-case, unique inside its entry. */
  id: string
  title: string
  description?: string
  source: ExampleSource
  /** The demo; without it the example renders its placeholder. */
  Demo?: Component
}

/** One documentation page of the catalog. */
export interface Entry {
  /** Globally unique, kebab-case (`buttons`, `motion-transitions`). */
  id: string
  section: SectionId
  /** The display title of the group this entry belongs to. */
  group: string
  title: string
  description: string
  /** The m3.material.io page path (`components/buttons`). */
  spec: string
  /** The m3 site has no page of its own for this entry. */
  catalogOnly?: boolean
  /** A page-level remark, e.g. the Segmented buttons deprecation. */
  note?: string
  /** The COMPLETE checklist, in spec order, even when nothing renders. */
  examples: CatalogExample[]
}

/** One index-page group (an m3 left-nav item). */
export interface CatalogGroup {
  id: string
  section: SectionId
  title: string
  entries: Entry[]
}

/** One top-level destination. */
export interface CatalogSection {
  id: SectionId
  title: string
  icon: IconName
}

/** How many of an entry's examples render a demo. */
export function demoCount(entry: Entry): number {
  let count = 0
  for (const example of entry.examples) {
    if (example.Demo)
      count += 1
  }
  return count
}

/** The entry's status, derived from its examples (never written by hand). */
export function computeStatus(entry: Entry): Status {
  const demos = demoCount(entry)
  if (demos === 0)
    return 'missing'
  return demos === entry.examples.length
    ? 'ready'
    : 'partial'
}

/** The trailing chip's label; "ready" shows no chip at all. */
export function statusLabel(status: Status): string {
  if (status === 'partial')
    return 'Partial'
  if (status === 'missing')
    return 'Not implemented'
  return ''
}

/** "5 of 12 examples". */
export function coverageLabel(entry: Entry): string {
  return `${demoCount(entry)} of ${entry.examples.length} examples`
}

/** The entries of a section that still miss at least one demo. */
export function incompleteEntries(entries: Entry[]): Entry[] {
  const out: Entry[] = []
  for (const entry of entries) {
    if (computeStatus(entry) !== 'ready')
      out.push(entry)
  }
  return out
}

/** How much of a section renders: derived from the entries it holds. */
export function sectionCoverage(entries: Entry[]): { implemented: number, total: number } {
  return {
    implemented: entries.length - incompleteEntries(entries).length,
    total: entries.length,
  }
}

/** "31 of 38 entries implemented". */
export function sectionCoverageLabel(entries: Entry[]): string {
  const coverage = sectionCoverage(entries)
  return `${coverage.implemented} of ${coverage.total} entries implemented`
}
