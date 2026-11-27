// One registry entry's page: its title, what it is and where the spec lives,
// its prose (the entry's `page.md`), its playground behind knobs, and each
// example on its own. A docs-only entry has the first three; one whose
// playground is not built yet says so.
import type { SetupContext } from 'vue'

import { useData } from 'vitepress'
import { defineComponent } from 'vue'
import { findEntry } from '../../../playgrounds/registry'
import built from '../generated/apps.json'
import NshPlayground from './NshPlayground'

export default defineComponent({
  name: 'CatalogPage',
  setup(_props, { slots }: SetupContext) {
    const { params } = useData()
    return () => {
      const id = String(params.value?.id)
      const entry = findEntry(id)
      if (!entry)
        return <p>No catalog entry named {id}.</p>
      const playground = built.apps.includes(entry.id)
      return (
        <div class="catalog-page">
          <h1>{entry.title}</h1>
          <p class="catalog-lead">{entry.description}</p>
          {entry.note && <div class="tip custom-block">{entry.note}</div>}
          {entry.spec && (
            <p class="catalog-spec">
              Spec: <a href={`https://m3.material.io/${entry.spec}`} target="_blank" rel="noreferrer">m3.material.io/{entry.spec}</a>
            </p>
          )}
          {slots.default?.()}
          {!entry.docsOnly && !playground && (
            <div class="warning custom-block">
              This entry has no playground yet: run <code>pnpm play:build</code> once it has one.
            </div>
          )}
          {entry.knobs && playground && (
            <section>
              <h2>Playground</h2>
              <NshPlayground app={entry.id} />
            </section>
          )}
          {entry.examples.length > 0 && playground && (
            <section>
              <h2>Examples</h2>
              {entry.examples.map(example => (
                <div class="catalog-example" key={example.id}>
                  <h3>{example.title}</h3>
                  {example.description && <p>{example.description}</p>}
                  <NshPlayground app={entry.id} view={example.id} />
                </div>
              ))}
            </section>
          )}
        </div>
      )
    }
  },
})
