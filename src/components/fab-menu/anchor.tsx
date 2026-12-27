/**
 * The FAB menu's anchor layer: one persistent host for the FAB ↔ close-button transform — its
 * box, labels, hit target, ripple and press squash — with its glyph and label contents.
 *
 * References:
 * - .agents/skills/material-design/references/components/fab-menu/
 *   {specs,guidelines,accessibility}.md
 * - .agents/skills/material-implementation/source/androidx-material3/FloatingActionButtonMenu.kt
 */

import type { Motion, ViewRef } from 'nsh'
import type { FabMenuModel } from './model'
import { createMotion, Text, View } from 'nsh'
import { InternalGlyph } from '../../foundation/internal-glyph'
import { createRipple } from '../../foundation/ripple'
import { hitSlopForTarget } from '../../foundation/style'
import { bezierFrom, cornerRadiusFrom, springFrom } from '../../foundation/token/read'
import { fabMenuLayer } from './colors'
import { createFabMenuAnchorGesture } from './gesture'
import { fabMenuAnchorInkClip, fabMenuAnchorStyle, fabMenuFocusRing, fabMenuShadowStyle } from './layout'

/** The anchor: the FAB while closed, the menu's close button while open. */
export function FabMenuAnchor(props: {
  model: FabMenuModel
  /** The glyph's motion: the choreography springs it between the add cross and the close mark. */
  icon: Motion
  /** The anchor's node: the open pass and Escape move the screen reader's focus to it. */
  onRef: (node: ViewRef) => void
}) {
  const model = props.model
  const md = model.md
  const ripple = createRipple()
  const press = createMotion()
  const gesture = createFabMenuAnchorGesture({ model, ripple, press })
  /** The press feedback's one layer: the anchor's pressed row. */
  const inkLayer = () => ({
    color: model.anchorColors().stateLayer,
    opacity: model.anchorLayerOpacity('pressed'),
  })
  const open = () => model.openCloseButton()
  const labeled = () => model.props.label != null
  /** The current form's height: the close button's while open, the closed size row's otherwise. */
  const height = () => open()
    ? model.close().height
    : model.closed().height
  /** The current form's corner radius: the close button's while open, the closed row's otherwise. */
  const corner = () => open()
    ? cornerRadiusFrom(md, model.close().shape, model.close().height)
    : cornerRadiusFrom(md, model.closed().shape, model.closed().height)
  const face = () => fabMenuAnchorStyle({
    height: height(),
    // The labeled closed form hugs its content; the icon-only one takes the row's width.
    width: open()
      ? model.close().width
      : labeled()
        ? null
        : model.closed().width,
    paddingLeft: !open() && labeled()
      ? model.closed().leadingSpace
      : null,
    paddingRight: !open() && labeled()
      ? model.closed().trailingSpace
      : null,
    columnGap: !open() && labeled()
      ? model.closed().iconLabelSpace
      : null,
    corner: corner(),
    background: model.anchorColors().container,
    shadow: fabMenuShadowStyle(model.anchorShadow().rest),
    spring: springFrom(md, 'fastEffects'),
    standard: bezierFrom(md, 'standard'),
  })

  return (
    <View
      ref={props.onRef}
      role="button"
      disabled={model.props.disabled}
      onPress={model.props.disabled
        ? undefined
        : ripple.wrapOnPress(() => model.props.onChange?.(!model.props.open))}
      // Two labeling rules for one element: closed it is the FAB and describes
      // the menu it opens (the caller's `anchorLabel`); open it is the close
      // button, "Toggle menu". On the web it stays the FAB.
      accessibilityLabel={open()
        ? 'Toggle menu'
        : (model.props.anchorLabel ?? 'Toggle menu')}
      // fab-menu/accessibility.md §Labeling elements: the close button reports
      // expanded/collapsed — but a disabled anchor renders no menu.
      accessibilityState={{ disabled: model.props.disabled, expanded: model.props.open && !model.props.disabled }}
      // A 40dp small FAB still has to reach the 48dp target.
      hitSlop={hitSlopForTarget(height(), height())}
      testID={model.props.testID
        ? `${model.props.testID}-fab`
        : undefined}
      {...gesture}
      hoverStyle={{
        backgroundColor: fabMenuLayer(model.anchorColors(), model.anchorLayerOpacity('hovered')),
        ...fabMenuShadowStyle(model.anchorShadow().hover),
      }}
      // The layer and the 3dp secondary ring both follow `focus-visible:`: the focus a
      // press leaves behind draws neither (the anchor's closed form is the regular FAB).
      focusVisibleStyle={{
        backgroundColor: fabMenuLayer(model.anchorColors(), model.anchorLayerOpacity('focused')),
        ...fabMenuFocusRing(md),
      }}
      disabledStyle={{
        backgroundColor: model.disabledContainer(),
        // No disabled rows in the hub sets; shadow dropped per the Button/Fab precedent.
        boxShadow: 'none',
      }}
      style={[
        face(),
        press.style,
        model.props.style,
      ]}
    >
      {/* The pressed ink, clipped by this face's overlay. */}
      {ripple.ink(inkLayer(), fabMenuAnchorInkClip({
        corner: corner(),
        spring: springFrom(md, 'fastEffects'),
        standard: bezierFrom(md, 'standard'),
      }))}
      <View style={props.icon.style}>
        <InternalGlyph
          name="close"
          size={open()
            ? model.close().iconSize
            : model.closed().iconSize}
          color={model.anchorContent()}
        />
      </View>
      {!open() && model.props.label != null
        ? (
            <Text style={[
              model.labelTypeStyle(),
              {
                color: model.anchorLabel(),
              },
            ]}
            >{model.props.label}
            </Text>
          )
        : null}
    </View>
  )
}
