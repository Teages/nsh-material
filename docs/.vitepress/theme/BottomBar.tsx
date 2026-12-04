/**
 * The compact (<600px) navigation bar: a fixed `MNavigationBar` along the
 * bottom of the window holding home and the three catalog sections. The active
 * destination is the section the route belongs to, home on `/`, and none on a
 * path no destination claims.
 *
 * Shadow-DOM anchor clicks are handed to VitePress's router so navigation stays
 * SPA while preserving native `href` semantics. Re-tapping the already-active
 * section emits `openSection` to open the compact browse sheet directly to that
 * section in the thumb zone, while inactive destinations navigate normally.
 */
import type { DefaultTheme } from 'vitepress'
import { MNavigationBar, MNavigationBarItem } from 'material/vue'
import { useData, useRoute, useRouter, withBase } from 'vitepress'
import { computed, defineComponent } from 'vue'
import { HOME_ICON, HOME_SELECTED_ICON, sectionIconsFor } from './icons'
import {
  activeNavItem,
  interceptShadowLink,
  isCurrentPage,
  navLinksOf,
  normalizePath,
} from './site'

const HOME_LABEL = 'Home'

export default defineComponent({
  name: 'NshBottomBar',
  emits: ['openSection'],
  setup(_props, { emit }) {
    const { theme } = useData<DefaultTheme.Config>()
    const route = useRoute()
    const router = useRouter()

    const navItems = computed(() => navLinksOf(theme.value.nav))
    const navLabel = computed(() => theme.value.navMenuLabel ?? 'Primary navigation')
    const homeValue = computed(() => normalizePath(withBase('/')))
    const activeValue = computed(() => {
      const current = activeNavItem(navItems.value, route.path)
      if (current)
        return normalizePath(withBase(current.link))
      return isCurrentPage(route.path, homeValue.value)
        ? homeValue.value
        : ''
    })

    const onClick = (event: MouseEvent) => {
      interceptShadowLink(event, (href) => {
        const target = normalizePath(href)
        if (target !== homeValue.value && target === activeValue.value) {
          emit('openSection', target)
          return
        }
        router.go(href)
      })
    }

    return () => (
      <MNavigationBar
        class="nsh-bottombar"
        itemLayout="vertical"
        ariaLabel={navLabel.value}
        value={activeValue.value}
        onClick={onClick}
      >
        <MNavigationBarItem
          value={homeValue.value}
          label={HOME_LABEL}
          href={withBase('/')}
          icon={HOME_ICON}
          selectedIcon={HOME_SELECTED_ICON}
        />
        {navItems.value.map((item) => {
          const icons = sectionIconsFor(normalizePath(item.link))
          return (
            <MNavigationBarItem
              key={item.link}
              value={normalizePath(withBase(item.link))}
              label={item.text}
              href={withBase(item.link)}
              icon={icons.icon}
              selectedIcon={icons.selectedIcon}
            />
          )
        })}
      </MNavigationBar>
    )
  },
})
