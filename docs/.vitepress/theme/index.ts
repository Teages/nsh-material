/**
 * The docs theme. It does not extend VitePress's default theme: the chrome is
 * the site's own, built from the material package's Vue components and the
 * material tokens, and the default theme's CSS is never loaded.
 *
 * Stylesheets load in the order the material package requires: its base sheet
 * declares the layer order, its pre-upgrade sheet must follow the base, and
 * the site's own sheets come last so they win over the layered defaults.
 * `data-theme="baseline"` (set before paint by the config's head script) makes
 * the baseline palette explicit, so `data-theme-mode` alone picks light or
 * dark instead of the system preference.
 */
import type { Theme } from 'vitepress'
import ApiReference from './ApiReference'
import CatalogPage from './CatalogPage'
import Layout from './Layout'
import NshPlayground from './NshPlayground'
import SectionIndex from './SectionIndex'
import 'material/styles/base'
import 'material/elements/preupgrade.css'
import 'material/styles/typography'
import './styles/theme.css'
import './styles/content.css'

const theme = {
  Layout,
  enhanceApp({ app }) {
    // `ApiReference` is global too: a guide page embeds it for the symbols it documents.
    app.component('ApiReference', ApiReference)
    app.component('CatalogPage', CatalogPage)
    app.component('NshPlayground', NshPlayground)
    app.component('SectionIndex', SectionIndex)
  },
} satisfies Theme

export default theme
