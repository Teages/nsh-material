/**
 * Shared navigation drawer list rendered by both the desktop flyout
 * (`SectionDrawer`, standard always-open drawer) and the compact (<600px)
 * side drawer (`MobileNav`, modal top-layer `<dialog>`).
 *
 * Centralizing the `MNavigationDrawer` declaration tree keeps flat group
 * rendering, active-page matching (`normalizePath(withBase(...))`),
 * `aria-current="page"` semantics, and SPA shadow-DOM anchor interception
 * identical across breakpoints. When a route has no active section (such as
 * Home or 404), `sectionLinks` renders the top-level section overview instead.
 */
import type { DefaultTheme } from 'vitepress'
import type { PropType } from 'vue'
import type { NavLink } from './site'
import { MNavigationDrawer, MNavigationDrawerItem } from 'material/vue'
import { useRoute, useRouter, withBase } from 'vitepress'
import { computed, defineComponent } from 'vue'
import { sectionIconsFor } from './icons'
import { interceptShadowLink, normalizePath } from './site'

export default defineComponent({
  name: 'NshSectionNavList',
  props: {
    id: { type: String, default: undefined },
    items: {
      type: Array as PropType<DefaultTheme.SidebarItem[]>,
      default: () => [],
    },
    sectionLinks: {
      type: Array as PropType<NavLink[]>,
      default: () => [],
    },
    open: { type: Boolean, default: true },
    modal: { type: Boolean, default: false },
    position: { type: String as PropType<'start' | 'end'>, default: 'start' },
    dense: { type: Boolean, default: true },
    width: { type: String, default: undefined },
    headline: { type: String, default: '' },
    ariaLabel: { type: String, default: 'Section navigation' },
  },
  emits: ['navigate', 'close'],
  setup(props, { emit }) {
    const route = useRoute()
    const router = useRouter()

    const activePath = computed(() => normalizePath(route.path))

    const onDrawerClick = (event: MouseEvent) => {
      if (interceptShadowLink(event, (href) => {
        router.go(href)
      })) {
        emit('navigate')
      }
    }

    return () => (
      <MNavigationDrawer
        id={props.id}
        class={['nsh-nav-list', props.items.length > 0 && 'nsh-nav-list--grouped']}
        open={props.open}
        modal={props.modal || undefined}
        position={props.modal ? props.position : undefined}
        dense={props.dense || undefined}
        width={props.width || undefined}
        headline={props.headline || undefined}
        ariaLabel={props.ariaLabel}
        value={activePath.value}
        inert={props.modal && !props.open
          ? true
          : undefined}
        onClick={onDrawerClick}
        onClose={props.modal
          ? () => {
              if (props.open)
                emit('close')
              return true
            }
          : undefined}
      >
        {props.items.length > 0
          ? props.items.map((group) => {
              const groupItems = (group.items ?? []).filter(
                (item): item is DefaultTheme.SidebarItem & { link: string } => Boolean(item.link),
              )
              return [
                group.text
                  ? <MNavigationDrawerItem key={`group-${group.text}`} type="section" label={group.text} />
                  : null,
                group.link && groupItems.length === 0
                  ? (
                      <MNavigationDrawerItem
                        key={group.link}
                        value={normalizePath(withBase(group.link))}
                        label={group.text}
                        href={withBase(group.link)}
                      />
                    )
                  : null,
                ...groupItems.map(item => (
                  <MNavigationDrawerItem
                    key={item.link}
                    value={normalizePath(withBase(item.link))}
                    label={item.text}
                    href={withBase(item.link)}
                  />
                )),
              ]
            })
          : props.sectionLinks.map((section) => {
              const normalized = normalizePath(section.link)
              const icons = sectionIconsFor(normalized)
              return (
                <MNavigationDrawerItem
                  key={section.link}
                  value={normalizePath(withBase(section.link))}
                  label={section.text}
                  href={withBase(section.link)}
                  icon={icons.icon}
                  selectedIcon={icons.selectedIcon}
                />
              )
            })}
      </MNavigationDrawer>
    )
  },
})
