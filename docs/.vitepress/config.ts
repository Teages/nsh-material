import type { DefaultTheme, Plugin } from 'vitepress'
import vueJsx from '@vitejs/plugin-vue-jsx'
import { defineConfig } from 'vitepress'
import { groupsOf, SECTIONS } from '../../playgrounds/registry'

// https://vitepress.dev/reference/site-config
/** One sidebar per section, in the registry's order: a group per m3 left-nav item. */
const sidebar: DefaultTheme.SidebarMulti = {}
for (const section of SECTIONS) {
  sidebar[`/${section.id}/`] = groupsOf(section.id).map(group => ({
    text: group.title,
    items: group.entries.map(entry => ({ text: entry.title, link: `/${section.id}/${entry.id}` })),
  }))
}

export default defineConfig({
  title: 'NSH Material',
  description: 'Material 3 Expressive components for nsh',
  themeConfig: {
    nav: SECTIONS.map(section => ({ text: section.title, link: `/${section.id}/` })),
    sidebar,
    socialLinks: [
      { icon: 'github', link: 'https://github.com/Teages/nsh-md3e' },
    ],
    search: { provider: 'local' },
    outline: [2, 3],
    docFooter: { prev: 'label', next: 'label' },
  },
  vite: {
    plugins: [
      vueJsx() as Plugin,
    ],
  },
})
