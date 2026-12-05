/**
 * The library's one modal layer: a thin, family-agnostic wrapper over
 * `nsh/base`'s `Dialog` — the native modal (web `aria-modal` + `inert`
 * siblings, Android dialog windows, desktop focus scopes, iOS presented
 * view controllers). A family keeps its own scrim, card, role/name, motion
 * and dismissal gates; this file only owns the layer, the close-attempt
 * routing and the popup's placement.
 *
 * References:
 * - `.nsh/types/nsh/base.d.ts` — `DialogProps` (`6481-6526`, nsh 0.6.0)
 *   and its host props (`.nsh/types/nsh/types.d.ts` `DialogHostProps`, `1291`)
 * - `nsh's website/docs/navigation.md:446-525`
 * - `nsh's crates/nsh-platform-ios/src/navigation.rs` —
 *   the `OverFullScreen` presentation and the missing `accessibilityViewIsModal`
 *   behind the iOS VoiceOver gap
 *
 * What the wrapper deliberately does NOT do:
 * - no roles or labels of its own (the family's named card + hidden scrim
 *   stay the only a11y shape);
 * - no closeOn* flags (all attempts go to `onDismissAttempt`, so the family
 *   can refuse one or run its exit animation first);
 * - no motion (`animation="none"`; the family's M3 motion owns the surface);
 * - no backdrop (the family's own scrim handles outside presses).
 *
 * iOS VoiceOver containment is a verified framework gap (no
 * `accessibilityViewIsModal` in nsh-platform-ios; `OverFullScreen` keeps the
 * presenting view in the hierarchy) — documented, not faked here.
 */

import type { JSX, ViewStyle } from 'nsh'

import { context } from 'nsh'
import { Dialog } from 'nsh/base'

/** Whether an ancestor modal owns keyboard dismissal. */
export const modalDismissScope = context(false)

/** Where the popup sits in the layer. */
export type ModalPlacement = 'center' | 'bottom' | 'side-start' | 'side-end' | 'top'

/**
 * What asked to close. `cancel` is Escape/back (and, until nsh splits it, the
 * iOS sheet swipe: `Dialog`'s `onCancel` carries no reason — `base.d.ts`
 * `onCancel?: () => void`). `backdrop`/`swipe` are for a family's own
 * scrim/swipe handler to report through the same channel.
 *
 * nsh 0.6.0 reports the reason on `onOpenChange`
 * (`DialogChangeReason`: `"cancel" | "backdropPress" | "swipe"`), which only
 * fires for a close the flags allowed; this wrapper refuses every native
 * close, so `onCancel` stays the one report and carries no reason.
 */
export type ModalDismissReason = 'cancel' | 'backdrop' | 'swipe'

export interface ModalSurfaceProps {
  /** Render the native layer while the family's lifecycle says shown. */
  open: boolean
  /**
   * Every native close attempt (Escape, Android back, the iOS sheet swipe),
   * even when the family refuses it; the family decides whether/how to close
   * (and runs its exit animation before unmounting this surface).
   */
  onDismissAttempt: (reason: ModalDismissReason) => void
  /** The popup's placement in the layer (default `center`). */
  placement?: ModalPlacement
  /** Finds the native dialog in tests and `nsh test --trace`. */
  testID?: string
  /** Classes for the popup (the view holding the children). */
  class?: string
  /** The popup's style, applied after the placement. */
  style?: ViewStyle | ViewStyle[]
  children?: JSX.Element
}

const PLACEMENTS: Record<ModalPlacement, ViewStyle> = {
  'center': { flexDirection: 'column', justifyContent: 'center', alignItems: 'center' },
  'top': { flexDirection: 'column', justifyContent: 'flex-start', alignItems: 'center' },
  'bottom': { flexDirection: 'column', justifyContent: 'flex-end', alignItems: 'center' },
  'side-start': { flexDirection: 'row', justifyContent: 'flex-start', alignItems: 'center' },
  'side-end': { flexDirection: 'row', justifyContent: 'flex-end', alignItems: 'center' },
}

/** The native modal layer, with the family's surface as its popup content. */
export function ModalSurface(props: ModalSurfaceProps) {
  return (
    <Dialog
      open={props.open}
      animation="none"
      // The family owns dismissal: nsh reports every attempt through
      // onCancel (even when these flags would refuse it), and the family
      // closes by unmounting after its own exit.
      closeOnEscape={false}
      closeOnBackdropPress={false}
      closeOnSwipe={false}
      onCancel={() => props.onDismissAttempt('cancel')}
      testID={props.testID}
      class={props.class}
      style={[
        // The popup fills the native layer; the placement aligns the family's
        // surface inside it. Without this the headless popup hugs its in-flow
        // children, so an absolutely-filled full-screen surface would measure
        // zero.
        {
          position: 'absolute',
          left: 0,
          top: 0,
          right: 0,
          bottom: 0,
        },
        PLACEMENTS[props.placement ?? 'center'],
        props.style,
      ]}
    >
      <modalDismissScope.Provider value={true}>{props.children}</modalDismissScope.Provider>
    </Dialog>
  )
}
