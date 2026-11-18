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
/**
 * An icon slot: a name from ./icon (component sizes + colors it) or a
 * caller-built element (caller owns size and color).
 */
export type SplitButtonIcon = IconSource | JSX.Element

export interface SplitButtonItem {
  id: string
  label: string
  /** Optional leading icon of the menu row (`IconSource`). */
  icon?: IconSource
  /**
   * A row the menu shows but cannot select — menus/guidelines.md: "When a
   * menu item can only be used under specific conditions, it should appear
   * disabled rather than be removed"; it stays focusable and announces its
   * disabled state (menus/accessibility.md).
   */
  disabled?: boolean
}

export interface SplitButtonProps {
  /**
   * The leading action's label. OPTIONAL: omit it (keeping `icon`) for
   * the hub anatomy's icon-only leading button — the segment then
   * centers the icon at a 48dp min width (androidx LeadingButton).
   * Supply `actionAccessibilityLabel` so the action keeps a name.
   */
  label?: string
  /**
   * Optional leading icon of the action: a name (recommended — sized +
   * colored per the variant) or an element (caller owns size and color).
   */
  icon?: SplitButtonIcon
  /**
   * Accessible name of the leading action, overriding the label text
   * (Button's accessibilityLabel precedent). The only name an icon-only
   * action has — pass it whenever `label` is omitted.
   */
  actionAccessibilityLabel?: string
  /**
   * Accessible name of the trailing menu toggle (default "More options").
   * split-button/accessibility.md: it "should indicate that it provides
   * additional choices related to the action of the main button", such as
   * "More watch options".
   */
  menuAccessibilityLabel?: string
  /** The attached menu's entries, in order (the default list; ignored when `panel` is given). */
  items?: SplitButtonItem[]
  /** Called when the leading action is pressed. */
  onAction?: () => void
  /** Called with a menu item's id when it is selected (the menu closes). */
  onChange?: (id: string) => void
  /**
   * "filled" (default), "tonal", "elevated" or "outlined" — the hub's
   * four color configurations (md.comp.button.* sets).
   */
  variant?: SplitButtonVariant
  /**
   * "xs" (32), "sm" (40, default), "md" (56), "lg" (96), "xl" (136) high
   * — the hub's five size sets. guidelines.md Usage lists Small as the default.
   */
  size?: SplitButtonSize
  /** Disables both segments (the menu can no longer be opened). */
  disabled?: boolean
  /**
   * Which edge of the button the attached menu hangs from: "bottom"
   * (default, below) or "top" (above) — Menu's `align`, exposed because the
   * button often sits inside scrollable content where a downward panel
   * could clip at the scroll viewport. The panel is anchored to the TRAILING
   * button (split-button/guidelines.md: "align the menu with the trailing
   * button when possible") and Menu's anchored Overlay repositions it to a
   * side with room when cut off (the page's fallback).
   */
  menuAlign?: MenuAlign
  /**
   * A customized panel (split-button/guidelines.md: "The split button
   * typically opens a menu, but can be customized to open other components
   * like cards"): the caller's content renders inside the SAME anchored Menu
   * surface (the native Overlay, the 4dp gap, the trailing-button alignment,
   * outside-press dismissal and Escape all stay the Menu's). The default
   * `items` list is not rendered when this is given. The callback receives
   * `close` — call it from the panel's own actions to dismiss through the
   * menu's path (the caller owns when its panel's actions close it; the menu
   * owns Escape/outside). The caller also owns the panel's INITIAL FOCUS: the
   * menu cannot know the caller's first control, so focus it when the panel
   * mounts (a mount effect on its first control's ref). The panel container
   * is a `group`, not a `menu`, so assistive tech does not expect menuitems.
   */
  panel?: (close: () => void) => JSX.Element
  /**
   * Layout-only classes for the caller (visual overrides go through
   * `style`, which merges after the component's own styles).
   */
  class?: string
  /** Extra style, merged over the component's own (wins). */
  style?: any
  /**
   * Test id: the leading segment gets `<testID>-action`, the trailing
   * toggle `<testID>-menu`, the panel `<testID>-panel` and each menu item
   * `<testID>-item-<id>`.
   */
  testID?: string
}

