import { existsSync, readFileSync } from 'node:fs'
// One page per registry entry — `/<section>/<id>` — titled from the registry,
// with the entry's `page.md` as its prose. An entry that is not docs-only and
// has no built playground (yet) says so on its page; with
// `DOCS_REQUIRE_PLAYGROUNDS` set the site refuses to build instead.
import process from 'node:process'
import { fileURLToPath } from 'node:url'
import { defineRoutes } from 'vitepress'
import { ALL_ENTRIES } from '../../playgrounds/registry'
import built from '../.vitepress/generated/apps.json'

const playgrounds = fileURLToPath(new URL('../../playgrounds/', import.meta.url))

export default defineRoutes({
  watch: ['../../playgrounds/**/page.md'],
  paths: () => ALL_ENTRIES.map((entry) => {
    const prose = `${playgrounds}${entry.id}/page.md`
    return {
      params: { section: entry.section, id: entry.id },
      content: existsSync(prose)
        ? readFileSync(prose, 'utf8')
        : '',
    }
  }),
  transformPageData(pageData) {
    const entry = ALL_ENTRIES.find(candidate => candidate.id === pageData.params?.id)
    if (!entry)
      throw new Error(`no registry entry named ${String(pageData.params?.id)}`)
    if (!entry.docsOnly && !built.apps.includes(entry.id) && process.env.DOCS_REQUIRE_PLAYGROUNDS)
      throw new Error(`${entry.id} has no built playground: run pnpm -C docs play:build, or mark the entry docs-only`)
    pageData.title = entry.title
    pageData.frontmatter.title = entry.title
    pageData.description = entry.description
  },
})
