/**
 * MD3 Expressive segmented buttons: a connected group of selectable segments
 * (single- or multi-select), each its own press host with a resident check.
 *
 * NOTE: the SELECTION MODE picks the roles — single-select is a `radiogroup` of
 * `radio` segments, multi-select a `group` of `checkbox` segments — and both
 * report `checked` (ARIA's state for those roles; `pressed` is the button-group
 * idiom). A segment's name is its label, or `accessibilityLabel` when icon-only.
 *
 * References:
 * - .agents/skills/material-design/references/components/segmented-buttons/
 *   {specs,guidelines,accessibility}.md
 * - .agents/skills/material-3/references/androidx-material3/SegmentedButton.kt
 * - .agents/skills/material-3/references/androidx-material3/tokens/
 *   OutlinedSegmentedButtonTokens.kt
 */

import type { Bounds, JSX, ViewRef, ViewStyle } from 'nsh'
import type { IconSource } from '../../foundation/icon'

import type { AnimatedColor, ComponentTokenTree } from '../../foundation/token/component-tokens'
import type { SegmentedButtonTokenContract } from './tokens'
import { cleanup, createAnimatedValue, effect, platform, signal, Text, View } from 'nsh'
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

/** An icon slot: a name (sized + colored here) or a caller element (caller owns both). */
export type SegmentedButtonIcon = IconSource | JSX.Element

export interface SegmentedButtonOption {
  id: string
  label?: string
  /** What screen readers read for this segment (defaults to `label`); an ICON-ONLY segment needs one. */
  accessibilityLabel?: string
  /** Leading icon: a name (colored per state) or an element (caller owns its color); replaced by the check while selected. */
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
   * The group's name (e.g. "Sort by"), announced as the `radiogroup`'s or
   * `group`'s label. PLATFORM LIMIT(iOS): a labeled view is ONE element there and
   * `radiogroup` is not a container role, so a single-select group stays unnamed.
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
/**
 * specs.md Focused › Focus indicator: 3dp secondary, 2dp outside. The pinned
 * `md.sys.state.focusIndicator` rows are null, so these are the fallback.
 */
const FOCUS_RING_THICKNESS = 3
const FOCUS_RING_OFFSET = 2

/** Android draws the native ripple; other platforms render the ink. */
const IS_ANDROID = platform.os === 'android'
/** iOS cannot carry a labeled `radiogroup` (see `label`). */
const IS_IOS = platform.os === 'ios'

export interface SegmentedButtonLayer {
  color: string
  opacity: number
}

/**
 * The resolved colors of one segment for a selection/disabled state, read from
 * `md.comp.outlinedSegmentedButton.*` — a null container is transparent.
 */
/** The live interaction whose label/icon rows paint. */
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
  /** Reports the outline's static color: the per-segment border is a static style channel. */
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
      // androidx DisabledActiveContainerColor: selected keeps its fill.
      container: state.selected
        ? tokens.disabled.container.color()
        : null,
      labelText: withAlpha(tokens.disabled.labelText.color(), tokens.disabled.labelText.opacity()),
      icon: withAlpha(tokens.disabled.icon.color(), tokens.disabled.icon.opacity()),
      outline: disabledOutline(),
      labelOpacity: tokens.disabled.labelText.opacity(),
      iconOpacity: tokens.disabled.icon.opacity(),
      // Unused while disabled; reported for completeness.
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

/** An icon slot: a name (sized + colored here) or the caller's element, untouched. */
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

/** The group outline: the disabled row when ALL segments are (the border follows the enabled majority). */
function groupOutlineColor(
  allDisabled: boolean,
  tokens: ComponentTokenTree<SegmentedButtonTokenContract>,
): AnimatedColor {
  return allDisabled
    ? withAlpha(tokens.disabled.outline.color(), tokens.disabled.outline.opacity())
    : tokens.outline.color()
}

/**
 * The hub's focus ring as an nsh OUTLINE; 3dp / 2dp fall back while the pinned
 * sys values are null.
 */
export function segmentedButtonFocusIndicator(
  tokens: ComponentTokenTree<SegmentedButtonTokenContract>,
): ViewStyle {
  return {
    outlineWidth: tokens.focus.indicator.thickness() ?? FOCUS_RING_THICKNESS,
    outlineColor: tokens.focus.indicator.color(),
    outlineOffset: tokens.focus.indicator.outline.offset() ?? FOCUS_RING_OFFSET,
    outlineStyle: 'solid',
  }
}

/**
 * The width the selection must fit in: the visible content plus the check slot
 * when it is not already laid out, at least the segment minimum (specs.md
 * "Segment width"); equal segments share the widest.
 */
export function reservedSegmentWidth(
  visible: number,
  leadVisible: boolean,
  hasLabel: boolean,
  iconSize: number,
): number {
  const reserved = !leadVisible && hasLabel
    ? visible + iconSize + ICON_LABEL_GAP
    : visible
  return Math.max(Math.round(reserved), MIN_SEGMENT_WIDTH)
}

export function equalSegmentWidth(widths: readonly number[], count: number): number | undefined {
  if (count <= 0)
    return undefined
  let max = 0
  for (let i = 0; i < count; i++) {
    const width = widths[i]
    if (width == null || !(width > 0))
      return undefined
    if (width > max)
      max = width
  }
  return max
}

/**
 * A segment's leading slot: the check is resident and springs in on select,
 * fading out on deselect. With a leading `icon` the two share one slot.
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
   * The symmetric hitSlop would push a touch target into the connected
   * neighbor, so the 48dp lift is VERTICAL only.
   */
  const verticalSlop = (height: number): { top: number, bottom: number } | undefined => {
    const v = hitSlopForTarget(height, height)
    return v === undefined
      ? undefined
      : { top: v, bottom: v }
  }

