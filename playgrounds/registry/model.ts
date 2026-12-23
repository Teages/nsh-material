/**
 * The catalog's data shapes: the sections, groups, entries and examples the
 * playgrounds and the docs list. Pure data — a demo renders in its
 * playground, never here.
 */

/** The three top-level destinations, in display order. */
export type SectionId = 'foundations' | 'styles' | 'components'

/** Where a checklist row comes from: this catalog or the m3 mirror. */
export type ExampleSource = 'catalog' | 'spec'

/** What an example's instances take: a knob's value, as the address spells it. */
export type ExampleValue = string | number | boolean | undefined

/**
 * One example of an entry: its subject shown once per value of ONE of its
 * knobs, the others held still — the range of a single variable, where the
 * playground is where variables combine.
 */
export interface CatalogExample {
  /** Unique inside its entry, kebab-case (`leading-icon`); the `view` that opens it. */
  id: string
  title: string
  description?: string
  source: ExampleSource
  /** The subject's knob each instance takes one value of. */
  knob: string
  /**
   * The values shown, in order. Without it the knob's own: its choices, off
   * and on, the ends and middle of its range; an open domain (text) names its
   * values.
   */
  values?: readonly ExampleValue[]
  /** Where the other knobs sit while this one varies; their initial values without it. */
  set?: Readonly<Record<string, ExampleValue>>
}

/** The stage's size on an embedding page: a declared height, or a floor for a hugging stage. */
export interface StageSize {
  height?: number
  minHeight?: number
  /** Extra room below a hugging embedded stage's content (e.g. for bottom-anchored menus across wrapped rows). */
  padBottom?: number
}

/** One page of the catalog. */
export interface Entry {
  /** Globally unique, kebab-case (`buttons`, `motion-transitions`); the playground directory's name. */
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
  /**
   * The knob view's knobs, in order — the entry's own parameters, and what its
   * playground declares. Absent for an entry with no knob view.
   */
  knobs?: readonly string[]
  /** The entry has no playground: its page is its description and its `page.md`. */
  docsOnly?: boolean
  /** The examples, in display order. */
  examples: CatalogExample[]
  /**
   * The stage's height in points. A component sized by its viewport (a
   * scaffold, a dialog's scrim) declares `height`; `minHeight` only floors an
   * embedded stage that would otherwise hug a short subject.
   */
  stage?: StageSize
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
  icon: string
}
