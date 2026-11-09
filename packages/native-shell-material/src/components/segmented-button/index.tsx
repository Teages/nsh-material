/**
 * MD3 Expressive segmented buttons: a connected group of selectable segments
 * (single- or multi-select), each its own press host with a resident check.
 *
 * Accessibility (hub labeling): the SELECTION MODE picks the roles — a
 * single-select group is a `radiogroup` of `radio` segments, a multi-select
 * group a `group` of `checkbox` segments — and both carry `checked` (ARIA's
 * state for those roles; `selected` would encode aria-selected, which neither
 * takes, and `pressed` is the button-group family's toggle idiom). A
 * segment's name is its visible label, or `accessibilityLabel` for the
 * icon-only case the hub describes ("the accessibility label describes the
 * action that the button is expressing").
 *
 * Keyboard (segmented-buttons/accessibility.md "For keyboard navigation, Tab
 * navigates to the button, and arrow keys navigate between the individual
 * segments"): the group is ONE Tab stop and Left/Right move the focus between
 * segments through foundation/roving-focus (the R19 button-group pattern) —
 * disabled segments are skipped and the focus movement does NOT change the
 * selection (the page selects with Space/Enter, which nsh's focused pressable
 * view already activates; no keymap is bound, so a segment cannot be pressed
 * twice). The initial stop is the selected segment for a single-select group
 * and the first enabled one for a multi-select group; when the selected
 * segment is disabled or missing the helper falls back to the first enabled
 * segment. Home/End and the wrap behaviour are the shared helper's contract —
 * the page publishes neither, so this group keeps `wrap: false` like its
 * button-group sibling.
 *
 * References:
 * - .agents/skills/material-design/references/components/segmented-buttons/
 *   {specs,guidelines,accessibility}.md
 * - .agents/skills/material-3/references/androidx-material3/SegmentedButton.kt
 * - .agents/skills/material-3/references/androidx-material3/tokens/
 *   OutlinedSegmentedButtonTokens.kt
 */

import type { JSX, ViewStyle } from 'nsh'
import type { IconSource } from '../../foundation/icon'

import type { AnimatedColor, ComponentTokenTree } from '../../foundation/token/component-tokens'
import type { SegmentedButtonTokenContract } from './tokens'
import { createAnimatedValue, effect, platform, signal, Text, View } from 'nsh'
import { Icon, iconData, iconName, isIconSource } from '../../foundation/icon'
import { exitOverlayFrom, springPresetFrom, springTo, timingTo } from '../../foundation/motion'
import { createRipple } from '../../foundation/ripple'
import { rovingFocus } from '../../foundation/roving-focus'
import { hitSlopForTarget, springTransition, stateLayerBackground, withAlpha } from '../../foundation/style'
import { useCompTokens } from '../../foundation/token/component-tokens'
import { useMaterialTheme } from '../../foundation/token/material-theme'
import { bezierFrom, springFrom } from '../../foundation/token/read'
import {
  SEGMENTED_BUTTON_TOKENS,

} from './tokens'

export * from './tokens'

/**
 * An icon slot: a name from ./icon (sized + colored by the component)
 * or a caller-built element (caller owns size and color).
 */
export type SegmentedButtonIcon = IconSource | JSX.Element

export interface SegmentedButtonOption {
  id: string
  label?: string
  /**
   * What screen readers read for this segment. Defaults to `label`; an
   * ICON-ONLY segment has no visible text, so the hub requires one that
   * "describes the action that the button is expressing" (e.g. "Inexpensive"
   * for one currency symbol).
   */
  accessibilityLabel?: string
  /**
   * Leading icon: a name (recommended — colored per the selection and
   * disabled states) or an element (caller owns its color). Replaced by
   * the selection check while selected.
   */
  icon?: SegmentedButtonIcon
  /** This segment ignores presses and shows the disabled tokens. */
  disabled?: boolean
}

