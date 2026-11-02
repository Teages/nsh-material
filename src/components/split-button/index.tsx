/**
 * MD3 Expressive split button for nsh, rebuilt on the token-data
 * architecture (L1 component tokens ./tokens.ts + sys.json → L2
 * ../../foundation/theme.ts → this renderer; ../button/index.tsx is the family
 * reference this follows).
 *
 * ── Where every value comes from ──────────────────────────────────────
 * - Sizes/shape: the hub's five sets md.comp.split-button.(xsmall|small|
 *   medium|large|xlarge) are component tokens (comp.splitButton.<size>.*) —
 *   height 32/40/56/96/136, the 2dp between-space, container.shape and the
 *   inner/outer corner rows; the API's sm/md map to the hub's small/medium
 *   (xs/lg/xl are additive, mirroring Button's union). The trailing toggle's
 *   width comes from its own tokens (leading/trailing space + icon size):
 *   48/48/56/96/136. The leading icon size, label TextStyle, icon-label gap
 *   and outlined stroke width have no split-button row: they are read from
 *   the Button size set (cross-reference, one-way).
 * - Shape: every size rests on the full pill (outer corners at 50%);
 *   the INNER corners — the segments' facing edges, here the segment
 *   junction — morph per state: rest corner-value.extra-small (xs/sm/md;
 *   small for lg, medium for xl) → the hovered/pressed corner values per
 *   size, and the TRAILING segment's inner corners go FULL while the menu
 *   is open (inner-corner.selected = 50%; androidx uses CircleShape).
 *   Morph spring: the hub split-button sets define NO motion tokens;
 *   androidx animates the shape with MotionSchemeKeyTokens.DefaultEffects
 *   (transcribed as pressSpring — the sibling button sets use fast.spatial;
 *   family difference recorded in the JSON).
 * - Colors: the hub's split-button Color section defines NO set of its own —
 *   "Split buttons use the same colors and state layers as buttons" — so this
 *   family reads md.comp.button.<variant>.* ONE-WAY through the Button token
 *   tree (`BUTTON_TOKENS`), including the disabled color+opacity rows and the
 *   container elevation. "The split button color doesn't change when selected
 *   — only a state layer is applied". State layers: hover 8% / focus 10% /
 *   pressed 10% of the content color (md.sys.state.*). No split-button color
 *   tree is duplicated here (no family cycle: Button never imports Split).
 * - Chevron: icon size 22/22/26/38/50 per size; it sits menuIconOffset
 *   (-1/-1/-2/-3/-6dp, hub Measurements) left of center while collapsed
 *   (optical centering) and centers when open — the offset rides the same
 *   motion's translateX channel as the 180° rotation. Rotation scheme is
 *   fixed by the hub ("standard motion scheme (not the expressive motion
 *   scheme)"), resolved as springConfig("fastSpatial", "standard") —
 *   springConfig converts the token's damping FRACTION (androidx ζ 0.9)
 *   into the damping coefficient nsh's Animated.spring integrates; the
 *   raw token read ζ ≈ 0.012 and the chevron rang visibly for seconds.
 *
 * ── Layout (the hub's SplitButtonLayout) ──────────────────────────────
 * - TWO SEPARATE BUTTONS: the segments sit side by side with the size set's
 *   `between-space` (2dp) as the row gap, each with its own outer pill
 *   corners, inner-corner state morph, bordered outlined edge and elevated
 *   shadow — androidx's SplitButtonLayout measures
 *   `leading.width + trailing.width + spacingPx` and places them
 *   `spacingPx` apart. There is no shared pill frame and no hairline
 *   divider; `betweenSpace` is a live layout leaf (see
 *   split-button-override.tsx's frame evidence).
 * - Per-corner radius transitions ride transitionProperty's "borderRadius"
 *   group; if an engine maps that to the uniform radius only, the morph
 *   snaps instead of springing (visual-only degradation, JSON motion note
 *   still applies).
 * - The attached menu reuses ./menu (Menu/MenuItem); selecting closes and
 *   reports onChange(id). Compose leaves popup wiring to the caller.
 * - Menu-item icons stay IconName (MenuItem's surface); the LEADING
 *   action's icon slot accepts a NAME or element (Button precedent).
 * - Icon-only leading action (hub anatomy: "The leading button in split
 *   buttons can have an icon, label text, or both" — the customization
 *   row lists Label + icon / Label / Icon): `label` is optional. The
 *   icon-only segment centers its content at a 48dp min width
 *   (androidx LeadingButton: LeadingButtonMinWidth = 48.dp with the
 *   content in Arrangement.Center under the size's content padding; hub
 *   Measurements: symmetrical buttons "centered normally"). The
 *   trailing chevron arm is unchanged. An icon-only action has no text
 *   name, so `actionAccessibilityLabel` supplies its accessible name
 *   (the trailing toggle's fixed "More options" precedent).
 * - The trailing toggle reports accessibilityState {checked, expanded}
 *   (androidx models it as a toggle; the pre-rebuild build reported
 *   {expanded} only) plus the fixed accessibilityLabel "More options".
 *
 * ── Single press-feedback strategy (Button precedent) ─────────────────
 * EACH segment is its own press host: Android draws the native
 * android.ripple (state-layer color at the pressed alpha, foreground);
 * every other platform renders the ported ./ripple ink, clipped by the
 * segment's own rounded frame (overflow hidden) — never both. hover/focus
 * are flat state-layer blends on the segment itself (state-layer OVERLAY
 * CHILDREN for interaction states are banned). nsh applies activeStyle on
 * every platform, so the active style carries only the corner morph (the
 * ink/ripple is the pressed indication everywhere).
 *
 * Reactivity: nsh re-evaluates JSX EXPRESSIONS, not component bodies —
 * variant/size resolution stays in closures called inside JSX; every
 * token/props read sits inside an expression (or a closure one calls), so
 * theme/appearance/prop switches re-resolve.
 */

