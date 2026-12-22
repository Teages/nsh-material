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

const SITE_TITLE = 'NSH Material'
const SITE_DESCRIPTION = 'Material 3 Expressive components for nsh'
const SITE_URL = 'https://nsh-material.teages.dev/'
const OG_IMAGE_URL = 'https://nsh-material.teages.dev/og.png'

export default defineConfig({
  title: SITE_TITLE,
  description: SITE_DESCRIPTION,
  head: [
    [
      'link',
      { rel: 'icon', type: 'image/svg+xml', href: '/favicon.svg' },
    ],
    [
      'link',
      { rel: 'apple-touch-icon', sizes: '180x180', href: '/apple-touch-icon.png' },
    ],
    [
      'meta',
      { name: 'theme-color', content: '#fef7ff', media: '(prefers-color-scheme: light)' },
    ],
    [
      'meta',
      { name: 'theme-color', content: '#141218', media: '(prefers-color-scheme: dark)' },
    ],
    [
      'meta',
      { property: 'og:type', content: 'website' },
    ],
    [
      'meta',
      { property: 'og:site_name', content: SITE_TITLE },
    ],
    [
      'meta',
      { property: 'og:title', content: SITE_TITLE },
    ],
    [
      'meta',
      { property: 'og:description', content: SITE_DESCRIPTION },
    ],
    [
      'meta',
      { property: 'og:url', content: SITE_URL },
    ],
    [
      'meta',
      { property: 'og:image', content: OG_IMAGE_URL },
    ],
    [
      'meta',
      { property: 'og:image:width', content: '1280' },
    ],
    [
      'meta',
      { property: 'og:image:height', content: '640' },
    ],
    [
      'meta',
      { name: 'twitter:card', content: 'summary_large_image' },
    ],
    [
      'meta',
      { name: 'twitter:title', content: SITE_TITLE },
    ],
    [
      'meta',
      { name: 'twitter:description', content: SITE_DESCRIPTION },
    ],
    [
      'meta',
      { name: 'twitter:image', content: OG_IMAGE_URL },
    ],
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
      { icon: 'github', link: 'https://github.com/Teages/nsh-material' },
    ],
    outline: [2, 3],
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
