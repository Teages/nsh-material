/**
 * MD3 plain tooltip: a short single-line label pill on wrapped content, revealed by long press/hover/focus.
 *
 * References:
 * - .agents/skills/material-design/references/components/tooltips/{specs,guidelines,accessibility}.md
 * - .agents/skills/material-3/references/androidx-material3/{Tooltip.kt,internal/BasicTooltip.kt}
 * - .agents/skills/material-3/references/androidx-material3/tokens/PlainTooltipTokens.kt
 */

import type { Bounds, DimensionValue, JSX, ViewStyle } from 'nsh'
import type { AnimatedColor, ComponentTokenTree } from '../../foundation/token/component-tokens'
import type { BaseTheme } from '../../foundation/token/material-theme'
import type { TooltipTokenContract } from './tokens'
import { announce, Canvas, cleanup, effect, keymap, signal, Text, View } from 'nsh'
import { createSpringFade } from '../../foundation/motion'
import { withAlpha } from '../../foundation/style'
import { useCompTokens } from '../../foundation/token/component-tokens'
import { useMaterialTheme } from '../../foundation/token/material-theme'
import { cornerRadiusFrom } from '../../foundation/token/read'

import { holdTooltip } from './open-tooltips'
import { TOOLTIP_TOKENS } from './tokens'

export * from './tokens'

/** androidx `TooltipDuration` 1500ms (hub: "disappear 1.5 seconds after navigating away"). */
export const TOOLTIP_TRANSIENT_MS = 1500

/** androidx `SpacingBetweenTooltipAndAnchor` (4dp). */
const ANCHOR_GAP = 4

/** The states figure's 3dp outline: the hub publishes no tooltip focus-indicator row. */
const FOCUS_RING = 3

/** Hub "Plain tooltip measurements" (24dp, 8dp padding) plus androidx `TooltipMinWidth` (40dp). */
const MIN_HEIGHT = 24
const MIN_WIDTH = 40
const PADDING_H = 8
const PADDING_V = 4

/** androidx `TooltipDefaults.caretSize`: the base across the pill edge, the protrusion. */
export const TOOLTIP_CARET_WIDTH = 16
export const TOOLTIP_CARET_HEIGHT = 8

/** Relation to the anchor (androidx TooltipAnchorPosition); start/end are LTR only (no direction channel). */
export type TooltipCaretPlacement = 'above' | 'below' | 'start' | 'end'

/** One placement's resolved caret: the pill edge it rides, the triangle, and the Canvas frame. */
export interface TooltipCaretGeometry {
  /** The anchor-facing pill edge; `start` puts the pill LEFT of the anchor, `end` right of it. */
  edge: 'bottom' | 'top' | 'trailing' | 'leading'
  base: number
  protrusion: number
  /** A negative edge inset sits the box on the edge line from outside. */
  inset: {
    left?: DimensionValue
    right?: DimensionValue
    top?: DimensionValue
    bottom?: DimensionValue
  }
  /** Numeric correction that centers the box when its along-edge inset is the "50%" percentage. */
  translate: { x: number, y: number }
}

/** One placement's caret geometry; `alongEdge` is the caret center's offset along the edge. */
export function tooltipCaretGeometry(
  placement: TooltipCaretPlacement,
  alongEdge?: number,
): TooltipCaretGeometry {
  const half = TOOLTIP_CARET_WIDTH / 2
  // A percentage inset places the box's EDGE, hence the −half translate.
  const along = (): {
    inset: DimensionValue
    translate: number
  } => (alongEdge == null
    ? { inset: '50%', translate: -half }
    : { inset: alongEdge - half, translate: 0 })
  switch (placement) {
    case 'below':
      return {
        edge: 'top',
        base: TOOLTIP_CARET_WIDTH,
        protrusion: TOOLTIP_CARET_HEIGHT,
        inset: { left: along().inset, top: -TOOLTIP_CARET_HEIGHT },
        translate: { x: along().translate, y: 0 },
      }
    case 'start':
      return {
        edge: 'trailing',
        base: TOOLTIP_CARET_WIDTH,
        protrusion: TOOLTIP_CARET_HEIGHT,
        inset: { top: along().inset, right: -TOOLTIP_CARET_HEIGHT },
        translate: { x: 0, y: along().translate },
      }
    case 'end':
      return {
        edge: 'leading',
        base: TOOLTIP_CARET_WIDTH,
        protrusion: TOOLTIP_CARET_HEIGHT,
        inset: { top: along().inset, left: -TOOLTIP_CARET_HEIGHT },
        translate: { x: 0, y: along().translate },
      }
    default:
      return {
        edge: 'bottom',
        base: TOOLTIP_CARET_WIDTH,
        protrusion: TOOLTIP_CARET_HEIGHT,
        inset: { left: along().inset, bottom: -TOOLTIP_CARET_HEIGHT },
        translate: { x: along().translate, y: 0 },
      }
  }
}