import type { JSX, ViewStyle } from 'nsh'
import type { AnimatedColor, ComponentTokenTree } from '../../foundation/component-tokens'

import type { IconName } from '../../foundation/icon'
import type { SpringToken } from '../../foundation/theme'
import type { ButtonTokenContract } from '../button/tokens'
import type { MenuAlign } from '../menu'
import type { SplitButtonTokenContract } from './tokens'
import { Animated, createMotion, effect, platform, signal, Text, View } from 'nsh'
import { useCompTokens } from '../../foundation/component-tokens'
import { Icon } from '../../foundation/icon'
import { useMaterialTheme } from '../../foundation/material-theme'
import { createRipple } from '../../foundation/ripple'
import {
  cornerRadius,
  hitSlopForTarget,
  springConfigFrom,
  springFrom,

  springTransition,
  stateLayerBackground,
  stateLayerOpacityFrom,
  withAlpha,
} from '../../foundation/theme'
import { BUTTON_TOKENS } from '../button/tokens'
import { Menu, MenuItem } from '../menu'
import {
  SPLIT_BUTTON_SIZE_TOKENS,
  SPLIT_BUTTON_TOKEN_NAME,
  SPLIT_BUTTON_TOKENS,

} from './tokens'
import splitButtonData from './tokens.json'

export * from './tokens'

export type SplitButtonVariant = 'filled' | 'tonal' | 'elevated' | 'outlined'
export type SplitButtonSize = 'xs' | 'sm' | 'md' | 'lg' | 'xl'
/**
 * An icon slot: a name from ./icon (component sizes + colors it) or a
 * caller-built element (caller owns size and color).
 */
export type SplitButtonIcon = IconName | JSX.Element

