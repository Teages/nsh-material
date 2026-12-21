/**
 * MD3 Expressive app bars: `TopAppBar`, over the hub's `md.comp.app-bar` sets.
 *
 * The family is split by layer: `types` (props + slot types), `data` (the token-tree reads and the
 * slots' spoken names), `layout`/`geometry` (pure placement and value math), `model` (the signals and
 * the reads over props/tokens), `scroll` (the scroll input) and one file per rendered layer
 * (`icon-button`, `icon-slot`, `leading`, `title`, `actions`, `overflow`, `single-row`, `two-rows`,
 * `title-width`, `title-stack`). This file binds the context, composes those layers and owns the
 * root's surface.
 *
 * References:
 * - .agents/skills/material-design/references/components/app-bars/
 *   {specs,guidelines,overview,accessibility}.md
 * - .agents/skills/material-implementation/source/androidx-material3/AppBar.kt
 * - .agents/skills/material-implementation/source/androidx-material3/tokens/
 *   AppBar{,Small,Medium,Large,MediumFlexible,LargeFlexible}Tokens.kt
 */

import type { TopAppBarTokenContract } from './tokens'
import type { TopAppBarProps } from './types'

import { View } from 'nsh'
import { useCompTokens } from '../../foundation/token/component-tokens'
import { useMaterialTheme } from '../../foundation/token/material-theme'
import { createTopAppBarModel } from './model'
import { bindTopAppBarScroll } from './scroll'
import { TopAppBarSingleRow } from './single-row'
import { TopAppBarTitleStack } from './title-stack'
import { TopAppBarTitleWidth } from './title-width'
import { TOP_APP_BAR_TOKEN_NAME, TOP_APP_BAR_TOKENS } from './tokens'
import { TopAppBarTwoRows } from './two-rows'

export { AppBarWithSearch } from './app-bar-with-search'
export * from './tokens'
export type {
  AppBarWithSearchInsets,
  AppBarWithSearchProps,
  TopAppBarAction,
  TopAppBarActionItem,
  TopAppBarIcon,
  TopAppBarProps,
  TopAppBarScrollBehavior,
  TopAppBarSize,
} from './types'

/**
 * The top app bar of a screen: title (and optional subtitle), leading
 * navigation icon and trailing actions, in the three Expressive sizes.
 */
export function TopAppBar(props: TopAppBarProps) {
  // nsh looks a context up once: bind the tokens and the theme in the body (the defaults keep it
  // rendering).
  const tokens = useCompTokens<TopAppBarTokenContract>(
    TOP_APP_BAR_TOKEN_NAME,
    TOP_APP_BAR_TOKENS,
  )
  const md = useMaterialTheme()
  const model = createTopAppBarModel(props, tokens, md)

  bindTopAppBarScroll(model, md)

  return (
    <View
      testID={props.testID}
      class={props.class}
      onLayout={({ bounds }) => {
        model.barWidth.set(bounds.size.width)
        props.onLayout?.({ bounds })
      }}
      style={[
        {
          height: model.barHeight(),
          position: 'relative',
          backgroundColor: model.containerFill(),
          ...model.scrollTransition(),
          boxShadow: model.containerShadow(),
          borderRadius: model.cornerRadius(),
          overflow: 'hidden',
        },
        props.style,
      ]}
    >
      {/* The row comes first: its title cell is the one reader of `title`, and the header text it
          reports is what the two invisible probes below measure. */}
      {model.singleRowPhase()
        ? <TopAppBarSingleRow model={model} />
        : <TopAppBarTwoRows model={model} />}
      {props.adaptiveActions
        ? <TopAppBarTitleWidth model={model} />
        : null}
      {model.chromeSize() !== 'small'
        ? <TopAppBarTitleStack model={model} />
        : null}
      {props.secondRow !== undefined
        ? (
            <View onLayout={({ bounds }) => model.secondRowHeight.set(bounds.size.height)}>
              {props.secondRow}
            </View>
          )
        : null}
    </View>
  )
}
