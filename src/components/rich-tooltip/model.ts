/**
 * RichTooltip's reactive read model: the visibility, hover and focus-within signals a trigger
 * writes, the delayed hover and the disabled gate, the anchor/pill frames the placement reads, and
 * the effects that own the open slot, the auto-hide timer, Escape and the show-time measurement. Every member is a closure over the SAME
 * props object — a read becomes a dependency in a style or JSX expression. Placement math stays
 * out: the wrapper calls `./layout` with these reads.
 *
 * References:
 * - .agents/skills/material-design/references/components/tooltips/
 *   {specs,guidelines,accessibility}.md
 * - .agents/skills/material-implementation/source/androidx-material3/Tooltip.kt
 * - .agents/skills/material-implementation/source/androidx-material3/internal/BasicTooltip.kt
 */

import type { ViewRef } from 'nsh'
import type { TooltipDescription } from '../tooltip/description'
import type { RichTooltipFrame } from './placement'
import type { RichTooltipProps } from './types'

import { cleanup, computed, effect, Keyboard, keymap, linkedSignal, signal, untracked, windowSize } from 'nsh'
import { createMountLatch } from '../../foundation/motion'
import { TOOLTIP_TRANSIENT_MS } from '../tooltip'
import { tooltipAddsDescription } from '../tooltip/description'
import { areTooltipsSuppressed, holdTooltip, isTooltipWarm } from '../tooltip/open-tooltips'

