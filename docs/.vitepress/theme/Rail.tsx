/**
 * The primary navigation rail (shown at >=600px): fixed 80px rail built on
 * Material's `MNavigationRail` (with `::part()` overrides matching md3.io's
 * centered 80px layout), topped by the site mark, listing the catalog
 * sections, and footed by appearance toggle + GitHub link.
 *
 * The rail has no drawer toggle and is presentational: `Layout` owns the
 * interaction on `#nsh-primary-rail` (hovering a section opens the section
 * drawer as a flyout, clicks are routed through VitePress's SPA router,
 * ArrowRight moves focus into the drawer), because the anchors live in
 * `MNavigationRail`'s Shadow DOM while the drawer state belongs to the layout.
 *
 * `MNavigationRail` has no bottom footer slot, so the outer `<aside>` holds
 * the rail above a `margin-block-start: auto` action stack. `MIconButton` has
 * no `href`, so the brand home link and social links are token-styled anchors.
 */
import type { DefaultTheme } from 'vitepress'
import { MIconButton, MNavigationRail, MNavigationRailItem } from 'material/vue'
import { useData, useRoute, withBase } from 'vitepress'
import { computed, defineComponent, onMounted, ref } from 'vue'
import {
  BrandMark,
  GithubMark,
  MOON_ICON,
  SEARCH_ICON,
  sectionIconsFor,
  SUN_ICON,
} from './icons'
import {
  activeNavItem,
  isCurrentPage,
  navLinksOf,
  normalizePath,
  searchShortcut,
} from './site'

export default defineComponent({
  name: 'NshRail',
  emits: ['search'],
  setup(_props, { emit }) {
    const { theme, site, isDark } = useData<DefaultTheme.Config>()
    const route = useRoute()

    const title = computed(() => theme.value.siteTitle === false
      ? site.value.title
      : theme.value.siteTitle ?? site.value.title)
    const navItems = computed(() => navLinksOf(theme.value.nav))
    const activeValue = computed(() => {
      const current = activeNavItem(navItems.value, route.path)
      return current
        ? normalizePath(withBase(current.link))
        : ''
    })
    const socialLinks = computed(() => theme.value.socialLinks ?? [])
    const darkLabel = computed(() => theme.value.darkModeSwitchLabel ?? 'Appearance')
    const darkTitle = computed(() => isDark.value
      ? theme.value.lightModeSwitchTitle ?? 'Switch to light theme'
      : theme.value.darkModeSwitchTitle ?? 'Switch to dark theme')
    const searchTitle = ref('Search (Ctrl K)')
    // Read after mount: the server has no platform to ask, and hydration must match its text.
    onMounted(() => {
      searchTitle.value = `Search (${searchShortcut()})`
    })

    return () => (
      <aside id="nsh-primary-rail" class="nsh-rail" aria-label={theme.value.navMenuLabel ?? 'Primary navigation'}>
        <MNavigationRail
          class="nsh-rail__nav"
          noToggle
          ariaLabel={theme.value.navMenuLabel ?? 'Primary navigation'}
          value={activeValue.value}
          v-slots={{
            header: () => (
              <div class="nsh-rail__top">
                <a
                  class="nsh-rail__brand"
                  href={withBase('/')}
                  aria-label={`${title.value}, home`}
                  title={title.value}
                  aria-current={isCurrentPage(route.path, withBase('/'))
                    ? 'page'
                    : undefined}
                >
                  <BrandMark />
                </a>
                <MIconButton
                  class="nsh-rail__search"
                  variant="standard"
                  icon={SEARCH_ICON}
                  ariaLabel="Search documentation"
                  title={searchTitle.value}
                  onClick={() => emit('search')}
                />
              </div>
            ),
            default: () => navItems.value.map((item) => {
              const normalized = normalizePath(item.link)
              // `data-id` on the Shadow DOM anchor; `Layout` matches it back to the section.
              const value = normalizePath(withBase(item.link))
              const icons = sectionIconsFor(normalized)
              return (
                <MNavigationRailItem
                  key={item.link}
                  value={value}
                  label={item.text}
                  href={withBase(item.link)}
                  icon={icons.icon}
                  selectedIcon={icons.selectedIcon}
                />
              )
            }),
          }}
        />
        <div class="nsh-rail__bottom">
          <MIconButton
            class="nsh-rail__dark"
            variant="standard"
            toggle
            selected={isDark.value}
            icon={SUN_ICON}
            selectedIcon={MOON_ICON}
            ariaLabel={darkLabel.value}
            title={darkTitle.value}
            onChange={(event) => {
              isDark.value = event.detail.selected
              return true
            }}
          />
          {socialLinks.value.map(link => (
            <a
              key={link.link}
              class="nsh-icon-link"
              href={link.link}
              target={link.target ?? '_blank'}
              rel="noreferrer"
              aria-label={link.ariaLabel ?? (typeof link.icon === 'string'
                ? link.icon
                : 'Social link')}
            >
              {link.icon === 'github'
                ? <GithubMark />
                : (
                    <span class="nsh-icon-link__text mtrl-label-medium" aria-hidden="true">
                      {typeof link.icon === 'string'
                        ? link.icon
                        : ''}
                    </span>
                  )}
            </a>
          ))}
        </div>
      </aside>
    )
  },
})
