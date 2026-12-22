/**
 * List's grouping surface: the container rows, the role/label rule and the one-Tab-stop roving
 * focus its rows join through the family context.
 *
 * References:
 * - .agents/skills/material-design/references/components/lists/
 *   {specs,guidelines,accessibility}.md
 * - .agents/skills/material-implementation/source/androidx-material3/
 *   {ListItem,ListItemDefaults,SwipeToDismissBox}.kt
 * - .agents/skills/material-implementation/source/androidx-material3/tokens/ListTokens.kt
 */

import type { ViewRef } from 'nsh'
import type { ListContextValue } from './context'
import type { ListTokenContract } from './tokens'
import type { ListProps } from './types'

import { cleanup, effect, platform, signal, View } from 'nsh'
import { rovingFocus } from '../../foundation/roving-focus'
import { useCompTokens } from '../../foundation/token/component-tokens'
import { useMaterialTheme } from '../../foundation/token/material-theme'
import { cornerRadiusFrom } from '../../foundation/token/read'
import { IS_IOS } from './constants'
import { listContext, listRowScopeContext } from './context'
import { createListRowScope } from './row-position'
import { LIST_TOKEN_NAME, LIST_TOKENS } from './tokens'

/**
 * The surface that groups list items: the hub's container rows (surface fill,
 * corner-large rounding — the caller's `style` wins over both) plus the
 * segmented variant's 2dp row gaps.
 */
export function List(props: ListProps) {
  const tokens = useCompTokens<ListTokenContract>(LIST_TOKEN_NAME, LIST_TOKENS)
  const md = useMaterialTheme()

  // The rows' positional shape registry: rows register in tree order and follow dynamic changes.
  const rowScope = createListRowScope()
  // The rows' roving focus: every interactive row joins once on mount, so the list is ONE Tab
  // stop and Up/Down move between rows, wrapping and skipping disabled ones.
  const entries: { disabled: () => boolean }[] = []
  const registered = signal(0)
  const rowNodes: (ViewRef | undefined)[] = []
  // True while the keyboard focus is inside the list; cleared only when the focused element is
  // still the group's tab stop.
  const keying = signal(false)
  const roving = rovingFocus({
    count: () => registered(),
    // The hub's list keyboard table: Down/Right move to the next element, Up/Left to the previous.
    orientation: 'grid',
    disabled: index => entries[index]?.disabled() ?? true,
  })
  // Web's `focus()` only moves a view that is already a tab stop, and the roving helper focuses
  // before the new row's tabIndex is 0; focusing again after the commit lands the arrow.
  effect(() => {
    const index = roving.active()
    if (platform.os !== 'web' || !keying() || index < 0)
      return
    const timer = setTimeout(() => {
      rowNodes[index]?.focus()
    }, 0)
    cleanup(() => clearTimeout(timer))
  })
  const sharing: ListContextValue = {
    selectionMode: () => props.selectionMode,
    baseline: () => props.variant === 'baseline',
    roving,
    register: (disabled) => {
      const index = entries.push({ disabled }) - 1
      registered.set(entries.length)
      return index
    },
    unregister: (index) => {
      entries[index] = {
        disabled: () => true,
      }
      rowNodes[index] = undefined
      registered.set(entries.length)
    },
    remember: (index, node) => {
      rowNodes[index] = node
    },
    enter: () => keying.set(true),
    leave: (index) => {
      if (roving.isStop(index))
        keying.set(false)
    },
  }

  const containerRole = () => props.selectionMode === 'single'
    ? 'radiogroup'
    : props.selectionMode === 'multiple'
      ? 'group'
      : 'list'
  // A `group` is a container role on every platform; `radiogroup`/`list` are not (IS_IOS).
  const containerLabel = () => props.accessibilityLabel === undefined
    ? undefined
    : props.selectionMode === 'multiple'
      ? props.accessibilityLabel
      : IS_IOS
        ? undefined
        : props.accessibilityLabel

  return (
    <listContext.Provider value={sharing}>
      <listRowScopeContext.Provider value={rowScope}>
        <View
          role={containerRole()}
          accessibilityLabel={containerLabel()}
          testID={props.testID}
          class={props.class}
          style={[
            {
              width: '100%',
              flexDirection: 'column',
              // The set publishes no separate List fill, so the grouping surface uses the item row.
              backgroundColor: tokens.listItem.container.color(),
              borderRadius: cornerRadiusFrom(md, tokens.container.shape(), 0),
              rowGap: props.variant === 'segmented'
                ? tokens.segmented.gap()
                : undefined,
            },
            props.style,
          ]}
        >
          {props.children}
        </View>
      </listRowScopeContext.Provider>
    </listContext.Provider>
  )
}
