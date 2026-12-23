/**
 * What the build scripts write, for the theme and the route module to read:
 * the ids of the playgrounds `play.mjs` bundled (`pnpm play:build`), and the
 * API reference and the search index `api-gen.mjs` extracted from
 * `src/index.ts` (`pnpm api:build`).
 *
 * Those files are gitignored, so a fresh checkout does not carry them: the
 * ambient modules below keep `tsc -p docs/.vitepress` working before the first
 * build. Once a JSON exists the compiler reads it instead (`resolveJsonModule`)
 * and its type is the literal one of that file, so the theme narrows a loaded
 * payload to the shapes declared here (`NshApi*`, `NshSearch*`) rather than
 * trusting either form.
 */

interface NshApiProp {
  name: string
  /** The type as the source writes it (`ButtonVariant`, `'filled' | 'tonal'`). */
  type: string
  required: boolean
  /** The default the JSDoc states, when it states one. */
  defaultValue?: string
  description?: string
}

interface NshApiComponent {
  name: string
  /** A component has a props table; a type has a member table; a function has signatures. */
  kind: 'component' | 'function' | 'type'
  /** The type the table lists (`ButtonProps`). */
  propsType?: string
  /** A function's signatures, one per line; a type alias's right-hand side; a constant's type. */
  signature?: string
  description?: string
  props: NshApiProp[]
  /** The types whose members the table leaves out (the nsh view props a props type extends). */
  inherited?: string[]
}

interface NshApiToken {
  name: string
  description?: string
  /** The override paths, siblings of one shape grouped: `{filled,tonal}.container.color`. */
  keys: string[]
}

interface NshApiEntry {
  /** The runtime exports: components, hooks, helpers, constants, token trees. */
  imports: string[]
  /** The type exports the imports need. */
  typeImports: string[]
  components: NshApiComponent[]
  tokens: NshApiToken[]
}

interface NshApiDocument {
  /** Keyed by catalog entry id (`buttons`) or page path (`/guide/theming`). */
  entries: Record<string, NshApiEntry>
}

interface NshSearchHeading {
  /** 2 or 3. */
  level: number
  text: string
  /** The heading's id on its page. */
  anchor: string
}

interface NshSearchItem {
  /** The catalog entry id, or the page path for a guide or section page. */
  id: string
  title: string
  /** `Guide`, `Foundations`, `Styles` or `Components`. */
  section: string
  /** The catalog group the entry belongs to, else empty. */
  group: string
  description: string
  /** The public exports the page documents. */
  /** The public exports the page documents: the ones the map lists for it. */
  symbols: string[]
  /** The rest of what the page's source families export: mentioned, ranked below a documented match. */
  mentions?: string[]
  headings: NshSearchHeading[]
  /** The page's path, without the base and without a hash. */
  link: string
}

declare module '*/generated/apps.json' {
  /** The playgrounds that have a bundle under `public/play`. */
  const apps: string[]
  export default { apps }
}

declare module '*/generated/api.json' {
  const api: NshApiDocument
  export default api
}

declare module '*/generated/search-index.json' {
  /** Every page: the catalog first (an exact tie lists a catalog page before a guide one), then the guide, then the section indexes. */
  const index: NshSearchItem[]
  export default index
}
