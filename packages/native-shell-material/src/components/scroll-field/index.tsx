/**
 * MD3 Expressive wrapping wheel picker.
 * References:
 * - .agents/skills/material-3/references/androidx-material3/ScrollField.kt
 * - .agents/skills/material-3/references/androidx-material3/Ripple.kt
 * NOTE: m3.material.io has no scroll-field page.
 */

import type { JSX, ViewRef } from 'nsh'
import type { AnimatedColor, ComponentTokenTree } from '../../foundation/token/component-tokens'

import type { CornerToken, TypeRole, TypeSet } from '../../foundation/token/keys'
import type { ScrollFieldTokenContract } from './tokens'
import { cleanup, createAnimatedValue, effect, keymap, platform, signal, Text, View } from 'nsh'
import { springPresetFrom, springTo } from '../../foundation/motion'
import { createRipple } from '../../foundation/ripple'
import { blend, withAlpha } from '../../foundation/style'
import { useCompTokens } from '../../foundation/token/component-tokens'
import { useMaterialTheme } from '../../foundation/token/material-theme'
import { cornerRadiusFrom, typeStyleFrom } from '../../foundation/token/read'
import {
  SCROLL_FIELD_TOKEN_NAME,
  SCROLL_FIELD_TOKENS,

} from './tokens'

export * from './tokens'

// NOTE: standalone geometry helpers need fallback lengths outside the theme scope.
const DEFAULT_HEIGHT = 120
const DEFAULT_ITEM_HEIGHT = 52

const ITEM_TYPE_ROLE: TypeRole = 'displayMedium'
const SELECTED_TYPE_ROLE: TypeRole = 'displayLarge'
const DEFAULT_ITEM_MIN_DIGITS = 2
// NOTE: the hub gives no ring thickness. The 3dp stroke comes from Ripple.kt.
const FOCUS_RING_WIDTH = 3
const DRAG_SLOP = 4
const IS_ANDROID = platform.os === 'android'
const SELECTED_TYPE_SET: TypeSet = 'emphasized'

export function scrollFieldColors(tokens: ComponentTokenTree<ScrollFieldTokenContract>): {
  container: string
  content: AnimatedColor
  selectedContent: AnimatedColor
  disabledContainer: string
  disabledContent: string
  disabledSelectedContent: string
} {
  const a = tokens.disabled.alpha()
  return {
    container: tokens.container.color(),
    content: tokens.content.color(),
    selectedContent: tokens.selectedContent.color(),
    disabledContainer: withAlpha(tokens.disabled.container.color(), a),
    disabledContent: withAlpha(tokens.disabled.content.color(), a),
    disabledSelectedContent: withAlpha(tokens.disabled.selectedContent.color(), a),
  }
}

export function normalizeScrollFieldIndex(value: number | undefined, count: number): number {
  const n = Number.isFinite(count)
    ? Math.floor(count)
    : 0
  if (n <= 0)
    return 0
  const v = value === undefined || !Number.isFinite(value)
    ? 0
    : Math.floor(value)
  return ((v % n) + n) % n
}

/** Drag distance is in points. Positive values move the finger up and advance the wheel. */
export function scrollFieldIndexAfterDrag(
  startIndex: number,
  deltaY: number,
  itemHeight: number,
  count: number,
): number {
  const h = Number.isFinite(itemHeight) && itemHeight > 0
    ? itemHeight
    : DEFAULT_ITEM_HEIGHT
  const rows = Number.isFinite(deltaY)
    ? Math.round(deltaY / h)
    : 0
  return normalizeScrollFieldIndex(startIndex + rows, count)
}

export function scrollFieldRowTop(offset: number, itemHeight: number, height: number): number {
  const h = Number.isFinite(itemHeight) && itemHeight > 0
    ? itemHeight
    : DEFAULT_ITEM_HEIGHT
  const box = Number.isFinite(height) && height > 0
    ? height
    : DEFAULT_HEIGHT
  return box / 2 - h / 2 + offset * h
}

export function scrollFieldVisibleOffsets(height: number, itemHeight: number): number[] {
  const h = Number.isFinite(itemHeight) && itemHeight > 0
    ? itemHeight
    : DEFAULT_ITEM_HEIGHT
  const box = Number.isFinite(height) && height > 0
    ? height
    : DEFAULT_HEIGHT
  const half = Math.max(1, Math.ceil(box / h / 2) + 1)
  const out: number[] = []
  for (let offset = -half; offset <= half; offset++) out.push(offset)
  return out
}

