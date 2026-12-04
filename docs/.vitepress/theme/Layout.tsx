/**
 * The site layout: M3 window-size-class chrome (compact top app bar + modal
 * drawer below 600px, fixed left navigation rail at >=600px, flyout section
 * drawer at >=840px that docks permanently at >=1600px) and the page body —
 * 404, home or documentation.
 *
 * The appearance lives in one place: VitePress's `isDark` is the only source,
 * and it is mirrored onto `<html data-theme-mode>` so the material theme's
 * explicit dark branch (not the system preference) paints the page.
 */
import type { DefaultTheme } from 'vitepress'
import { inBrowser, useData, useRoute } from 'vitepress'
import { computed, defineComponent, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import AppBar from './AppBar'
import DocLayout from './DocLayout'
import HomeLayout from './HomeLayout'
import MobileNav from './MobileNav'
import NotFound from './NotFound'
import Rail from './Rail'
import SectionDrawer from './SectionDrawer'
import { activeNavItem, navLinksOf, sidebarFor } from './site'

export default defineComponent({
  name: 'NshLayout',
  setup() {
    const { theme, page, frontmatter, isDark } = useData<DefaultTheme.Config>()
    const route = useRoute()
    const mobileMenuOpen = ref(false)
    const drawerOpen = ref(false)

    const navItems = computed(() => navLinksOf(theme.value.nav))
    const activeSection = computed(() => activeNavItem(navItems.value, route.path))
    const sidebar = computed(() => sidebarFor(theme.value.sidebar, route.path))
    const isHome = computed(() => frontmatter.value.layout === 'home')
    const hasSidebar = computed(() => (
      !page.value.isNotFound
      && !isHome.value
      && sidebar.value.length > 0
      && frontmatter.value.sidebar !== false
    ))

    if (inBrowser) {
      watch(isDark, (dark) => {
        document.documentElement.setAttribute('data-theme-mode', dark ? 'dark' : 'light')
      }, { immediate: true })

      const onKeyDown = (event: KeyboardEvent) => {
        if (event.key === 'Escape' && drawerOpen.value)
          drawerOpen.value = false
      }

      const onPointerDown = (event: PointerEvent) => {
        if (!drawerOpen.value)
          return
        const path = event.composedPath()
        const insideChrome = path.some(
          node => node instanceof HTMLElement && (
            node.id === 'nsh-section-drawer' || node.id === 'nsh-primary-rail'
          ),
        )
        if (!insideChrome)
          drawerOpen.value = false
      }

      onMounted(() => {
        window.addEventListener('keydown', onKeyDown)
        document.addEventListener('pointerdown', onPointerDown)
      })

      onBeforeUnmount(() => {
        window.removeEventListener('keydown', onKeyDown)
        document.removeEventListener('pointerdown', onPointerDown)
      })
    }

    // Close only the modal mobile drawer on navigation; the >=840 flyout
    // section drawer stays open across route changes while updating its items.
    watch(() => route.path, () => {
      mobileMenuOpen.value = false
    })

    return () => (
      <div class={['nsh-app', hasSidebar.value && 'nsh-app--has-sidebar']}>
        <a class="nsh-skip-link mtrl-label-large" href="#main">{theme.value.skipToContentLabel ?? 'Skip to content'}</a>
        <AppBar
          menuOpen={mobileMenuOpen.value}
          onToggleMenu={() => {
            mobileMenuOpen.value = !mobileMenuOpen.value
          }}
        />
        <MobileNav
          open={mobileMenuOpen.value}
          items={sidebar.value}
          onClose={() => {
            mobileMenuOpen.value = false
          }}
        />
        <Rail
          hasSidebar={hasSidebar.value}
          mobileMenuOpen={mobileMenuOpen.value}
          drawerOpen={drawerOpen.value}
          onToggleMobileMenu={() => {
            mobileMenuOpen.value = !mobileMenuOpen.value
          }}
          onToggleDrawer={() => {
            drawerOpen.value = !drawerOpen.value
          }}
        />
        {hasSidebar.value && (
          <SectionDrawer
            open={drawerOpen.value}
            sectionKey={activeSection.value?.link ?? route.path}
            headline={activeSection.value?.text ?? ''}
            items={sidebar.value}
          />
        )}
        <div class="nsh-app-body">
          {page.value.isNotFound
            ? <NotFound />
            : isHome.value
              ? <HomeLayout />
              : <DocLayout items={sidebar.value} />}
        </div>
      </div>
    )
  },
})
