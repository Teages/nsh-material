/**
 * The drawer's content column, shared by every variant: the header slot, the hub headline, the
 * scrolling destination list (destinations, dividers, section labels) and the footer slot. The open
 * edge's initial focus is bound here, on the component that owns the row nodes.
 *
 * References:
 * - .agents/skills/material-design/references/components/navigation-drawer/
 *   {specs,guidelines,accessibility}.md
 * - .agents/skills/material-implementation/source/androidx-material3/NavigationDrawer.kt
 * - .agents/skills/material-implementation/source/androidx-material3/tokens/
 *   NavigationDrawerTokens.kt
 */

import type { NavigationDrawerTokenContract } from './tokens'
import type { NavigationDrawerProps } from './types'

import { effect, Scroll, setAccessibilityFocus, Text, View } from 'nsh'
import { useCompTokens } from '../../foundation/token/component-tokens'
import { useMaterialTheme } from '../../foundation/token/material-theme'
import { Divider } from '../divider'
import { NavigationDrawerDestination } from './destination'
import {
  navigationDrawerDestinationColumnBox,
  navigationDrawerFooterBox,
  navigationDrawerHeaderBox,
  navigationDrawerHeadlineBox,
} from './layout'
import { createNavigationDrawerModel } from './model'
import { NavigationDrawerSectionRow } from './section-label'
import { NAVIGATION_DRAWER_TOKEN_NAME, NAVIGATION_DRAWER_TOKENS } from './tokens'

/** The destination list plus the optional headline/header/footer, shared by all variants. */
export function NavigationDrawerContent(props: NavigationDrawerProps & {
  /** Modal overlay only: move the screen reader to the first item on mount. */
  focusFirstOnMount?: boolean
}) {
  const tokens = useCompTokens<NavigationDrawerTokenContract>(
    NAVIGATION_DRAWER_TOKEN_NAME,
    NAVIGATION_DRAWER_TOKENS,
  )
  const md = useMaterialTheme()
  const model = createNavigationDrawerModel(props, tokens, md)
  let focusedFirst = false
  /**
   * accessibility.md §Initial focus: the first navigation item. The overlay mounts fresh
   * per open, so this pass is the open edge; the target is the roving group's active item.
   */
  effect(() => {
    if (!props.focusFirstOnMount || focusedFirst)
      return
    const node = model.itemNodes[model.roving.active()]
    if (node === undefined)
      return
    focusedFirst = true
    setAccessibilityFocus(node)
  })
  return (
    <>
      {props.header
        ? (
            <View style={navigationDrawerHeaderBox()}>
              {props.header}
            </View>
          )
        : null}
      {props.headline
        ? (
            <View style={navigationDrawerHeadlineBox(model.itemInset())}>
              <Text
                style={[
                  tokens.headline.type(),
                  {
                    color: tokens.headline.color(),
                    numberOfLines: 1,
                  },
                ]}
              >
                {props.headline}
              </Text>
            </View>
          )
        : null}
      {/* The destination list scrolls independently. */}
      <Scroll style={{ flex: 1 }}>
        <View style={navigationDrawerDestinationColumnBox(model.itemInset())}>
          <Each
            of={props.items}
            key={(entry, i) => ('id' in entry
              ? entry.id
              : `${entry.kind}-${i}`)}
          >
            {(entry) => {
              const e = entry()
              if ('kind' in e) {
                // Anatomy rows are keyed by kind+index, so a key change rebuilds them.
                return e.kind === 'divider'
                  ? (
                      <Divider testID={e.testID} onLayout={e.onLayout} />
                    )
                  : (
                      <NavigationDrawerSectionRow label={e.label} tokens={model.tokens} />
                    )
              }
              return (
                <NavigationDrawerDestination entry={entry} model={model} />
              )
            }}
          </Each>
        </View>
      </Scroll>
      {props.footer
        ? (
            <View style={navigationDrawerFooterBox()}>
              {props.footer}
            </View>
          )
        : null}
    </>
  )
}
