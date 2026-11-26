/**
 * MD3 tabs: one `Tabs` component with a `variant` prop — "primary" renders the hub's
 * `md.comp.primaryNavigationTab` set, "secondary" the `md.comp.secondaryNavigationTab` set.
 * The row closes with the standalone Divider and carries one sliding active indicator.
 *
 * The family is split by layer: `types` (props + slot state), `geometry`/`layout` (pure value and
 * placement math), `data` (resolvers over the two token trees), `model` (signals + the reads they
 * combine with), `indicator-motion`/`keys`/`scroll` (the bar's springs and the keyboard/scroll
 * input) and one file per rendered layer (`row`, `cell`, `content`, `icon`, `inline-indicator`,
 * `row-indicator`, `indicator-layer`). This file binds the context, composes those layers and
 * preserves the public surface.
 *
 * References:
 * - .agents/skills/material-design/references/components/tabs/
 *   {specs,guidelines,accessibility}.md
 * - .agents/skills/material-implementation/source/androidx-material3/{Tab,TabRow}.kt
 * - .agents/skills/material-implementation/source/androidx-material3/tokens/
 *   {Primary,Secondary}NavigationTabTokens.kt
 *
 * The hub's `divider.*` rows redirect to the standalone Divider component, so no tabs-local
 * divider token exists. Neither set publishes a disabled row: the disabled treatment
 * projects the md.sys disabled content opacity onto the rest content colors. nsh limits:
 * width is not an animatable style, so the indicator keeps the first measured width and
 * springs `scaleX` from its leading edge.
 */

import type {
  PrimaryNavigationTabTokenContract,
  SecondaryNavigationTabTokenContract,
} from './tokens'
import type { TabsProps, TabsTokenTrees } from './types'
import { Scroll } from 'nsh'
import { useCompTokens } from '../../foundation/token/component-tokens'
import { useMaterialTheme } from '../../foundation/token/material-theme'
import { createTabIndicator } from './indicator-motion'
import { bindTabKeys } from './keys'
import { createTabsModel } from './model'
import { TabRow } from './row'
import { bindTabScrollIntoView } from './scroll'
import {
  PRIMARY_NAVIGATION_TAB_TOKENS,
  SECONDARY_NAVIGATION_TAB_TOKENS,
  TABS_TOKEN_NAMES,
} from './tokens'

export { tabColors, tabRowHeight, tabsFocusIndicator } from './data'
export { primaryIndicatorLength } from './geometry'
export * from './tokens'
export type {
  TabIcon,
  TabIconPosition,
  TabInteraction,
  TabItem,
  TabPosition,
  TabsIndicatorState,
  TabsProps,
  TabsTokenTrees,
  TabsVariant,
} from './types'

/** A row of primary or secondary tabs with the bottom active indicator. */
export function Tabs(props: TabsProps) {
  /** The Tabs' own component tokens — BOTH hub sets, bound to the nearest theme. */
  const tokens: TabsTokenTrees = {
    primary: useCompTokens<PrimaryNavigationTabTokenContract>(
      TABS_TOKEN_NAMES.primary,
      PRIMARY_NAVIGATION_TAB_TOKENS,
    ),
    secondary: useCompTokens<SecondaryNavigationTabTokenContract>(
      TABS_TOKEN_NAMES.secondary,
      SECONDARY_NAVIGATION_TAB_TOKENS,
    ),
  }
  const md = useMaterialTheme()
  const model = createTabsModel(props, tokens)
  const indicator = createTabIndicator(model, md)

  bindTabScrollIntoView(model)
  bindTabKeys(model)

  // Scrollable: the row rides in a horizontal Scroll (the Scroll shows no bar of its own).
  return model.scrollable()
    ? (
        <Scroll
          ref={node => (model.scrollHost.node = node)}
          horizontal
          scrollbar={false}
          onLayout={({ bounds: b }) => {
            if (b.size.width > 0)
              model.viewportWidth.set(b.size.width)
          }}
          onScroll={(e) => {
            model.scrollX.set(e.offset.x)
            props.onScroll?.(e.offset.x)
          }}
        >
          <TabRow model={model} indicator={indicator} />
        </Scroll>
      )
    : (
        <TabRow model={model} indicator={indicator} />
      )
}
