/**
 * MD3 Expressive scroll field: the generic wrapping wheel picker — a centered
 * option list that wraps endlessly, selected by tap, drag or arrow key.
 *
 * References:
 * - .agents/skills/material-3/references/androidx-material3/ScrollField.kt
 *
 * m3.material.io has no scroll-field page (catalog-only), so androidx is the
 * only specification.
 *
 * Accessibility model (ScrollField.kt:264-300/302-312): the pager is ONE
 * focusable adjustable node carrying the description, the current option and
 * the range, and its items are NOT stops (`focusProperties { canFocus = false
 * }` + `clearAndSetSemantics`). This component follows that: the container is
 * the field's only element and Tab stop, and the rendered rows are
 * touch-only visuals hidden from assistive technologies.
 *
 * Imperative control (`ScrollFieldHandle` via `handleRef`) mirrors the
 * androidx ScrollFieldState: instant `scrollToOption`, spring-animated
 * `animateScrollToOption`, and live `selectedOption`/`targetOption` reads.
 *
 * Accessibility value: the one display channel composes the current option
 * with its position (`<option>, <i> of <count>` via scrollFieldValueText),
 * mirroring androidx's stateDescription; the numeric min/max/now stays for
 * platforms that read it, and role="adjustable" adds the increment/decrement
 * actions (the setProgress channel). No second a11y node is created.
 */

import type { JSX } from 'nsh'
import type { AnimatedColor, ComponentTokenTree } from '../../foundation/token/component-tokens'

import type { CornerToken, TypeRole, TypeSet } from '../../foundation/token/keys'
import type { ScrollFieldTokenContract } from './tokens'
import { cleanup, createAnimatedValue, effect, keymap, signal, Text, View } from 'nsh'
import { springPresetFrom, springTo } from '../../foundation/motion'
import { withAlpha } from '../../foundation/style'
import { useCompTokens } from '../../foundation/token/component-tokens'
import { useMaterialTheme } from '../../foundation/token/material-theme'
import { cornerRadiusFrom, typeStyleFrom } from '../../foundation/token/read'
import {
  SCROLL_FIELD_TOKEN_NAME,
  SCROLL_FIELD_TOKENS,

} from './tokens'

export * from './tokens'

/**
 * The androidx ScrollFieldDefaults lengths for the pure exported helpers,
 * which run outside a component scope; keep them in sync with ./tokens.ts.
 */
const DEFAULT_HEIGHT = 120
const DEFAULT_ITEM_HEIGHT = 52

/** The default row type roles: displayMedium, displayLarge when selected. */
const ITEM_TYPE_ROLE: TypeRole = 'displayMedium'
const SELECTED_TYPE_ROLE: TypeRole = 'displayLarge'
/**
 * androidx lerps to `displayLargeEmphasized` for the selected row; the
 * emphasized set is its own typescale branch, not a separate role.
 */
const SELECTED_TYPE_SET: TypeSet = 'emphasized'

/**
 * The resolved colors of the generic scroll field, read from the component
 * token tree (comp.scrollField.*). `tokens` is REQUIRED — the
 * component passes the tree it bound in its body. Theme-reactive: call it
 * inside JSX/computed when appearance switches must follow.
 */
export function scrollFieldColors(tokens: ComponentTokenTree<ScrollFieldTokenContract>): {
  /** Also the `withAlpha` input for the disabled container row — static. */
  container: string
  /** The row Texts' `color` (animated-capable). */
  content: AnimatedColor
  /** The selected row Text's `color` (animated-capable). */
  selectedContent: AnimatedColor
  /**
   * The disabled container composite (`withAlpha(container, alpha)`) —
   * the composition is the static consumer.
   */
  disabledContainer: string
  /**
   * The disabled row composite (`withAlpha(disabledContent, alpha)`) —
   * static for the same reason.
   */
  disabledContent: string
  /** The disabled selected row composite (same `withAlpha` chain). */
  disabledSelectedContent: string
} {
  const a = tokens.disabled.alpha()
  return {
    container: tokens.container.color(),
    content: tokens.content.color(),
    selectedContent: tokens.selectedContent.color(),
    disabledContainer: withAlpha(tokens.disabled.container.color(), a),
    // The two disabled content rows are separate androidx rows (NOT aliases);
    // each composes its own color with the shared DisabledAlpha.
    disabledContent: withAlpha(tokens.disabled.content.color(), a),
    disabledSelectedContent: withAlpha(tokens.disabled.selectedContent.color(), a),
  }
}

/**
 * Wraps any index into 0..count-1 (negative values wrap backwards, like
 * androidx's infinite pager). Count <= 0 resolves 0.
 */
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

/**
 * The index after dragging by `deltaY` points, where positive deltaY is
 * the finger moving UP (the wheel advancing to later options). One row per
 * `itemHeight`, rounded to the nearest row, wrapped over `count`.
 */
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

