/**
 * The expanded-screen (>=600px) section drawer: a non-modal flyout anchored
 * beside the left rail that opens when a section tab is hovered (see
 * `Layout`), and that docks permanently beside the rail at >=1600px on
 * documentation pages. While docked, hovering another section lifts it back
 * into the elevated flyout (`data-preview`) until the pointer leaves.
 *
 * `MNavigationDrawer` in standard mode renders as a relative flex-flow column,
 * not a fixed flyout anchored at `inset-inline-start: var(--nsh-rail-width)`.
 * Following md3.io's pattern, a fixed token-styled container handles the
 * flyout positioning, elevation shadow and slide transition while the shared
 * `SectionNavList` (`MNavigationDrawer`) inside renders the section's groups
 * and links with Material active indicators and ripple.
 *
 * The host is mounted on every page (Home and 404 included) so the rail can
 * open it from anywhere. A closed flyout is `inert`, so its links leave the
 * tab order and its `inert` state is the same in the SSR markup as in the
 * hydration render (the layout reads the >=1600px breakpoint only on mount).
 * Opening it, or switching sections while open, brings the current page's
 * item into the middle of the visible list.
 */
import type { DefaultTheme } from 'vitepress'
import type { PropType } from 'vue'
import { useData } from 'vitepress'
import { computed, defineComponent, nextTick, ref, watch } from 'vue'
import SectionNavList from './SectionNavList'

/** Scrolls the drawer's `[aria-current="page"]` item into the vertical centre of its visible area. */
function revealActiveItem(drawer: HTMLElement) {
  const active = drawer.querySelector('m-navigation-drawer')?.shadowRoot?.querySelector('[aria-current="page"]')
  if (!(active instanceof HTMLElement) || active.getClientRects().length === 0)
    return
  const bounds = drawer.getBoundingClientRect()
  const item = active.getBoundingClientRect()
  if (item.top >= bounds.top && item.bottom <= bounds.bottom)
    return
  drawer.scrollTop += item.top - bounds.top - (bounds.height - item.height) / 2
}

export default defineComponent({
  name: 'NshSectionDrawer',
  props: {
    open: { type: Boolean, default: false },
    preview: { type: Boolean, default: false },
    sectionKey: { type: String, default: '' },
    headline: { type: String, default: '' },
    items: {
      type: Array as PropType<DefaultTheme.SidebarItem[]>,
      default: () => [],
    },
  },
  emits: ['navigate'],
  setup(props, { emit }) {
    const { theme } = useData<DefaultTheme.Config>()
    const drawerEl = ref<HTMLElement | null>(null)
    const label = computed(() => theme.value.sidebarMenuLabel ?? 'Section navigation')

    watch([
      () => props.open,
      () => props.sectionKey,
    ], ([open], [, previousKey]) => {
      if (!open)
        return
      nextTick(() => {
        const drawer = drawerEl.value
        if (!drawer)
          return
        if (previousKey !== props.sectionKey)
          drawer.scrollTop = 0
        requestAnimationFrame(() => revealActiveItem(drawer))
      })
    })

    return () => (
      <aside
        ref={drawerEl}
        id="nsh-section-drawer"
        class="nsh-section-drawer"
        data-open={props.open ? '' : undefined}
        data-preview={props.preview ? '' : undefined}
        aria-label={label.value}
        inert={!props.open
          ? true
          : undefined}
      >
        <SectionNavList
          key={props.sectionKey}
          class="nsh-section-drawer__drawer"
          open
          dense
          width="100%"
          ariaLabel={props.headline || label.value}
          items={props.items}
          onNavigate={() => emit('navigate')}
        />
      </aside>
    )
  },
})
