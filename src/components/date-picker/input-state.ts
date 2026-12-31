/**
 * The Date Picker family's MM/DD/YYYY text-entry state: the pure date-string helpers and the one
 * reactive buffer (`createDateInputState`) every text-entry surface shares.
 *
 * References:
 * - .agents/skills/material-design/references/components/date-pickers/
 *   {specs,guidelines,accessibility}.md
 * - .agents/skills/material-implementation/source/androidx-material3/DateInput.kt
 */

import type { Signal } from 'nsh'
import type { DateInputConstraints } from './types'
import { linkedSignal } from 'nsh'
import { formatLongISO, isSelectableISO, normalizeISO, parseISODate } from '../../foundation/calendar'

/** The digits of any visible buffer (separators ignored, capped at the pattern's 8). */
export const dateBufferDigits = (raw: string): string => raw.replace(/\D+/g, '').slice(0, 8)

/** Every character the typed buffer may hold: digits and the page's separators. */
const DATE_BUFFER_SEPARATORS = '/.\- '

/**
 * The typed buffer after one edit: digits and `/ . - space` kept exactly as typed, anything else evicted,
 * the digit run capped at 8; formatting waits for Enter/blur (`canonicalize`).
 *
 * NOTE: androidx inserts delimiters live (`DateOutputTransformation`); the page forbids it while typing.
 */
export function sanitizeDateBuffer(raw: string): string {
  let digits = 0
  let out = ''
  for (const ch of raw) {
    if (ch >= '0' && ch <= '9') {
      if (digits === 8)
        continue
      digits++
      out += ch
      continue
    }
    if (DATE_BUFFER_SEPARATORS.includes(ch))
      out += ch
  }
  return out
}

/** The canonical display of a digit run: "/" after the second and fourth digit (the resting shape). */
export function displayDateDigits(d: string): string {
  let out = d.slice(0, 2)
  if (d.length > 2)
    out += `/${d.slice(2, 4)}`
  if (d.length > 4)
    out += `/${d.slice(4, 8)}`
  return out
}

/** Eight digits → a strict ISO date through ./calendar (a real-calendar check), else `undefined`. */
export function isoFromDateDigits(d: string): string | undefined {
  if (d.length !== 8)
    return undefined
  return normalizeISO(`${d.slice(4)}-${d.slice(0, 2)}-${d.slice(2, 4)}`)
}

/** A strict ISO date → the field's seed display (a 3-digit year stays partial: the pattern cannot show it). */
export function seedDisplayFromISO(iso: string | undefined): string {
  const d = iso === undefined
    ? null
    : parseISODate(iso)
  if (d === null)
    return ''
  const m = String(d.getMonth() + 1).padStart(2, '0')
  const day = String(d.getDate()).padStart(2, '0')
  return displayDateDigits(`${m}${day}${String(d.getFullYear()).padStart(4, '0')}`)
}

/**
 * The shared MM/DD/YYYY buffer for every text-entry surface: the text is exactly what was typed,
 * `draftISO`/`errorText` read the digit run, and `canonicalize` writes the display at Enter/blur
 * (accessibility.md §Accessible date input: never while typing).
 */
export function createDateInputState(
  initial: string | undefined,
  constraints: DateInputConstraints,
  seed?: () => string | undefined,
) {
  // Every edit lands through the sanitizing facade, so the visible string and the committable date
  // never disagree. A caller-supplied seed re-seeds the buffer whenever the external source changes.
  const buffer = linkedSignal<string>(() =>
    seed === undefined
      ? seedDisplayFromISO(initial)
      : seedDisplayFromISO(normalizeISO(seed())),
  )
  const text: Signal<string> = Object.assign(
    () => sanitizeDateBuffer(buffer()),
    {
      set: (value: string) => buffer.set(sanitizeDateBuffer(value)),
      update: (fn: (value: string) => string) => buffer.set(sanitizeDateBuffer(fn(text()))),
    },
  )

  const selectable = (iso: string) =>
    isSelectableISO(iso, constraints.min, constraints.max, constraints.disabledDates)
  const digits = () => dateBufferDigits(text())
  /** The buffer holds only accepted characters (the heal is asynchronous). */
  const bufferCanonical = () =>
    text().split('').every(ch => (ch >= '0' && ch <= '9') || DATE_BUFFER_SEPARATORS.includes(ch))
  /** Write the canonical display; a buffer holding an unaccepted character is left alone. */
  const canonicalize = () => {
    if (text() === '' || !bufferCanonical())
      return
    const canonical = displayDateDigits(digits())
    if (canonical !== text())
      text.set(canonical)
  }

  const draftISO = (): string | undefined => {
    if (text() === '')
      return undefined
    if (!bufferCanonical())
      return undefined
    const iso = isoFromDateDigits(digits())
    return iso !== undefined && selectable(iso)
      ? iso
      : undefined
  }
  const draftValid = () => text() === '' || draftISO() !== undefined

  const errorText = (): string | undefined => {
    if (text() === '')
      return undefined
    if (!bufferCanonical())
      return 'Enter a valid date: MM/DD/YYYY.'
    const d = digits()
    if (d.length < 8)
      return undefined
    const iso = isoFromDateDigits(d)
    if (iso === undefined)
      return 'Enter a valid date: MM/DD/YYYY.'
    if (!selectable(iso)) {
      const lo = normalizeISO(constraints.min)
      const hi = normalizeISO(constraints.max)
      if ((lo !== undefined && iso < lo) || (hi !== undefined && iso > hi))
        return 'Date is outside the allowed range.'
      return `${formatLongISO(iso)} is not allowed.`
    }
    return undefined
  }

  return {
    text,
    setText: (value: string) => text.set(value),
    /** Re-seed from a committed/draft ISO date (dialogs, controlled field). */
    resetFrom: (iso: string | undefined) => text.set(seedDisplayFromISO(normalizeISO(iso))),
    digits,
    bufferCanonical,
    canonicalize,
    draftISO,
    draftValid,
    errorText,
  }
}

export type DateInputState = ReturnType<typeof createDateInputState>
