/**
 * The desktop sidebar: the current section's groups and their page links. The
 * links are real anchors rather than MListItem rows, which are not links, so
 * the current page keeps a copyable URL, middle-click and `aria-current`.
 */
import type { DefaultTheme } from 'vitepress'
import type { PropType } from 'vue'
import { useData, useRoute, withBase } from 'vitepress'
import { defineComponent } from 'vue'
import { isCurrentPage } from './site'

export default defineComponent({
  name: 'NshSidebar',
  props: {
    items: {
      type: Array as PropType<DefaultTheme.SidebarItem[]>,
      default: () => [],
    },
  },
  setup(props) {
    const { theme } = useData<DefaultTheme.Config>()
    const route = useRoute()

    const renderItems = (items: DefaultTheme.SidebarItem[]) => (
      <ul class="nsh-sidebar__list">
        {items.map((item, index) => (
          <li class="nsh-sidebar__item" key={item.link ?? item.text ?? index}>
            {item.link
              ? (
                  <a
                    class="nsh-sidebar__link mtrl-body-medium"
                    href={withBase(item.link)}
                    rel={item.rel}
                    target={item.target}
                    aria-current={isCurrentPage(route.path, withBase(item.link))
                      ? 'page'
                      : undefined}
                  >
                    {item.text}
                  </a>
                )
              : <p class="nsh-sidebar__text mtrl-body-medium">{item.text}</p>}
            {item.items && item.items.length > 0
              ? renderItems(item.items)
              : null}
          </li>
        ))}
      </ul>
    )

    return () => (
      <nav class="nsh-sidebar" aria-label={theme.value.sidebarMenuLabel ?? 'Sidebar Navigation'}>
        {props.items.map((item, index) => item.items && item.items.length > 0
          ? (
              <section class="nsh-sidebar__group" key={item.text ?? index}>
                <h2 class="nsh-sidebar__title mtrl-label-large">{item.text}</h2>
                {renderItems(item.items)}
              </section>
            )
          : <div class="nsh-sidebar__group" key={item.link ?? item.text ?? index}>{renderItems([item])}</div>)}
      </nav>
    )
  },
})