export interface SplitButtonItem {
  id: string
  label: string
  /** Optional leading icon of the menu row (`IconName`). */
  icon?: IconName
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
  /** The attached menu's entries, in order. */
  items: SplitButtonItem[]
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
   * "xs" (32), "sm" (40), "md" (56, default), "lg" (96), "xl" (136) high
   * — the hub's five size sets.
   */
  size?: SplitButtonSize
  /** Disables both segments (the menu can no longer be opened). */
  disabled?: boolean
  /**
   * Which edge of the button the attached menu hangs from: "bottom"
   * (default, below) or "top" (above) — Menu's `align`, exposed because the
   * button often sits inside scrollable content where a downward panel
   * could clip at the scroll viewport.
   */
  menuAlign?: MenuAlign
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
 * Typed view over the JSON's one non-token measurement (hub Measurements;
 * the JSON values arrive widened, so the cast documents the schema).
 */
interface MeasurementsData {
  menuIconOffset: Record<SplitButtonSize, number>
}
/**
 * Typed view over the JSON's androidx-sourced motion rows (no hub split-button
 * motion tokens — see the JSON's sourceNote).
 */
interface MotionData {
  pressMorph: { spring: SpringToken }
  chevronRotation: { scheme: string, token: string }
}

const MEASUREMENTS = splitButtonData.measurements as unknown as MeasurementsData
const MOTION = splitButtonData.motion as unknown as MotionData

/**
 * Android gets its pressed feedback from the native ripple (see the
 * header); other platforms render the ink.
 */
const IS_ANDROID = platform.os === 'android'

/**
 * The icon-only leading segment's min width (androidx
 * LeadingButtonMinWidth = 48.dp; the hub publishes no icon-only width
 * row).
 */
const ICON_ONLY_MIN_WIDTH = 48

/**
 * The four-corner radii of one segment: the outer (pill) side at the
 * full radius, the inner (segment-facing) side at `inner` — the hub's
 * inner-corner tokens, one per segment.
 */
function segmentRadii(side: 'leading' | 'trailing', outer: number, inner: number): ViewStyle {
  return side === 'leading'
    ? {
        borderTopLeftRadius: outer,
        borderBottomLeftRadius: outer,
        borderTopRightRadius: inner,
        borderBottomRightRadius: inner,
      }
    : {
        borderTopRightRadius: outer,
        borderBottomRightRadius: outer,
        borderTopLeftRadius: inner,
        borderBottomLeftRadius: inner,
      }
}

/**
 * Renders a leading-icon slot per the icon contract (name → sized +
 * colored Icon; element → untouched).
 */
function renderIconSlot(spec: SplitButtonIcon | undefined, size: number, color: string): JSX.Element | null {
  if (spec === undefined)
    return null
  return typeof spec === 'string'
    ? <Icon name={spec as IconName} size={size} color={color} />
    : spec
}

/**
 * The resolved colors of a SplitButton for a variant + disabled state, read
 * ONE-WAY from the Button family's token tree (md.comp.button.<variant>.*) —
 * the hub's split-button Color section reuses those sets verbatim and defines
 * no split-button color row. `null` = transparent / no border.
 *
 * The disabled rows keep their color and `.opacity` as SEPARATE button
 * tokens (the hub's shape); this resolver composes them with `withAlpha` at
 * read time.
 *
 * `tokens` is the Button tree, REQUIRED (a context read belongs in a component
 * body, not a parameter default) — the component passes the tree it bound in
 * its body. Exported because the headless tests can only read TEXT spans
 * (spanStyle) — the fixture binds probe Texts to this same resolver (the
 * iconButtonColors precedent; see split-button.test.tsx's evidence boundary).
 * Pure data: call it inside JSX/computed when it must be reactive (each token
 * read is tracked).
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
      // Unused while disabled (the engine skips hover/focus/active);
      // reported for completeness.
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

/**
 * An action + menu-toggle split button (see the header for the official
 * counterpart, the token sources and the recorded deviations).
 */
