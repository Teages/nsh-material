/**
 * A documentation page: optional page hero (for section index and plain doc
 * pages; catalog entries render their own component hero inside `CatalogPage`),
 * centered prose, prev/next navigation and footer, with the sticky outline
 * beside them at >=1280px.
 */
import type { DefaultTheme } from 'vitepress'
import type { PropType } from 'vue'
import { Content, useData, useRoute, withBase } from 'vitepress'
import { computed, defineComponent } from 'vue'
import { ArrowBackIcon, ArrowForwardIcon } from './icons'
import Outline from './Outline'
import { flatSidebarLinks, prevNextLinks } from './site'

export default defineComponent({
  name: 'NshDocLayout',
  props: {
    items: {
      type: Array as PropType<DefaultTheme.SidebarItem[]>,
      default: () => [],
    },
  },
  setup(props) {
    const { theme, frontmatter, params } = useData<DefaultTheme.Config>()
    const route = useRoute()
    const links = computed(() => flatSidebarLinks(props.items))
    const pair = computed(() => prevNextLinks(links.value, route.path, frontmatter.value, theme.value.docFooter))
    const hasAside = computed(() => theme.value.aside !== false && frontmatter.value.aside !== false)
    // Catalog entry pages (`/[section]/[id]`) render their own component hero
    // with title, lead and live playground inside `CatalogPage`.
    const pageHero = computed(() => {
      if (params.value?.id)
        return null
      const title = typeof frontmatter.value.title === 'string'
        ? frontmatter.value.title
        : ''
      if (!title)
        return null
      const description = typeof frontmatter.value.description === 'string'
        ? frontmatter.value.description
        : ''
      return { title, description }
    })
    const prevLabel = computed(() => typeof theme.value.docFooter?.prev === 'string'
      ? theme.value.docFooter.prev
      : 'Previous')
    const nextLabel = computed(() => typeof theme.value.docFooter?.next === 'string'
      ? theme.value.docFooter.next
      : 'Next')

    return () => (
      <div class="nsh-shell">
        <main id="main" class="nsh-main">
          {pageHero.value && (
            <header class="nsh-page-hero">
              <h1 class="nsh-page-hero__title">{pageHero.value.title}</h1>
              {pageHero.value.description && (
                <p class="nsh-page-hero__lead mtrl-title-medium">{pageHero.value.description}</p>
              )}
            </header>
          )}
          <article class="nsh-doc">
            <Content />
          </article>
          {(pair.value.prev || pair.value.next) && (
            <nav class="nsh-prev-next" aria-label="Page navigation">
              {pair.value.prev
                ? (
                    <a
                      class="nsh-prev-next__link nsh-prev-next__link--prev"
                      href={withBase(pair.value.prev.link)}
                      rel={pair.value.prev.rel ?? 'prev'}
                      target={pair.value.prev.target}
                    >
                      <span class="nsh-prev-next__label mtrl-label-small">
                        <ArrowBackIcon />
                        <span>{prevLabel.value}</span>
                      </span>
                      <span class="nsh-prev-next__text mtrl-title-medium">{pair.value.prev.text}</span>
                    </a>
                  )
                : null}
              {pair.value.next
                ? (
                    <a
                      class="nsh-prev-next__link nsh-prev-next__link--next"
                      href={withBase(pair.value.next.link)}
                      rel={pair.value.next.rel ?? 'next'}
                      target={pair.value.next.target}
                    >
                      <span class="nsh-prev-next__label mtrl-label-small">
                        <span>{nextLabel.value}</span>
                        <ArrowForwardIcon />
                      </span>
                      <span class="nsh-prev-next__text mtrl-title-medium">{pair.value.next.text}</span>
                    </a>
                  )
                : null}
            </nav>
          )}
          {theme.value.footer
            ? (
                <footer class="nsh-footer">
                  {theme.value.footer.message
                    ? <p class="nsh-footer__line mtrl-body-small">{theme.value.footer.message}</p>
                    : null}
                  {theme.value.footer.copyright
                    ? <p class="nsh-footer__line mtrl-body-small">{theme.value.footer.copyright}</p>
                    : null}
                </footer>
              )
            : null}
        </main>
        {hasAside.value
          ? <Outline />
          : null}
      </div>
    )
  },
})