export function createRichTooltipModel(props: RichTooltipProps) {
  // The wrapper paints only `md.sys` rows, so the model takes props alone (the pill binds its own).
  /** Off: nothing shows and no trigger answers, a controlled `open` included. */
  const disabledGate = computed(() => props.disabled === true
    || (props.trigger !== 'controlled' && areTooltipsSuppressed()))
  const disabled = () => disabledGate()
  // A change to the disabled gate resets both latches to hidden: re-enabling
  // starts hidden rather than reviving a pre-disable reveal or pending hover.
  const visible = linkedSignal<boolean>(() => {
    disabled()
    return false
  })
  const hovering = signal(false)
  /** A hover reveal waiting out `delay`; the effect below owns its timer. */
  const hoverPending = linkedSignal<boolean>(() => {
    disabled()
    return false
  })
  // androidx's `receivedKeyboardFocus`: only a blur that follows a focus reveal dismisses.
  const focusRevealed = signal(false)
  // Focus-within: the wrapper, link and action are separate Tab stops, so a wrapper blur waits a turn.
  const wrapperFocused = signal(false)
  const actionFocused = signal(false)
  const linkFocused = signal(false)
  /** The anchor's mid, for the caret (androidx `caretX` centers on the ANCHOR); undefined until layout. */
  const anchorMid = signal<number | undefined>(undefined)
  const shown = () => disabled()
    ? false
    : props.trigger === 'controlled'
      ? props.open === true
      : visible()
  /**
   * The wrapper is no accessibility element, no Tab stop and takes no tap of its own, so a control
   * inside keeps its own: `wrapper="neutral"`, and `trigger="hover"`, whose wrapper is a pointer
   * target alone whatever `wrapper` says.
   */
  const neutral = () => props.wrapper === 'neutral' || props.trigger === 'hover'
  /** The default trigger, the unset `trigger` included: the wrapper's own touch channel is on. */
  const longpress = () => props.trigger !== 'controlled' && props.trigger !== 'hover'
  // The anchor and pill frames feed the persistent tooltip's outside-press strips.
  const anchorPage = signal<RichTooltipFrame | undefined>(undefined)
  const pillPage = signal<RichTooltipFrame | undefined>(undefined)
  // A signal, not a `let`: the Overlay reads `anchor` from JSX after the first commit.
  const anchorRef = signal<ViewRef | undefined>(undefined)
  /** The mounted pill's root view: the trigger's `accessibilityDescribedBy` names it while shown. */
  const pillRef = signal<ViewRef | undefined>(undefined)
  /**
   * What the show edge announces and the anchor's own action is labeled with: the headline and the
   * body, either one alone, or — a `content` body with neither — the caller's `accessibilityLabel`.
   * '' is nothing to read.
   */
  const announcement = () => {
    if (props.headline != null) {
      return props.text != null
        ? `${props.headline}, ${props.text}`
        : props.headline
    }
    return props.text ?? props.accessibilityLabel ?? ''
  }
  /** The neutral wrapper's child controls read this to associate themselves with the pill. */
  const descriptionScope: TooltipDescription = {
    text: announcement,
    pill: () => (neutral()
      ? pillRef() ?? null
      : null),
  }
  /** The anchor wrapper's own description: the pill while its text adds information. */
  const describedBy = () => {
    const triggerLabel = props.trigger === 'controlled'
      ? undefined
      : props.anchorLabel
    return !neutral() && tooltipAddsDescription(announcement(), triggerLabel)
      ? pillRef() ?? null
      : null
  }
  // The pill mounts when shown and stays mounted until its fade-out finishes.
  const mountLatch = createMountLatch(() => shown())
  const mounted = Object.assign(
    () => mountLatch.mounted(),
    {
      set(value: boolean) {
        if (!value)
          mountLatch.markExited()
      },
    },
  )

  // One tooltip at a time, shared with plain tooltips; a controlled instance asks through `onDismiss`.
  let releaseSlot: (() => void) | undefined
  effect(() => {
    const isShown = shown()
    if (isShown && releaseSlot === undefined) {
      releaseSlot = untracked(() => holdTooltip(() => {
        if (props.trigger === 'controlled')
          props.onDismiss?.()
        else
          visible.set(false)
      }))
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

  const measureWrapper = () => {
    const anchor = anchorRef()
    if (anchor === undefined)
      return
    void anchor.measure().then((a) => {
      if (a !== null) {
        anchorPage.set({
          x: a.pagePosition.x,
          y: a.pagePosition.y,
          width: a.bounds.size.width,
          height: a.bounds.size.height,
        })
      }
    })
  }
  effect(() => {
    if (!shown())
      return
    windowSize()
    measureWrapper()
  })

  /**
   * Every hide but a disable: a hover reveal still waiting out its `delay` never comes after it,
   * and no focus reveal is left in flight, so a blur that follows is inert.
   */
  const dismiss = () => {
    hoverPending.set(false)
    visible.set(false)
    focusRevealed.set(false)
    props.onDismiss?.()
  }

  const dismissIfFocusLeft = () => {
    setTimeout(() => {
      if (!wrapperFocused() && !actionFocused() && !linkFocused() && visible())
        dismiss()
    }, 0)
  }

  // Interactive content with no explicit `autoHideMs` is persistent; the closure keeps the timer
  // effect tracking a mid-show flip.
  const persistent = () =>
    (props.action != null || props.secondaryAction != null || props.link != null)
    && props.autoHideMs == null

  // Transient auto-hide of the reveals that leave no pointer on the anchor (the long press, the
  // keyboard focus, the AT action); the cleanup on re-run restarts or kills the timer on a mid-show
  // flip.
  effect(() => {
    if (props.trigger === 'controlled' || !visible() || persistent() || hovering())
      return
    const id = setTimeout(dismiss, props.autoHideMs ?? TOOLTIP_TRANSIENT_MS)
    cleanup(() => clearTimeout(id))
  })

  /** Reveals on every channel but the pointer's (the long press, the focus, the AT action); a disabled tooltip ignores it. */
  const reveal = () => {
    if (!disabled())
      visible.set(true)
  }
  const hoverDelay = () => props.delay ?? 0
  /**
   * The pointer came over the anchor. Hub §Persistent: "Hovering doesn't trigger the tooltip" — so
   * only a transient one; a `delay` makes it wait, otherwise the hover reveals at once. The delay
   * is a fresh reveal's: when another tooltip is shown or just closed (`isTooltipWarm`), the
   * pointer is moving on from one tooltip to the next, and this one reveals at once too.
   */
  const hoverEnter = () => {
    hovering.set(true)
    if (disabled() || persistent())
      return
    if (hoverDelay() > 0 && !isTooltipWarm())
      hoverPending.set(true)
    else
      visible.set(true)
  }
  /**
   * A pointer went down on the anchor of the hover-only trigger (`trigger="hover"`). The press is
   * the content's own — the wrapper takes none, so a control inside keeps it — and the tooltip
   * steps out of its way at once: a shown one hides (as the pointer leaving hides it), and a reveal
   * still waiting out its `delay` is cancelled, so none opens over the press.
   */
  const hoverPressDown = () => {
    hoverPending.set(false)
    if (visible() && !persistent())
      dismiss()
  }
  /**
   * The pointer left the anchor: a reveal still waiting out its `delay` is cancelled, and a shown
   * transient tooltip hides at once (androidx `PointerEventType.Exit` → `state.dismiss()` unless
   * `isPersistent`) — the 1500ms transient is the other channels', not a linger after the pointer.
   */
  const hoverLeave = () => {
    hovering.set(false)
    hoverPending.set(false)
    if (visible() && !persistent())
      dismiss()
  }
  // The delayed hover: its cleanup cancels the timer on a leave, a disable, a hide or unmount.
  effect(() => {
    if (!hoverPending())
      return
    const id = setTimeout(() => {
      hoverPending.set(false)
      if (!disabled() && hovering() && !persistent())
        visible.set(true)
    }, hoverDelay())
    cleanup(() => clearTimeout(id))
  })
  // `when: "always"`: the default would drop Escape while any input holds the keyboard focus
  // (keymap.rs `edits_text` treats every non-typing key as one it may use).
  effect(() => {
    if (!shown())
      return
    const unbind = keymap.bind(
      'escape',
      () => {
        Keyboard.dismiss()
        dismiss()
      },
      { when: 'always' },
    )
    cleanup(unbind)
  })

  const actionFocus = () => actionFocused.set(true)
  const actionBlur = () => {
    actionFocused.set(false)
    dismissIfFocusLeft()
  }
  const linkFocus = () => linkFocused.set(true)
  const linkBlur = () => {
    linkFocused.set(false)
    dismissIfFocusLeft()
  }

  return {
    props,
    anchorRef,
    pillRef,
    descriptionScope,
    describedBy,
    anchorMid,
    anchorPage,
    pillPage,
    visible,
    hovering,
    hoverPending,
    focusRevealed,
    wrapperFocused,
    actionFocused,
    linkFocused,
    mounted,
    shown,
    neutral,
    longpress,
    disabled,
    persistent,
    announcement,
    measureWrapper,
    dismiss,
    reveal,
    hoverEnter,
    hoverLeave,
    hoverPressDown,
    dismissIfFocusLeft,
    actionFocus,
    actionBlur,
    linkFocus,
    linkBlur,
  }
}

export type RichTooltipModel = ReturnType<typeof createRichTooltipModel>