/** The top of a row at `offset` rows from the selected (centered) row. */
export function scrollFieldRowTop(offset: number, itemHeight: number, height: number): number {
  const h = Number.isFinite(itemHeight) && itemHeight > 0
    ? itemHeight
    : DEFAULT_ITEM_HEIGHT
  const box = Number.isFinite(height) && height > 0
    ? height
    : DEFAULT_HEIGHT
  return box / 2 - h / 2 + offset * h
}

/**
 * The offsets whose rows can be visible in a `height`-tall box, widest
 * first-to-last from the top (always includes the selected 0).
 */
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

/**
 * The imperative field handle (androidx ScrollFieldState's operations; the
 * nsh form uses methods so every read is live):
 *
 * - `selectedOption()` / `targetOption()` are the committed option and the
 *   option a running `animateScrollToOption` will settle on.
 * - `scrollToOption(option)` applies the instant androidx operation: the
 *   requested option is committed through the SAME `onValueChange` path as a
 *   tap or arrow (out-of-range values clamp, like androidx `coerceIn`).
 * - `animateScrollToOption(option)` scrolls the wheel with an nsh spring and
 *   commits that same target exactly once when it lands. It resolves `true`
 *   when the target was committed and `false` when the animation was
 *   interrupted; reduced motion lands at once. A controlled `value` change
 *   during the flight cancels the animation and resynchronizes the wheel.
 *
 * During the travel the wheel position moves, while the selected-row styling
 * still follows the committed option (the typescale morph is not a per-frame
 * text-size interpolation).
 */
export interface ScrollFieldHandle {
  selectedOption: () => number
  targetOption: () => number
  scrollToOption: (option: number) => void
  animateScrollToOption: (option: number) => Promise<boolean>
}

/** The one spoken value: the visible option plus its position in the range. */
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
  /** Called with the next selected index on a tap, drag or arrow key. */
  onValueChange?: (next: number) => void
  /**
   * Receives the imperative `ScrollFieldHandle` (androidx ScrollFieldState
   * operations); called with `undefined` when the field unmounts.
   */
  handleRef?: (handle: ScrollFieldHandle | undefined) => void
  /** Replaces the default Text row entirely. */
  renderItem?: (index: number, selected: boolean, enabled: boolean) => JSX.Element
  /** Formats the default Text row's label. */
  formatItem?: (index: number) => string
  /**
   * Localizes/overrides the SPOKEN value only (not the visible row label).
   * It receives the current index, count and visible label; the default is
   * `scrollFieldValueText(label, index, count)`.
   */
  formatValueText?: (index: number, count: number, label: string) => string
  /** Slot height / distance between rows (default 52dp). */
  itemHeight?: number
  /** Visible box height (default 120dp). */
  height?: number
  /** Field width (default fills its parent). */
  width?: number | `${number}%` | 'auto'
  /** Container corner token (default ShapeDefaults.Large). */
  shape?: CornerToken
  /**
   * Per-instance color overrides (role-resolved when omitted). Each lands
   * directly in an animatable slot — the container rows in the wheel View's
   * `backgroundColor`, the content rows in the row Texts' `color` — so they
   * accept an `AnimatedNode` (`AnimatedColor`).
   */
  containerColor?: AnimatedColor
  contentColor?: AnimatedColor
  selectedContentColor?: AnimatedColor
  disabledContainerColor?: AnimatedColor
  disabledContentColor?: AnimatedColor
  disabledSelectedContentColor?: AnimatedColor
  /** Type role for unselected / selected default rows. */
  itemTypeRole?: TypeRole
  selectedTypeRole?: TypeRole
  /**
   * Typescale set for the selected row (default "emphasized", androidx's
   * `displayLargeEmphasized`). Pass "baseline" where the reference keeps the
   * plain selected row (the time picker's selectors).
   */
  selectedTypeSet?: TypeSet
  disabled?: boolean
  /**
   * Announced to assistive technologies; name the range when it is not
   * obvious (the wheel wraps endlessly).
   */
  accessibilityLabel?: string
  testID?: string
  class?: string
  style?: any
}

