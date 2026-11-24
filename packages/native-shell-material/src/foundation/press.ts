/**
 * The press event's pointer: whether a press had one.
 *
 * References:
 * - .agents/skills/nsh-development/source-code/crates/nsh-js/src/host.rs (dispatch_event)
 */

import type { PressEvent } from 'nsh'

/**
 * Whether a press event comes from a pointer. One without — a keyboard or an accessibility
 * activation — carries no point for an ink to start from or a slider to seek to.
 */
export function isPointerPress(e: PressEvent | undefined): e is PressEvent {
  if (e === undefined)
    return false
  // WORKAROUND (nsh): a press without a pointer does not arrive without a point. nsh hands it a
  // default PressEvent whose `position` and `pagePosition` are both the origin (0, 0) — "where
  // the backend does not know the pointer, at the view's origin" — so the ripple's old "a
  // missing position falls through to the center" never fired, and every keyboard press rippled
  // from the top-left corner. A pointer press does not land on the root view's exact origin, and
  // the wrappers that shift `position` into a layer leave `pagePosition` alone, so the page
  // point is what tells the two apart.
  // Remove when nsh reports a press without a pointer as such.
  const page = e.pagePosition
  return page.x !== 0 || page.y !== 0
}
