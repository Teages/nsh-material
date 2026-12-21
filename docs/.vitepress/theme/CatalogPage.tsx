// One registry entry's page: an md3.io-style component hero (title, lead, spec
// link and tip beside a bare preview of the subject at >=840px), the entry's
// prose (`page.md`), then the interactive playground and each example on its
// own. Every generated h3 carries a stable, collision-free id so the outline
// and hash anchors cover them.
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
            </div>
            {hasInteractivePlayground && (
              <section class="catalog-hero__stage">
                <NshPlayground app={entry.id} bare />
              </section>
            )}
          </header>
          {!entry.docsOnly && !playground && (
            <div class="warning custom-block">
              This entry has no playground yet: run <code>pnpm -C docs play:build</code> once it has one.
            </div>
          )}
          {entry.note && <div class="tip custom-block">{entry.note}</div>}
          <div class="catalog-prose">
            {slots.default?.()}
          </div>
          {entry.examples.length > 0 && playground && (
            <section class="catalog-examples">
              {hasInteractivePlayground && (
                <div class="catalog-example">
                  <h3 id={playgroundId}>Playground</h3>
                  <NshPlayground app={entry.id} />
                </div>
              )}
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
