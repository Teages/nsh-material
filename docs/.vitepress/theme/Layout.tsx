/**
 * The site layout: the top bar, the narrow-screen drawer and the page below
 * them — the 404 page, the home page or a documentation page.
 *
 * The appearance lives in one place: VitePress's `isDark` is the only source,
 * and it is mirrored onto `<html data-theme-mode>` so the material theme's
 * explicit dark branch (not the system preference) paints the page.
 */
import type { DefaultTheme } from 'vitepress'
import { inBrowser, useData, useRoute } from 'vitepress'
import { computed, defineComponent, ref, watch } from 'vue'
import DocLayout from './DocLayout'
import HomeLayout from './HomeLayout'
import MobileNav from './MobileNav'
import NotFound from './NotFound'
import { sidebarFor } from './site'
import TopBar from './TopBar'

export default defineComponent({
  name: 'NshLayout',
  setup() {
    const { theme, page, frontmatter, isDark } = useData<DefaultTheme.Config>()
    const route = useRoute()
    const menuOpen = ref(false)
    const sidebar = computed(() => sidebarFor(theme.value.sidebar, route.path))
    const isHome = computed(() => frontmatter.value.layout === 'home')

    if (inBrowser) {
      watch(isDark, (dark) => {
        document.documentElement.setAttribute('data-theme-mode', dark ? 'dark' : 'light')
      }, { immediate: true })
    }
    watch(() => route.path, () => {
      menuOpen.value = false
    })

    return () => (
      <div class="nsh-app">
        <a class="nsh-skip-link mtrl-label-large" href="#main">{theme.value.skipToContentLabel ?? 'Skip to content'}</a>
        <TopBar
          menuOpen={menuOpen.value}
          onToggleMenu={() => {
            menuOpen.value = !menuOpen.value
          }}
        />
        <MobileNav
          open={menuOpen.value}
          items={sidebar.value}
          onClose={() => {
            menuOpen.value = false
          }}
        />
        {page.value.isNotFound
          ? <NotFound />
          : isHome.value
            ? <HomeLayout />
            : <DocLayout items={sidebar.value} />}
      </div>
    )
  },
})
