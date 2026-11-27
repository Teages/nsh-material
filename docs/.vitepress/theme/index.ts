import type { Theme } from 'vitepress'
import DefaultTheme from 'vitepress/theme'
import CatalogPage from './CatalogPage'
import NshPlayground from './NshPlayground'
import SectionIndex from './SectionIndex'
import './style.css'

export default {
  extends: DefaultTheme,
  enhanceApp({ app }) {
    app.component('CatalogPage', CatalogPage)
    app.component('NshPlayground', NshPlayground)
    app.component('SectionIndex', SectionIndex)
  },
} satisfies Theme
