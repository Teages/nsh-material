/**
 * One tab cell: the press host (role tab) with its state layers and ink, the composition and the
 * inline indicator fallback the active tab carries before the row's first layout pass.
 *
 * References:
 * - .agents/skills/material-design/references/components/tabs/
 *   {specs,guidelines,accessibility}.md
 * - .agents/skills/material-implementation/source/androidx-material3/{Tab,TabRow}.kt
 * - .agents/skills/material-implementation/source/androidx-material3/tokens/
 *   {Primary,Secondary}NavigationTabTokens.kt
 */

import type { TabsModel } from './model'
import type { TabItem } from './types'
import { computed, signal, View } from 'nsh'
import { createRipple } from '../../foundation/ripple'
import { renderTabContent } from './content'
import { tabColors, tabsFocusIndicator } from './data'
import { renderTabInlineIndicator } from './inline-indicator'
import { tabsCellStyle } from './layout'

/** One tab cell: the press host (role tab) with the state layers + ink, the composition and the fallback. */
export function TabCell(props: {
  tab: () => TabItem
  /** The row's model: the selection, the measured frames and the row's two component token trees, bound once by Tabs. */
  model: TabsModel
}) {
  const tab = props.tab
  const model = props.model
  const ripple = createRipple()

  // Interaction signals feeding the per-state CONTENT color rows (a child view cannot carry
  // the host's state styles). The state LAYER backgrounds stay on StateStyleProps.
  const hovered = signal(false)
  const focused = signal(false)
  const pressed = signal(false)

  const disabled = () => tab().disabled === true
  const leading = () => tab().icon !== undefined && tab().iconPosition === 'leading'
  /** The tab's ONE accessible name: the visible label (or the icon-only override) plus the badge. */
  const accessibleName = () => {
    const label = tab().label !== undefined && tab().label !== ''
      ? tab().label
      : undefined
    const override = tab().accessibilityLabel !== undefined && tab().accessibilityLabel !== ''
      ? tab().accessibilityLabel
      : undefined
    if (label === undefined && override === undefined)
      throw new Error('Tabs: a TabItem needs a label or an accessibilityLabel')
    const name = override ?? label!
    return tab().badgeLabel
      ? `${name}, ${tab().badgeLabel}`
      : name
  }

  // Every color the cell touches, folded into one reactive read.
  // FIXME(nsh): interaction reads the cell's focused signal on any focus, swapping
  // label, Canvas/Image icon and badge tokens on pointer focus too. Needs a JS
  // focus-visible flag/event from nsh (group-focus-visible/ cannot tint Canvas/Image
  // icons or override reactive inline token styles).
  const colors = computed(() =>
    tabColors(
      model.variant(),
      {
        selected: model.isActive(tab().id),
        disabled: disabled(),
        interaction: pressed()
          ? 'pressed'
          : focused()
            ? 'focus'
            : hovered()
              ? 'hover'
              : 'rest',
      },
      model.tokens,
    ),
  )

  /** The tab's row test id, suffixed with its id (or the bare id): `<testID>-<id>`. */
  const cellTestID = () => model.props.testID
    ? `${model.props.testID}-${tab().id}`
    : tab().id

  return (
    <View
      ref={node => model.registerNode(tab().id, node)}
      role="tab"
      // The tab is ONE element: the badge is built in the caller's items array and cannot be
      // read, so its SPOKEN text is composed into this label after the destination label.
      accessibilityLabel={accessibleName()}
      accessibilityState={disabled()
        ? {
            selected: model.isActive(tab().id),
            disabled: true,
          }
        : {
            selected: model.isActive(tab().id),
          }}
      disabled={disabled()}
      testID={cellTestID()}
      // Pressable → a Tab stop (the tablist is a pure container).
      onPress={disabled()
        ? undefined
        : ripple.wrapOnPress(() => model.select(tab().id))}
      onMouseEnter={() => {
        if (!disabled())
          hovered.set(true)
      }}
      onMouseLeave={() => {
        hovered.set(false)
      }}
      onFocus={() => {
        if (!disabled()) {
          focused.set(true)
          model.onTabFocusChange(tab().id, true)
        }
      }}
      onBlur={() => {
        focused.set(false)
        model.onTabFocusChange(tab().id, false)
      }}
      onTouchStart={(e) => {
        if (!disabled())
          ripple.touchProps.onTouchStart(e)
      }}
      onPressDown={(e) => {
        if (!disabled()) {
          pressed.set(true)
          ripple.touchProps.onPressDown(e)
        }
      }}
      onPressUp={() => {
        pressed.set(false)
        ripple.touchProps.onPressUp()
      }}
      onLayout={({ bounds }) => {
        model.reportLayout(tab().id, bounds)
        ripple.touchProps.onLayout({ bounds })
      }}
      style={tabsCellStyle({
        scrollable: model.scrollable(),
        fixedWidth: model.fixedWidth(),
        leading: leading(),
      })}
      hoverStyle={{ backgroundColor: colors().hoverBackground }}
      // Pressed replaces the hover layer (active outranks hover).
      activeStyle={{ backgroundColor: colors().pressedBackground }}
      // The focus layer and the ring both follow `focus-visible:`: the focus a
      // press leaves behind draws neither cue.
      focusVisibleStyle={{
        backgroundColor: colors().focusBackground,
        ...tabsFocusIndicator(model.variant(), model.tokens),
      }}
    >
      {/* The pressed ink, clipped by this cell's frame. */}
      {ripple.ink(colors().pressed)}
      {renderTabContent(model, tab, colors)}
      {renderTabInlineIndicator({
        model,
        tab,
        testID: cellTestID(),
      })}
    </View>
  )
}
