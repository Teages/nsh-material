/**
 * RichTooltip's reactive read model: the visibility, hover and focus-within signals a trigger
 * writes, the anchor/pill frames the placement reads, and the effects that own the open slot, the
 * auto-hide timer, Escape and the show-time measurement. Every member is a closure over the SAME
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
import type { RichTooltipFrame } from './placement'
import type { RichTooltipProps } from './types'

import { cleanup, effect, Keyboard, keymap, signal, windowSize } from 'nsh'
import { TOOLTIP_TRANSIENT_MS } from '../tooltip'
import { holdTooltip } from '../tooltip/open-tooltips'

export function createRichTooltipModel(props: RichTooltipProps) {
  // The wrapper paints only `md.sys` rows, so the model takes props alone (the pill binds its own).
  const visible = signal(false)
  const hovering = signal(false)
  // androidx's `receivedKeyboardFocus`: only a blur that follows a focus reveal dismisses.
  const focusRevealed = signal(false)
  // Focus-within: the wrapper, link and action are separate Tab stops, so a wrapper blur waits a turn.
  const wrapperFocused = signal(false)
  const actionFocused = signal(false)
  const linkFocused = signal(false)
  /** The anchor's mid, for the caret (androidx `caretX` centers on the ANCHOR); undefined until layout. */
  const anchorMid = signal<number | undefined>(undefined)
  const shown = () => (props.trigger === 'controlled'
    ? props.open === true
    : visible())
  const neutral = () => props.wrapper === 'neutral'
  // The anchor and pill frames feed the persistent tooltip's outside-press strips.
  const anchorPage = signal<RichTooltipFrame | undefined>(undefined)
  const pillPage = signal<RichTooltipFrame | undefined>(undefined)
  // A signal, not a `let`: the Overlay reads `anchor` from JSX after the first commit.
  const anchorRef = signal<ViewRef | undefined>(undefined)
  /** What the show edge announces and the anchor's own action is labeled with. */
  const announcement = () =>
    props.headline != null
      ? `${props.headline}, ${props.text}`
      : props.text
  // The pill mounts when shown and stays mounted until its fade-out finishes.
  const mounted = signal(false)
  effect(() => {
    if (shown())
      mounted.set(true)
  })

  // One tooltip at a time, shared with plain tooltips; a controlled instance asks through `onDismiss`.
  let releaseSlot: (() => void) | undefined
  effect(() => {
    const isShown = shown()
    if (isShown && releaseSlot === undefined) {
      releaseSlot = holdTooltip(() => {
        if (props.trigger === 'controlled')
          props.onDismiss?.()
        else
          visible.set(false)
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

  const dismiss = () => {
    visible.set(false)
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

  // Transient auto-hide; the cleanup on re-run restarts or kills the timer on a mid-show flip.
  effect(() => {
    if (props.trigger === 'controlled' || !visible() || persistent() || hovering())
      return
    const id = setTimeout(dismiss, props.autoHideMs ?? TOOLTIP_TRANSIENT_MS)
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
    anchorMid,
    anchorPage,
    pillPage,
    visible,
    hovering,
    focusRevealed,
    wrapperFocused,
    actionFocused,
    linkFocused,
    mounted,
    shown,
    neutral,
    persistent,
    announcement,
    measureWrapper,
    dismiss,
    dismissIfFocusLeft,
    actionFocus,
    actionBlur,
    linkFocus,
    linkBlur,
  }
}

export type RichTooltipModel = ReturnType<typeof createRichTooltipModel>