/**
 * The chevron's optical offset while collapsed (hub Measurements: -1/-1/-2/
 * -3/-6dp) — a measurement, not a token row.
 */
const MENU_ICON_OFFSET: Readonly<Record<SplitButtonSize, number>> = {
  xs: 1,
  sm: 1,
  md: 2,
  lg: 3,
  xl: 6,
}

/**
 * The attached menu's distance from the trailing button:
 * split-button/guidelines.md:119 "The menu should be 4dp from the split
 * button" (Menu's legacy anchor gap is 8). Module-local: the one render site
 * consumes it; the value itself is the declaration layer's business.
 */
const SPLIT_BUTTON_MENU_GAP = 4

/** Android draws the native ripple; other platforms render the ink. */
const IS_ANDROID = platform.os === 'android'

/**
 * Web hit-tests the border box (`elementFromPoint` ignores `hitSlop`).
 * A sub-48dp segment grows that box and pulls the margin box back.
 */
const IS_WEB = platform.os === 'web'

/** guidelines.md Usage: Small (40dp) is the default of the five sizes. */
const DEFAULT_SIZE: SplitButtonSize = 'sm'

/** androidx LeadingButtonMinWidth; the hub publishes no icon-only width row. */
const ICON_ONLY_MIN_WIDTH = 48