  /**
   * specs.md Height 40dp with a 1dp outline: the border sits outside the content
   * box, so the segments are inset by the stroke.
   */
  const innerHeight = () => tokens.container.height() - tokens.outline.width() * 2
  const innerRadius = () => Math.max(0, tokens.container.shape() - tokens.outline.width())

  /**
   * The group's roving focus: ONE Tab stop, Left/Right between segments (disabled
   * skipped), entering on the first enabled segment (accessibility.md).
   */
  const roving = rovingFocus({
    count: () => props.options.length,
    orientation: 'horizontal',
    // The page publishes no wrapping rule; `wrap: false` is the house contract.
    wrap: false,
    disabled: index => props.options[index]?.disabled === true,
  })

  /**
   * Web drops the focus onto the body when a stop loses `focusable` (the host
   * blurs it; `focus()` no-ops until the next tabIndex is set).
   */
  const segmentNodes: (ViewRef | undefined)[] = []
  /** The segment whose keyboard focus the layer and ring follow (-1: none). */
  const keyFocus = signal(-1)
  let keyboardInside = false
  const onItemFocus = (notify: () => void) => {
    keyboardInside = true
    notify()
  }
  const onItemBlur = (index: number, notify: () => void) => {
    if (roving.active() !== index)
      return
    keyboardInside = false
    notify()
  }
  effect(() => {
    const index = roving.active()
    if (platform.os !== 'web' || !keyboardInside || index < 0)
      return
    const node = segmentNodes[index]
    if (node === undefined)
      return
    const timer = setTimeout(() => {
      if (!keyboardInside || roving.active() !== index)
        return
      node.focus()
    }, 0)
    cleanup(() => clearTimeout(timer))
  })

  const measured = signal<number[]>([])
  const segmentWidth = () => equalSegmentWidth(measured(), props.options.length)

  const frames = signal<Array<{ x: number, width: number } | undefined>>([])
  /**
   * The ring on the focused segment's measured shell, outside the row's clip. A
   * projected frame cannot carry `focusVisibleStyle`, so the row's `onFocus`
   * signal stands in for the keyboard gate.
   */
  const focusRing = () => {
    const index = keyFocus()
    if (index < 0 || index !== roving.active())
      return null
    const frame = frames()[index]
    if (frame === undefined)
      return null
    const border = tokens.outline.width()
    const atEnd = index === 0 || index === props.options.length - 1
    return (
      <View
        style={{
          position: 'absolute',
          left: frame.x + border,
          top: border,
          width: frame.width,
          height: innerHeight(),
          borderRadius: atEnd
            ? innerRadius()
            : 0,
          pointerEvents: 'none',
          ...segmentedButtonFocusIndicator(tokens),
        }}
      />
    )
  }

