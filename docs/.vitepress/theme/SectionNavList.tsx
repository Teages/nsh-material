/**
 * Shared section sidebar list rendered by both the desktop flyout
 * (`SectionDrawer`, flat group headers) and the compact (<600px) browse sheet
 * (`MobileNav`, collapsible accordion groups with an overview link).
 *
 * Centralizing the `MNavigationDrawer` declaration tree keeps active-page
 * matching (`normalizePath(withBase(...))`), `aria-current="page"` semantics,
 * and SPA shadow-DOM anchor interception identical across breakpoints.
 */
import type { DefaultTheme } from 'vitepress'
import type { PropType } from 'vue'
import { MNavigationDrawer, MNavigationDrawerItem } from 'material/vue'
import { useRoute, useRouter, withBase } from 'vitepress'
import { computed, defineComponent } from 'vue'
import { interceptShadowLink, normalizePath } from './site'

export interface SectionOverviewLink {
  text: string
  link: string
}

export default defineComponent({
  name: 'NshSectionNavList',
  props: {
    items: {
      type: Array as PropType<DefaultTheme.SidebarItem[]>,
      default: () => [],
    },
    headline: { type: String, default: '' },
    ariaLabel: { type: String, default: 'Section navigation' },
    overviewLink: {
      type: Object as PropType<SectionOverviewLink | null>,
      default: null,
    },
    collapsibleGroups: { type: Boolean, default: false },
    expandAllThreshold: { type: Number, default: 8 },
  },
  emits: ['navigate'],
  setup(props, { emit }) {
    const route = useRoute()
    const router = useRouter()

    const activePath = computed(() => normalizePath(route.path))
    const totalLinks = computed(() => props.items.reduce(
      (sum, group) => sum + (group.items?.filter(item => Boolean(item.link)).length ?? (group.link ? 1 : 0)),
      0,
    ))
    const expandAll = computed(() => totalLinks.value <= props.expandAllThreshold)

    const onDrawerClick = (event: MouseEvent) => {
      if (interceptShadowLink(event, (href) => {
        router.go(href)
      })) {
        emit('navigate')
      }
    }

    return () => (
      <MNavigationDrawer
        open
        dense
        width="100%"
        headline={props.headline || undefined}
        ariaLabel={props.ariaLabel}
        value={activePath.value}
        onClick={onDrawerClick}
      >
        {props.overviewLink && (
          <MNavigationDrawerItem
            key={`overview-${props.overviewLink.link}`}
            value={normalizePath(withBase(props.overviewLink.link))}
            label={props.overviewLink.text}
            href={withBase(props.overviewLink.link)}
          />
        )}
        {props.items.map((group) => {
          const groupItems = (group.items ?? []).filter(
            (item): item is DefaultTheme.SidebarItem & { link: string } => Boolean(item.link),
          )

          if (props.collapsibleGroups && group.text && groupItems.length > 0) {
            const hasActiveChild = groupItems.some(
              item => normalizePath(withBase(item.link)) === activePath.value,
            )
            return (
              <MNavigationDrawerItem
                key={`group-${group.text}`}
                value={`group:${group.text}`}
                label={group.text}
                badge={String(groupItems.length)}
                expanded={expandAll.value || hasActiveChild}
              >
                {groupItems.map(item => (
                  <MNavigationDrawerItem
                    key={item.link}
                    value={normalizePath(withBase(item.link))}
                    label={item.text}
                    href={withBase(item.link)}
                  />
                ))}
              </MNavigationDrawerItem>
            )
          }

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
        })}
      </MNavigationDrawer>
    )
  },
})
