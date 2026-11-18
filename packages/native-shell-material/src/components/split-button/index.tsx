/**
 * MD3 Expressive split button: a leading action and a trailing menu toggle as
 * two independent press hosts, separated by the size set's between-space.
 *
 * References:
 * - .agents/skills/material-design/references/components/split-button/
 *   {specs,guidelines,accessibility}.md
 * - .agents/skills/material-3/references/androidx-material3/SplitButton.kt
 * - .agents/skills/material-3/references/androidx-material3/tokens/
 *   SplitButton{XSmall,Small,Medium,Large,XLarge}Tokens.kt
 */

import type { JSX, ViewRef, ViewStyle } from 'nsh'
import type { IconSource } from '../../foundation/icon'

import type { AnimatedColor, ComponentTokenTree } from '../../foundation/token/component-tokens'
import type { ButtonTokenContract } from '../button/tokens'
import type { MenuAlign } from '../menu'
import type { SplitButtonTokenContract } from './tokens'
import { createMotion, effect, platform, signal, Text, View } from 'nsh'
import { Icon, iconData, iconName, isIconSource } from '../../foundation/icon'
import { noTransitionWhenReduced, springTo } from '../../foundation/motion'
import { createRipple } from '../../foundation/ripple'
import { hitSlopForTarget, springTransition, stateLayerBackground, withAlpha } from '../../foundation/style'
import { useCompTokens } from '../../foundation/token/component-tokens'
import { useMaterialTheme } from '../../foundation/token/material-theme'
import { bezierFrom, cornerRadiusFrom, springConfigFrom, springFrom, stateLayerOpacityFrom } from '../../foundation/token/read'
import { BUTTON_TOKENS } from '../button/tokens'
import { Menu, MenuItem } from '../menu'
import {
  SPLIT_BUTTON_SIZE_TOKENS,
  SPLIT_BUTTON_TOKEN_NAME,
  SPLIT_BUTTON_TOKENS,

} from './tokens'

export * from './tokens'

export type SplitButtonVariant = 'filled' | 'tonal' | 'elevated' | 'outlined'
export type SplitButtonSize = 'xs' | 'sm' | 'md' | 'lg' | 'xl'
/** An icon slot: a name (sized + colored here) or a caller element (caller owns both). */
export type SplitButtonIcon = IconSource | JSX.Element

export interface SplitButtonItem {
  id: string
  label: string
  /** Optional leading icon of the menu row (`IconSource`). */
  icon?: IconSource
  /**
   * A row the menu shows but cannot select (guidelines.md): it stays visible,
   * focusable and announces its disabled state.
   */
  disabled?: boolean
}

export interface SplitButtonProps {
  /**
   * The leading action's label. OPTIONAL: omit it (keeping `icon`) for the
   * icon-only leading button (androidx LeadingButton); then pass
   * `actionAccessibilityLabel` so the action keeps a name.
   */
  label?: string
  /** The action's icon: a name (sized + colored per variant) or an element (caller owns its color). */
  icon?: SplitButtonIcon
  /** Accessible name of the leading action, overriding the label — the only name an icon-only action has. */
  actionAccessibilityLabel?: string
  /** Accessible name of the trailing toggle (default "More options") — it should say it reveals related choices. */
  menuAccessibilityLabel?: string
  /** The attached menu's entries, in order (the default list; ignored when `panel` is given). */
  items?: SplitButtonItem[]
  /** Called when the leading action is pressed. */
  onAction?: () => void
  /** Called with a menu item's id when it is selected (the menu closes). */
  onChange?: (id: string) => void
  /** "filled" (default), "tonal", "elevated" or "outlined" (the md.comp.button.* sets). */
  variant?: SplitButtonVariant
  /**
   * "xs" (32), "sm" (40, default), "md" (56), "lg" (96), "xl" (136) high
   * — the hub's five size sets. guidelines.md Usage lists Small as the default.
   */
  size?: SplitButtonSize
  /** Disables both segments (the menu can no longer be opened). */
  disabled?: boolean
  /**
   * Which edge of the button the attached menu hangs from: "bottom" (default) or
   * "top". Anchored to the TRAILING button (guidelines); Menu repositions it to a
   * side with room when cut off.
   */
  menuAlign?: MenuAlign
  /**
   * A customized panel (guidelines: it "can be customized to open other
   * components like cards") inside the same anchored Menu surface. The callback's
   * `close` dismisses through the menu; the caller owns the panel's INITIAL
   * FOCUS, and a `group` role keeps AT from expecting menuitems.
   */
  panel?: (close: () => void) => JSX.Element
  /** Layout-only classes for the caller (visual overrides go through `style`). */
  class?: string
  /** Extra style, merged over the component's own (wins). */
  style?: any
  /** Test id: `<testID>-action`, `-menu`, `-panel`, `-item-<id>`. */
  testID?: string
}

