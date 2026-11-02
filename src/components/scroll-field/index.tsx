/**
 * MD3 Expressive scroll field for nsh — the generic wrapping wheel, rebuilt
 * on the token-data architecture (L1 ./tokens.json → L2
 * ../../foundation/theme.ts → this renderer). The m3.material.io mirror has NO page for
 * this component (the catalog entry is catalogOnly), so the ONLY
 * specification is androidx Material3 `ScrollField.kt` (2026) and the
 * geometry/colors/behavior rows it publishes: 120dp height, 52dp item
 * slots, ShapeDefaults.Large, surface-container-lowest container,
 * outline→on-surface content colors, 0.38 disabled alpha, an infinite
 * wrapping pager with the selected item centered, tap-to-select and
 * one-row-at-a-time keyboard/drag movement.
 *
 * ── What is implemented ────────────────────────────────────────────────
 * - `count` (or `values`) options; `value` is the selected INDEX and is
 *   wrapped modulo the count (androidx's `page % itemCount`). Every visible
 *   row is a real pressable target; the centered row is selected and the
 *   wheel wraps at both ends.
 * - A vertical drag moves the wheel by `round(delta / itemHeight)` rows
 *   (one row per 52dp, the androidx slot height); the release leaves the
 *   nearest row selected. No fling inertia (the nsh pager is native and
 *   this wheel is a controlled component — the pre-extraction TimeScroll
 *   gesture had none either); recorded as an approximation in the JSON.
 * - Up/Down arrow keys move one option while the field has keyboard focus
 *   (androidx's `onKeyEvent` DirectionUp/DirectionDown), with `repeat`
 *   so a held key walks the wheel.
 * - `renderItem(index, selected, enabled)` replaces the default Text;
 *   `formatItem(index)` changes only the default Text. `values` supplies
 *   both the count and the default labels.
 * - Colors/metrics are overridable per instance (container/content/selected
 *   /disabled, itemHeight, height, width, shape, type roles) so TimeScroll
 *   can compose the SAME wheel with its vibrant token set.
 *
 * ── Accessibility ──────────────────────────────────────────────────────
 * The root is role="adjustable" with `accessibilityValue.text` naming the
 * selected option (androidx's stateDescription); every row is role="button"
 * with `accessibilityState.selected` and disabled carried through. Callers
 * pass `accessibilityLabel`/`contentDescription` naming what is chosen —
 * the wrapping wheel hides its bounds, so the description is the only way
 * an assistive user learns them (ScrollField.kt's own KDoc makes this
 * point).
 *
 * Reactivity: the body runs once; every prop read that can change sits in
 * a JSX expression or a handler called after mount.
 */

import type { JSX } from 'nsh'
import type { AnimatedColor, ComponentTokenTree } from '../../foundation/component-tokens'

import type { CornerToken, TypeRole } from '../../foundation/theme'
import type { ScrollFieldTokenContract } from './tokens'
import { cleanup, effect, keymap, signal, Text, View } from 'nsh'
import { useCompTokens } from '../../foundation/component-tokens'
import { useMaterialTheme } from '../../foundation/material-theme'
import {
  cornerRadius,

  typeStyleFrom,
  withAlpha,
} from '../../foundation/theme'
import {
  SCROLL_FIELD_TOKEN_NAME,
  SCROLL_FIELD_TOKENS,

} from './tokens'
import fieldData from './tokens.json'

export * from './tokens'

interface ScrollFieldData {
  typography: { item: TypeRole, selected: TypeRole }
}

const F = fieldData as unknown as ScrollFieldData

/**
 * The androidx ScrollFieldDefaults lengths for the PURE exported helpers
 * (`scrollFieldRowTop` & co run outside a component scope, so they cannot
 * read the token tree). The component itself reads
 * `comp.scrollField.{container.height,item.height}`, whose defaults are the
 * same 120dp / 52dp — keep them in sync with ./tokens.ts.
 */
const DEFAULT_HEIGHT = 120
const DEFAULT_ITEM_HEIGHT = 52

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

export interface ScrollFieldProps {
  /** Number of options (default 1). Ignored when `values` is given. */
  count?: number
  /** Option labels; also sets the count. */
  values?: readonly string[]
  /** Selected index (wrapped into 0..count-1). */
  value?: number
  /** Called with the next selected index on a tap, drag or arrow key. */
  onValueChange?: (next: number) => void
  /** Replaces the default Text row entirely. */
  renderItem?: (index: number, selected: boolean, enabled: boolean) => JSX.Element
  /** Formats the default Text row's label. */
  formatItem?: (index: number) => string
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
    const at = index()
    const n = count()
    const seen = new Set<number>()
    return scrollFieldVisibleOffsets(boxH(), itemH()).map((offset) => {
      const rowIndex = normalizeScrollFieldIndex(at + offset, n)
      const duplicate = seen.has(rowIndex)
      seen.add(rowIndex)
      return { offset, index: rowIndex, duplicate }
    })
  }

  /**
   * One drag at a time: the grant's y and index stay in the body so a
   * re-render mid-drag cannot reset the origin (the time-picker rule).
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
    const step = (delta: number) => commit(index() + delta)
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
      accessibilityLabel={props.accessibilityLabel}
      accessibilityValue={{
        text: labelAt(index()),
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
          borderRadius: cornerRadius(props.shape ?? tokens.container.shape(), boxH()),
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
            role="button"
            disabled={props.disabled}
            accessibilityState={{
              selected: selected(),
              disabled: props.disabled,
            }}
            accessibilityLabel={labelAt(row.index)}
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
                      typeStyleFrom(md, selected()
                        ? (props.selectedTypeRole ?? F.typography.selected)
                        : (props.itemTypeRole ?? F.typography.item)),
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
