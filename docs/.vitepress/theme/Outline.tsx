/**
 * The page outline: the headers the frontmatter's or the theme's `outline`
 * selects, with the one the reader is at marked. No material component draws a
 * table of contents, so this is a semantic nav styled from the tokens.
 *
 * The list is the page data's headers merged with the headings the page
 * renders: a catalog page puts its headings inside a component slot, which the
 * markdown header extraction does not see, and its API reference renders its
 * headings only once its document has loaded, after the content has mounted.
 * So both sources are read, ordered by the document and deduplicated by slug,
 * and a heading added to the page later is collected when it arrives.
 */
import type { DefaultTheme, Header } from 'vitepress'
import { inBrowser, onContentUpdated, useData, useRoute } from 'vitepress'
import { computed, defineComponent, nextTick, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { outlineHeaders, outlineLabel, outlineRange } from './site'

/** How far below the top bar a header still counts as the one being read. */
const ACTIVE_OFFSET = 96
const HEADING_SELECTOR = '#main h1[id], #main h2[id], #main h3[id], #main h4[id], #main h5[id], #main h6[id]'

/** One rendered heading as the page data declares a header. */
function renderedHeader(element: HTMLElement): Header {
  const clone = element.cloneNode(true) as HTMLElement
  clone.querySelectorAll('.header-anchor').forEach(anchor => anchor.remove())
  return {
    level: Number(element.tagName[1]),
    title: clone.textContent?.trim() ?? '',
    slug: element.id,
    link: `#${element.id}`,
    children: [],
  }
}

/**
 * The page data's headers and the rendered ones as one list in document order:
 * a rendered heading takes the place of the page-data entry with its slug, and
 * a page-data entry the DOM does not carry keeps its place between the entries
 * around it.
 */
function mergeHeaders(pageHeaders: Header[], renderedHeaders: Header[]): Header[] {
  if (renderedHeaders.length === 0)
    return pageHeaders
  const rendered = new Set(renderedHeaders.map(header => header.slug))
  const declared = new Map(pageHeaders.map((header, index) => [header.slug, index]))
  const orphans = pageHeaders.filter(header => !rendered.has(header.slug))
  const merged: Header[] = []
  const seen = new Set<string>()
  const take = (header: Header) => {
    if (seen.has(header.slug) || header.title === '')
      return
    seen.add(header.slug)
    merged.push(header)
  }
  for (const header of renderedHeaders) {
    const position = declared.get(header.slug)
    if (position !== undefined) {
      while (orphans.length > 0 && (declared.get(orphans[0].slug) ?? Number.POSITIVE_INFINITY) < position) {
        const orphan = orphans.shift()
        if (orphan)
          take(orphan)
      }
    }
    take(header)
  }
  orphans.forEach(take)
  return merged
}

export default defineComponent({
  name: 'NshOutline',
  setup() {
    const { theme, page, frontmatter } = useData<DefaultTheme.Config>()
    const route = useRoute()
    const option = computed(() => frontmatter.value.outline ?? theme.value.outline)
    const range = computed(() => outlineRange(option.value))
    const pageHeaders = computed(() => outlineHeaders(page.value.headers, range.value))
    const renderedHeaders = ref<Header[]>([])
    const headers = computed(() => {
      const bounds = range.value
      if (!bounds)
        return []
      const [highest, lowest] = bounds
      return mergeHeaders(pageHeaders.value, renderedHeaders.value)
        .filter(header => header.level >= highest && header.level <= lowest)
    })
    const label = computed(() => outlineLabel(option.value))
    const active = ref('')

    const collect = () => {
      if (!range.value)
        return
      renderedHeaders.value = Array.from(document.querySelectorAll<HTMLElement>(HEADING_SELECTOR))
        .map(renderedHeader)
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

    // The content mounts after the route changes, so a navigation reaches this
    // twice (the route watch, then `onContentUpdated`); one collection per tick
    // is enough, and the one after the content mounts is the one that counts.
    let queued = false
    const refresh = () => {
      if (queued)
        return
      queued = true
      void nextTick(() => {
        queued = false
        collect()
        update()
      })
    }

    if (inBrowser) {
      let observer: MutationObserver | undefined
      onMounted(() => {
        refresh()
        window.addEventListener('scroll', update, { passive: true })
        // A section that renders late (the API reference) adds headings; the
        // outline is outside `#main`, so its own rendering never re-triggers this.
        const main = document.getElementById('main')
        if (main && typeof MutationObserver !== 'undefined') {
          observer = new MutationObserver((records) => {
            if (records.some(record => [
              ...record.addedNodes,
              ...record.removedNodes,
            ].some(
              node => node instanceof Element && (node.matches('h1[id], h2[id], h3[id], h4[id], h5[id], h6[id]') || node.querySelector('h1[id], h2[id], h3[id], h4[id], h5[id], h6[id]')),
            ))) {
              refresh()
            }
          })
          observer.observe(main, { childList: true, subtree: true })
        }
      })
      onBeforeUnmount(() => {
        window.removeEventListener('scroll', update)
        observer?.disconnect()
      })
      onContentUpdated(refresh)
      watch(() => route.path, () => {
        active.value = ''
        renderedHeaders.value = []
        refresh()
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