/** The chevron's optical offset while collapsed (hub Measurements, not a token row). */
const MENU_ICON_OFFSET: Readonly<Record<SplitButtonSize, number>> = {
  xs: 1,
  sm: 1,
  md: 2,
  lg: 3,
  xl: 6,
}

/**
 * The attached menu's distance from the trailing button (guidelines: 4dp; Menu's
 * own gap is 8).
 */
const SPLIT_BUTTON_MENU_GAP = 4

/** Android draws the native ripple; other platforms render the ink. */
const IS_ANDROID = platform.os === 'android'

/** Web hit-tests the border box (`elementFromPoint` ignores `hitSlop`), so a sub-48dp segment grows it. */
const IS_WEB = platform.os === 'web'

/** guidelines.md Usage: Small (40dp) is the default of the five sizes. */
const DEFAULT_SIZE: SplitButtonSize = 'sm'

/** androidx LeadingButtonMinWidth; the hub publishes no icon-only width row. */
const ICON_ONLY_MIN_WIDTH = 48

/**
 * The web press host when the visual segment is under the 48dp target: the same
 * outset `hitSlopForTarget` would add, as box growth plus a pull-back margin.
 */
function webTargetBox(height: number, outset: number, width?: number): ViewStyle {
  return {
    height: height + outset * 2,
    ...(width === undefined
      ? {}
      : { width: width + outset * 2 }),
    marginTop: -outset,
    marginRight: -outset,
    marginBottom: -outset,
    marginLeft: -outset,
    paddingTop: outset,
    paddingRight: outset,
    paddingBottom: outset,
    paddingLeft: outset,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
  }
}

/**
 * The four-corner radii of one segment: logical radii, so the silhouette mirrors
 * with the row under a right-to-left layout (guidelines).
 */
function segmentRadii(side: 'leading' | 'trailing', outer: number, inner: number): ViewStyle {
  return side === 'leading'
    ? {
        borderTopStartRadius: outer,
        borderBottomStartRadius: outer,
        borderTopEndRadius: inner,
        borderBottomEndRadius: inner,
      }
    : {
        borderTopEndRadius: outer,
        borderBottomEndRadius: outer,
        borderTopStartRadius: inner,
        borderBottomStartRadius: inner,
      }
}

/** A leading-icon slot: name → sized + colored Icon, element → untouched. */
function renderIconSlot(spec: SplitButtonIcon | undefined, size: number, color: string): JSX.Element | null {
  if (spec === undefined)
    return null
  return isIconSource(spec)
    ? <Icon name={iconName(spec)} icon={iconData(spec)} size={size} color={color} />
    : spec
}

/**
 * The SplitButton's colors, read one-way from the Button family's tree
 * (`md.comp.button.<variant>.*`) — null = transparent.
 */
