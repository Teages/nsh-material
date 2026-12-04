/**
 * Compact (<600px) side navigation drawer: a modal `MNavigationDrawer` in the
 * browser's top layer (`<dialog>` + `::backdrop` scrim) sharing the same
 * `SectionNavList` flat rendering as the desktop `SectionDrawer`.
 *
 * The drawer follows the active bottom-bar section derived from `route.path`
 * (`activeNavItem` + `sidebarFor` in `site.ts`): when a section is active it
 * lists that section's groups and pages directly (no top headline; the section
 * name is passed as `aria-label` on the modal `<dialog>`); when no section is
 * active (Home `/` or 404) it falls back to the three top-level section links
 * so choosing one activates that section.
 *
 * Opened from the AppBar menu button or by re-tapping the already-active
 * section in `BottomBar`; closes on Escape, scrim click, SPA navigation, or
 * crossing >=600px, restoring focus to the triggering control and keeping the
 * closed host `inert`.
 */
import type { DefaultTheme } from 'vitepress'
import { useData, useRoute } from 'vitepress'
import { computed, defineComponent } from 'vue'
import SectionNavList from './SectionNavList'
import { activeNavItem, navLinksOf, normalizePath, sidebarFor } from './site'

export default defineComponent({
  name: 'NshMobileNav',
  props: {
    open: { type: Boolean, default: false },
    section: { type: String, default: '' },
  },
  emits: ['close'],
  setup(props, { emit }) {
    const { theme } = useData<DefaultTheme.Config>()
    const route = useRoute()

    const navItems = computed(() => navLinksOf(theme.value.nav))
    const fallbackLabel = computed(() => theme.value.sidebarMenuLabel ?? 'Browse documentation')

    const activeSection = computed(() => {
      const fromRoute = activeNavItem(navItems.value, route.path)
      if (fromRoute)
        return fromRoute
      if (props.section) {
        const target = normalizePath(props.section)
        return navItems.value.find(item => normalizePath(item.link) === target)
      }
      return undefined
    })

    const sectionItems = computed<DefaultTheme.SidebarItem[]>(() => (
      activeSection.value
        ? sidebarFor(theme.value.sidebar, activeSection.value.link)
        : []
    ))

    const sectionKey = computed(() => (
      activeSection.value
        ? normalizePath(activeSection.value.link)
        : '__sections__'
    ))

    const drawerLabel = computed(() => activeSection.value?.text ?? fallbackLabel.value)

    const requestClose = () => {
      if (props.open)
        emit('close')
    }

    return () => (
      <SectionNavList
        id="nsh-mobile-menu"
        key={sectionKey.value}
        open={props.open}
        modal
        position="start"
        dense={sectionItems.value.length > 0}
        ariaLabel={drawerLabel.value}
        items={sectionItems.value}
        sectionLinks={sectionItems.value.length > 0
          ? []
          : navItems.value}
        onNavigate={requestClose}
        onClose={requestClose}
      />
    )
  },
})
