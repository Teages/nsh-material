/**
 * The compact/medium (<840px) navigation: a modal Material navigation drawer
 * holding the three section links and the current section's sidebar groups.
 * The drawer closes itself on Escape and on a scrim click and reports it
 * through `close`. Shadow-DOM anchor clicks are handed to VitePress's router
 * so navigation stays SPA while preserving native `href` semantics.
 */
import type { DefaultTheme } from 'vitepress'
import type { PropType } from 'vue'
import { MNavigationDrawer, MNavigationDrawerItem } from 'material/vue'
import { useData, useRoute, useRouter, withBase } from 'vitepress'
import { computed, defineComponent } from 'vue'
import { interceptShadowLink, navLinksOf, normalizePath } from './site'

export default defineComponent({
  name: 'NshMobileNav',
  props: {
    open: { type: Boolean, default: false },
    items: {
      type: Array as PropType<DefaultTheme.SidebarItem[]>,
      default: () => [],
    },
  },
  emits: ['close'],
  setup(props, { emit }) {
    const { theme, site } = useData<DefaultTheme.Config>()
    const route = useRoute()
    const router = useRouter()
    const navItems = computed(() => navLinksOf(theme.value.nav))
    const headline = computed(() => theme.value.siteTitle === false
      ? site.value.title
      : theme.value.siteTitle ?? site.value.title)
    const navLabel = computed(() => theme.value.navMenuLabel ?? 'Main Navigation')
    const sidebarLabel = computed(() => theme.value.sidebarMenuLabel ?? 'Sidebar Navigation')

    const onDrawerClick = (event: MouseEvent) => {
      if (interceptShadowLink(event, (href) => {
        router.go(href)
      })) {
        emit('close')
      }
    }

    return () => (
      <MNavigationDrawer
        id="nsh-mobile-menu"
        open={props.open}
        modal
        position="start"
        headline={headline.value}
        ariaLabel={sidebarLabel.value}
        value={normalizePath(route.path)}
        onClick={onDrawerClick}
        onClose={() => {
          emit('close')
          return true
        }}
      >
        <MNavigationDrawerItem key="nav-section" type="section" label={navLabel.value} />
        {navItems.value.map(item => (
          <MNavigationDrawerItem
            key={item.link}
            value={normalizePath(withBase(item.link))}
            label={item.text}
            href={withBase(item.link)}
          />
        ))}
        {props.items.map(group => [
          group.text
            ? <MNavigationDrawerItem key={`group-${group.text}`} type="section" label={group.text} />
            : null,
          ...(group.items ?? []).map(item => item.link
            ? (
                <MNavigationDrawerItem
                  key={item.link}
                  value={normalizePath(withBase(item.link))}
                  label={item.text}
                  href={withBase(item.link)}
                />
              )
            : null),
        ])}
      </MNavigationDrawer>
    )
  },
})