/** One placement's pill frame: the facing 4dp gap plus side centering from the pill's half height. */
export function tooltipPillPlacement(
  placement: TooltipCaretPlacement | undefined,
  opts?: { align?: 'center' | 'leading', halfHeight?: number },
): { class: string, style: ViewStyle } {
  const gap = ANCHOR_GAP
  const center = {
    top: '50%' as const,
    transform: [
      { translateY: -(opts?.halfHeight ?? 0) },
    ],
  }
  switch (placement) {
    case 'below':
      return {
        class: `absolute top-full z-50 ${opts?.align === 'leading'
          ? 'left-0'
          : 'self-center'}`,
        style: { marginTop: gap },
      }
    case 'start':
      return {
        class: 'absolute right-full z-50',
        style: { ...center, marginRight: gap },
      }
    case 'end':
      return {
        class: 'absolute left-full z-50',
        style: { ...center, marginLeft: gap },
      }
    default:
      return {
        class: `absolute bottom-full z-50 ${opts?.align === 'leading'
          ? 'left-0'
          : 'self-center'}`,
        style: { marginBottom: gap },
      }
  }
}

export interface TooltipProps {
  label: string
  /** The content the tooltip describes and attaches to. */
  children?: JSX.Element
  /** Opt-in caret triangle pointing at the anchor (default: none, as in androidx). */
  caret?: TooltipCaretPlacement
  /** `"longpress"` (default) times the reveal; `"controlled"` shows while `open`, no gestures. */
  trigger?: 'longpress' | 'controlled'
  /**
   * `"anchor"` (default): one element that reads the wrapped content and offers the tooltip as a
   * labeled action. `"neutral"`: out of the tree and the Tab order, so a control keeps its own focus.
   */
  wrapper?: 'anchor' | 'neutral'
  /** A caller's reveal reason, OR-ed into the channel; Escape suppresses it until it flips again. */
  reveal?: boolean
  /** Controlled visibility (read only when `trigger` is `"controlled"`). */
  open?: boolean
  /** The hide request when another tooltip takes the single open slot (guidelines §Behavior). */
  onDismiss?: () => void
  /** Observes the caret's real rendered frame within the pill (the headless-evidence channel). */
  caretOnLayout?: (e: { bounds: Bounds }) => void
  testID?: string
  class?: string
  style?: any
}

