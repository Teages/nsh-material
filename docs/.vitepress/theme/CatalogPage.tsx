// One registry entry's page: an md3.io-style component hero (title, lead, spec
// link and tip beside the interactive playground at >=840px), the entry's prose
// (`page.md`), and each example on its own. Every generated h2/h3 carries a
// stable, collision-free id so the outline and hash anchors cover them.
import type { SetupContext } from 'vue'
import { useData } from 'vitepress'
import { defineComponent } from 'vue'
import { findEntry } from '../../../playgrounds/registry'
import built from '../generated/apps.json'
import NshPlayground from './NshPlayground'
import { collectHeaderSlugs, slugify, uniqueHeadingId } from './site'

export default defineComponent({
  name: 'CatalogPage',
  setup(_props, { slots }: SetupContext) {
    const { params, page } = useData()
    return () => {
      const id = String(params.value?.id)
      const entry = findEntry(id)
      if (!entry)
        return <p>No catalog entry named {id}.</p>

      const playground = built.apps.includes(entry.id)
      const hasInteractivePlayground = Boolean(entry.knobs && playground)
      const usedIds = collectHeaderSlugs(page.value.headers)
      const playgroundId = hasInteractivePlayground
        ? uniqueHeadingId('playground', usedIds)
        : undefined
      const examplesId = entry.examples.length > 0 && playground
        ? uniqueHeadingId('examples', usedIds)
        : undefined
      const exampleIds = entry.examples.length > 0 && playground
        ? entry.examples.map(example => uniqueHeadingId(`example-${slugify(example.id) || 'item'}`, usedIds))
        : []

      return (
        <div class="catalog-page">
          <header class={['catalog-hero', !hasInteractivePlayground && 'catalog-hero--single']}>
            <div class="catalog-hero__text">
              <h1 class="catalog-hero__title">{entry.title}</h1>
              <p class="catalog-lead">{entry.description}</p>
              {entry.spec && (
                <p class="catalog-spec">
                  Spec: <a href={`https://m3.material.io/${entry.spec}`} target="_blank" rel="noreferrer">m3.material.io/{entry.spec}</a>
                </p>
              )}
              {entry.note && <div class="tip custom-block">{entry.note}</div>}
            </div>
            {hasInteractivePlayground && (
              <section class="catalog-hero__stage">
                <h2 id={playgroundId} class="catalog-hero__stage-title mtrl-label-large">Playground</h2>
                <NshPlayground app={entry.id} />
              </section>
            )}
          </header>
          {!entry.docsOnly && !playground && (
            <div class="warning custom-block">
              This entry has no playground yet: run <code>pnpm play:build</code> once it has one.
            </div>
          )}
          <div class="catalog-prose">
            {slots.default?.()}
          </div>
          {entry.examples.length > 0 && playground && (
            <section class="catalog-examples">
              <h2 id={examplesId}>Examples</h2>
              {entry.examples.map((example, index) => (
                <div class="catalog-example" key={example.id}>
                  <h3 id={exampleIds[index]}>{example.title}</h3>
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
