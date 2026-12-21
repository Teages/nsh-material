/**
 * The FAB menu's open column: the native Overlay hanging above the anchor, the touch screens'
 * outside-press catcher, and the scrolling rows.
 *
 * References:
 * - .agents/skills/material-design/references/components/fab-menu/
 *   {specs,guidelines,accessibility}.md
 * - .agents/skills/material-implementation/source/androidx-material3/FloatingActionButtonMenu.kt
 */

import type { FabMenuModel } from './model'
import { Overlay, platform, Scroll, View } from 'nsh'
import { OutsideCatcher } from '../../foundation/outside-catcher'
import { FabMenuItemRow } from './item-row'
import { fabMenuScrollWrapperStyle } from './layout'

export function FabMenuNativePanel(props: {
  model: FabMenuModel
  /** Escape / the Android back button, topmost overlay first. */
  onCancel: () => void
}) {
  const model = props.model

  // Touch screens: the outside press must only dismiss. The
  // anchor is exempt, so the FAB keeps its own toggle press. Gated
  // on `open`, NOT the mount window: a catcher riding the leave
  // stagger would swallow the FAB's next press.
  const catcher = () => {
    const anchor = model.rootHost.node
    return platform.desktop || !model.props.open || anchor === undefined
      ? null
      : (
          <OutsideCatcher
            anchor={anchor}
            placed={model.placed}
            onDismiss={model.dismiss}
            testID={model.props.testID}
          />
        )
  }

  // The rows' View. The overflow path attaches the panel's layout probe to
  // the wrapper around the Scroll; the unclipped path attaches it to the View.
  const renderRows = (attachPanelLayout: boolean) => (
    <View
      role="menu"
      onLayout={attachPanelLayout ? model.props.onPanelLayout : undefined}
      testID={model.props.testID
        ? `${model.props.testID}-menu`
        : undefined}
      style={{
        alignItems: 'flex-end',
        rowGap: model.menuItem().betweenSpace,
      }}
    >
      <Each of={model.props.items} key={item => item.id}>
        {(item, index) => <FabMenuItemRow model={model} item={item} index={index} />}
      </Each>
    </View>
  )

  return (
    <>
      {catcher()}
      {/* The menu column rides the native Overlay: above all other
      content, hanging ABOVE the anchor and right-aligned (androidx
      default Alignment.End; hub: trailing edge), moved below when
      there is no room above. */}
      <Overlay
        anchor={model.rootHost.node}
        placement="top"
        align="end"
        offset={model.close().betweenSpace}
        onPosition={(e) => {
          model.placed.update(n => n + 1)
          model.availableHeight.set(e.available.height)
        }}
        onPressOutside={model.dismiss}
        onCancel={props.onCancel}
      >
        {/* guidelines.md §Scrolling: the rows scroll when the window
        cannot hold them. The close button is the anchor OUTSIDE this
        Scroll, so no row can paint over it
        (accessibility.md §Close button access). Only an overflowing
        column mounts the clipping wrapper and the Scroll: a menu that
        fits renders its rows unclipped, so their outer focus rings and
        elevation shadows are not cut off at the panel edge. */}
        <If when={model.scrollable()}>
          {() => (
            <View
              onLayout={model.props.onPanelLayout}
              style={fabMenuScrollWrapperStyle(model.scrollCap())}
            >
              <Scroll
                testID={model.props.testID
                  ? `${model.props.testID}-scroll`
                  : undefined}
                scrollbar
                style={{ flexShrink: 1 }}
              >
                {renderRows(false)}
              </Scroll>
            </View>
          )}
        </If>
        <If when={!model.scrollable()}>
          {() => renderRows(true)}
        </If>
      </Overlay>
    </>
  )
}
