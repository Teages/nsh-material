/**
 * The list's folder-like expand group: a header row plus the `children` rows it reveals or
 * collapses with the family's layout spring.
 *
 * References:
 * - .agents/skills/material-design/references/components/lists/
 *   {specs,guidelines,accessibility}.md
 * - .agents/skills/material-implementation/source/androidx-material3/
 *   {ListItem,ListItemDefaults,SwipeToDismissBox}.kt
 * - .agents/skills/material-implementation/source/androidx-material3/tokens/ListTokens.kt
 */

import type { LayoutAnimationConfig } from 'nsh'
import type { ListTokenContract } from './tokens'
import type { ListExpandGroupProps } from './types'

import { computed, effect, LayoutAnimation, signal, View } from 'nsh'
import { InternalGlyph } from '../../foundation/internal-glyph'
import { layoutAnimationAllowed } from '../../foundation/motion'
import { useCompTokens } from '../../foundation/token/component-tokens'
import { useMaterialTheme } from '../../foundation/token/material-theme'
import { cornerRadiusFrom } from '../../foundation/token/read'
import { listExpandColors } from './colors'
import { MIN_TOUCH_TARGET } from './constants'
import { listRowPositionContext, listRowScopeContext } from './context'
import { listItemHeight } from './data'
import { ListItem } from './list-item'
import { createListRowScope } from './row-position'
import { LIST_TOKEN_NAME, LIST_TOKENS } from './tokens'

/** The expand/reveal layout spring (fastSpatial over medium2: damping 0.9 / 250ms). */
const EXPAND_LAYOUT_SPRING: LayoutAnimationConfig = {
  duration: 250,
  update: { type: 'spring', springDamping: 0.9 },
  create: { type: 'spring', springDamping: 0.9, property: 'opacity' },
  delete: { type: 'spring', springDamping: 0.9, property: 'opacity' },
}

export function ListExpandGroup(props: ListExpandGroupProps) {
  const tokens = useCompTokens<ListTokenContract>(LIST_TOKEN_NAME, LIST_TOKENS)
  const md = useMaterialTheme()
  // The group's header and revealed rows share their own shape scope, isolated from the outer list.
  const rowScope = createListRowScope()
  const internal = signal(props.expanded ?? false)
  // internal() is read in BOTH modes on purpose: an unread signal node is collected by the graph.
  const expanded = () => {
    const mine = internal()
    return props.expanded === undefined
      ? mine
      : props.expanded
  }
  const colors = computed(() => listExpandColors({
    expanded: expanded(),
  }, tokens))
  // The layout spring is announced from an effect, not the press handler: the commit it animates
  // is the state flip itself.
  let announced = props.expanded ?? false
  effect(() => {
    const value = expanded()
    if (value === announced)
      return
    announced = value
    if (layoutAnimationAllowed())
      LayoutAnimation.configureNext(EXPAND_LAYOUT_SPRING)
  })
  // The chip's box is the header row's height and at least the 48dp target; the negative margin
  // cancels the row's vertical padding.
  const chipSize = () => {
    const lines = props.supporting != null
      ? 2
      : 1
    return Math.max(MIN_TOUCH_TARGET, listItemHeight(lines, tokens))
  }
  const toggle = () => {
    const next = !expanded()
    // Controlled: the prop is the truth; the internal value only drives the uncontrolled mode.
    if (props.expanded === undefined)
      internal.set(next)
    props.onExpandedChange?.(next)
  }
  return (
    <listRowScopeContext.Provider value={rowScope}>
      <listRowPositionContext.Provider value={undefined}>
        <View
          testID={props.testID}
          class={props.class}
          style={[
            {
              width: '100%',
              flexDirection: 'column',
              backgroundColor: colors().itemContainer,
              borderRadius: cornerRadiusFrom(md, tokens.expand.container.shape(), 0),
              overflow: 'hidden',
            },
            props.style,
          ]}
        >
          <ListItem
            headline={props.headline}
            supporting={props.supporting}
            leading={props.leading}
            onPress={toggle}
            expanded={expanded()}
            testID={props.testID != null
              ? `${props.testID}-head`
              : undefined}
            trailing={(
              <View
                testID={props.testID != null
                  ? `${props.testID}-chip`
                  : undefined}
                style={{
                  width: chipSize(),
                  height: chipSize(),
                  marginTop: -tokens.listItem.topSpace(),
                  marginBottom: -tokens.listItem.bottomSpace(),
                  borderRadius: cornerRadiusFrom(md, tokens.expand.trailingIcon.shape(), chipSize()),
                  alignItems: 'center',
                  justifyContent: 'center',
                  backgroundColor: colors().chipContainer,
                }}
              >
                <InternalGlyph
                  name={expanded()
                    ? 'expand-less'
                    : 'expand-more'}
                  size={tokens.listItem.trailingIcon.expressive.size()}
                  color={colors().chipIcon}
                />
              </View>
            )}
          />
          <If when={expanded()}>{props.children}</If>
        </View>
      </listRowPositionContext.Provider>
    </listRowScopeContext.Provider>
  )
}
