/**
 * The compact (<600px) top app bar: Material's `MAppBar` with the menu button
 * opening the modal side navigation drawer leading, the home link in the default
 * headline slot, and the appearance toggle + social links trailing. The bottom
 * bar beside it switches top-level sections (and re-tapping the active section
 * also opens the side drawer), while this button gives an explicit entry on
 * every page including Home and 404.
 *
 * `MIconButton` has no `href` prop, so external social links render as
 * token-styled semantic anchors sized to the same 40px touch target.
 */
import type { DefaultTheme } from 'vitepress'
import { MAppBar, MIconButton } from 'material/vue'
import { useData, withBase } from 'vitepress'
import { computed, defineComponent, onMounted, ref } from 'vue'
import { GithubMark, MENU_ICON, MENU_OPEN_ICON, MOON_ICON, SEARCH_ICON, SUN_ICON } from './icons'
import { searchShortcut } from './site'

export default defineComponent({
  name: 'NshAppBar',
  props: {
    menuOpen: { type: Boolean, default: false },
  },
  emits: ['toggleMenu', 'search'],
  setup(props, { emit }) {
    const { theme, site, isDark } = useData<DefaultTheme.Config>()
    const title = computed(() => theme.value.siteTitle === false
      ? ''
      : theme.value.siteTitle ?? site.value.title)
    const socialLinks = computed(() => theme.value.socialLinks ?? [])
    const darkLabel = computed(() => theme.value.darkModeSwitchLabel ?? 'Appearance')
    const darkTitle = computed(() => isDark.value
      ? theme.value.lightModeSwitchTitle ?? 'Switch to light theme'
      : theme.value.darkModeSwitchTitle ?? 'Switch to dark theme')
    const menuLabel = computed(() => theme.value.sidebarMenuLabel ?? 'Menu')
    const searchTitle = ref('Search (Ctrl K)')
    // Read after mount: the server has no platform to ask, and hydration must match its text.
    onMounted(() => {
      searchTitle.value = `Search (${searchShortcut()})`
    })

    return () => (
      <MAppBar
        class="nsh-appbar"
        noScroll
        ariaLabel={theme.value.navMenuLabel ?? 'Site header'}
        v-slots={{
          leading: () => (
            <MIconButton
              class="nsh-appbar__menu"
              variant="standard"
              icon={props.menuOpen ? MENU_OPEN_ICON : MENU_ICON}
              ariaLabel={menuLabel.value}
              ariaExpanded={props.menuOpen ? 'true' : 'false'}
              ariaControls="nsh-mobile-menu"
              onClick={() => emit('toggleMenu')}
            />
          ),
          default: () => title.value
            ? (
                <a class="nsh-appbar__title mtrl-title-large" href={withBase('/')}>
                  {title.value}
                </a>
              )
            : null,
          trailing: () => (
            <div class="nsh-appbar__actions">
              <MIconButton
                class="nsh-appbar__search"
                variant="standard"
                icon={SEARCH_ICON}
                ariaLabel="Search documentation"
                title={searchTitle.value}
                onClick={() => emit('search')}
              />
              <MIconButton
                class="nsh-appbar__dark"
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
          ),
        }}
      />
    )
  },
})
