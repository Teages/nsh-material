/**
 * Registry tests — pure data, no app mount. The assertions are made against
 * `./inventory.ts` (the fixed 58-entry expectation), never against the
 * registry alone, so a wrong or lost entry cannot pass by agreeing with
 * itself: the groups match their inventory slices in order, every entry is
 * either a playground (knobs and examples) or docs-only, and every example
 * sweeps one of its entry's knobs with values that entry's declaration is
 * checked against again at definition time (`definePlayground`).
 */

import type { CatalogExample, Entry } from './model'

import { describe, expect, test } from 'nsh/test'
import { RESERVED_PARAMS } from '../kit/environment'
import { PROPS_VIEW } from '../kit/launch'
import { ALL_ENTRIES, entriesOf, GROUPS, groupsOf, SECTIONS } from './index'
import { EXPECTED_ENTRY_IDS, EXPECTED_TOTALS } from './inventory'

/** The entries a deprecation note is reserved for. */
const DEPRECATED = new Set(['segmented-buttons', 'navigation-drawer'])

describe('registry vs inventory', () => {
  test('every group equals its inventory slice, in order', () => {
    expect(Object.keys(EXPECTED_ENTRY_IDS)).toHaveLength(GROUPS.length)
    let total = 0
    for (const group of GROUPS) {
      expect(group.entries.map(entry => entry.id)).toEqual(EXPECTED_ENTRY_IDS[group.id])
      total += group.entries.length
      for (const entry of group.entries) {
        expect(entry.group).toBe(group.title)
        expect(entry.section).toBe(group.section)
      }
    }
    expect(total).toBe(EXPECTED_TOTALS.total)
  })

  test('the sections hold their totals, in display order', () => {
    expect(SECTIONS.map(section => section.id)).toEqual(['foundations', 'styles', 'components'])
    for (const section of SECTIONS) {
      expect(entriesOf(section.id)).toHaveLength(EXPECTED_TOTALS[section.id])
      expect(groupsOf(section.id).length).toBeGreaterThan(0)
    }
  })
})

describe('entries', () => {
  test('ids are unique and every entry reads as a page', () => {
    const ids = new Set<string>()
    for (const entry of ALL_ENTRIES) {
      expect(ids.has(entry.id)).toBe(false)
      ids.add(entry.id)
      expect(entry.id).toMatch(/^[a-z0-9]+(-[a-z0-9]+)*$/)
      expect(entry.title.length).toBeGreaterThan(0)
      expect(entry.description.length).toBeGreaterThan(0)
      // A catalog-only entry has no mirror page to point at; everything else names one.
      if (entry.spec.length === 0)
        expect(entry.catalogOnly).toBe(true)
      else expect(entry.spec.length).toBeGreaterThan(0)
    }
  })

  test('every entry is a playground (knobs and examples) or docs-only', () => {
    for (const entry of ALL_ENTRIES) {
      if (entry.docsOnly) {
        expect(entry.knobs).toBeUndefined()
        continue
      }
      expect(entry.knobs?.length ?? 0).toBeGreaterThan(0)
      expect(entry.examples.length).toBeGreaterThan(0)
    }
  })

  test('knobs are unique and take none of the names the kit reads itself', () => {
    for (const entry of ALL_ENTRIES) {
      const knobs = entry.knobs ?? []
      expect(new Set(knobs).size).toBe(knobs.length)
      expect(knobs.filter(knob => RESERVED_PARAMS.includes(knob))).toEqual([])
    }
  })

  test('each example sweeps one of its entry\'s knobs, with values that knob can hold', () => {
    for (const entry of ALL_ENTRIES) {
      checkExamples(entry, entry.knobs ?? [])
    }
  })

  test('a deprecation note is reserved for real deprecations', () => {
    for (const entry of ALL_ENTRIES) {
      const deprecated = /no longer recommended/i.test(entry.note ?? '')
      expect(deprecated).toBe(DEPRECATED.has(entry.id))
    }
  })
})

/** What `definePlayground` checks again with the knobs' kinds in hand. */
export function checkExamples(entry: Entry, knobs: readonly string[]): void {
  const ids = new Set<string>()
  for (const example of entry.examples as CatalogExample[]) {
    expect(ids.has(example.id)).toBe(false)
    ids.add(example.id)
    expect(example.id).not.toBe(PROPS_VIEW)
    expect(example.title.length).toBeGreaterThan(0)
    expect(knobs.includes(example.knob)).toBe(true)
    if (example.values !== undefined)
      expect(example.values.length).toBeGreaterThan(0)
    for (const name of Object.keys(example.set ?? {})) {
      expect(knobs.includes(name)).toBe(true)
      expect(name).not.toBe(example.knob)
    }
  }
}
