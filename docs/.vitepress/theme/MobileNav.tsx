import type { DefaultTheme } from 'vitepress'
/**
 * The narrow-screen navigation: a modal material navigation drawer holding the
 * section links and the current section's sidebar groups. The drawer closes
 * itself on Escape and on a scrim click and reports it through `close`.
 */
import type { PropType } from 'vue'
import { MNavigationDrawer, MNavigationDrawerItem } from 'material/vue'
import { useData, useRoute, withBase } from 'vitepress'
import { computed, defineComponent } from 'vue'
import { normalizePath } from './site'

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
    const navItems = computed(() => (theme.value.nav ?? []).flatMap((item) => {
      if (!('link' in item) || typeof item.link !== 'string')
        return []
      return [
        { text: item.text, link: item.link },
      ]
    }))
    const headline = computed(() => theme.value.siteTitle === false
      ? site.value.title
      : theme.value.siteTitle ?? site.value.title)
    const navLabel = computed(() => theme.value.navMenuLabel ?? 'Main Navigation')
    const sidebarLabel = computed(() => theme.value.sidebarMenuLabel ?? 'Sidebar Navigation')

    return () => (
      <MNavigationDrawer
        id="nsh-mobile-menu"
        open={props.open}
        modal
        position="start"
        headline={headline.value}
        ariaLabel={sidebarLabel.value}
        defaultValue={normalizePath(route.path)}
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