export function SplitButton(props: SplitButtonProps) {
  const open = signal(false)
  const actionRipple = createRipple()
  const menuRipple = createRipple()
  /**
   * The Split Button's own component tokens (md.comp.split-button.*), bound
   * to the nearest theme. Bound here, in the body, because a context lookup
   * happens once; this is also why an UNREGISTERED split button still renders:
   * the defaults live in the component's definition, not in the app's theme.
   */
  /** The hub size-set geometry (comp.splitButton.<size>.*). */
  const tokens = useCompTokens<SplitButtonTokenContract>(SPLIT_BUTTON_TOKEN_NAME, SPLIT_BUTTON_TOKENS)
  /**
   * The Button family's tokens — the hub's split-button color/state/elevation
   * rows reuse md.comp.button.<variant>.* verbatim; read one-way (no cycle).
   */
  const buttonTokens = useCompTokens<ButtonTokenContract>('button', BUTTON_TOKENS)
  const md = useMaterialTheme()

  // The chevron: rotates 180° when the menu opens, and the icon's optical
  // offset (-menuIconOffset while collapsed, 0 when open — hub
  // Measurements/States) rides translateX. Both on the hub's STANDARD
  // scheme spring (fastSpatial — springConfig: sys.json's damping is the
  // androidx fraction, nsh's Animated takes the coefficient); the initial
  // translateX starts collapsed so mounting never plays the offset slide.
  const chevron = createMotion({
    initial: { translateX: -MEASUREMENTS.menuIconOffset[props.size ?? 'md'] },
  })
  effect(() => {
    const spec = springConfigFrom(md, 'fastSpatial', 'standard')
    const opened = open()
    Animated.spring(chevron.rotate, {
      toValue: opened ? 180 : 0,
      ...spec,
    }).start()
    Animated.spring(chevron.translateX, {
      toValue: opened
        ? 0
        : -MEASUREMENTS.menuIconOffset[props.size ?? 'md'],
      ...spec,
    }).start()
  })

  // Reactive closures, called inside JSX expressions only (a component
  // body runs once — a resolved value captured here would freeze).
  const variant = () => props.variant ?? 'filled'
  const size = () => props.size ?? 'md'
  const s = () => tokens[SPLIT_BUTTON_SIZE_TOKENS[size()]]
  /**
   * The cross-referenced Button size row (icon size, label type, icon-label
   * gap, outlined stroke width).
   */
  const b = () => buttonTokens[SPLIT_BUTTON_SIZE_TOKENS[size()]]
  const colors = () =>
    splitButtonColors(variant(), { disabled: props.disabled === true }, buttonTokens)
  const contentColor = () => colors().content
  /** The container height of the active size row. */
  const height = () => s().container.height()
  /**
   * The pill radius: the hub's container.shape (corner.full → height/2), or
   * the xsmall set's explicit outer-corner.corner-size row when published.
   */
  const outerRadius = () =>
    s().outerCorner.cornerSize() ?? cornerRadius(s().container.shape(), height())
  /** The trailing toggle's content width (leading space + icon + trailing). */
  const trailingWidth = () =>
    s().trailingButton.leadingSpace()
    + s().trailingButton.icon.size()
    + s().trailingButton.trailingSpace()
  /**
   * The elevation row for the current variant/state, from the shared Button
   * token set (split button adds no elevation row of its own).
   */
  const elevation = () =>
    props.disabled
      ? buttonTokens[variant()].disabled.container.elevation()
      : buttonTokens[variant()].container.elevation()
  /**
   * The flat state-layer composite for hover/focus (theme helper: a null
   * container gets the layer color at alpha, an opaque one a pre-blended
   * background).
   */
  const layerBg = (alpha: number) => stateLayerBackground(colors().container, colors().stateLayer, alpha)
  /**
   * Shared transition spec of the corner morph (androidx DefaultEffects —
   * the hub's split-button sets publish no motion row; ./tokens.json).
   */
  const morph = () => springTransition(springFrom(md, MOTION.pressMorph.spring))
  /**
   * The disabled container color, or undefined for the transparent rows
   * (the outlined variant's null disabled container).
   */
  const disabledContainerBg = (): string | undefined =>
    colors().container ?? undefined

  return (
    <View class={`relative self-start ${props.class ?? ''}`} style={props.style}>
      {/* The hub's SplitButtonLayout: two independent buttons separated by
          md.comp.split-button.<size>.between-space (2dp), each carrying its
          own outer pill corners, inner-corner state morph, border (outlined)
          and elevation (elevated). No shared pill frame and no hairline
          divider — androidx places the segments `spacingPx` apart
          (SplitButton.kt SplitButtonLayout), so the token is the real row
          gap. */}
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
        {/* Leading action — its own press host (ripple per platform; the
            ink is clipped by this segment's own morphing corners). */}
        <View
          role="button"
          disabled={props.disabled}
          accessibilityLabel={props.actionAccessibilityLabel}
          onPress={props.disabled ? undefined : props.onAction}
          hitSlop={hitSlopForTarget(height(), height())}
          testID={props.testID
            ? `${props.testID}-action`
            : undefined}
          onTouchStart={(e) => {
            if (!props.disabled)
              actionRipple.touchProps.onTouchStart(e)
          }}
          onHoverMove={actionRipple.touchProps.onHoverMove}
          onHoverOut={actionRipple.touchProps.onHoverOut}
          onPressDown={() => {
            if (!props.disabled)
              actionRipple.touchProps.onPressDown()
          }}
          onPressUp={actionRipple.touchProps.onPressUp}
          onLayout={actionRipple.touchProps.onLayout}
          android={{
            ripple: {
              color: withAlpha(colors().stateLayer, stateLayerOpacityFrom(md, 'pressed')),
              foreground: true,
            },
          }}
          style={[
            {
              height: height(),
              paddingLeft: s().leadingButton.leadingSpace(),
              paddingRight: s().leadingButton.trailingSpace(),
              columnGap: b().iconLabelSpace(),
              flexDirection: 'row',
              alignItems: 'center',
              overflow: 'hidden',
              backgroundColor: colors().container ?? undefined,
              borderWidth: colors().outline
                ? b().outlined.outline.width()
                : 0,
              borderColor: colors().outline ?? undefined,
              boxShadow: elevation().boxShadow ?? undefined,
              transitionProperty: 'backgroundColor, borderColor, borderRadius',
              ...morph(),
              // Icon-only (hub anatomy "Icon"): the symmetrical segment
              // centers its content at the androidx leading min width
              // (hub Measurements: symmetrical buttons "centered
              // normally").
              ...(props.label == null
                ? { justifyContent: 'center', minWidth: ICON_ONLY_MIN_WIDTH }
                : {}),
            },
            segmentRadii(
              'leading',
              outerRadius(),
              cornerRadius(s().innerCorner.cornerSize(), height()),
            ),
          ]}
          hoverStyle={[
            segmentRadii(
              'leading',
              outerRadius(),
              cornerRadius(s().innerCorner.hovered.cornerSize(), height()),
            ),
            {
              backgroundColor: layerBg(stateLayerOpacityFrom(md, 'hover')),
            },
          ]}
          focusStyle={[
            segmentRadii(
              'leading',
              outerRadius(),
              cornerRadius(s().innerCorner.hovered.cornerSize(), height()),
            ),
            {
              backgroundColor: layerBg(stateLayerOpacityFrom(md, 'focus')),
            },
          ]}
          activeStyle={segmentRadii(
            'leading',
            outerRadius(),
            cornerRadius(s().innerCorner.pressed.cornerSize(), height()),
          )}
          disabledStyle={{
            backgroundColor: disabledContainerBg(),
          }}
        >
          {/* The pressed ink (non-Android); the native ripple carries
              Android's (see the header). */}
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

        {/* Trailing menu toggle — its own press host; while the menu is
            open its inner corners go FULL (checkedStyle, hub
            inner-corner.selected; nsh's active > checked precedence keeps
            the pressed corner winning while pressing). */}
        <View
          role="button"
          disabled={props.disabled}
          accessibilityLabel="More options"
          accessibilityState={{
            checked: open(),
            expanded: open(),
            disabled: props.disabled,
          }}
          testID={props.testID
            ? `${props.testID}-menu`
            : undefined}
          onPress={props.disabled
            ? undefined
            : () => open.update(o => !o)}
          hitSlop={hitSlopForTarget(trailingWidth(), height())}
          onTouchStart={(e) => {
            if (!props.disabled)
              menuRipple.touchProps.onTouchStart(e)
          }}
          onHoverMove={menuRipple.touchProps.onHoverMove}
          onHoverOut={menuRipple.touchProps.onHoverOut}
          onPressDown={() => {
            if (!props.disabled)
              menuRipple.touchProps.onPressDown()
          }}
          onPressUp={menuRipple.touchProps.onPressUp}
          onLayout={menuRipple.touchProps.onLayout}
          android={{
            ripple: {
              color: withAlpha(colors().stateLayer, stateLayerOpacityFrom(md, 'pressed')),
              foreground: true,
            },
          }}
          style={[
            {
              height: height(),
              width: trailingWidth(),
              alignItems: 'center',
              justifyContent: 'center',
              overflow: 'hidden',
              backgroundColor: colors().container ?? undefined,
              borderWidth: colors().outline
                ? b().outlined.outline.width()
                : 0,
              borderColor: colors().outline ?? undefined,
              boxShadow: elevation().boxShadow ?? undefined,
              transitionProperty: 'backgroundColor, borderColor, borderRadius',
              ...morph(),
            },
            segmentRadii(
              'trailing',
              outerRadius(),
              cornerRadius(s().innerCorner.cornerSize(), height()),
            ),
          ]}
          hoverStyle={[
            segmentRadii(
              'trailing',
              outerRadius(),
              cornerRadius(s().innerCorner.hovered.cornerSize(), height()),
            ),
            {
              backgroundColor: layerBg(stateLayerOpacityFrom(md, 'hover')),
            },
          ]}
          focusStyle={[
            segmentRadii(
              'trailing',
              outerRadius(),
              cornerRadius(s().innerCorner.hovered.cornerSize(), height()),
            ),
            {
              backgroundColor: layerBg(stateLayerOpacityFrom(md, 'focus')),
            },
          ]}
          activeStyle={segmentRadii(
            'trailing',
            outerRadius(),
            cornerRadius(s().innerCorner.pressed.cornerSize(), height()),
          )}
          checkedStyle={segmentRadii(
            'trailing',
            outerRadius(),
            s().trailingButton.innerCorner.selected.cornerSize(),
          )}
          disabledStyle={{
            backgroundColor: disabledContainerBg(),
          }}
        >
          {IS_ANDROID
            ? null
            : menuRipple.ink(colors().stateLayer)}
          <View style={chevron.style}>
            <Icon name="expand-more" size={s().trailingButton.icon.size()} color={contentColor()} />
          </View>
        </View>
      </View>

      {/* Attached menu, anchored to the wrapper (menu.tsx's documented
          pattern); selecting an item closes and reports. */}
      <Menu
        open={open()}
        onDismiss={() => open.set(false)}
        align={props.menuAlign}
        testID={props.testID
          ? `${props.testID}-panel`
          : undefined}
      >
        <Each of={props.items} key={item => item.id}>
          {item => (
            <MenuItem
              label={item().label}
              icon={item().icon}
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
      </Menu>
    </View>
  )
}