/** The generic MD3 wheel: a wrapping option field (androidx ScrollField). */
export function ScrollField(props: ScrollFieldProps) {
  /**
   * The ScrollField's own component tokens (md.comp.scroll-field.*), bound
   * to the nearest theme in the body.
   */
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
    return String(i)
  }

  const commit = (next: number) => {
    if (!enabled())
      return
    const wrapped = normalizeScrollFieldIndex(next, count())
    if (wrapped !== index())
      props.onValueChange?.(wrapped)
  }

  /** One option up/down, wrapped — the arrows and the AT actions share it. */
  const step = (delta: number) => commit(index() + delta)

  // ── ScrollFieldState (androidx ScrollField.kt:90-135) ──────────────────
  // The controlled `value` is the committed option; `displayIndex` is the
  // continuous wheel position rows ride while animateScrollToOption runs.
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

  // A controlled value can refuse the request (or change again while the
  // spring is in flight). Re-sync the visual position to the value so a
  // half-scrolled wheel can never outlive the committed option.
  effect(() => {
    const current = index()
    if (current === previousValue)
      return
    previousValue = current
    if (animating())
      cancelAnimation()
    displayIndex.set(current)
    targetOption.set(current)
  })

  // If the caller never adopts onValueChange (a controlled parent may not),
  // snap back to the actual value after the request settles.
  const resetIfUncommitted = (target: number) => {
    setTimeout(() => {
      if (!animating() && index() !== target) {
        displayIndex.set(index())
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
    const n = count()
    // Land on the integer row congruent to `target`, nearest the current
    // visual position (wraps stay one short travel).
    const destination = target + Math.round((from - target) / n) * n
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
    // The extra off-window slots keep a moving wheel filled; the testID
    // belongs to the occurrence nearest the wheel center (the visible one).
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

  /**
   * One drag at a time: the grant's y and index stay in the body so a
   * re-render mid-drag cannot reset the origin (the time-picker rule).
   * No fling inertia — the drag moves one row at a time (androidx gets it
   * from the native pager).
   */
  const drag = {
    y: 0,
    index: 0,
    active: false,
    moved: false,
  }

  // Arrow keys move one option while focused (androidx DirectionUp/Down).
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

  return (
    <View
      role="adjustable"
      disabled={props.disabled}
      // The pager is the field's ONE focusable node (androidx
      // `.focusable(enabled)`, ScrollField.kt:264-300): a non-pressable view
      // is not a Tab stop unless `focusable` says so
      // (crates/nsh-core/src/props.rs:369-371), which is what makes the arrow
      // binding below reachable — and keeps it scoped to the FOCUSED field.
      focusable={enabled()}
      accessibilityLabel={props.accessibilityLabel}
      // androidx speaks the current option AND a settable range
      // (`stateDescription` + `progressBarRangeInfo` + `setProgress`,
      // ScrollField.kt:285-299). nsh has one display channel: `text` is the
      // option (the informative half) and the honest option range rides along
      // — both bridges read `text` first (see the UNIMPLEMENTED note above).
      accessibilityValue={{
        min: 0,
        max: count() - 1,
        now: index(),
        text: props.formatValueText
          ? props.formatValueText(index(), count(), labelAt(index()))
          : scrollFieldValueText(labelAt(index()), index(), count()),
      }}
      // AT adjustment (the nsh form of androidx's `setProgress`): the same
      // stepper the arrow keys use, so a screen reader can change the option.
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
      onBlur={() => focused.set(false)}
      panActivation={{ activeOffsetY: 4, failOffsetX: 40 }}
      onStartShouldSetResponder={() => enabled()}
      onResponderGrant={(e) => {
        drag.y = e.locationY
        drag.index = index()
        drag.active = true
        drag.moved = false
      }}
      onResponderMove={(e) => {
        if (!drag.active)
          return
        const delta = drag.y - e.locationY
        if (Math.abs(delta) < 4 && !drag.moved)
          return
        drag.moved = true
        const next = scrollFieldIndexAfterDrag(drag.index, delta, itemH(), count())
        if (next !== index())
          commit(next)
      }}
      onResponderRelease={() => {
        drag.active = false
        drag.moved = false
      }}
      onResponderTerminate={() => {
        drag.active = false
        drag.moved = false
      }}
      style={[
        {
          width: props.width ?? '100%',
          height: boxH(),
          borderRadius: cornerRadiusFrom(md, props.shape ?? tokens.container.shape(), boxH()),
          backgroundColor: enabled()
            ? (props.containerColor ?? scrollFieldColors(tokens).container)
            : (props.disabledContainerColor ?? scrollFieldColors(tokens).disabledContainer),
          overflow: 'hidden',
        },
        props.style,
      ]}
    >
      {rows().map((row) => {
        const selected = () => row.index === index()
        return (
          <View
            // The row is a touch target only: the field's semantics live on
            // the container (androidx clears the pager's subtree —
            // `clearAndSetSemantics` — and makes each item unfocusable,
            // ScrollField.kt:302-312). A pressable row would otherwise be a
            // second element and a Tab stop of its own.
            accessibilityElementsHidden
            importantForAccessibility="no-hide-descendants"
            focusable={false}
            disabled={props.disabled}
            testID={props.testID !== undefined && !row.duplicate
              ? `${props.testID}-${row.index}`
              : undefined}
            onPress={enabled()
              ? () => commit(row.index)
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