export interface SegmentedButtonProps {
  /** The segments, in order. */
  options: SegmentedButtonOption[]
  /** Selected ids (one of them for single-select, any set with `multiple`). */
  value: string[]
  /** Allow several selected segments at once (default: pick exactly one). */
  multiple?: boolean
  /**
   * The group's name (e.g. "Sort by"), announced as the `radiogroup`'s
   * (single-select) or `group`'s (multi-select) label — the hub's
   * "The label is Radiogroup / Checkbox" plus the surrounding context.
   * PLATFORM LIMIT(iOS): nsh's iOS layer makes any labeled view ONE element
   * and `radiogroup` is not one of its container roles, so a single-select
   * group stays unnamed there (a `group` is a container and keeps its
   * segments on every platform).
   */
  label?: string
  /** Called with the next selection after a press. */
  onChange?: (next: string[]) => void
  /** Extra classes, merged after the component's own (can override). */
  class?: string
  /** Extra style, merged over the component's own. */
  style?: any
  /** Test id of the group; each segment gets `<testID>-<id>`. */
  testID?: string
}

/** The hub Measurements-table spaces (androidx ContentPadding pins 12dp). */
const PADDING_H = 12
const ICON_LABEL_GAP = 8
/** androidx `ButtonDefaults.MinWidth` per segment; not in the hub tables. */
const MIN_SEGMENT_WIDTH = 58

/** Android draws the native ripple; other platforms render the ink. */
const IS_ANDROID = platform.os === 'android'
/** iOS: the one platform that cannot carry a labeled `radiogroup` (see `label`). */
const IS_IOS = platform.os === 'ios'

/**
 * One interaction row as the renderer consumes it: the state layer's color
 * plus the opacity the hub keeps on the sys row.
 */
export interface SegmentedButtonLayer {
  color: string
  opacity: number
}

/**
 * The resolved colors of one segment for a selection/disabled state, read from
 * the component token tree (`md.comp.outlinedSegmentedButton.*`) — a null
 * container is transparent. `tokens` is required (a context read belongs in a
 * component body); call it inside JSX/computed to stay reactive.
 *
 * Exported because the headless tests can only read TEXT spans: the fixture
 * binds probe Texts to this same resolver.
 */
/**
 * The live interaction whose label/icon rows paint (hub names
 * `hovered`/`focused`/`pressed`).
 */
export type SegmentedButtonInteraction = 'rest' | 'hover' | 'focus' | 'pressed'

export function segmentedButtonColors(
  state: {
    selected?: boolean
    disabled?: boolean
    interaction?: SegmentedButtonInteraction
  },
  tokens: ComponentTokenTree<SegmentedButtonTokenContract>,
): {
  container: string | null
  labelText: string
  icon: string
  /**
   * The per-segment `borderLeftColor` is a STATIC style channel, so the
   * resolver reports the outline's static color; the group border reads the
   * animated node directly (`groupOutlineColor`).
   */
  outline: string
  labelOpacity: number
  iconOpacity: number
  hover: SegmentedButtonLayer
  focus: SegmentedButtonLayer
  pressed: SegmentedButtonLayer
} {
  const enabled = state.selected ? tokens.selected : tokens.unselected
  const layers = (row: typeof enabled) => ({
    hover: {
      color: row.hover.stateLayer.color(),
      opacity: tokens.hover.stateLayer.opacity(),
    },
    focus: {
      color: row.focus.stateLayer.color(),
      opacity: tokens.focus.stateLayer.opacity(),
    },
    pressed: {
      color: row.pressed.stateLayer.color(),
      opacity: tokens.pressed.stateLayer.opacity(),
    },
  })
  const disabledOutline = () =>
    withAlpha(tokens.disabled.outline.color(), tokens.disabled.outline.opacity())
  if (state.disabled) {
    return {
      // androidx DisabledActiveContainerColor: selected keeps its fill,
      // unselected stays transparent (the hub has no disabled container row).
      container: state.selected
        ? tokens.disabled.container.color()
        : null,
      labelText: withAlpha(tokens.disabled.labelText.color(), tokens.disabled.labelText.opacity()),
      icon: withAlpha(tokens.disabled.icon.color(), tokens.disabled.icon.opacity()),
      outline: disabledOutline(),
      labelOpacity: tokens.disabled.labelText.opacity(),
      iconOpacity: tokens.disabled.icon.opacity(),
      // Unused while disabled (the engine skips hover/focus/active); reported
      // for completeness.
      ...layers(enabled),
    }
  }
  const interaction = state.interaction ?? 'rest'
  const contentRow = interaction === 'rest'
    ? enabled
    : enabled[interaction]
  return {
    container: enabled.container.color(),
    labelText: contentRow.labelText.color(),
    icon: contentRow.icon.color(),
    outline: tokens.outline.color() as string,
    labelOpacity: 1,
    iconOpacity: 1,
    ...layers(enabled),
  }
}

