/**
 * The top bar: the site title, the section links, the social link and the
 * appearance switch. MAppBar's headline is plain text and its slots are
 * leading/trailing, so it cannot hold a title link and the section links
 * inline: the bar is a semantic header styled from the tokens, and only its
 * buttons are material components.
 */
import type { DefaultTheme } from 'vitepress'
import { MIconButton } from 'material/vue'
import { useData, useRoute, withBase } from 'vitepress'
import { computed, defineComponent } from 'vue'
import { isNavActive } from './site'

const MENU_ICON = '<svg viewBox="0 0 24 24" width="24" height="24" aria-hidden="true"><path fill="currentColor" d="M3 6h18v2H3V6zm0 5h18v2H3v-2zm0 5h18v2H3v-2z"/></svg>'
const SUN_ICON = '<svg viewBox="0 0 24 24" width="24" height="24" aria-hidden="true"><path fill="currentColor" d="M12 7a5 5 0 1 0 0 10 5 5 0 0 0 0-10zm0-5h1v3h-2V2h1zm0 17h1v3h-2v-3h1zM2 11h3v2H2v-2zm17 0h3v2h-3v-2zM4.2 5.6l1.4-1.4 2.1 2.1-1.4 1.4-2.1-2.1zm12.1 12.1 1.4-1.4 2.1 2.1-1.4 1.4-2.1-2.1zM5.6 19.8l-1.4-1.4 2.1-2.1 1.4 1.4-2.1 2.1zM17.7 7.7 16.3 6.3l2.1-2.1 1.4 1.4-2.1 2.1z"/></svg>'
const MOON_ICON = '<svg viewBox="0 0 24 24" width="24" height="24" aria-hidden="true"><path fill="currentColor" d="M12 3a9 9 0 1 0 9 9c0-.46-.04-.92-.1-1.36A5.39 5.39 0 0 1 16 13a5.39 5.39 0 0 1-5.36-5.36A5.4 5.4 0 0 1 12 3z"/></svg>'

function GithubMark() {
  return (
    <svg viewBox="0 0 24 24" width="24" height="24" aria-hidden="true">
      <path
        fill="currentColor"
        d="M12 .5A11.5 11.5 0 0 0 .5 12a11.5 11.5 0 0 0 7.86 10.92c.58.1.79-.25.79-.56v-2c-3.2.7-3.88-1.37-3.88-1.37-.53-1.33-1.28-1.69-1.28-1.69-1.05-.71.08-.7.08-.7 1.16.08 1.77 1.19 1.77 1.19 1.03 1.77 2.7 1.26 3.36.96.1-.75.4-1.26.73-1.55-2.56-.29-5.25-1.28-5.25-5.7 0-1.26.45-2.29 1.19-3.1-.12-.29-.52-1.46.11-3.05 0 0 .97-.31 3.18 1.18a11 11 0 0 1 5.8 0c2.2-1.49 3.17-1.18 3.17-1.18.63 1.59.23 2.76.11 3.05.74.81 1.19 1.84 1.19 3.1 0 4.43-2.7 5.4-5.27 5.69.41.36.78 1.06.78 2.14v3.17c0 .31.21.67.8.56A11.5 11.5 0 0 0 23.5 12 11.5 11.5 0 0 0 12 .5z"
      />
    </svg>
  )
}

export default defineComponent({
  name: 'NshTopBar',
  props: {
    menuOpen: { type: Boolean, default: false },
  },
  emits: ['toggleMenu'],
  setup(props, { emit }) {
    const { theme, site, isDark } = useData<DefaultTheme.Config>()
    const route = useRoute()
    const title = computed(() => theme.value.siteTitle === false
      ? ''
      : theme.value.siteTitle ?? site.value.title)
    const navItems = computed(() => (theme.value.nav ?? []).flatMap((item) => {
      if (!('link' in item) || typeof item.link !== 'string')
        return []
      return [
        { text: item.text, link: item.link, activeMatch: item.activeMatch },
      ]
    }))
    const socialLinks = computed(() => theme.value.socialLinks ?? [])
    const darkLabel = computed(() => theme.value.darkModeSwitchLabel ?? 'Appearance')
    const darkTitle = computed(() => isDark.value
      ? theme.value.lightModeSwitchTitle ?? 'Switch to light theme'
      : theme.value.darkModeSwitchTitle ?? 'Switch to dark theme')

    return () => (
      <header class="nsh-topbar">
        {title.value
          ? <a class="nsh-topbar__title mtrl-title-large" href={withBase('/')}>{title.value}</a>
          : null}
        <nav class="nsh-topbar__nav" aria-label={theme.value.navMenuLabel ?? 'Main Navigation'}>
          {navItems.value.map(item => (
            <a
              class="nsh-nav-link mtrl-label-large"
              href={withBase(item.link)}
              aria-current={isNavActive(route.path, item.link, item.activeMatch)
                ? 'page'
                : undefined}
            >
              {item.text}
            </a>
          ))}
        </nav>
        <div class="nsh-topbar__actions">
          {socialLinks.value.map(link => (
            <a
              class="nsh-social-link"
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
                    <span class="nsh-social-link__icon" aria-hidden="true">{typeof link.icon === 'string'
                      ? link.icon
                      : ''}
                    </span>
                  )}
            </a>
          ))}
          <MIconButton
            class="nsh-topbar__dark"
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
          <MIconButton
            class="nsh-topbar__menu"
            variant="standard"
            icon={MENU_ICON}
            ariaLabel={theme.value.mobileMenuLabel ?? 'Menu'}
            ariaExpanded={props.menuOpen ? 'true' : 'false'}
            ariaControls="nsh-mobile-menu"
            onClick={() => emit('toggleMenu')}
          />
        </div>
      </header>
    )
  },
})