export interface ScrollFieldHandle {
  /** The committed option index. */
  selectedOption: () => number
  /** The option index the wheel is moving toward. */
  targetOption: () => number
  /** Requests a clamped option immediately via `onValueChange`. */
  scrollToOption: (option: number) => void
  /** Requests a clamped option on arrival. Resolves false if interrupted or disabled. */
  animateScrollToOption: (option: number) => Promise<boolean>
}

export function scrollFieldValueText(
  label: string,
  index: number,
  count: number,
): string {
  const n = Number.isFinite(count)
    ? Math.max(1, Math.floor(count))
    : 1
  const i = normalizeScrollFieldIndex(index, n)
  return `${label}, ${i + 1} of ${n}`
}

export interface ScrollFieldProps {
  /** Number of options (default 1). Ignored when `values` is given. */
  count?: number
  /** Option labels; also sets the count. */
  values?: readonly string[]
  /** Selected index (wrapped into 0..count-1). */
  value?: number
  /** Reports the requested selected index. */
  onValueChange?: (next: number) => void
  /** Receives the imperative handle, then `undefined` on unmount. */
  handleRef?: (handle: ScrollFieldHandle | undefined) => void
  /** Replaces the default Text row entirely. */
  renderItem?: (index: number, selected: boolean, enabled: boolean) => JSX.Element
  /** Formats the default Text row's label. */
  formatItem?: (index: number) => string
  /** Spoken value formatter (default: the label followed by its position in the range). */
  formatValueText?: (index: number, count: number, label: string) => string
  /** Slot height / distance between rows (default 52dp). */
  itemHeight?: number
  /** Visible box height (default 120dp). */
  height?: number
  /** Field width (default fills its parent). */
  width?: number | `${number}%` | 'auto'
  /** Container corner token (default `large`). */
  shape?: CornerToken
  containerColor?: AnimatedColor
  contentColor?: AnimatedColor
  selectedContentColor?: AnimatedColor
  disabledContainerColor?: AnimatedColor
  disabledContentColor?: AnimatedColor
  disabledSelectedContentColor?: AnimatedColor
  /** Unselected row type role (default `displayMedium`). */
  itemTypeRole?: TypeRole
  /** Selected row type role (default `displayLarge`). */
  selectedTypeRole?: TypeRole
  /** Selected row typescale set (default `emphasized`). */
  selectedTypeSet?: TypeSet
  disabled?: boolean
  /** Screen-reader name for the field’s range. */
  accessibilityLabel?: string
  testID?: string
  class?: string
  style?: any
}

