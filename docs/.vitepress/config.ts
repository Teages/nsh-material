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

/**
 * The appearance before paint. VitePress's own script only toggles a `.dark`
 * class; this theme paints from the material baseline palette, which needs
 * `data-theme="baseline"` and an explicit `data-theme-mode` to stop following
 * the system preference. The source is the one VitePress uses: the
 * `vitepress-theme-appearance` storage key, else the system preference.
 */
const APPEARANCE_SCRIPT = `;(() => {
  const root = document.documentElement
  root.dataset.theme = 'baseline'
  let stored = null
  try { stored = localStorage.getItem('vitepress-theme-appearance') } catch {}
  const prefersDark = window.matchMedia('(prefers-color-scheme: dark)').matches
  const dark = !stored || stored === 'auto' ? prefersDark : stored === 'dark'
  root.dataset.themeMode = dark ? 'dark' : 'light'
})()`

export default defineConfig({
  title: 'NSH Material',
  description: 'Material 3 Expressive components for nsh',
  head: [
    [
      'script',
      { id: 'nsh-appearance' },
      APPEARANCE_SCRIPT,
    ],
  ],
  themeConfig: {
    nav: SECTIONS.map(section => ({ text: section.title, link: `/${section.id}/` })),
    sidebar,
    socialLinks: [
      { icon: 'github', link: 'https://github.com/Teages/nsh-md3e' },
    ],
    outline: [2, 3],
    docFooter: { prev: 'label', next: 'label' },
  },
  vite: {
    // The material entries import their stylesheets from JS; an externalized
    // SSR module would hand those `.css` imports to Node. Bundling the
    // package for SSR lets Vite collect them as it does for the client.
    ssr: {
      noExternal: ['material'],
    },
    plugins: [
      vueJsx() as Plugin,
    ],
  },
})