export function Tooltip(props: TooltipProps) {
  const md = useMaterialTheme()
  const visible = signal(false)
  const hovering = signal(false)
  // androidx's `receivedKeyboardFocus`: only a blur that follows a focus reveal dismisses.
  const focusRevealed = signal(false)
  const neutral = () => props.wrapper === 'neutral'
  // Escape suppresses a caller-driven reveal without mutating the caller's state.
  const revealDismissed = signal(false)
  effect(() => {
    if (props.reveal !== true && revealDismissed())
      revealDismissed.set(false)
  })
  const shown = () => (props.trigger === 'controlled'
    ? props.open === true
    : visible() || (props.reveal === true && !revealDismissed()))
  const mounted = signal(false)
  effect(() => {
    if (shown())
      mounted.set(true)
  })
  // Transient auto-hide: `cleanup` clears the timer on a hide, a hover flip or unmount.
  effect(() => {
    if (props.trigger === 'controlled' || !visible() || hovering())
      return
    const id = setTimeout(() => visible.set(false), TOOLTIP_TRANSIENT_MS)
    cleanup(() => clearTimeout(id))
  })
  const dismissShown = () => {
    visible.set(false)
    focusRevealed.set(false)
    if (props.reveal === true)
      revealDismissed.set(true)
  }
  // One tooltip at a time, shared with rich tooltips; a controlled instance asks through `onDismiss`.
  let releaseSlot: (() => void) | undefined
  effect(() => {
    const isShown = shown()
    if (isShown && releaseSlot === undefined) {
      releaseSlot = holdTooltip(() => {
        if (props.trigger === 'controlled')
          props.onDismiss?.()
        else
          dismissShown()
      })
    }
    else if (!isShown && releaseSlot !== undefined) {
      releaseSlot()
      releaseSlot = undefined
    }
    cleanup(() => {
      if (releaseSlot !== undefined) {
        releaseSlot()
        releaseSlot = undefined
      }
    })
  })
  // androidx BasicTooltip keyboardBehavior; bound only while shown, and `when: "always"` because the
  // default drops Escape while an input holds the keyboard focus.
  effect(() => {
    if (props.trigger === 'controlled' || !shown())
      return
    const unbind = keymap.bind(
      'escape',
      dismissShown,
      { when: 'always' },
    )
    cleanup(unbind)
  })

  const placement = () =>
    tooltipPillPlacement(props.caret, {
      align: 'center',
      halfHeight: MIN_HEIGHT / 2,
    })

  return (
    <View
      testID={props.testID}
      class={`relative ${props.class ?? ''}`}
      style={[
        props.style,
        // A neutral wrapper is not a stop, so the caller's `reveal` stands in for `focus-visible:`.
        props.reveal === true
          ? {
              outlineWidth: FOCUS_RING,
              outlineColor: md.sys.color.secondary(),
              outlineOffset: FOCUS_RING,
              outlineStyle: 'solid' as const,
            }
          : {},
      ]}
      focusStyle={neutral()
        ? undefined
        : {
            backgroundColor: withAlpha(
              md.sys.color.onSurface(),
              md.sys.state.focus.stateLayerOpacity(),
            ),
          }}
      focusVisibleStyle={neutral()
        ? undefined
        : {
            outlineWidth: FOCUS_RING,
            outlineColor: md.sys.color.secondary(),
            outlineOffset: FOCUS_RING,
            outlineStyle: 'solid' as const,
          }}
      // A pressable wrapper becomes one element on iOS and hides its children.
      accessible={neutral()
        ? false
        : undefined}
      focusable={neutral()
        ? false
        : undefined}
      // androidx `anchorSemantics`: the AT channel for "receive a tooltip message".
      accessibilityActions={neutral() || props.trigger === 'controlled'
        ? undefined
        : [
            { name: 'showTooltip', label: props.label },
          ]}
      onAccessibilityAction={(e) => {
        if (!neutral() && props.trigger !== 'controlled' && e.actionName === 'showTooltip')
          visible.set(true)
      }}
      onLongPress={
        props.trigger === 'controlled'
          ? undefined
          : () => visible.set(true)
      }
      onMouseEnter={
        props.trigger === 'controlled'
          ? undefined
          : () => {
              hovering.set(true)
              // Only the ENTER edge reveals; the OUT edge is the linger's, handled by the timer.
              visible.set(true)
            }
      }
      onMouseLeave={props.trigger === 'controlled'
        ? undefined
        : () => hovering.set(false)}
      // The wrapper is a Tab stop because it takes presses, so its own focus reveals.
      onFocus={
        neutral() || props.trigger === 'controlled'
          ? undefined
          : () => {
              focusRevealed.set(true)
              visible.set(true)
            }
      }
      onBlur={
        neutral() || props.trigger === 'controlled'
          ? undefined
          : () => {
              if (!focusRevealed())
                return
              focusRevealed.set(false)
              if (visible())
                visible.set(false)
            }
      }
      onPress={
        props.trigger === 'controlled'
          ? undefined
          : () => {
              if (visible())
                visible.set(false)
            }
      }
    >
      {props.children}
      <If when={mounted()}>
        <TooltipPill {...props} shown={shown()} placement={placement()} onExited={() => mounted.set(false)} />
      </If>
    </View>
  )
}

type TooltipPillProps = TooltipProps & {
  shown: boolean
  placement: { class: string, style: ViewStyle }
  caret?: TooltipCaretPlacement
  onExited: () => void
}

/** The pill's frame minus its background and anchor gap (4 + the 16 body-small line + 4 = 24dp). */
function pillFrame(md: BaseTheme, tokens: ComponentTokenTree<TooltipTokenContract>): ViewStyle {
  return {
    minHeight: MIN_HEIGHT,
    minWidth: MIN_WIDTH,
    paddingLeft: PADDING_H,
    paddingRight: PADDING_H,
    paddingTop: PADDING_V,
    paddingBottom: PADDING_V,
    borderRadius: cornerRadiusFrom(md, tokens.container.shape(), MIN_HEIGHT),
  }
}

