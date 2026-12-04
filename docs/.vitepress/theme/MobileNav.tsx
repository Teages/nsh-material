/**
 * Compact (<600px) catalog browse sheet — behavioral design summary:
 *
 * 1. Trigger: AppBar leading menu `MIconButton` (`aria-controls="nsh-mobile-menu"`,
 *    `aria-expanded`) is the primary entry on every page (including Home/404);
 *    re-tapping the already-active section in `BottomBar` also opens this sheet
 *    directly to that section in the thumb zone, while inactive `BottomBar`
 *    destinations keep normal SPA navigation.
 * 2. Form: Modal `MBottomSheet` (`modal`, native top-layer `<dialog>`) instead
 *    of a modal `MNavigationDrawer`. M3 Navigation Drawer guidelines warn
 *    against pairing a drawer with a bottom `NavigationBar`, and M3 Bottom
 *    Sheets recommend a modal bottom sheet for long mobile menus. Opens at the
 *    50% M3 peek height and expands to full screen via drag handle / flick.
 * 3. Hierarchy: Pinned header (`<h2>` + close `MIconButton`) and `MTabs`
 *    (`Foundations` / `Styles` / `Components`) switch sections in-place without
 *    navigating away; each section shows `<Section> overview` plus collapsible
 *    accordion groups (`MNavigationDrawerItem` nested groups with count badge)
 *    instead of a 49-item flat wall. Current section opens first with only the
 *    active page's group expanded (small sections <=8 items expand all).
 * 4. Motion & gestures: Uses `MBottomSheet`'s built-in M3 spring motion,
 *    pointer drag-handle resize/dismiss with velocity flicks, and single-pointer
 *    + Space/Enter height cycling on the drag handle; `material` and `theme.css`
 *    disable transitions under `prefers-reduced-motion: reduce`.
 * 5. Layering: Top-layer `<dialog>` + 32% `--mtrl-sys-color-scrim` `::backdrop`
 *    covers and inerts both `AppBar` and `BottomBar` while open (no dual
 *    competing bottom section switchers).
 * 6. Accessibility: Native modal `<dialog>` (`aria-label`), `<h2>` title,
 *    explicit close `MIconButton` for full-height state, `MBottomSheet`'s
 *    shadow-aware `Tab`/`Shift+Tab` trap + focus restoration to trigger, and
 *    `inert` on the host while closed (workaround: `material@3.16.18`'s
 *    `MBottomSheet` toggles `aria-hidden` when hidden without setting `inert`).
 * 7. Desktop consistency: Shares `SectionNavList` (`MNavigationDrawer` +
 *    `normalizePath` active rule + `interceptShadowLink`) with `SectionDrawer`.
 */
import type { DefaultTheme } from 'vitepress'
import { MBottomSheet, MIconButton, MTab, MTabs } from 'material/vue'
import { inBrowser, useData, useRoute } from 'vitepress'
import { computed, defineComponent, nextTick, ref, watch } from 'vue'
import { CLOSE_ICON } from './icons'
import SectionNavList from './SectionNavList'
import { activeNavItem, navLinksOf, normalizePath, sidebarFor } from './site'

export default defineComponent({
  name: 'NshMobileNav',
  props: {
    open: { type: Boolean, default: false },
    initialSection: { type: String, default: '' },
  },
  emits: ['close'],
  setup(props, { emit }) {
    const { theme } = useData<DefaultTheme.Config>()
    const route = useRoute()

    const navItems = computed(() => navLinksOf(theme.value.nav))
    const menuLabel = computed(() => theme.value.sidebarMenuLabel ?? 'Browse documentation')
    const sectionsLabel = computed(() => theme.value.navMenuLabel ?? 'Catalog sections')

    const resolveSection = (preferred?: string): string => {
      const items = navItems.value
      if (preferred) {
        const match = items.find(item => normalizePath(item.link) === normalizePath(preferred))
        if (match)
          return normalizePath(match.link)
      }
      const current = activeNavItem(items, route.path)
      if (current)
        return normalizePath(current.link)
      return items[0]
        ? normalizePath(items[0].link)
        : ''
    }

    const selectedSectionLink = ref(resolveSection(props.initialSection))
    const scrollContainer = ref<HTMLElement | null>(null)

    const selectedNav = computed(() => (
      navItems.value.find(item => normalizePath(item.link) === selectedSectionLink.value)
      ?? navItems.value[0]
    ))

    const selectedSidebar = computed<DefaultTheme.SidebarItem[]>(() => {
      if (!selectedNav.value)
        return []
      return sidebarFor(theme.value.sidebar, selectedNav.value.link)
    })

    const overviewLink = computed(() => selectedNav.value
      ? { text: `${selectedNav.value.text} overview`, link: selectedNav.value.link }
      : null)

    const scrollActiveIntoView = () => {
      if (!inBrowser)
        return
      nextTick(() => {
        requestAnimationFrame(() => {
          const drawer = scrollContainer.value?.querySelector('m-navigation-drawer')
          const active = drawer?.shadowRoot?.querySelector<HTMLElement>('[aria-current="page"]')
          active?.scrollIntoView({ block: 'nearest' })
        })
      })
    }

    watch(() => props.open, (isOpen) => {
      if (isOpen) {
        selectedSectionLink.value = resolveSection(props.initialSection)
        scrollActiveIntoView()
      }
    })

    watch(() => props.initialSection, (next) => {
      if (props.open && next) {
        selectedSectionLink.value = resolveSection(next)
        scrollActiveIntoView()
      }
    })

    const requestClose = () => {
      if (props.open)
        emit('close')
    }

    return () => (
      <MBottomSheet
        id="nsh-mobile-menu"
        class="nsh-mobile-sheet"
        open={props.open}
        modal
        ariaLabel={menuLabel.value}
        inert={!props.open || undefined}
        onClose={() => {
          requestClose()
          return true
        }}
      >
        <div class="nsh-mobile-sheet__body">
          <div class="nsh-mobile-sheet__top">
            <div class="nsh-mobile-sheet__header">
              <h2 class="nsh-mobile-sheet__title mtrl-title-medium">
                {menuLabel.value}
              </h2>
              <MIconButton
                class="nsh-mobile-sheet__close"
                variant="standard"
                icon={CLOSE_ICON}
                ariaLabel="Close navigation"
                onClick={requestClose}
              />
            </div>
            {navItems.value.length > 0 && (
              <MTabs
                class="nsh-mobile-sheet__tabs"
                variant="primary"
                value={selectedSectionLink.value}
                ariaLabel={sectionsLabel.value}
                onChange={(event) => {
                  if (event.detail.value)
                    selectedSectionLink.value = event.detail.value
                  return true
                }}
              >
                {navItems.value.map(item => (
                  <MTab
                    key={item.link}
                    value={normalizePath(item.link)}
                    label={item.text}
                  />
                ))}
              </MTabs>
            )}
          </div>
          <div ref={scrollContainer} class="nsh-mobile-sheet__scroll">
            <SectionNavList
              key={selectedSectionLink.value}
              class="nsh-mobile-sheet__drawer"
              items={selectedSidebar.value}
              overviewLink={overviewLink.value}
              collapsibleGroups
              ariaLabel={selectedNav.value?.text ?? menuLabel.value}
              onNavigate={requestClose}
            />
          </div>
        </div>
      </MBottomSheet>
    )
  },
})
