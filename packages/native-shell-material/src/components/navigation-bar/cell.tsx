/**
 * One destination cell: the press host with its role, name and state, and the two item layouts —
 * the horizontal pill row and the vertical indicator slot with its label.
 *
 * References:
 * - .agents/skills/material-design/references/components/navigation-bar/
 *   {specs,guidelines,accessibility}.md
 * - .agents/skills/material-3/references/androidx-material3/
 *   {NavigationBar.kt,ShortNavigationBar.kt,NavigationItem.kt}
 * - .agents/skills/material-3/references/androidx-material3/tokens/
 *   {NavigationBar,NavigationBarVerticalItem,NavigationBarHorizontalItem}Tokens.kt
 */

import type { NavigationBarBaselineTokenContract } from './baseline-tokens'
import type { NavigationBarItemCellProps } from './item-model'
import type { NavigationBarTokenContract } from './tokens'

import { View } from 'nsh'
import { useCompTokens } from '../../foundation/token/component-tokens'
import { useMaterialTheme } from '../../foundation/token/material-theme'
import {
  NAVIGATION_BAR_BASELINE_TOKEN_NAME,
  NAVIGATION_BAR_BASELINE_TOKENS,
} from './baseline-tokens'
import { NavigationBarIconBox } from './icon-box'
import { NavigationBarIndicator } from './indicator'
import { createNavigationBarItemModel } from './item-model'
import { NavigationBarLabel } from './label'
import {
  navigationBarHorizontalPillContentStyle,
  navigationBarHorizontalStateLayerFrame,
} from './layout'
import { NavigationBarPill } from './pill'
import { NavigationBarStateLayer } from './state-layer'
import { NAVIGATION_BAR_TOKEN_NAME, NAVIGATION_BAR_TOKENS } from './tokens'

/** One destination cell: press host, state layers and ripple, indicator pill, icon and label. */
export function NavigationBarItemCell(props: NavigationBarItemCellProps) {
  const tokens = useCompTokens<NavigationBarTokenContract>(
    NAVIGATION_BAR_TOKEN_NAME,
    NAVIGATION_BAR_TOKENS,
  )
  const baselineTokens = useCompTokens<NavigationBarBaselineTokenContract>(
    NAVIGATION_BAR_BASELINE_TOKEN_NAME,
    NAVIGATION_BAR_BASELINE_TOKENS,
  )
  const md = useMaterialTheme()
  const m = createNavigationBarItemModel(props, { tokens, baselineTokens, md })

  return (
    <View
      role="tab"
      accessibilityLabel={m.accessibilityName()}
      accessibilityState={
        m.disabled()
          ? {
              selected: m.active(),
              disabled: true,
            }
          : {
              selected: m.active(),
            }
      }
      disabled={m.disabled()}
      testID={m.props.testID
        ? `${m.props.testID}-${m.item().id}`
        : m.item().id}
      onPress={m.disabled()
        ? undefined
        : () => m.props.onChange?.(m.item().id)}
      onTouchStart={(e) => {
        if (!m.disabled())
          m.ripple.touchProps.onTouchStart(e)
      }}
      onPressDown={(e) => {
        if (!m.disabled())
          m.ripple.touchProps.onPressDown(e)
      }}
      onPressUp={m.ripple.touchProps.onPressUp}
      onMouseEnter={() => {
        if (!m.disabled())
          m.hovered.set(true)
      }}
      onMouseLeave={() => m.hovered.set(false)}
      onFocus={() => m.focused.set(true)}
      onBlur={() => m.focused.set(false)}
      android={{
        ripple: { color: m.colors().ripple, foreground: true },
      }}
      style={{
        // Horizontal items keep their content width: flexShrink 0 stops a narrow bar
        // from clipping the label.
        flexGrow: 1,
        flexShrink: m.horizontal()
          ? 0
          : 1,
        flexBasis: m.horizontal()
          ? 'auto'
          : 0,
        flexDirection: m.horizontal()
          ? 'row'
          : 'column',
        alignItems: 'center',
        justifyContent: 'center',
        // The horizontal item carries no cell padding (androidx 0): its pill provides the spaces.
        paddingTop: m.horizontal()
          ? 0
          : m.verticalPadding(),
        paddingBottom: m.horizontal()
          ? 0
          : m.verticalPadding(),
        // The vertical item's own icon-label space row (androidx's 4dp for the baseline).
        rowGap: m.horizontal()
          ? 0
          : m.pill().iconLabelSpace,
      }}
    >
      {m.horizontal()
        ? (
      /* The horizontal item: the pill WRAPS the icon+label row (16dp leading/
            trailing, derived vertical, 4dp gap) and is an absolute layer inside an
            unpadded host, so it spans the full pill frame under either box semantics. */
            <View style={{ position: 'relative', flexDirection: 'row', alignItems: 'center' }}>
              <NavigationBarPill model={m} radius={m.horizontalPillRadius()} />
              <NavigationBarStateLayer
                model={m}
                frame={() => navigationBarHorizontalStateLayerFrame(m.horizontalPillRadius())}
              />
              <View
                style={navigationBarHorizontalPillContentStyle({
                  gap: m.horizontalPill().iconLabelSpace,
                  leading: m.horizontalPill().leadingSpace,
                  trailing: m.horizontalPill().trailingSpace,
                  vertical: m.horizontalPillPadding(),
                })}
              >
                <NavigationBarIconBox model={m} />
                {m.showLabel()
                  ? <NavigationBarLabel model={m} />
                  : null}
              </View>
            </View>
          )
        : (
            <>
              <NavigationBarIndicator model={m} />
              {/* A selected destination always shows its label; `alwaysShowLabel: false`
              hides the unselected ones. */}
              {m.showLabel()
                ? <NavigationBarLabel model={m} />
                : null}
            </>
          )}
    </View>
  )
}
