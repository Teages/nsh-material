/**
 * The data the chrome reads: the sidebar the current path selects, the links
 * it flattens to, the prev/next pair those links give, active section lookup,
 * heading slug deduplication and shadow-DOM link interception for SPA routing.
 * VitePress keeps these helpers inside the default theme, which this theme
 * does not extend.
 */
import type { DefaultTheme, Header } from 'vitepress'

/** One top-level nav destination resolved from `themeConfig.nav`. */
export interface NavLink {
  text: string
  link: string
  activeMatch?: string
}

/** One page link as the sidebar declares it. */
export interface SidebarLink {
  text: string
  link: string
  docFooterText?: string
  rel?: string
  target?: string
}

/** A prev/next destination, as its anchor renders it. */
export interface DocFooterLink {
  text: string
  link: string
  rel?: string
  target?: string
}

/**
 * A URL path without the query, the hash, an `index` file or a trailing
 * slash, so a route and a declared link compare as one page.
 */
export function normalizePath(path: string): string {
  const clean = decodeURI(path)
    .replace(/[?#].*$/, '')
    .replace(/(^|\/)index(?:\.html)?$/, '$1')
    .replace(/\.html$/, '')
  const trimmed = clean.replace(/\/+$/, '')
  return trimmed === ''
    ? '/'
    : trimmed
}

/** Whether `link` is the page the route points at. */
export function isCurrentPage(currentPath: string, link: string): boolean {
  return normalizePath(currentPath) === normalizePath(link)
}

/**
 * Whether a nav entry is active: its `activeMatch` regex when declared,
 * otherwise the entry's own path and everything below it.
 */
export function isNavActive(currentPath: string, link: string, activeMatch?: string): boolean {
  if (activeMatch)
    return new RegExp(activeMatch).test(currentPath)
  const target = normalizePath(link)
  const current = normalizePath(currentPath)
  if (target === '/')
    return current === '/'
  return current === target || current.startsWith(`${target}/`)
}

/** Flattens `themeConfig.nav` to its direct link destinations. */
export function navLinksOf(nav: DefaultTheme.NavItem[] | undefined): NavLink[] {
  return (nav ?? []).flatMap((item) => {
    if (!('link' in item) || typeof item.link !== 'string')
      return []
    return [
      { text: item.text, link: item.link, activeMatch: item.activeMatch },
    ]
  })
}

/** The active top-level section entry for `currentPath`, or undefined on home/404. */
export function activeNavItem(nav: NavLink[], currentPath: string): NavLink | undefined {
  return nav.find(item => isNavActive(currentPath, item.link, item.activeMatch))
}

function applyBase(items: DefaultTheme.SidebarItem[], base?: string): DefaultTheme.SidebarItem[] {
  return items.map((item) => {
    const itemBase = item.base ?? base
    const next = { ...item }
    if (itemBase && next.link && next.link.startsWith('/'))
      next.link = `${itemBase.replace(/\/$/, '')}/${next.link.replace(/^\//, '')}`
    if (next.items)
      next.items = applyBase(next.items, itemBase)
    return next
  })
}

/** The sidebar the path selects: the multi-sidebar key with the longest prefix. */
export function sidebarFor(sidebar: DefaultTheme.Sidebar | undefined, path: string): DefaultTheme.SidebarItem[] {
  if (!sidebar)
    return []
  if (Array.isArray(sidebar))
    return sidebar
  const current = path.startsWith('/')
    ? path
    : `/${path}`
  const key = Object.keys(sidebar)
    .sort((a, b) => b.split('/').length - a.split('/').length)
    .find(dir => current.startsWith(dir.startsWith('/')
      ? dir
      : `/${dir}`))
  const value = key ? sidebar[key] : undefined
  if (!value)
    return []
  return Array.isArray(value)
    ? applyBase(value)
    : applyBase(value.items, value.base)
}

/** Every page link a sidebar declares, in order, groups flattened. */
export function flatSidebarLinks(items: DefaultTheme.SidebarItem[]): SidebarLink[] {
  const links: SidebarLink[] = []
  for (const item of items) {
    if (item.text && item.link) {
      links.push({
        text: item.text,
        link: item.link,
        docFooterText: item.docFooterText,
        rel: item.rel,
        target: item.target,
      })
    }
    if (item.items)
      links.push(...flatSidebarLinks(item.items))
  }
  return links
}

function footerEntry(
  candidate: SidebarLink | undefined,
  override: unknown,
): DocFooterLink | undefined {
  const declared = typeof override === 'object' && override !== null
    ? override as Record<string, any>
    : undefined
  const text = (typeof override === 'string'
    ? override
    : declared?.text)
  ?? candidate?.docFooterText
  ?? candidate?.text
  const link = declared?.link ?? candidate?.link
  if (!text || !link)
    return undefined
  return {
    text,
    link,
    rel: declared?.rel ?? candidate?.rel,
    target: declared?.target ?? candidate?.target,
  }
}

/** The prev/next pair the flat links give, with the frontmatter's overrides. */
export function prevNextLinks(
  links: SidebarLink[],
  currentPath: string,
  frontmatter: Record<string, any>,
  docFooter?: DefaultTheme.DocFooter,
): { prev?: DocFooterLink, next?: DocFooterLink } {
  const seen = new Set<string>()
  const candidates = links.filter((link) => {
    const key = normalizePath(link.link)
    if (seen.has(key))
      return false
    seen.add(key)
    return true
  })
  const index = candidates.findIndex(link => isCurrentPage(currentPath, link.link))
  if (index < 0)
    return {}
  const hidePrev = (docFooter?.prev === false && !frontmatter.prev) || frontmatter.prev === false
  const hideNext = (docFooter?.next === false && !frontmatter.next) || frontmatter.next === false
  return {
    prev: hidePrev
      ? undefined
      : footerEntry(candidates[index - 1], frontmatter.prev),
    next: hideNext
      ? undefined
      : footerEntry(candidates[index + 1], frontmatter.next),
  }
}

/** The heading levels the outline shows, as `[highest, lowest]`, or null when off. */
export function outlineRange(option: DefaultTheme.Outline | DefaultTheme.Outline['level'] | false | undefined): [number, number] | null {
  if (option === false)
    return null
  const level = typeof option === 'object' && !Array.isArray(option)
    ? option.level
    : option
  const value = level ?? 2
  if (value === 'deep')
    return [2, 6]
  if (Array.isArray(value))
    return [value[0], value[1]]
  return [value, value]
}

/** The outline's title, from the `outline.label` option. */
export function outlineLabel(option: DefaultTheme.Outline | DefaultTheme.Outline['level'] | false | undefined): string {
  const label = typeof option === 'object' && !Array.isArray(option)
    ? option.label
    : undefined
  return label ?? 'On this page'
}

/** The headers the outline lists. */
export function outlineHeaders(headers: Header[], range: [number, number] | null): Header[] {
  if (!range)
    return []
  const [highest, lowest] = range
  return headers.filter(header => header.level >= highest && header.level <= lowest)
}

/** Every heading slug a page's markdown header tree already owns. */
export function collectHeaderSlugs(headers: Header[] | undefined, out = new Set<string>()): Set<string> {
  if (!headers)
    return out
  for (const header of headers) {
    if (header.slug)
      out.add(header.slug)
    if (header.children?.length)
      collectHeaderSlugs(header.children, out)
  }
  return out
}

/**
 * The site search's shortcut as the reader's platform spells it: `⌘K` on
 * Apple platforms, `Ctrl K` elsewhere. Node has a `navigator` too, so the
 * server-rendered markup must not call it: read it after mount, from a
 * `Ctrl K` the server and the hydration agree on.
 */
export function searchShortcut(): string {
  if (typeof navigator === 'undefined')
    return 'Ctrl K'
  const data = (navigator as Navigator & { userAgentData?: { platform?: string } }).userAgentData
  return /mac|iphone|ipad/i.test(data?.platform ?? navigator.platform)
    ? '⌘K'
    : 'Ctrl K'
}

/** Normalizes an example or section identifier into a URL-safe heading slug. */
export function slugify(input: string): string {
  return input
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
}

/**
 * Reserves a unique heading id: returns `base` if unused, else `base_1`,
 * `base_2`, … so generated catalog headings never collide with markdown ones.
 */
export function uniqueHeadingId(base: string, used: Set<string>): string {
  let candidate = base
  let suffix = 1
  while (used.has(candidate)) {
    candidate = `${base}_${suffix}`
    suffix += 1
  }
  used.add(candidate)
  return candidate
}

/**
 * Intercepts unmodified primary-button clicks on same-origin `<a>` elements
 * rendered inside a custom element's Shadow DOM (such as `m-navigation-rail`
 * or `m-navigation-drawer`), handing them to VitePress's SPA router so client
 * state (like an open flyout drawer) survives navigation while preserving
 * native `href` behavior for middle-click, modifier-click and context menus.
 */
export function interceptShadowLink(event: MouseEvent, navigate: (href: string) => void): boolean {
  if (
    event.defaultPrevented
    || event.button !== 0
    || event.metaKey
    || event.ctrlKey
    || event.shiftKey
    || event.altKey
  ) {
    return false
  }
  const anchor = event.composedPath().find(
    (node): node is HTMLAnchorElement => node instanceof HTMLAnchorElement,
  )
  if (!anchor)
    return false
  const rawHref = anchor.getAttribute('href')
  if (!rawHref || anchor.target || anchor.hasAttribute('download'))
    return false
  const targetUrl = new URL(anchor.href, window.location.href)
  if (targetUrl.origin !== window.location.origin)
    return false
  event.preventDefault()
  navigate(rawHref)
  return true
}