export function splitButtonColors(
  variant: SplitButtonVariant,
  state: { disabled?: boolean } = {},
  tokens: ComponentTokenTree<ButtonTokenContract>,
): { container: string | null, content: string, stateLayer: string, outline: AnimatedColor | null } {
  const row = tokens[variant]
  if (state.disabled) {
    const container = row.disabled.container.color()
    return {
      container:
        container === null
          ? null
          : withAlpha(container, row.disabled.container.opacity()),
      content: withAlpha(row.disabled.labelText.color(), row.disabled.labelText.opacity()),
      // Unused while disabled (the engine skips hover/focus/active).
      stateLayer: row.hovered.stateLayer.color(),
      outline: row.disabled.outline.color(),
    }
  }
  const outline = row.outline.color()
  return {
    container: row.container.color(),
    content: row.labelText.color(),
    stateLayer: row.hovered.stateLayer.color(),
    outline,
  }
}

/** An action + menu-toggle split button. */
export function SplitButton(props: SplitButtonProps) {
  const open = signal(false)
  const actionRipple = createRipple()
  const menuRipple = createRipple()
  /** The trailing segment's node: the attached menu's overlay anchor. */
  let trailing: ViewRef | undefined
  const tokens = useCompTokens<SplitButtonTokenContract>(SPLIT_BUTTON_TOKEN_NAME, SPLIT_BUTTON_TOKENS)
  /** The Button family's color/state/elevation rows, read one-way (no cycle). */
  const buttonTokens = useCompTokens<ButtonTokenContract>('button', BUTTON_TOKENS)
  const md = useMaterialTheme()

  // The chevron rotates 180° when the menu opens and its optical offset rides
  // translateX, both on the standard-set spring (springConfig converts the
  // token's damping fraction to Animated's coefficient).
  const chevron = createMotion({
    initial: { translateX: -MENU_ICON_OFFSET[props.size ?? DEFAULT_SIZE] },
  })
  effect(() => {
    const spec = springConfigFrom(md, 'fastSpatial', 'standard')
    const opened = open()
    const offset = MENU_ICON_OFFSET[props.size ?? DEFAULT_SIZE]
    void springTo(chevron.rotate, opened ? 180 : 0, spec)
    void springTo(chevron.translateX, opened
      ? 0
      : -offset, spec)
  })

  // The 48dp hit host stays transparent, so the visual face carries the hover,
  // focus and press layers itself.
  const actionHover = signal(false)
  const actionFocus = signal(false)
  const actionPress = signal(false)
  const menuHover = signal(false)
  const menuFocus = signal(false)
  const menuPress = signal(false)

  const variant = () => props.variant ?? 'filled'
  const size = () => props.size ?? DEFAULT_SIZE
  const s = () => tokens[SPLIT_BUTTON_SIZE_TOKENS[size()]]
  /** The cross-referenced Button size row (icon size, label type, gaps, stroke). */
  const b = () => buttonTokens[SPLIT_BUTTON_SIZE_TOKENS[size()]]
  const colors = () =>
    splitButtonColors(variant(), { disabled: props.disabled === true }, buttonTokens)
  const contentColor = () => colors().content
  const height = () => s().container.height()
  /** The pill radius: container.shape (corner.full → height/2) or the xsmall's explicit row. */
  const outerRadius = () =>
    s().outerCorner.cornerSize() ?? cornerRadiusFrom(md, s().container.shape(), height())
  const trailingWidth = () =>
    s().trailingButton.leadingSpace()
    + s().trailingButton.icon.size()
    + s().trailingButton.trailingSpace()
  /** The elevation row of the current variant/state (the Button set's). */
  const elevation = () =>
    props.disabled
      ? buttonTokens[variant()].disabled.container.elevation()
      : buttonTokens[variant()].container.elevation()
  const layerBg = (alpha: number) => stateLayerBackground(colors().container, colors().stateLayer, alpha)
  /**
   * The corner morph (androidx uses DefaultEffects, the hub publishes no row),
   * spatially transitioned so reduced motion lands it at once.
   */
  const morph = () => ({
    ...springTransition(springFrom(md, 'defaultEffects'), bezierFrom(md, 'standard')),
    ...noTransitionWhenReduced(),
  })
  /**
   * The trailing corner on the standard fast-spatial spring (same clock as the
   * chevron); on web the engine republishes the radius every frame.
   */
  const menuMorph = () => ({
    ...springTransition(springFrom(md, 'fastSpatial', 'standard'), bezierFrom(md, 'standard')),
    ...noTransitionWhenReduced(),
  })
  /** Pressed and selected share this layer: SplitButton.kt draws the checked toggle at 10%. */
  const pressedFill = () => layerBg(stateLayerOpacityFrom(md, 'pressed'))
  const disabledContainerBg = (): string | undefined =>
    colors().container ?? undefined
  /**
   * The trailing toggle's hovered/focused inner corners — omitted while the menu
   * is open so the selected (full) corners hold (androidx ranks pressed > checked).
   */
  const hoverCorners = () =>
    open()
      ? []
      : [
          segmentRadii(
            'trailing',
            outerRadius(),
            cornerRadiusFrom(md, s().innerCorner.hovered.cornerSize(), height()),
          ),
        ]
  /** Web outset matching the native hitSlop; 0 when the segment already meets 48dp. */
  const leadingOutset = () =>
    IS_WEB
      ? (hitSlopForTarget(height(), height()) ?? 0)
      : 0
  const trailingOutset = () =>
    IS_WEB
      ? (hitSlopForTarget(trailingWidth(), height()) ?? 0)
      : 0
  const restInner = () => cornerRadiusFrom(md, s().innerCorner.cornerSize(), height())
  const hoveredInner = () => cornerRadiusFrom(md, s().innerCorner.hovered.cornerSize(), height())
  const pressedInner = () => cornerRadiusFrom(md, s().innerCorner.pressed.cornerSize(), height())
  const selectedInner = () => s().trailingButton.innerCorner.selected.cornerSize()

  return (
    <View
      class={`relative self-start ${props.class ?? ''}`}
      style={props.style}
    >
      {/* SplitButtonLayout: two independent buttons `between-space` apart, each
          with its own pill corners, inner-corner morph, border and elevation. */}
      <View
        style={[
          {
            alignSelf: 'flex-start',
            flexDirection: 'row',
            alignItems: 'stretch',
            columnGap: s().betweenSpace(),
          },
        ]}
      >
        {/* Leading action — its own press host. */}
        <View
          role="button"
          disabled={props.disabled}
          accessibilityLabel={props.actionAccessibilityLabel}
          onPress={props.disabled ? undefined : props.onAction}
          hitSlop={leadingOutset() > 0
            ? undefined
            : hitSlopForTarget(height(), height())}
          testID={props.testID
            ? `${props.testID}-action`
            : undefined}
          onMouseEnter={() => {
            if (!props.disabled && leadingOutset() > 0)
              actionHover.set(true)
          }}
          onMouseLeave={() => {
            actionHover.set(false)
          }}
          onFocus={() => {
            if (!props.disabled && leadingOutset() > 0)
              actionFocus.set(true)
          }}
          onBlur={() => {
            actionFocus.set(false)
          }}
          onTouchStart={(e) => {
            if (props.disabled)
              return
            const o = leadingOutset()
            actionRipple.touchProps.onTouchStart(o === 0
              ? e
              : { ...e, locationX: e.locationX - o, locationY: e.locationY - o })
          }}
          onPressDown={(e) => {
            if (props.disabled)
              return
            const o = leadingOutset()
            if (o > 0)
              actionPress.set(true)
            actionRipple.touchProps.onPressDown(o === 0
              ? e
              : {
                  ...e,
                  position: e.position
                    ? { x: e.position.x - o, y: e.position.y - o }
                    : e.position,
                })
          }}
          onPressUp={() => {
            actionPress.set(false)
            actionRipple.touchProps.onPressUp()
          }}
          onLayout={leadingOutset() > 0
            ? undefined
            : actionRipple.touchProps.onLayout}
          android={{
            ripple: {
              color: withAlpha(colors().stateLayer, stateLayerOpacityFrom(md, 'pressed')),
              foreground: true,
            },
          }}
          style={leadingOutset() > 0
            ? webTargetBox(height(), leadingOutset())
            : [
                {
                  height: height(),
                  paddingLeft: s().leadingButton.leadingSpace(),
                  paddingRight: s().leadingButton.trailingSpace(),
                  columnGap: b().iconLabelSpace(),
                  flexDirection: 'row' as const,
                  alignItems: 'center' as const,
                  overflow: 'hidden' as const,
                  backgroundColor: colors().container ?? undefined,
                  borderWidth: colors().outline
                    ? b().outlined.outline.width()
                    : 0,
                  borderColor: colors().outline ?? undefined,
                  boxShadow: elevation().boxShadow ?? undefined,
                  transitionProperty: 'backgroundColor, borderColor, borderRadius',
                  ...morph(),
                  // Icon-only: center the content at the androidx leading min width.
                  ...(props.label == null
                    ? { justifyContent: 'center' as const, minWidth: ICON_ONLY_MIN_WIDTH }
                    : {}),
                },
                segmentRadii('leading', outerRadius(), restInner()),
              ]}
          hoverStyle={leadingOutset() > 0
            ? undefined
            : [
                segmentRadii('leading', outerRadius(), hoveredInner()),
                {
                  backgroundColor: layerBg(stateLayerOpacityFrom(md, 'hover')),
                },
              ]}
          focusStyle={leadingOutset() > 0
            ? undefined
            : [
                segmentRadii('leading', outerRadius(), hoveredInner()),
                {
                  backgroundColor: layerBg(stateLayerOpacityFrom(md, 'focus')),
                },
              ]}
          activeStyle={leadingOutset() > 0
            ? undefined
            : [
                segmentRadii('leading', outerRadius(), pressedInner()),
                // specs.md pressed opacity is 0.1; without this a held press
                // keeps the hover style's 0.08 composite.
                {
                  backgroundColor: pressedFill(),
                },
              ]}
          disabledStyle={leadingOutset() > 0
            ? undefined
            : {
                backgroundColor: disabledContainerBg(),
              }}
        >
          {leadingOutset() > 0
            ? (
                <View
                  onLayout={actionRipple.touchProps.onLayout}
                  style={[
                    {
                      height: height(),
                      paddingLeft: s().leadingButton.leadingSpace(),
                      paddingRight: s().leadingButton.trailingSpace(),
                      columnGap: b().iconLabelSpace(),
                      flexDirection: 'row',
                      alignItems: 'center',
                      overflow: 'hidden',
                      borderWidth: colors().outline
                        ? b().outlined.outline.width()
                        : 0,
                      borderColor: colors().outline ?? undefined,
                      boxShadow: elevation().boxShadow ?? undefined,
                      // The layer color snaps: a background transition here restarts
                      // every frame on web and never leaves hover.
                      transitionProperty: 'borderRadius',
                      ...menuMorph(),
                      pointerEvents: 'none',
                      ...(props.label == null
                        ? { justifyContent: 'center', minWidth: ICON_ONLY_MIN_WIDTH }
                        : {}),
                    },
                    segmentRadii(
                      'leading',
                      outerRadius(),
                      actionPress()
                        ? pressedInner()
                        : actionFocus() || actionHover()
                          ? hoveredInner()
                          : restInner(),
                    ),
                    {
                      backgroundColor: props.disabled
                        ? disabledContainerBg()
                        : actionPress()
                          ? pressedFill()
                          : actionFocus()
                            ? layerBg(stateLayerOpacityFrom(md, 'focus'))
                            : actionHover()
                              ? layerBg(stateLayerOpacityFrom(md, 'hover'))
                              : colors().container ?? undefined,
                    },
                  ]}
                >
                  {IS_ANDROID
                    ? null
                    : actionRipple.ink(colors().stateLayer)}
                  {renderIconSlot(props.icon, b().icon.size(), contentColor())}
                  {props.label != null
                    ? (
                        <Text style={[
                          b().labelText(),
                          {
                            color: contentColor(),
                          },
                        ]}
                        >{props.label}
                        </Text>
                      )
                    : null}
                </View>
              )
            : (
                <>
                  {/* The pressed ink (non-Android); Android draws the native ripple. */}
                  {IS_ANDROID
                    ? null
                    : actionRipple.ink(colors().stateLayer)}
                  {renderIconSlot(props.icon, b().icon.size(), contentColor())}
                  {props.label != null
                    ? (
                        <Text style={[
                          b().labelText(),
                          {
                            color: contentColor(),
                          },
                        ]}
                        >{props.label}
                        </Text>
                      )
                    : null}
                </>
              )}
        </View>

        {/* Trailing menu toggle — its own press host; open, its inner corners go
            FULL (inner-corner.selected) with the pressed layer staying on. */}
        <View
          {...(trailingOutset() > 0
            ? {}
            : {
                ref: (node: ViewRef) => {
                  trailing = node
                },
              })}
          role="button"
          disabled={props.disabled}
          accessibilityLabel={props.menuAccessibilityLabel ?? 'More options'}
          accessibilityState={{
            // A menu trigger: `expanded` is aria-expanded on the button role
            // (nsh's popup-trigger mapping).
            expanded: open(),
            disabled: props.disabled,
          }}
          testID={props.testID
            ? `${props.testID}-menu`
            : undefined}
          onPress={props.disabled
            ? undefined
            : () => open.update(o => !o)}
          hitSlop={trailingOutset() > 0
            ? undefined
            : hitSlopForTarget(trailingWidth(), height())}
          onMouseEnter={() => {
            if (!props.disabled && trailingOutset() > 0)
              menuHover.set(true)
          }}
          onMouseLeave={() => {
            menuHover.set(false)
          }}
          onFocus={() => {
            if (!props.disabled && trailingOutset() > 0)
              menuFocus.set(true)
          }}
          onBlur={() => {
            menuFocus.set(false)
          }}
          onTouchStart={(e) => {
            if (props.disabled)
              return
            const o = trailingOutset()
            menuRipple.touchProps.onTouchStart(o === 0
              ? e
              : { ...e, locationX: e.locationX - o, locationY: e.locationY - o })
          }}
          onPressDown={(e) => {
            if (props.disabled)
              return
            const o = trailingOutset()
            if (o > 0)
              menuPress.set(true)
            menuRipple.touchProps.onPressDown(o === 0
              ? e
              : {
                  ...e,
                  position: e.position
                    ? { x: e.position.x - o, y: e.position.y - o }
                    : e.position,
                })
          }}
          onPressUp={() => {
            menuPress.set(false)
            menuRipple.touchProps.onPressUp()
          }}
          onLayout={trailingOutset() > 0
            ? undefined
            : menuRipple.touchProps.onLayout}
          android={{
            ripple: {
              color: withAlpha(colors().stateLayer, stateLayerOpacityFrom(md, 'pressed')),
              foreground: true,
            },
          }}
          style={trailingOutset() > 0
            ? webTargetBox(height(), trailingOutset(), trailingWidth())
            : [
                {
                  height: height(),
                  width: trailingWidth(),
                  alignItems: 'center' as const,
                  justifyContent: 'center' as const,
                  overflow: 'hidden' as const,
                  // Selected keeps the container color and adds the 10% layer.
                  backgroundColor: open()
                    ? pressedFill()
                    : colors().container ?? undefined,
                  borderWidth: colors().outline
                    ? b().outlined.outline.width()
                    : 0,
                  borderColor: colors().outline ?? undefined,
                  boxShadow: elevation().boxShadow ?? undefined,
                  // Radius only: a background transition republished every frame
                  // never leaves rest on web.
                  transitionProperty: 'borderRadius',
                  ...menuMorph(),
                },
                segmentRadii(
                  'trailing',
                  outerRadius(),
                  open()
                    ? selectedInner()
                    : restInner(),
                ),
              ]}
          hoverStyle={trailingOutset() > 0
            ? undefined
            : [
                ...hoverCorners(),
                {
                  backgroundColor: open()
                    ? pressedFill()
                    : layerBg(stateLayerOpacityFrom(md, 'hover')),
                },
              ]}
          focusStyle={trailingOutset() > 0
            ? undefined
            : [
                ...hoverCorners(),
                {
                  backgroundColor: open()
                    ? pressedFill()
                    : layerBg(stateLayerOpacityFrom(md, 'focus')),
                },
              ]}
          activeStyle={trailingOutset() > 0
            ? undefined
            : [
                segmentRadii(
                  'trailing',
                  outerRadius(),
                  open()
                    ? selectedInner()
                    : pressedInner(),
                ),
                {
                  backgroundColor: pressedFill(),
                },
              ]}
          expandedStyle={trailingOutset() > 0
            ? undefined
            : [
                segmentRadii('trailing', outerRadius(), selectedInner()),
                {
                  backgroundColor: pressedFill(),
                },
              ]}
          disabledStyle={trailingOutset() > 0
            ? undefined
            : {
                backgroundColor: disabledContainerBg(),
              }}
        >
          {trailingOutset() > 0
            ? (
                <View
                  ref={node => (trailing = node)}
                  onLayout={menuRipple.touchProps.onLayout}
                  style={[
                    {
                      height: height(),
                      width: trailingWidth(),
                      alignItems: 'center',
                      justifyContent: 'center',
                      overflow: 'hidden',
                      borderWidth: colors().outline
                        ? b().outlined.outline.width()
                        : 0,
                      borderColor: colors().outline ?? undefined,
                      boxShadow: elevation().boxShadow ?? undefined,
                      transitionProperty: 'borderRadius',
                      ...menuMorph(),
                      pointerEvents: 'none',
                    },
                    segmentRadii(
                      'trailing',
                      outerRadius(),
                      open()
                        ? selectedInner()
                        : menuPress()
                          ? pressedInner()
                          : menuFocus() || menuHover()
                            ? hoveredInner()
                            : restInner(),
                    ),
                    {
                      backgroundColor: props.disabled
                        ? disabledContainerBg()
                        : open() || menuPress()
                          ? pressedFill()
                          : menuFocus()
                            ? layerBg(stateLayerOpacityFrom(md, 'focus'))
                            : menuHover()
                              ? layerBg(stateLayerOpacityFrom(md, 'hover'))
                              : colors().container ?? undefined,
                    },
                  ]}
                >
                  {IS_ANDROID
                    ? null
                    : menuRipple.ink(colors().stateLayer)}
                  <View style={chevron.style}>
                    <Icon name="expand-more" size={s().trailingButton.icon.size()} color={contentColor()} />
                  </View>
                </View>
              )
            : (
                <>
                  {IS_ANDROID
                    ? null
                    : menuRipple.ink(colors().stateLayer)}
                  <View style={chevron.style}>
                    <Icon name="expand-more" size={s().trailingButton.icon.size()} color={contentColor()} />
                  </View>
                </>
              )}
        </View>
      </View>

      {/* Attached menu, anchored to the TRAILING segment with the page's 4dp gap.
          Menu moves it to a side with room when cut off and dismisses from
          anywhere outside; a custom `panel` replaces the rows and closes itself. */}
      <Menu
        anchor={trailing}
        gap={SPLIT_BUTTON_MENU_GAP}
        panelRole={props.panel
          ? 'group'
          : undefined}
        open={open()}
        onDismiss={() => open.set(false)}
        align={props.menuAlign}
        testID={props.testID
          ? `${props.testID}-panel`
          : undefined}
      >
        {props.panel
          ? props.panel(() => open.set(false))
          : (
              <Each of={props.items ?? []} key={item => item.id}>
                {item => (
                  <MenuItem
                    label={item().label}
                    icon={item().icon}
                    disabled={item().disabled}
                    testID={props.testID
                      ? `${props.testID}-item-${item().id}`
                      : undefined}
                    onPress={() => {
                      open.set(false)
                      props.onChange?.(item().id)
                    }}
                  />
                )}
              </Each>
            )}
      </Menu>
    </View>
  )
}
