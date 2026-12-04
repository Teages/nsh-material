/**
 * The primary navigation rail (shown at >=600px): fixed 80px rail built on
 * Material's `MNavigationRail` (with `::part()` overrides matching md3.io's
 * centered 80px layout), topped by the site mark and drawer toggle, listing
 * the three catalog sections, and footed by appearance toggle + GitHub link.
 *
 * `MNavigationRail` has no bottom footer slot, so the outer `<aside>` holds
 * the rail above a `margin-block-start: auto` action stack. `MIconButton` has
 * no `href`, so the brand home link and social links are token-styled anchors.
 */
import type { DefaultTheme } from 'vitepress'
import { MIconButton, MNavigationRail, MNavigationRailItem } from 'material/vue'
import { useData, useRoute, useRouter, withBase } from 'vitepress'
import { computed, defineComponent } from 'vue'
import {
  BrandMark,
  GithubMark,
  MENU_ICON,
  MENU_OPEN_ICON,
  MOON_ICON,
  sectionIconsFor,
  SUN_ICON,
} from './icons'
import {
  activeNavItem,
  interceptShadowLink,
  isCurrentPage,
  navLinksOf,
  normalizePath,
} from './site'

export default defineComponent({
  name: 'NshRail',
  props: {
    hasSidebar: { type: Boolean, default: false },
    mobileMenuOpen: { type: Boolean, default: false },
    drawerOpen: { type: Boolean, default: false },
  },
  emits: ['toggleMobileMenu', 'toggleDrawer'],
  setup(props, { emit }) {
    const { theme, site, isDark } = useData<DefaultTheme.Config>()
    const route = useRoute()
    const router = useRouter()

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
    const menuLabel = computed(() => theme.value.sidebarMenuLabel ?? 'Section navigation')

    const onRailClick = (event: MouseEvent) => {
      interceptShadowLink(event, (href) => {
        router.go(href)
      })
    }

    return () => (
      <aside id="nsh-primary-rail" class="nsh-rail" aria-label={theme.value.navMenuLabel ?? 'Primary navigation'}>
        <MNavigationRail
          class="nsh-rail__nav"
          noToggle
          ariaLabel={theme.value.navMenuLabel ?? 'Primary navigation'}
          value={activeValue.value}
          onClick={onRailClick}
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
                  class="nsh-rail__menu nsh-rail__menu--medium"
                  variant="standard"
                  icon={MENU_ICON}
                  ariaLabel={theme.value.mobileMenuLabel ?? 'Menu'}
                  ariaExpanded={props.mobileMenuOpen ? 'true' : 'false'}
                  ariaControls="nsh-mobile-menu"
                  onClick={() => emit('toggleMobileMenu')}
                />
                {props.hasSidebar && (
                  <MIconButton
                    class="nsh-rail__menu nsh-rail__menu--drawer"
                    variant="standard"
                    icon={props.drawerOpen ? MENU_OPEN_ICON : MENU_ICON}
                    ariaLabel={props.drawerOpen
                      ? `Close ${menuLabel.value}`
                      : `Open ${menuLabel.value}`}
                    ariaExpanded={props.drawerOpen ? 'true' : 'false'}
                    ariaControls="nsh-section-drawer"
                    onClick={() => emit('toggleDrawer')}
                  />
                )}
              </div>
            ),
            default: () => navItems.value.map((item) => {
              const normalized = normalizePath(item.link)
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
