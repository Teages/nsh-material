/**
 * One open tooltip at a time (guidelines §Behavior: "Triggering a new
 * tooltip immediately closes any other open tooltip"). Plain and rich
 * instances share the registry. The map is not a signal, so closing
 * another tooltip never feeds back into the effect that just registered.
 */

const closers = new Map<number, () => void>()
let nextId = 0

/**
 * Registers `close` as the shown tooltip and asks every other shown
 * instance to close. Returns a release the caller runs when this instance
 * hides or unmounts; releasing twice is a no-op.
 */
export function holdTooltip(close: () => void): () => void {
  const id = nextId++
  for (const [other, closeOther] of [...closers]) {
    if (other !== id)
      closeOther()
  }
  closers.set(id, close)
  let released = false
  return () => {
    if (released)
      return
    released = true
    closers.delete(id)
  }
}
