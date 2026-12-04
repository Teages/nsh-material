/**
 * The expanded-screen (>=600px) section drawer: a non-modal flyout anchored
 * beside the left rail (and permanently docked at >=1600px).
 *
 * `MNavigationDrawer` in standard mode renders as a relative flex-flow column,
 * not a fixed flyout anchored at `inset-inline-start: var(--nsh-rail-width)`.
 * Following md3.io's pattern, a fixed token-styled container handles the
 * flyout positioning, elevation shadow and slide transition while the shared
 * `SectionNavList` (`MNavigationDrawer`) inside renders the section's groups
 * and links with Material active indicators and ripple.
 */
import type { DefaultTheme } from 'vitepress'
import type { PropType } from 'vue'
import { useData } from 'vitepress'
import { computed, defineComponent } from 'vue'
import SectionNavList from './SectionNavList'

export default defineComponent({
  name: 'NshSectionDrawer',
  props: {
    open: { type: Boolean, default: false },
    sectionKey: { type: String, default: '' },
    headline: { type: String, default: '' },
    items: {
      type: Array as PropType<DefaultTheme.SidebarItem[]>,
      default: () => [],
    },
  },
  setup(props) {
    const { theme } = useData<DefaultTheme.Config>()
    const label = computed(() => theme.value.sidebarMenuLabel ?? 'Section navigation')

    return () => (
      <aside
        id="nsh-section-drawer"
        class="nsh-section-drawer"
        data-open={props.open ? '' : undefined}
        aria-label={label.value}
      >
        <SectionNavList
          key={props.sectionKey}
          class="nsh-section-drawer__drawer"
          open
          dense
          width="100%"
          headline={props.headline}
          ariaLabel={label.value}
          items={props.items}
        />
      </aside>
    )
  },
})