/** Renders a wrapping wheel of selectable options. */
export function ScrollField(props: ScrollFieldProps) {
  const md = useMaterialTheme()
  const tokens = useCompTokens<ScrollFieldTokenContract>(
    SCROLL_FIELD_TOKEN_NAME,
    SCROLL_FIELD_TOKENS,
  )
  const focused = signal(false)

  const count = () => {
    const values = props.values
    if (values !== undefined)
      return Math.max(1, values.length)
    const n = props.count ?? 1
    return Number.isFinite(n)
      ? Math.max(1, Math.floor(n))
      : 1
  }
  const itemH = () => {
    const fallback = tokens.item.height()
    const h = props.itemHeight ?? fallback
    return Number.isFinite(h) && h > 0
      ? h
      : fallback
  }
  const boxH = () => {
    const fallback = tokens.container.height()
    const h = props.height ?? fallback
    return Number.isFinite(h) && h > 0
      ? h
      : fallback
  }
  const index = () => normalizeScrollFieldIndex(props.value, count())
  const enabled = () => props.disabled !== true

  const labelAt = (raw: number): string => {
    const n = count()
    const i = normalizeScrollFieldIndex(raw, n)
    const values = props.values
    if (values !== undefined)
      return values[i] ?? String(i)
    if (props.formatItem !== undefined)
      return props.formatItem(i)
    return String(i).padStart(DEFAULT_ITEM_MIN_DIGITS, '0')
  }

  const commit = (next: number) => {
    if (!enabled())
      return
    const wrapped = normalizeScrollFieldIndex(next, count())
    if (wrapped !== index())
      props.onValueChange?.(wrapped)
  }

  // NOTE: a wrap between the end options would otherwise spin through every row.
  const nearestStop = (option: number, from: number) => {
    const n = count()
    return option + Math.round((from - option) / n) * n
  }

  const displayIndex = signal(index())
  const targetOption = signal(index())
  const animating = signal(false)
  const wheel = createAnimatedValue(index())
  let animationSeq = 0
  let resolveAnimation: ((finished: boolean) => void) | undefined
  let previousValue = index()

  const cancelAnimation = () => {
    animationSeq++
    if (resolveAnimation !== undefined) {
      const resolve = resolveAnimation
      resolveAnimation = undefined
      resolve(false)
    }
    animating.set(false)
    void wheel.stop()
  }

  const clampOption = (option: number) => {
    const n = count()
    const raw = Number.isFinite(option)
      ? Math.floor(option)
      : 0
    return Math.min(Math.max(0, raw), n - 1)
  }

  effect(() => {
    const current = index()
    if (current === previousValue)
      return
    previousValue = current
    if (animating())
      cancelAnimation()
    displayIndex.set(nearestStop(current, displayIndex()))
    targetOption.set(current)
  })

  // NOTE: a rejected change would otherwise leave the wheel on an uncommitted option.
  const resetIfUncommitted = (target: number) => {
    setTimeout(() => {
      if (!animating() && index() !== target) {
        displayIndex.set(nearestStop(index(), displayIndex()))
        targetOption.set(index())
      }
    }, 0)
  }

  const scrollToOption = (option: number) => {
    if (!enabled())
      return
    cancelAnimation()
    const target = clampOption(option)
    displayIndex.set(target)
    targetOption.set(target)
    commit(target)
    resetIfUncommitted(target)
  }

  const animateScrollToOption = (option: number): Promise<boolean> => {
    if (!enabled())
      return Promise.resolve(false)
    const target = clampOption(option)
    cancelAnimation()
    const from = displayIndex()
    const destination = nearestStop(target, from)
    if (Math.abs(destination - from) < 0.0001) {
      displayIndex.set(destination)
      targetOption.set(target)
      commit(target)
      resetIfUncommitted(target)
      return Promise.resolve(true)
    }
    const seq = ++animationSeq
    animating.set(true)
    targetOption.set(target)
    wheel.set(from)
    const result = springTo(wheel, destination, springPresetFrom(md, 'fastSpatial'))
    const sample = async () => {
      if (seq !== animationSeq)
        return
      const current = await wheel.getValue()
      if (seq !== animationSeq)
        return
      displayIndex.set(current)
      if (animating())
        setTimeout(sample, 16)
    }
    void sample()
    return new Promise<boolean>((resolve) => {
      resolveAnimation = resolve
      void result.then(({ finished }) => {
        if (seq !== animationSeq)
          return
        animating.set(false)
        resolveAnimation = undefined
        if (!finished) {
          displayIndex.set(index())
          targetOption.set(index())
          resolve(false)
          return
        }
        displayIndex.set(destination)
        targetOption.set(target)
        commit(target)
        resetIfUncommitted(target)
        resolve(true)
      })
    })
  }

  const step = (delta: number) => {
    if (!enabled())
      return
    const base = animating()
      ? targetOption()
      : index()
    void animateScrollToOption(normalizeScrollFieldIndex(base + delta, count()))
  }

  const handle: ScrollFieldHandle = {
    selectedOption: index,
    targetOption: () => targetOption(),
    scrollToOption,
    animateScrollToOption,
  }

  effect(() => {
    const ref = props.handleRef
    if (ref === undefined)
      return
    ref(handle)
    cleanup(() => ref(undefined))
  })
  effect(() => cleanup(cancelAnimation))

  const rowColor = (selected: boolean) => {
    const colors = scrollFieldColors(tokens)
    if (!enabled()) {
      return selected
        ? (props.disabledSelectedContentColor ?? colors.disabledSelectedContent)
        : (props.disabledContentColor ?? colors.disabledContent)
    }
    if (selected)
      return props.selectedContentColor ?? colors.selectedContent
    return props.contentColor ?? colors.content
  }

  const rows = () => {
    const position = displayIndex()
    const n = count()
    const half = Math.max(
      1,
      ...scrollFieldVisibleOffsets(boxH(), itemH()).map(offset => Math.abs(offset)),
    ) + 1
    const base = Math.floor(position)
    const slots: number[] = []
    for (let slot = base - half; slot <= base + half; slot++) slots.push(slot)
    const nearest = new Map<number, number>()
    for (const slot of slots.slice().sort((a, b) =>
      Math.abs(a - position) - Math.abs(b - position),
    )) {
      const rowIndex = normalizeScrollFieldIndex(slot, n)
      if (!nearest.has(rowIndex))
        nearest.set(rowIndex, slot)
    }
    return slots.map((slot) => {
      const rowIndex = normalizeScrollFieldIndex(slot, n)
      return {
        offset: slot - position,
        index: rowIndex,
        duplicate: nearest.get(rowIndex) !== slot,
      }
    })
  }

  // NOTE: a drag release can also trigger a row press. Suppress it until release settles.
  const drag = {
    y: 0,
    index: 0,
    active: false,
    moved: false,
  }
  let pressSuppressed = false

  const hovered = signal(false)
  const ripple = createRipple()
  let fieldNode: ViewRef | undefined
  let rippleOpen = false

  const focusField = () => {
    if (enabled())
      fieldNode?.focus()
  }

  const rippleAt = (x: number, y: number) => {
    if (!enabled() || IS_ANDROID || rippleOpen)
      return
    rippleOpen = true
    ripple.touchProps.onPressDown({
      position: { x, y },
      pagePosition: { x, y },
      modifiers: {
        control: false,
        alt: false,
        shift: false,
        platform: false,
      },
      clickCount: 1,
    })
  }
  const rippleEnd = () => {
    if (!rippleOpen)
      return
    rippleOpen = false
    ripple.touchProps.onPressUp()
  }

  const positionAfter = (locationY: number) =>
    drag.index + (drag.y - locationY) / itemH()

  const settleDrag = (locationY: number) => {
    // NOTE: writing the rounded row first would leave the spring with no distance to travel.
    const followed = Number.isFinite(locationY)
      ? positionAfter(locationY)
      : displayIndex()
    const position = Number.isFinite(followed)
      ? followed
      : index()
    displayIndex.set(position)
    const snapped = Math.round(position)
    void animateScrollToOption(normalizeScrollFieldIndex(snapped, count()))
  }

  effect(() => {
    if (!focused() || props.disabled)
      return
    const unbind = keymap.bind(
      {
        up: () => step(-1),
        down: () => step(1),
      },
      { repeat: true },
    )
    cleanup(unbind)
  })

  const radius = () => cornerRadiusFrom(md, props.shape ?? tokens.container.shape(), boxH())
  const baseFill = () => {
    const colors = scrollFieldColors(tokens)
    return enabled()
      ? (props.containerColor ?? colors.container)
      : (props.disabledContainerColor ?? colors.disabledContainer)
  }
  // TODO(nsh): animated fills skip the state-layer blend — remove when color blending accepts animated fills.
  const layered = (opacity: number) => {
    const base = baseFill()
    if (!enabled() || typeof base !== 'string')
      return base
    return blend(base, md.sys.color.onSurface(), opacity)
  }
  const fill = () => {
    if (!enabled())
      return baseFill()
    if (focused())
      return layered(md.sys.state.focus.stateLayerOpacity())
    if (hovered())
      return layered(md.sys.state.hover.stateLayerOpacity())
    return baseFill()
  }
  return (
    <View
      ref={(node) => {
        fieldNode = node
      }}
      role="adjustable"
      disabled={props.disabled}
      // TODO(nsh): non-pressable views miss Tab focus — remove when adjustable views are keyboard focusable by default.
      focusable={enabled()}
      accessibilityLabel={props.accessibilityLabel}
      // TODO(nsh): one spoken value must carry both label and position — remove
      // when the bridges announce the option and numeric range separately.
      accessibilityValue={{
        min: 0,
        max: count() - 1,
        now: index(),
        text: props.formatValueText
          ? props.formatValueText(index(), count(), labelAt(index()))
          : scrollFieldValueText(labelAt(index()), index(), count()),
      }}
      // Increment and decrement adapt Compose’s setProgress to nsh adjustable actions.
      accessibilityActions={[
        { name: 'increment' },
        { name: 'decrement' },
      ]}
      onAccessibilityAction={(e) => {
        if (props.disabled)
          return
        if (e.actionName === 'increment')
          step(1)
        else if (e.actionName === 'decrement')
          step(-1)
      }}
      testID={props.testID}
      class={props.class}
      onFocus={() => focused.set(true)}
      onBlur={() => {
        focused.set(false)
      }}
      onMouseEnter={() => {
        if (enabled())
          hovered.set(true)
      }}
      onMouseLeave={() => hovered.set(false)}
      panActivation={{ activeOffsetY: DRAG_SLOP, failOffsetX: 40 }}
      onStartShouldSetResponder={() => enabled()}
      onResponderGrant={(e) => {
        if (!enabled())
          return
        cancelAnimation()
        focusField()
        rippleAt(e.locationX, e.locationY)
        drag.y = e.locationY
        drag.index = displayIndex()
        drag.active = true
        drag.moved = false
        pressSuppressed = false
      }}
      onResponderMove={(e) => {
        if (!drag.active)
          return
        const delta = drag.y - e.locationY
        if (Math.abs(delta) < DRAG_SLOP && !drag.moved)
          return
        drag.moved = true
        pressSuppressed = true
        displayIndex.set(positionAfter(e.locationY))
      }}
      onResponderRelease={(e) => {
        const moved = drag.moved
        drag.active = false
        drag.moved = false
        if (moved)
          settleDrag(e.locationY)
        rippleEnd()
        if (moved) {
          setTimeout(() => {
            pressSuppressed = false
          }, 0)
        }
      }}
      onResponderTerminate={(e) => {
        const moved = drag.moved
        drag.active = false
        drag.moved = false
        if (moved)
          settleDrag(e.locationY)
        rippleEnd()
        if (moved) {
          setTimeout(() => {
            pressSuppressed = false
          }, 0)
        }
      }}
      onLayout={ripple.touchProps.onLayout}
      hoverStyle={{
        backgroundColor: layered(md.sys.state.hover.stateLayerOpacity()),
      }}
      focusStyle={{
        backgroundColor: layered(md.sys.state.focus.stateLayerOpacity()),
      }}
      // TODO(nsh): focus outlines need a shadow fallback on other backends — remove
      // when all backends paint the outline.
      focusVisibleStyle={{
        outlineWidth: FOCUS_RING_WIDTH,
        outlineStyle: 'solid',
        outlineColor: md.sys.color.secondary(),
        boxShadow: `0 0 0 ${FOCUS_RING_WIDTH}px ${md.sys.color.secondary()}`,
      }}
      style={[
        {
          width: props.width ?? '100%',
          height: boxH(),
          borderRadius: radius(),
          backgroundColor: fill(),
          overflow: 'hidden',
        },
        props.style,
      ]}
    >
      {IS_ANDROID
        ? null
        : ripple.ink(md.sys.color.onSurface())}
      {rows().map((row) => {
        // NOTE: AndroidX interpolates the typescale during travel. The wheel
        // switches row styling on commit.
        const selected = () => row.index === index()
        return (
          <View
            // Pressable rows would add separate stops. The wheel owns the adjustable semantics.
            accessibilityElementsHidden
            importantForAccessibility="no-hide-descendants"
            focusable={false}
            disabled={props.disabled}
            testID={props.testID !== undefined && !row.duplicate
              ? `${props.testID}-${row.index}`
              : undefined}
            onPressDown={enabled()
              ? (e) => {
                  focusField()
                  rippleAt(
                    e.position.x,
                    e.position.y + scrollFieldRowTop(row.offset, itemH(), boxH()),
                  )
                }
              : undefined}
            onPressUp={() => rippleEnd()}
            onPress={enabled()
              ? () => {
                  if (pressSuppressed)
                    return
                  focusField()
                  void animateScrollToOption(row.index)
                }
              : undefined}
            android={IS_ANDROID
              ? {
                  ripple: {
                    color: withAlpha(
                      md.sys.color.onSurface(),
                      md.sys.state.pressed.stateLayerOpacity(),
                    ),
                    borderless: true,
                    foreground: true,
                  },
                }
              : undefined}
            style={{
              position: 'absolute',
              left: 0,
              right: 0,
              top: scrollFieldRowTop(row.offset, itemH(), boxH()),
              height: itemH(),
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            {props.renderItem !== undefined
              ? (
                  props.renderItem(row.index, selected(), enabled())
                )
              : (
                  <Text
                    style={[
                      typeStyleFrom(
                        md,
                        selected()
                          ? (props.selectedTypeRole ?? SELECTED_TYPE_ROLE)
                          : (props.itemTypeRole ?? ITEM_TYPE_ROLE),
                        selected()
                          ? (props.selectedTypeSet ?? SELECTED_TYPE_SET)
                          : 'baseline',
                      ),
                      {
                        color: rowColor(selected()),
                      },
                    ]}
                  >
                    {labelAt(row.index)}
                  </Text>
                )}
          </View>
        )
      })}
    </View>
  )
}
