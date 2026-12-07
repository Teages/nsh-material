/**
 * The FAB menu's row layer: one 56dp `-container` row — its role and disabled gate, the staggered
 * entrance/leave motion, the ripple and the per-state fill — with its icon and label.
 *
 * References:
 * - .agents/skills/material-design/references/components/fab-menu/
 *   {specs,guidelines,accessibility}.md
 * - .agents/skills/material-implementation/source/androidx-material3/FloatingActionButtonMenu.kt
 */

import type { JSX } from 'nsh'
import type { ElevationRow } from '../../foundation/token/material-theme'
import type { FabMenuModel } from './model'
import type { FabMenuItem, FabMenuItemIcon } from './types'
import { Animated, cleanup, createMotion, effect, platform, reduceMotion, Text, View } from 'nsh'
import { Icon, iconData, iconName, isIconSource } from '../../foundation/icon'
import { springPresetFrom } from '../../foundation/motion'
import { createRipple } from '../../foundation/ripple'
import { bezierFrom, cornerRadiusFrom, springFrom } from '../../foundation/token/read'
import { fabMenuLayer, fabMenuRowShadow } from './colors'
import { FAB_MENU_MIN_WIDTH } from './geometry'
import { createFabMenuItemGesture } from './gesture'
import { fabMenuFocusRing, fabMenuItemStyle, fabMenuRowPaint } from './layout'
import { FAB_MENU_ITEM_RISE, fabMenuItemDelay, fabMenuRevealHead } from './motion'
import { FAB_MENU_DISABLED_CONTENT_OPACITY } from './tokens'

/** A name becomes a sized, colored Icon; an element passes through, fading when disabled. */
function renderItemIcon(
  spec: FabMenuItemIcon | undefined,
  size: number,
  color: string,
  disabledOpacity: number | null,
): JSX.Element | null {
  if (spec === undefined)
    return null
  const icon
    = isIconSource(spec)
      ? (
          <Icon name={iconName(spec)} icon={iconData(spec)} size={size} color={color} />
        )
      : (
          spec
        )
  return disabledOpacity === null
    ? icon
    : <View style={{ opacity: disabledOpacity }}>{icon}</View>
}

/** One menu entry: the pressable row, its ripple and its reveal motion. */
export function FabMenuItemRow(props: {
  model: FabMenuModel
  item: () => FabMenuItem
  index: () => number
}) {
  const model = props.model
  const md = model.md
  const { item, index } = props
  // Rows persist across prop changes: the ripple and the motion
  // live for the row's lifetime.
  const ripple = createRipple()
  const motion = createMotion({
    initial: { opacity: 0, translateY: FAB_MENU_ITEM_RISE },
  })
  const gesture = createFabMenuItemGesture({ model, item, ripple })
  const disabled = () => model.itemDisabled(item().id)
  const colors = () => model.itemColors(item().id)
  const set = () => model.itemSet()
  /** The press feedback's one layer: the row's pressed row. */
  const inkLayer = () => ({
    color: colors().stateLayer,
    opacity: set().pressed.stateLayer.opacity(),
  })
  const shadowOf = (row: ElevationRow) => fabMenuRowShadow(row, set().container.shadowColor())
  /** The flat state-layer composite for hover/focus over the opaque container. */
  const layered = (alpha: number): string => fabMenuLayer(colors(), alpha)
  const metrics = () => model.menuItem()

  // One retargeting motion per row (androidx's persistent
  // Animatable pattern): the effect stops the previous tree on
  // each open↔close flip, so an interruption never leaves a
  // pending entrance fighting the leave. Entering staggers
  // bottom-first, leaving top-first (the bottom row lands last).
  effect(() => {
    const reduced = reduceMotion()
    const i = index()
    const entering = !model.exiting()
    const n = model.props.items.length
    const s = model.exitSeq()
    // The reveal line's travel, clamped to one sweep: an interrupted
    // phase only plays its remainder.
    const head = fabMenuRevealHead(model.phaseAt(), n, Date.now())
    const delay = reduced
      ? 0
      : fabMenuItemDelay({ entering, index: i, count: n, head })
    // The rise/fall is spatial, so it jumps when reduced; the fade plays.
    if (reduced)
      motion.translateY.set(entering ? 0 : FAB_MENU_ITEM_RISE)
    const move = Animated.parallel([
      // The official per-item alpha spring (FastEffects).
      Animated.spring(motion.opacity, {
        toValue: entering ? 1 : 0,
        ...springPresetFrom(md, 'fastEffects'),
      }),
      // The official width spring (FastSpatial), as the rise/fall
      // (AnimatedValue cannot bind width).
      ...(reduced
        ? []
        : [
            Animated.spring(motion.translateY, {
              toValue: entering ? 0 : FAB_MENU_ITEM_RISE,
              ...springPresetFrom(md, 'fastSpatial'),
            }),
          ]),
    ])
    const animated = delay > 0
      ? Animated.sequence([
          Animated.delay(delay),
          move,
        ])
      : move
    void animated.start().then(({ finished }) => {
      // Only the bottom row, and only the latest phase, may report it.
      if (!entering && finished && s === model.exitSeq() && i === n - 1)
        model.reportExit(s)
    })
    cleanup(() => animated.stop())
  })

  return (
    <View
      // fab-menu/accessibility.md §Labeling elements, Android: rows
      // are buttons; the web defers to the menus contract (`menuitem`).
      role={platform.os === 'android'
        ? 'button'
        : 'menuitem'}
      accessibilityLabel={item().label}
      accessibilityState={{
        disabled: disabled(),
      }}
      testID={model.props.testID
        ? `${model.props.testID}-item-${item().id}`
        : undefined}
      disabled={disabled()}
      onPress={
        disabled()
          ? undefined
          : ripple.wrapOnPress(() => model.select(item().id))
      }
      {...gesture}
      style={[
        fabMenuItemStyle({
          height: metrics().height,
          minWidth: FAB_MENU_MIN_WIDTH,
          paddingLeft: metrics().leadingSpace,
          paddingRight: metrics().trailingSpace,
          columnGap: metrics().iconLabelSpace,
          corner: cornerRadiusFrom(md, metrics().shape, metrics().height),
          background: colors().container,
          shadow: shadowOf(metrics().elevation),
          spring: springFrom(md, 'fastEffects'),
          standard: bezierFrom(md, 'standard'),
        }),
        motion.style,
      ]}
      activeStyle={shadowOf(set().pressed.container.elevation())}
      hoverStyle={fabMenuRowPaint(
        layered(set().hovered.stateLayer.opacity()),
        shadowOf(set().hovered.container.elevation()),
      )}
      // The layer, its elevation and the 3dp secondary ring all follow `focus-visible:`:
      // the focus a press leaves behind draws none of them.
      focusVisibleStyle={{
        ...fabMenuRowPaint(
          layered(set().focused.stateLayer.opacity()),
          shadowOf(set().focused.container.elevation()),
        ),
        ...fabMenuFocusRing(md),
      }}
    >
      {/* The pressed ink, clipped by this row. */}
      {ripple.ink(inkLayer())}
      {renderItemIcon(
        item().icon,
        metrics().iconSize,
        colors().content,
        disabled() && typeof item().icon !== 'string'
          ? FAB_MENU_DISABLED_CONTENT_OPACITY
          : null,
      )}
      <Text
        style={[
          metrics().labelType,
          { color: colors().label ?? colors().content },
        ]}
      >
        {item().label}
      </Text>
    </View>
  )
}