/**
 * Renders an icon slot per the icon contract (name → sized + colored Icon;
 * element → untouched).
 */
function renderIconSlot(
  spec: SegmentedButtonIcon | undefined,
  size: number,
  color: string,
): JSX.Element | null {
  if (spec === undefined)
    return null
  return isIconSource(spec)
    ? <Icon name={iconName(spec)} icon={iconData(spec)} size={size} color={color} />
    : spec
}

/**
 * The group outline: the outline row while any segment is enabled, the
 * disabled row when ALL are (the shared border follows the enabled majority).
 */
function groupOutlineColor(
  allDisabled: boolean,
  tokens: ComponentTokenTree<SegmentedButtonTokenContract>,
): AnimatedColor {
  return allDisabled
    ? withAlpha(tokens.disabled.outline.color(), tokens.disabled.outline.opacity())
    : tokens.outline.color()
}

/**
 * The hub's `focus.indicator.*` ring as an nsh OUTLINE. The pinned snapshots
 * publish no numeric thickness/offset, so the sys rows read null and no ring
 * is drawn; a theme that assigns them gets a real ring here.
 */
export function segmentedButtonFocusIndicator(
  tokens: ComponentTokenTree<SegmentedButtonTokenContract>,
): ViewStyle {
  const thickness = tokens.focus.indicator.thickness()
  const offset = tokens.focus.indicator.outline.offset()
  if (thickness === null || offset === null)
    return {}
  return {
    outlineWidth: thickness,
    outlineColor: tokens.focus.indicator.color(),
    outlineOffset: offset,
    outlineStyle: 'solid',
  }
}

/**
 * A segment's leading slot: the selection check is resident and springs in
 * (scale + opacity, fastEffects) when the segment selects, fading out over
 * the exit pairing (`exitOverlayFrom`) when it deselects. With a leading `icon` the two share one
 * slot (the icon unmounts while selected); without one the check occupies its
 * slot only while selected. A disabled element icon fades at the content
 * opacity (it owns its color); named icons arrive pre-colored.
 */