/**
 * The caret triangle: a `Canvas` in the pill's container color, touch-transparent and role-less.
 * NOTE: its geometry is read inside the style expression — a body-level const would freeze the
 * caret before the rich pill's async `alongEdge` measurement lands.
 */
export function TooltipCaret(props: {
  placement: TooltipCaretPlacement
  /** The Canvas fill; the plain and rich pills hand their container color straight through. */
  color: AnimatedColor
  /** The absolute along-edge center offset (undefined = the edge's midpoint). */
  alongEdge?: number
  onLayout?: (e: { bounds: Bounds }) => void
  testID?: string
}) {
  const g = () => tooltipCaretGeometry(props.placement, props.alongEdge)
  const horizontal = () => g().edge === 'top' || g().edge === 'bottom'
  return (
    <Canvas
      testID={props.testID}
      onLayout={props.onLayout}
      style={{
        pointerEvents: 'none',
        position: 'absolute',
        width: horizontal()
          ? g().base
          : g().protrusion,
        height: horizontal()
          ? g().protrusion
          : g().base,
        ...g().inset,
        transform: [
          { translateX: g().translate.x },
          { translateY: g().translate.y },
        ],
      }}
      draw={(cx, { width, height }) => {
        cx.beginPath()
        if (g().edge === 'top') {
          cx.moveTo(0, height)
          cx.lineTo(width, height)
          cx.lineTo(width / 2, 0)
        }
        else if (g().edge === 'bottom') {
          cx.moveTo(0, 0)
          cx.lineTo(width, 0)
          cx.lineTo(width / 2, height)
        }
        else if (g().edge === 'trailing') {
          cx.moveTo(0, 0)
          cx.lineTo(0, height)
          cx.lineTo(width, height / 2)
        }
        else {
          cx.moveTo(width, 0)
          cx.lineTo(width, height)
          cx.lineTo(0, height / 2)
        }
        cx.closePath()
        cx.fillStyle = props.color
        cx.fill()
      }}
    />
  )
}

/** The label pill, mounted fresh per show so every appearance fades in. */
function TooltipPill(props: TooltipPillProps) {
  const md = useMaterialTheme()
  const pill = createSpringFade('fastEffects', md, { spatial: true })
  /** The plain Tooltip's own `md.comp.plain-tooltip.*` rows, bound to the nearest theme. */
  const tokens = useCompTokens<TooltipTokenContract>('plainTooltip', TOOLTIP_TOKENS)
  const seq = { n: 0 }
  effect(() => {
    if (props.shown) {
      seq.n++
      pill.fadeIn()
      // UNIMPLEMENTED(role, nsh): no `tooltip` role exists, so the pill carries the label and the
      // show edge announces it — with `pointerEvents: "none"` that is the only channel.
      announce(props.label)
      return
    }
    const s = seq.n
    void (async () => {
      await pill.fadeOut()
      if (s === seq.n && !props.shown)
        props.onExited()
    })()
  })

  return (
    <View
      accessibilityLabel={props.label}
      testID={props.testID
        ? `${props.testID}-tooltip`
        : undefined}
      // `whitespace-nowrap` (inherited by the label Text) makes the pill's width resolve to the label.
      class={`${props.placement.class} whitespace-nowrap`}
      style={[
        pill.style,
        props.placement.style,
        pillFrame(md, tokens),
        {
          pointerEvents: 'none',
          backgroundColor: tokens.container.color(),
        },
      ]}
    >
      {props.caret != null
        ? (
            <TooltipCaret
              placement={props.caret}
              color={tokens.container.color()}
              onLayout={props.caretOnLayout}
              testID={props.testID
                ? `${props.testID}-caret`
                : undefined}
            />
          )
        : null}
      {/* Hiding the Text keeps the pill one accessibility stop on Android, where a labelled view
          and its child Text would otherwise be read twice. */}
      <Text
        accessibilityElementsHidden
        style={[
          tokens.supportingText.type(),
          {
            color: tokens.supportingText.color(),
          },
        ]}
      >
        {props.label}
      </Text>
    </View>
  )
}
