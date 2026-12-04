/**
 * The page outline: the headers the frontmatter's or the theme's `outline`
 * selects, with the one the reader is at marked. No material component draws a
 * table of contents, so this is a semantic nav styled from the tokens.
 *
 * The header list is the page data's. This site's catalog pages render their
 * headings inside a component slot, which the markdown header extraction does
 * not see, so when the page data carries none the headings are read from the
 * rendered page after mount instead.
 */
import type { DefaultTheme, Header } from 'vitepress'
import { inBrowser, onContentUpdated, useData, useRoute } from 'vitepress'
import { computed, defineComponent, nextTick, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { outlineHeaders, outlineLabel, outlineRange } from './site'

/** How far below the top bar a header still counts as the one being read. */
const ACTIVE_OFFSET = 96
const HEADING_SELECTOR = '#main h1[id], #main h2[id], #main h3[id], #main h4[id], #main h5[id], #main h6[id]'

export default defineComponent({
  name: 'NshOutline',
  setup() {
    const { theme, page, frontmatter } = useData<DefaultTheme.Config>()
    const route = useRoute()
    const option = computed(() => frontmatter.value.outline ?? theme.value.outline)
    const range = computed(() => outlineRange(option.value))
    const pageHeaders = computed(() => outlineHeaders(page.value.headers, range.value))
    const renderedHeaders = ref<Header[]>([])
    const headers = computed(() => pageHeaders.value.length > 0
      ? pageHeaders.value
      : renderedHeaders.value)
    const label = computed(() => outlineLabel(option.value))
    const active = ref('')

    const collect = () => {
      if (!range.value || pageHeaders.value.length > 0)
        return
      const [highest, lowest] = range.value
      renderedHeaders.value = Array.from(document.querySelectorAll<HTMLElement>(HEADING_SELECTOR))
        .map((element) => {
          const clone = element.cloneNode(true) as HTMLElement
          clone.querySelectorAll('.header-anchor').forEach(anchor => anchor.remove())
          return {
            level: Number(element.tagName[1]),
            title: clone.textContent?.trim() ?? '',
            slug: element.id,
            link: `#${element.id}`,
            children: [],
          }
        })
        .filter(header => header.level >= highest && header.level <= lowest)
    }

    const update = () => {
      let current = ''
      for (const header of headers.value) {
        const element = document.getElementById(header.slug)
        if (element && element.getBoundingClientRect().top <= ACTIVE_OFFSET)
          current = header.slug
      }
      active.value = current
    }

    if (inBrowser) {
      onMounted(() => {
        collect()
        update()
        window.addEventListener('scroll', update, { passive: true })
      })
      onBeforeUnmount(() => window.removeEventListener('scroll', update))
      onContentUpdated(() => {
        nextTick(() => {
          collect()
          update()
        })
      })
      watch(() => route.path, () => {
        active.value = ''
        nextTick(() => {
          collect()
          update()
        })
      })
    }

    return () => headers.value.length === 0
      ? null
      : (
          <aside class="nsh-aside">
            <nav class="nsh-outline" aria-labelledby="nsh-outline-title">
              <p id="nsh-outline-title" class="nsh-outline__title mtrl-label-medium">{label.value}</p>
              <ul class="nsh-outline__list">
                {headers.value.map(header => (
                  <li class={`nsh-outline__item nsh-outline__item--h${header.level}`} key={header.slug}>
                    <a
                      class="nsh-outline__link mtrl-body-small"
                      href={header.link}
                      aria-current={active.value === header.slug
                        ? 'location'
                        : undefined}
                    >
                      {header.title}
                    </a>
                  </li>
                ))}
              </ul>
            </nav>
          </aside>
        )
  },
})
