/**
 * A documentation page: the section sidebar, the prose, the prev/next pair the
 * sidebar's flat links give and the site footer, with the outline beside them.
 */
import type { DefaultTheme } from 'vitepress'
import type { PropType } from 'vue'
import { Content, useData, useRoute, withBase } from 'vitepress'
import { computed, defineComponent } from 'vue'
import Outline from './Outline'
import Sidebar from './Sidebar'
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
    const { theme, frontmatter } = useData<DefaultTheme.Config>()
    const route = useRoute()
    const links = computed(() => flatSidebarLinks(props.items))
    const pair = computed(() => prevNextLinks(links.value, route.path, frontmatter.value, theme.value.docFooter))
    const hasSidebar = computed(() => props.items.length > 0 && frontmatter.value.sidebar !== false)
    const hasAside = computed(() => theme.value.aside !== false && frontmatter.value.aside !== false)
    const prevLabel = computed(() => typeof theme.value.docFooter?.prev === 'string'
      ? theme.value.docFooter.prev
      : 'Previous page')
    const nextLabel = computed(() => typeof theme.value.docFooter?.next === 'string'
      ? theme.value.docFooter.next
      : 'Next page')

    return () => (
      <div class={['nsh-shell', !hasSidebar.value && 'nsh-shell--bare']}>
        {hasSidebar.value
          ? <Sidebar items={props.items} />
          : null}
        <main id="main" class="nsh-main">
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
                      rel={pair.value.prev.rel}
                      target={pair.value.prev.target}
                    >
                      <span class="nsh-prev-next__label mtrl-label-small">{prevLabel.value}</span>
                      <span class="nsh-prev-next__text mtrl-title-small">{pair.value.prev.text}</span>
                    </a>
                  )
                : null}
              {pair.value.next
                ? (
                    <a
                      class="nsh-prev-next__link nsh-prev-next__link--next"
                      href={withBase(pair.value.next.link)}
                      rel={pair.value.next.rel}
                      target={pair.value.next.target}
                    >
                      <span class="nsh-prev-next__label mtrl-label-small">{nextLabel.value}</span>
                      <span class="nsh-prev-next__text mtrl-title-small">{pair.value.next.text}</span>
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