/**
 * The web press host when the visual segment is under the 48dp target.
 * `width` omitted: the leading segment hugs its label, and the horizontal
 * padding is the same outset `hitSlopForTarget` would have added.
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
 * The four-corner radii of one segment: the inline-START side carries the
 * outer (pill) corner on the leading button, the inline-END side on the
 * trailing one. Logical radii, so the silhouette mirrors with the row under a
 * right-to-left layout (split-button/guidelines.md: "In right-to-left
 * languages, the component layout is mirrored").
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
 * The resolved colors of a SplitButton, read one-way from the Button family's
 * tree (`md.comp.button.<variant>.*` — the hub's split-button Color section
 * reuses those sets). `null` = transparent / no border.
 *
 * `tokens` is the Button tree the component bound in its body. Exported for
 * the headless probes (spanStyle reads TEXT spans only). Pure token reads: call
 * it inside JSX/computed when it must be reactive.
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
  /** The hub size-set geometry (comp.splitButton.<size>.*). */
  const tokens = useCompTokens<SplitButtonTokenContract>(SPLIT_BUTTON_TOKEN_NAME, SPLIT_BUTTON_TOKENS)
  /** The Button family's color/state/elevation rows, read one-way (no cycle). */
  const buttonTokens = useCompTokens<ButtonTokenContract>('button', BUTTON_TOKENS)
  const md = useMaterialTheme()

  // The chevron rotates 180° when the menu opens and its optical offset rides
  // translateX, both on the hub's STANDARD scheme spring (springConfig: the
  // token's damping is the androidx fraction, Animated takes the coefficient).
  // The initial translateX starts collapsed so mounting never plays the slide.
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

  // Web paints hover/focus/press on the visual face. The hit host is the
  // 48dp box and stays transparent, so a host hoverStyle would fill it.
  const actionHover = signal(false)
  const actionFocus = signal(false)
  const actionPress = signal(false)
  const menuHover = signal(false)
  const menuFocus = signal(false)
  const menuPress = signal(false)

  // Reactive closures, called inside JSX expressions only (a component body
  // runs once — a resolved value captured here would freeze).
  const variant = () => props.variant ?? 'filled'
  const size = () => props.size ?? DEFAULT_SIZE
  const s = () => tokens[SPLIT_BUTTON_SIZE_TOKENS[size()]]
  /** The cross-referenced Button size row (icon size, label type, gaps, stroke). */
  const b = () => buttonTokens[SPLIT_BUTTON_SIZE_TOKENS[size()]]
  const colors = () =>
    splitButtonColors(variant(), { disabled: props.disabled === true }, buttonTokens)
  const contentColor = () => colors().content
  /** The container height of the active size row. */
  const height = () => s().container.height()
  /**
   * The pill radius: container.shape (corner.full → height/2), or the xsmall
   * set's explicit outer-corner.corner-size row when published.
   */
  const outerRadius = () =>
    s().outerCorner.cornerSize() ?? cornerRadiusFrom(md, s().container.shape(), height())
  /** The trailing toggle's content width (leading space + icon + trailing). */
  const trailingWidth = () =>
    s().trailingButton.leadingSpace()
    + s().trailingButton.icon.size()
    + s().trailingButton.trailingSpace()
  /** The elevation row of the current variant/state (the Button set's). */
  const elevation = () =>
    props.disabled
      ? buttonTokens[variant()].disabled.container.elevation()
      : buttonTokens[variant()].container.elevation()
  /** The flat state-layer composite for hover/focus. */
  const layerBg = (alpha: number) => stateLayerBackground(colors().container, colors().stateLayer, alpha)
  /**
   * The corner morph's transition: androidx animates it with DefaultEffects
   * (SplitButton.kt defaultAnimationSpec); the hub publishes no motion row.
   */
  const morph = () => ({
    ...springTransition(springFrom(md, 'defaultEffects'), bezierFrom(md, 'standard')),
    // A corner morph is spatial: land it at once under reduced motion.
    ...noTransitionWhenReduced(),
  })
  /**
   * The trailing corner, on the menu button's standard fast-spatial spring
   * (guidelines.md Behavior: standard scheme, same clock as the chevron).
   * DefaultEffects projects to an ease-in with no initial slope; on web the
   * engine republishes the radius every frame and that curve stays put.
   */
  const menuMorph = () => ({
    ...springTransition(springFrom(md, 'fastSpatial', 'standard'), bezierFrom(md, 'standard')),
    ...noTransitionWhenReduced(),
  })
  /**
   * Pressed and selected share this layer. specs.md pressed opacity is 0.1;
   * SplitButton.kt draws the checked trailing button at
   * TrailingButtonStateLayerAlpha (the pressed state-layer opacity) and
   * guidelines.md Behavior's selected menu button is that 10% layer.
   */
  const pressedFill = () => layerBg(stateLayerOpacityFrom(md, 'pressed'))
  /** The disabled container color; undefined for the transparent rows. */
  const disabledContainerBg = (): string | undefined =>
    colors().container ?? undefined
  /**
   * The trailing toggle's hovered/focused inner corners — omitted while the
   * menu is open so the selected (full) corners hold: androidx gives hover
   * and focus no shape and ranks pressed > checked (SplitButton.kt
   * shapeByInteraction); nsh merges `expandedStyle` after hover/focus (its
   * state rank is higher), so the open radii keep winning either way.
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
          with its own outer pill corners, inner-corner morph, border and
          elevation — no shared frame, no divider. */}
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
                  // Icon-only: the symmetrical segment centers its content at the
                  // androidx leading min width.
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
                // specs.md pressed.state-layer.opacity is 0.1. Without this,
                // a held press keeps the hover style's 0.08 composite.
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
                      // The layer color snaps. A background transition here
                      // restarts every frame on web and never leaves hover.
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

        {/* Trailing menu toggle — its own press host; while the menu is open
            its inner corners go FULL (inner-corner.selected) and the pressed
            state layer stays on (the color itself does not change). */}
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
            // A menu trigger: `expanded` is ARIA's aria-expanded on the button
            // role (nsh's popup-trigger mapping); `checked` would encode to
            // aria-checked, which the button role does not take.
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
                  // Selected keeps the container color and adds the 10% layer
                  // (specs.md Color: the split button color doesn't change).
                  backgroundColor: open()
                    ? pressedFill()
                    : colors().container ?? undefined,
                  borderWidth: colors().outline
                    ? b().outlined.outline.width()
                    : 0,
                  borderColor: colors().outline ?? undefined,
                  boxShadow: elevation().boxShadow ?? undefined,
                  // Radius only: the layer must snap on. A background
                  // transition republished every frame never leaves rest.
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

      {/* Attached menu, anchored to the TRAILING segment (guidelines: "align
          the menu with the trailing button when possible") with the page's
          4dp gap. The anchor mounts the panel through the native Overlay:
          above all other content, moved to the side with room when one would
          cut it off (the page's fallback), and dismissed from anywhere
          outside. Selecting a default row closes and reports; a custom
          `panel` replaces the rows and owns its own action dismissal through
          the provided close. */}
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
