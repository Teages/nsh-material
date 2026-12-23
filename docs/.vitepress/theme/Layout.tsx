/**
 * The site layout: M3 window-size-class chrome (compact top app bar + bottom
 * navigation bar + modal side navigation drawer below 600px, fixed left
 * navigation rail at >=600px whose section drawer opens as a flyout when a
 * section tab is hovered and docks permanently at >=1600px on documentation
 * pages) and the page body — 404, home or documentation.
 *
 * The compact modal drawer and the desktop section drawer are separate states.
 * The desktop drawer follows md3.io's rail: it has no toggle. The layout
 * watches the pointer and the focus over `#nsh-primary-rail`, opens the drawer
 * for the hovered section after a short delay, switches sections while it
 * stays open, and closes it once the pointer and the focus have left both the
 * rail and the drawer. The drawer is mounted on every page (Home and 404
 * included) so the rail behaves the same everywhere; where the route has a
 * sidebar at >=1600px it docks instead, and hovering another section lifts it
 * into an elevated preview that falls back to the active section on leave.
 *
 * The appearance lives in one place: VitePress's `isDark` is the only source,
 * and it is mirrored onto `<html data-theme-mode>` so the material theme's
 * explicit dark branch (not the system preference) paints the page.
 */
import type { DefaultTheme } from 'vitepress'
import type { ComponentPublicInstance } from 'vue'
import type { SearchModalApi } from './SearchModal'
import type { NavLink } from './site'
import { inBrowser, useData, useRoute, useRouter, withBase } from 'vitepress'
import { computed, defineComponent, nextTick, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import AppBar from './AppBar'
import BottomBar from './BottomBar'
import DocLayout from './DocLayout'
import HomeLayout from './HomeLayout'
import MobileNav from './MobileNav'
import NotFound from './NotFound'
import Rail from './Rail'
import SearchModal from './SearchModal'
import SectionDrawer from './SectionDrawer'
import { activeNavItem, interceptShadowLink, isCurrentPage, navLinksOf, normalizePath, sidebarFor } from './site'

/** How long a section tab is hovered before its drawer opens. */
const HOVER_OPEN_DELAY = 140

/** How long after the pointer and the focus have left rail + drawer before the drawer closes. */
const LEAVE_CLOSE_DELAY = 160

/** The root element of a single-root component. */
function elementOf(instance: ComponentPublicInstance | null): HTMLElement | null {
  return instance?.$el ?? null
}

/**
 * Whether `node` sits inside `container`. A node inside a Shadow DOM is
 * compared through its host, as `Node.contains()` does not cross shadow trees.
 */
function containsNode(container: HTMLElement | null, node: Node | null): boolean {
  if (!container || !node)
    return false
  const root = node.getRootNode()
  return container.contains(root instanceof ShadowRoot
    ? root.host
    : node)
}

/** The focused element, one Shadow DOM level deep (where the rail and drawer anchors live). */
function deepActiveElement(): Element | null {
  return document.activeElement?.shadowRoot?.activeElement ?? document.activeElement
}

export default defineComponent({
  name: 'NshLayout',
  setup() {
    const { theme, page, frontmatter, isDark } = useData<DefaultTheme.Config>()
    const route = useRoute()
    const router = useRouter()
    const railRef = ref<ComponentPublicInstance | null>(null)
    /** The site search, opened by the rail's and the app bar's search buttons. */
    const searchRef = ref<SearchModalApi | null>(null)
    const openSearch = () => searchRef.value?.open()
    const drawerRef = ref<ComponentPublicInstance | null>(null)
    const mobileMenuOpen = ref(false)
    const mobileMenuSection = ref('')
    /** The section the pointer or the keyboard opened the drawer on, as a normalized section link. */
    const previewSection = ref<string | null>(null)
    // Read on mount only: SSR and the hydration render agree on `false`, so
    // the drawer's `inert` attribute never mismatches at >=1600px.
    const isWideDesktop = ref(false)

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
    const sectionKeyOf = (item: NavLink) => normalizePath(item.link)
    /** The sections whose link selects a sidebar, in rail order. */
    const drawerSections = computed(() => navItems.value.filter(
      item => sidebarFor(theme.value.sidebar, item.link).length > 0,
    ))
    const isDocked = computed(() => isWideDesktop.value && hasSidebar.value)
    const displayedSection = computed<NavLink | undefined>(() => {
      const previewed = previewSection.value === null
        ? undefined
        : drawerSections.value.find(item => sectionKeyOf(item) === previewSection.value)
      return previewed ?? (hasSidebar.value ? activeSection.value : undefined)
    })
    const drawerItems = computed<DefaultTheme.SidebarItem[]>(() => displayedSection.value
      ? sidebarFor(theme.value.sidebar, displayedSection.value.link)
      : [])
    const isPreviewing = computed(() => isDocked.value
      && previewSection.value !== null
      && activeSection.value !== undefined
      && previewSection.value !== sectionKeyOf(activeSection.value))
    const isFlyoutOpen = computed(() => !isDocked.value && previewSection.value !== null && drawerItems.value.length > 0)
    const isDrawerVisible = computed(() => isDocked.value || isFlyoutOpen.value)

    const openMobileMenu = (sectionLink?: string) => {
      mobileMenuSection.value = sectionLink
        ?? (activeSection.value
          ? sectionKeyOf(activeSection.value)
          : '')
      mobileMenuOpen.value = true
    }

    const railEl = () => elementOf(railRef.value)
    const drawerEl = () => elementOf(drawerRef.value)

    let openTimer: ReturnType<typeof setTimeout> | null = null
    let leaveTimer: ReturnType<typeof setTimeout> | null = null
    const cancelOpen = () => {
      if (openTimer !== null)
        clearTimeout(openTimer)
      openTimer = null
    }
    const cancelLeave = () => {
      if (leaveTimer !== null)
        clearTimeout(leaveTimer)
      leaveTimer = null
    }
    const clearTimers = () => {
      cancelOpen()
      cancelLeave()
    }

    let lastHoveredAnchor: HTMLAnchorElement | null = null
    let lastPointerType = 'mouse'
    let returnFocusAnchor: HTMLAnchorElement | null = null
    let suppressFocusOpen = false

    /** The `<a>` an event over the rail's Shadow DOM resolves to, if any. */
    const anchorOf = (event: Event) => event.composedPath().find(
      (node): node is HTMLAnchorElement => node instanceof HTMLAnchorElement,
    ) ?? null

    /** The drawer-bearing section a rail anchor stands for; its `data-id` is the item's `value`. */
    const sectionForAnchor = (anchor: HTMLAnchorElement | null) => {
      const id = anchor?.getAttribute('data-id')
      return id
        ? drawerSections.value.find(item => normalizePath(withBase(item.link)) === id)
        : undefined
    }

    /** The rail's Shadow DOM anchor of a section, where focus returns to after Escape. */
    const railAnchorFor = (key: string) => {
      const section = drawerSections.value.find(item => sectionKeyOf(item) === key)
      if (!section)
        return null
      const id = normalizePath(withBase(section.link))
      const anchors = railEl()
        ?.querySelector('m-navigation-rail')
        ?.shadowRoot
        ?.querySelectorAll<HTMLAnchorElement>('a[data-id]')
      return Array.from(anchors ?? []).find(anchor => anchor.dataset.id === id) ?? null
    }

    const focusInsideDrawer = () => containsNode(drawerEl(), deepActiveElement())

    const openSection = (key: string) => {
      clearTimers()
      previewSection.value = key
    }

    const closePreview = () => {
      clearTimers()
      // A pointer still resting on a section tab re-opens the drawer on its next move.
      lastHoveredAnchor = null
      previewSection.value = null
    }

    /** Closes the drawer once the pointer and the focus have left both the rail and the drawer. */
    const scheduleClose = () => {
      cancelLeave()
      leaveTimer = setTimeout(() => {
        leaveTimer = null
        if (
          (railEl()?.matches(':hover') && sectionForAnchor(lastHoveredAnchor))
          || drawerEl()?.matches(':hover')
          || focusInsideDrawer()
        ) {
          return
        }
        previewSection.value = null
      }, LEAVE_CLOSE_DELAY)
    }

    const onRailPointer = (event: PointerEvent) => {
      if (event.pointerType === 'touch')
        return
      const anchor = anchorOf(event)
      // `pointermove` repeats over the same anchor; rescheduling there would never let the open fire.
      if (anchor === lastHoveredAnchor)
        return
      lastHoveredAnchor = anchor
      const section = sectionForAnchor(anchor)
      if (!section) {
        // Brand mark, appearance toggle, social links or empty rail space.
        cancelOpen()
        scheduleClose()
        return
      }
      cancelLeave()
      const key = sectionKeyOf(section)
      // Docked, the drawer already lists the active section; floating, only a preview is shown.
      const shownKey = isDocked.value
        ? (displayedSection.value && sectionKeyOf(displayedSection.value))
        : previewSection.value
      if (shownKey === key)
        return
      cancelOpen()
      openTimer = setTimeout(() => {
        openTimer = null
        previewSection.value = key
      }, HOVER_OPEN_DELAY)
    }

    const onRailPointerLeave = (event: PointerEvent) => {
      if (event.pointerType === 'touch')
        return
      lastHoveredAnchor = null
      cancelOpen()
      scheduleClose()
    }

    const onRailPointerDown = (event: PointerEvent) => {
      lastPointerType = event.pointerType
    }

    const onDrawerPointerEnter = (event: PointerEvent) => {
      if (event.pointerType !== 'touch')
        cancelLeave()
    }

    const onDrawerPointerLeave = (event: PointerEvent) => {
      if (event.pointerType !== 'touch' && !focusInsideDrawer())
        scheduleClose()
    }

    const onRailClick = (event: MouseEvent) => {
      interceptShadowLink(event, (rawHref) => {
        const section = sectionForAnchor(anchorOf(event))
        const key = section
          ? sectionKeyOf(section)
          : null
        clearTimers()
        if (
          key !== null
          && lastPointerType === 'touch'
          && !isDocked.value
          && activeSection.value !== undefined
          && key === sectionKeyOf(activeSection.value)
        ) {
          // Touch cannot hover: tapping the active section tab again stands in for a toggle.
          previewSection.value = previewSection.value === key
            ? null
            : key
          return
        }
        if (isCurrentPage(route.path, rawHref)) {
          if (key !== null)
            previewSection.value = key
          return
        }
        router.go(rawHref)
      })
    }

    const onRailFocusIn = (event: Event) => {
      const anchor = anchorOf(event)
      const section = anchor && sectionForAnchor(anchor)
      if (suppressFocusOpen || !anchor || !section || !anchor.matches(':focus-visible'))
        return
      openSection(sectionKeyOf(section))
    }

    const onRailKeydown = (event: KeyboardEvent) => {
      if (event.key !== 'ArrowRight')
        return
      const anchor = anchorOf(event)
      const section = anchor && sectionForAnchor(anchor)
      if (!anchor || !section)
        return
      event.preventDefault()
      returnFocusAnchor = anchor
      openSection(sectionKeyOf(section))
      nextTick(() => {
        requestAnimationFrame(() => {
          drawerEl()
            ?.querySelector('m-navigation-drawer')
            ?.shadowRoot
            ?.querySelector<HTMLElement>('a, button')
            ?.focus()
        })
      })
    }

    const onFocusOut = (event: FocusEvent) => {
      const next = event.relatedTarget as Node | null
      if (containsNode(railEl(), next) || containsNode(drawerEl(), next))
        return
      scheduleClose()
    }

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key !== 'Escape' || (!isFlyoutOpen.value && !isPreviewing.value))
        return
      const restoreFocus = focusInsideDrawer()
      const shown = displayedSection.value
      closePreview()
      if (!restoreFocus)
        return
      const anchor = (shown && railAnchorFor(sectionKeyOf(shown))) || returnFocusAnchor
      if (!anchor)
        return
      suppressFocusOpen = true
      anchor.focus()
      suppressFocusOpen = false
    }

    const onPointerDown = (event: PointerEvent) => {
      const target = event.target as Node | null
      if (previewSection.value !== null && !containsNode(railEl(), target) && !containsNode(drawerEl(), target))
        closePreview()
    }

    if (inBrowser) {
      watch(isDark, (dark) => {
        document.documentElement.setAttribute('data-theme-mode', dark ? 'dark' : 'light')
      }, { immediate: true })

      // The compact modal drawer is hidden and unreachable from 600px; leaving
      // it open across the breakpoint would keep the top-layer modal active.
      const compact = window.matchMedia('(max-width: 599.98px)')
      const wideDesktop = window.matchMedia('(min-width: 1600px)')
      const onCompactChange = (event: MediaQueryListEvent) => {
        if (!event.matches)
          mobileMenuOpen.value = false
        closePreview()
      }
      const onWideDesktopChange = (event: MediaQueryListEvent) => {
        isWideDesktop.value = event.matches
        closePreview()
      }

      onMounted(() => {
        isWideDesktop.value = wideDesktop.matches
        const rail = railEl()
        const drawer = drawerEl()
        // Focus moving between two anchors inside the rail's Shadow DOM fires
        // `focusin` inside that shadow tree only (focus events whose target and
        // relatedTarget share a tree stop at its root), so the rail's own arrow
        // keys are observed there; focus entering from the light DOM reaches it too.
        const railShadow = rail?.querySelector('m-navigation-rail')?.shadowRoot
        rail?.addEventListener('pointerover', onRailPointer)
        rail?.addEventListener('pointermove', onRailPointer)
        rail?.addEventListener('pointerleave', onRailPointerLeave)
        rail?.addEventListener('pointerdown', onRailPointerDown)
        rail?.addEventListener('click', onRailClick)
        railShadow?.addEventListener('focusin', onRailFocusIn)
        rail?.addEventListener('focusout', onFocusOut)
        rail?.addEventListener('keydown', onRailKeydown)
        drawer?.addEventListener('pointerenter', onDrawerPointerEnter)
        drawer?.addEventListener('pointerleave', onDrawerPointerLeave)
        drawer?.addEventListener('focusout', onFocusOut)
        window.addEventListener('keydown', onKeyDown)
        document.addEventListener('pointerdown', onPointerDown)
        compact.addEventListener('change', onCompactChange)
        wideDesktop.addEventListener('change', onWideDesktopChange)
      })

      onBeforeUnmount(() => {
        clearTimers()
        const rail = railEl()
        const drawer = drawerEl()
        const railShadow = rail?.querySelector('m-navigation-rail')?.shadowRoot
        rail?.removeEventListener('pointerover', onRailPointer)
        rail?.removeEventListener('pointermove', onRailPointer)
        rail?.removeEventListener('pointerleave', onRailPointerLeave)
        rail?.removeEventListener('pointerdown', onRailPointerDown)
        rail?.removeEventListener('click', onRailClick)
        railShadow?.removeEventListener('focusin', onRailFocusIn)
        rail?.removeEventListener('focusout', onFocusOut)
        rail?.removeEventListener('keydown', onRailKeydown)
        drawer?.removeEventListener('pointerenter', onDrawerPointerEnter)
        drawer?.removeEventListener('pointerleave', onDrawerPointerLeave)
        drawer?.removeEventListener('focusout', onFocusOut)
        window.removeEventListener('keydown', onKeyDown)
        document.removeEventListener('pointerdown', onPointerDown)
        compact.removeEventListener('change', onCompactChange)
        wideDesktop.removeEventListener('change', onWideDesktopChange)
      })

      watch(() => route.path, () => {
        mobileMenuOpen.value = false
        closePreview()
      })
    }

    return () => (
      <div class={['nsh-app', hasSidebar.value && 'nsh-app--has-sidebar']}>
        <a class="nsh-skip-link mtrl-label-large" href="#main">{theme.value.skipToContentLabel ?? 'Skip to content'}</a>
        <AppBar
          menuOpen={mobileMenuOpen.value}
          onToggleMenu={() => {
            if (mobileMenuOpen.value)
              mobileMenuOpen.value = false
            else
              openMobileMenu()
          }}
          onSearch={openSearch}
        />
        <MobileNav
          open={mobileMenuOpen.value}
          section={mobileMenuSection.value}
          onClose={() => {
            mobileMenuOpen.value = false
          }}
        />
        <BottomBar
          onOpenSection={(section: string) => {
            openMobileMenu(section)
          }}
        />
        <Rail ref={railRef} onSearch={openSearch} />
        <SectionDrawer
          ref={drawerRef}
          open={isDrawerVisible.value}
          preview={isPreviewing.value}
          sectionKey={displayedSection.value
            ? sectionKeyOf(displayedSection.value)
            : ''}
          headline={displayedSection.value?.text ?? ''}
          items={drawerItems.value}
          onNavigate={closePreview}
        />
        <SearchModal ref={searchRef} />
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
