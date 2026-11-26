/**
 * DateRangePicker's spoken range summary: the polite live region that announces every accepted range
 * change (androidx's headline, which this grid has no visual place for).
 *
 * References:
 * - .agents/skills/material-design/references/components/date-pickers/accessibility.md
 *   (§Screen reader verbalizations)
 * - .agents/skills/material-implementation/source/androidx-material3/{DateRangePicker,DatePicker}.kt
 */

import type { DateRangePickerProps } from './types'

import { announce, effect } from 'nsh'
import { formatLongISO, normalizeISO } from '../../foundation/calendar'

export function announceRangeChanges(props: DateRangePickerProps) {
  // androidx's headline is a polite live region; this grid has no visual headline, so the same state change
  // is announced here (mount values are recorded, so an existing range stays silent).
  let announcedStart = normalizeISO(props.start)
  let announcedEnd = normalizeISO(props.end)
  effect(() => {
    const s = normalizeISO(props.start)
    const e = normalizeISO(props.end)
    if (s === announcedStart && e === announcedEnd)
      return
    announcedStart = s
    announcedEnd = e
    if (s === undefined && e === undefined) {
      announce('Date range cleared. Select start date.')
      return
    }
    if (s !== undefined && e === undefined) {
      announce(`Start date ${formatLongISO(s)}. Select end date.`)
      return
    }
    if (s !== undefined && e !== undefined)
      announce(`Start date ${formatLongISO(s)}. End date ${formatLongISO(e)}.`)
  })
}