function SegmentLead(props: {
  selected: boolean
  iconSize: number
  icon?: JSX.Element | null
  checkColor: string
  disabled: boolean
  disabledOpacity: number
}) {
  const md = useMaterialTheme()
  const checkScale = createAnimatedValue(props.selected ? 1 : 0)
  const checkOpacity = createAnimatedValue(props.selected ? 1 : 0)
  effect(() => {
    if (props.selected) {
      void springTo(checkScale, 1, springPresetFrom(md, 'fastEffects'))
      checkOpacity.spring(1, springPresetFrom(md, 'fastEffects'))
    }
    else {
      void timingTo(checkScale, 0, exitOverlayFrom(md))
      checkOpacity.timing(0, exitOverlayFrom(md))
    }
  })
  return props.icon
    ? (
        <View
          style={{
            position: 'relative',
            minWidth: props.iconSize,
            minHeight: props.iconSize,
            flexShrink: 0,
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          <If when={!props.selected}>
            {props.disabled
              ? (
                  <View style={{ opacity: props.disabledOpacity }}>{props.icon}</View>
                )
              : (
                  props.icon
                )}
          </If>
          <View
            style={{
              position: 'absolute',
              top: 0,
              left: 0,
              right: 0,
              bottom: 0,
              alignItems: 'center',
              justifyContent: 'center',
              opacity: checkOpacity,
              transform: [
                { scale: checkScale },
              ],
            }}
          >
            <Icon name="check" size={props.iconSize} color={props.checkColor} />
          </View>
        </View>
      )
    : (
        <If when={props.selected}>
          <View style={{
            opacity: checkOpacity,
            transform: [
              { scale: checkScale },
            ],
          }}
          >
            <Icon name="check" size={props.iconSize} color={props.checkColor} />
          </View>
        </If>
      )
}

/** A connected group of selectable segments (single- or multi-select). */
export function SegmentedButton(props: SegmentedButtonProps) {
  const tokens = useCompTokens<SegmentedButtonTokenContract>(
    'outlinedSegmentedButton',
    SEGMENTED_BUTTON_TOKENS,
  )
  const md = useMaterialTheme()

  /**
   * The symmetric hitSlop would push a segment's touch target into its
   * neighbors (the group is connected), so the 48dp target is lifted
   * VERTICALLY only (the 40dp container gains 4pt top/bottom).
   */
  const verticalSlop = (height: number): { top: number, bottom: number } | undefined => {
    const v = hitSlopForTarget(height, height)
    return v === undefined
      ? undefined
      : { top: v, bottom: v }
  }

  /**
   * The group's roving focus (the R19 button-group pattern): ONE Tab stop,
   * Left/Right between segments, disabled skipped. A single-select group enters
   * on its selected segment; a multi-select group on the first enabled one
   * (the helper's default). The focus movement never selects — Space/Enter on
   * the focused segment press it natively, and no keymap is bound, so a press
   * cannot fire twice.
   */
  const roving = rovingFocus({
    count: () => props.options.length,
    orientation: 'horizontal',
    // The page publishes no wrapping rule; the sibling button group's `wrap:
    // false` is the house contract (Home/End are the helper's own).
    wrap: false,
    disabled: index => props.options[index]?.disabled === true,
    initial: () => {
      if (props.multiple === true)
        return -1
      const selected = props.options.findIndex(o => props.value.includes(o.id))
      return selected
    },
  })

  return (
    <View
      // The group's role follows the selection mode (hub labeling: a
      // single-select group is a Radiogroup, a multi-select set is a
      // Checkbox set) — the radio/checkbox segments inside need it, and nsh
      // encodes `group` as a real container on iOS, `radiogroup` as its
      // RadioGroup class on Android.
      role={props.multiple
        ? 'group'
        : 'radiogroup'}
      accessibilityLabel={props.multiple || !IS_IOS
        ? props.label
        : undefined}
      testID={props.testID}
      class={props.class}
      style={[
        {
          flexDirection: 'row',
          alignItems: 'stretch',
          alignSelf: 'flex-start',
          // Clips the end segments' ink at the pill's rounded corners.
          overflow: 'hidden',
          borderRadius: tokens.container.shape(),
          borderWidth: tokens.outline.width(),
          borderColor: groupOutlineColor(
            props.options.every(o => o.disabled === true),
            tokens,
          ),
          // No group fill: unselected containers are transparent per the
          // token set.
        },
        props.style,
      ]}
    >
      <Each of={props.options} key={o => o.id}>
        {(o, index) => {
          // Per-row state — runs once per row; rows persist across
          // selection changes, so the ripple instance and the segment's
          // accessor closures live for the row's lifetime.
          const ripple = createRipple()
          const segDisabled = () => o().disabled === true
          const segSelected = () => props.value.includes(o().id)
          /** The live interaction for the per-state label/icon rows. */
          const hovered = signal(false)
          const focused = signal(false)
          const pressed = signal(false)
          const interaction = (): SegmentedButtonInteraction =>
            segDisabled()
              ? 'rest'
              : pressed()
                ? 'pressed'
                : focused()
                  ? 'focus'
                  : hovered()
                    ? 'hover'
                    : 'rest'
          const colors = () =>
            segmentedButtonColors(
              {
                selected: segSelected(),
                disabled: segDisabled(),
                interaction: interaction(),
              },
              tokens,
            )
          /**
           * The flat state-layer composite for one interaction row: the
           * selected segment's opaque container gets a pre-blended background,
           * the transparent unselected one a semi-transparent layer color.
           */
          const layered = (layer: SegmentedButtonLayer): string =>
            stateLayerBackground(colors().container, layer.color, layer.opacity)

          const rovingItem = roving.itemProps(index())

          return (
            <View
              ref={(node) => {
                // The row's node is the roving movement's target (the pressed
                // ink measures through onLayout, not this ref).
                rovingItem.ref(node)
              }}
              // ARIA by selection mode (header): radio in a radiogroup,
              // checkbox in a multi-select set; both carry `checked`.
              role={props.multiple
                ? 'checkbox'
                : 'radio'}
              // One Tab stop for the whole group: only the roving item is
              // focusable (a disabled segment is never the stop).
              focusable={roving.isStop(index())}
              accessibilityLabel={o().accessibilityLabel ?? o().label}
              disabled={segDisabled()}
              accessibilityState={{
                checked: segSelected(),
              }}
              testID={props.testID
                ? `${props.testID}-${o().id}`
                : o().id}
              hitSlop={verticalSlop(tokens.container.height())}
              onPress={() => {
                if (segDisabled())
                  return
                const id = o().id
                if (props.multiple) {
                  const current = props.value
                  props.onChange?.(
                    current.includes(id)
                      ? current.filter(v => v !== id)
                      : [...current, id],
                  )
                }
                else {
                  props.onChange?.([id])
                }
              }}
              onTouchStart={(e) => {
                if (!segDisabled())
                  ripple.touchProps.onTouchStart(e)
              }}
              onMouseEnter={() => {
                if (!segDisabled())
                  hovered.set(true)
              }}
              onMouseLeave={() => {
                hovered.set(false)
              }}
              onFocus={() => {
                // The roving wiring runs WITH the row's focus state — the
                // focus looks (and the group's keymap gate) must both see it.
                rovingItem.onFocus()
                if (!segDisabled())
                  focused.set(true)
              }}
              onBlur={() => {
                rovingItem.onBlur()
                focused.set(false)
              }}
              onPressDown={(e) => {
                if (segDisabled())
                  return
                pressed.set(true)
                ripple.touchProps.onPressDown(e)
              }}
              onPressUp={() => {
                pressed.set(false)
                ripple.touchProps.onPressUp()
              }}
              onLayout={ripple.touchProps.onLayout}
              android={{
                ripple: {
                  color: withAlpha(colors().pressed.color, colors().pressed.opacity),
                  foreground: true,
                },
              }}
              style={[
                {
                  height: tokens.container.height(),
                  paddingLeft: PADDING_H,
                  paddingRight: PADDING_H,
                  columnGap: ICON_LABEL_GAP,
                  minWidth: MIN_SEGMENT_WIDTH,
                  flexDirection: 'row',
                  alignItems: 'center',
                  justifyContent: 'center',
                  // The 1dp inter-segment border (none on the first): androidx
                  // draws each segment's own outline and overlaps them.
                  borderLeftWidth: index() > 0
                    ? tokens.outline.width()
                    : 0,
                  borderLeftColor: colors().outline,
                  backgroundColor: colors().container ?? undefined,
                  transitionProperty: 'backgroundColor',
                  ...springTransition(springFrom(md, 'fastEffects'), bezierFrom(md, 'standard')),
                  // Clips this segment's ink to its own (rectangular)
                  // frame; the group's corners clip the ends.
                  overflow: 'hidden',
                },
              ]}
              hoverStyle={{
                backgroundColor: layered(colors().hover),
              }}
              focusStyle={{
                backgroundColor: layered(colors().focus),
                ...segmentedButtonFocusIndicator(tokens),
              }}
            >
              {/* The pressed ink (non-Android): clipped by this segment's
                  own frame; color = the segment's state-layer color,
                  selection-aware. */}
              {IS_ANDROID
                ? null
                : ripple.ink(colors().pressed.color)}
              <SegmentLead
                selected={segSelected()}
                iconSize={tokens.withIcon.icon.size()}
                icon={renderIconSlot(
                  o().icon,
                  tokens.withIcon.icon.size(),
                  colors().icon,
                )}
                checkColor={colors().icon}
                disabled={segDisabled()}
                disabledOpacity={colors().iconOpacity}
              />
              {o().label != null
                ? (
                    <Text style={[
                      tokens.labelText.type(),
                      { color: colors().labelText },
                    ]}
                    >
                      {o().label}
                    </Text>
                  )
                : null}
            </View>
          )
        }}
      </Each>
    </View>
  )
}