  return (
    <View style={{ alignSelf: 'flex-start', position: 'relative' }}>
      <View
        // The group's role follows the selection mode (Radiogroup vs Checkbox set).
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
            // Clips the end segments' ink; the focus ring is a sibling outside it.
            overflow: 'hidden',
            borderRadius: tokens.container.shape(),
            borderWidth: tokens.outline.width(),
            borderColor: groupOutlineColor(
              props.options.every(o => o.disabled === true),
              tokens,
            ),
          },
          props.style,
        ]}
      >
        <Each of={props.options} key={o => o.id}>
          {(o, index) => {
            const ripple = createRipple()
            const segDisabled = () => o().disabled === true
            const segSelected = () => props.value.includes(o().id)
            const hovered = signal(false)
            const pressed = signal(false)
            /**
             * Keyboard focus only while this row is the stop (the web host can leave
             * a layer behind when it blurs a stop without a focus event).
             */
            const showFocus = () =>
              !segDisabled() && keyFocus() === index() && roving.isStop(index())
            const interaction = (): SegmentedButtonInteraction =>
              segDisabled()
                ? 'rest'
                : pressed()
                  ? 'pressed'
                  : showFocus()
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
            /** The flat state-layer composite: pre-blended into a selected container, semi-transparent over a transparent one. */
            const layered = (layer: SegmentedButtonLayer): string =>
              stateLayerBackground(colors().container, layer.color, layer.opacity)

            const rovingItem = roving.itemProps(index())

            const at = index()
            const count = props.options.length
            const endRadius = innerRadius()
            return (
              <View
                ref={(node) => {
                  rovingItem.ref(node)
                  segmentNodes[at] = node
                }}
                // ARIA by selection mode: radio in a radiogroup, checkbox in a group.
                role={props.multiple
                  ? 'checkbox'
                  : 'radio'}
                // One Tab stop for the whole group: only the roving item is
                // focusable.
                focusable={roving.isStop(index())}
                accessibilityLabel={o().accessibilityLabel ?? o().label}
                disabled={segDisabled()}
                accessibilityState={{
                  checked: segSelected(),
                }}
                testID={props.testID
                  ? `${props.testID}-${o().id}`
                  : o().id}
                hitSlop={verticalSlop(innerHeight())}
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
                  onItemFocus(() => rovingItem.onFocus())
                  if (!segDisabled())
                    keyFocus.set(index())
                }}
                onBlur={() => {
                  if (keyFocus() === index())
                    keyFocus.set(-1)
                  onItemBlur(index(), () => rovingItem.onBlur())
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
                onLayout={(e: { bounds: Bounds }) => {
                  ripple.touchProps.onLayout(e)
                  const next = {
                    x: e.bounds.origin.x,
                    width: e.bounds.size.width,
                  }
                  frames.update(prev =>
                    prev[at]?.x === next.x && prev[at]?.width === next.width
                      ? prev
                      : Object.assign(prev.slice(), { [at]: next }))
                }}
                android={{
                  ripple: {
                    color: withAlpha(colors().pressed.color, colors().pressed.opacity),
                    foreground: true,
                  },
                }}
                style={[
                  {
                    height: innerHeight(),
                    width: segmentWidth(),
                    minWidth: MIN_SEGMENT_WIDTH,
                    flexShrink: 0,
                    flexDirection: 'row',
                    alignItems: 'center',
                    justifyContent: 'center',
                    backgroundColor: showFocus()
                      ? layered(colors().focus)
                      : colors().container ?? undefined,
                    transitionProperty: 'backgroundColor',
                    ...springTransition(springFrom(md, 'fastEffects'), bezierFrom(md, 'standard')),
                    // Clips this segment's ink; the group's clip finishes the pill.
                    overflow: 'hidden',
                    borderTopLeftRadius: at === 0
                      ? endRadius
                      : 0,
                    borderBottomLeftRadius: at === 0
                      ? endRadius
                      : 0,
                    borderTopRightRadius: at === count - 1
                      ? endRadius
                      : 0,
                    borderBottomRightRadius: at === count - 1
                      ? endRadius
                      : 0,
                  },
                ]}
                hoverStyle={{
                  backgroundColor: layered(colors().hover),
                }}
              >
                {/* The pressed ink (non-Android), clipped by this segment's own frame. */}
                {IS_ANDROID
                  ? null
                  : ripple.ink(colors().pressed.color)}
                {at > 0
                  ? (
                      <View
                        style={{
                          position: 'absolute',
                          left: 0,
                          top: 0,
                          bottom: 0,
                          width: tokens.outline.width(),
                          backgroundColor: colors().outline,
                          pointerEvents: 'none',
                        }}
                      />
                    )
                  : null}
                <View
                  onLayout={(e: { bounds: Bounds }) => {
                    const leadVisible = segSelected() || o().icon !== undefined
                    const next = reservedSegmentWidth(
                      e.bounds.size.width,
                      leadVisible,
                      o().label != null,
                      tokens.withIcon.icon.size(),
                    )
                    measured.update(prev => prev[at] === next
                      ? prev
                      : Object.assign(prev.slice(), { [at]: next }))
                  }}
                  style={{
                    flexDirection: 'row',
                    alignItems: 'center',
                    justifyContent: 'center',
                    columnGap: ICON_LABEL_GAP,
                    paddingLeft: PADDING_H,
                    paddingRight: PADDING_H,
                  }}
                >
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
              </View>
            )
          }}
        </Each>
      </View>
      {focusRing()}
    </View>
  )
}
