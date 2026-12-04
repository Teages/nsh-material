/**
 * The compact (<600px) navigation: a modal Material navigation drawer holding
 * the three section links above the current section's groups and pages, so a
 * reader on a component page reaches any other component without returning to
 * a section index first. It sits beside the bottom bar, which only reaches the
 * section indexes.
 *
 * The drawer renders as a `<dialog>` in the browser's top layer (with the
 * backdrop as its scrim), so it stacks above the fixed app bar and bottom bar
 * whatever their `z-index` is. It closes itself on Escape and on a scrim click
 * and reports it through `close`. Shadow-DOM anchor clicks are handed to
 * VitePress's router so navigation stays SPA while preserving native `href`
 * semantics.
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
    const menuLabel = computed(() => theme.value.sidebarMenuLabel ?? 'Menu')
    const sectionsLabel = computed(() => theme.value.navMenuLabel ?? 'Main Navigation')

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
        ariaLabel={menuLabel.value}
        value={normalizePath(route.path)}
        onClick={onDrawerClick}
        onClose={() => {
          emit('close')
          return true
        }}
      >
        <MNavigationDrawerItem key="sections" type="section" label={sectionsLabel.value} />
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
