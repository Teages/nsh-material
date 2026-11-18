/**
 * Tooltips — catalog entry.
 *
 * Plain and rich tooltips with their manual-invocation and caret examples:
 * the plain tooltip's controlled API mirrors the rich one
 * (`trigger="controlled"` + `open`), and the caret (plain ×4 placements +
 * rich) rides the opt-in `caret` prop — androidx's caret mechanic (the hub
 * set has no caret rows; see src/components/tooltip/index.tsx §CARET). Ported from
 */

import type { TooltipCaretPlacement } from '@teages/native-shell-material'

import type { Entry } from '../../model'
import {
  Button,
  Icon,
  IconButton,
  RichTooltip,
  Tooltip,

  typeStyleFrom,
  useMaterialTheme,
} from '@teages/native-shell-material'
import { signal, Text, View } from 'nsh'

function PlainDemo() {
  const md = useMaterialTheme()
  const likes = signal(0)
  // The icon button is the one Tab stop. A second stop on the tooltip
  // wrapper would be an unnamed button, and moving focus onto the icon
  // would dismiss the tip (accessibility.md: keyboard can reveal a tooltip,
  // and focus stays on the control the tip describes).
  const focused = signal(false)
  return (
    <View class="flex-row flex-wrap items-center gap-4 pt-12">
      <Tooltip
        label="Loved it"
        wrapper="neutral"
        reveal={focused()}
        testID="demo-tooltip"
      >
        <IconButton
          accessibilityLabel="Loved it"
          variant="standard"
          icon={<Icon name="favorite" size={24} color={md.sys.color.primary()} />}
          onPress={() => likes.update(n => n + 1)}
          onFocus={() => focused.set(true)}
          onBlur={() => focused.set(false)}
          testID="demo-tooltip-like"
        />
      </Tooltip>
      <Text
        style={{
          ...typeStyleFrom(md, 'bodyMedium'),
          color: md.sys.color.onSurfaceVariant(),
        }}
        testID="demo-tooltip-count"
      >
        {`${likes()} loves`}
      </Text>
    </View>
  )
}

function PlainManualInvocationDemo() {
  const md = useMaterialTheme()
  const open = signal(false)
  return (
    <View class="flex-col items-start gap-3 pt-12">
      <View class="flex-row flex-wrap items-center gap-3">
        <Tooltip
          trigger="controlled"
          open={open()}
          onDismiss={() => open.set(false)}
          label="Loved it"
          testID="demo-tooltip-manual"
        >
          <View class="h-12 w-12 items-center justify-center" testID="demo-tooltip-manual-trigger">
            <Icon name="favorite" size={24} color={md.sys.color.primary()} />
          </View>
        </Tooltip>
        <Button
          variant="tonal"
          label={open()
            ? 'Hide tooltip'
            : 'Show tooltip'}
          onPress={() => open.update(v => !v)}
          testID="demo-tooltip-manual-toggle"
        />
      </View>
      <Text style={{
        ...typeStyleFrom(md, 'bodyMedium'),
        color: md.sys.color.onSurfaceVariant(),
      }}
      >
        {open()
          ? 'Tooltip is open'
          : 'Tooltip is closed'}
      </Text>
    </View>
  )
}

/**
 * The caret placement demos share one body: the anchor sits centered in
 * a roomy row so every placement (beside-include) keeps the pill on
 * screen.
 */
function PlainCaretDemo(props: { placement: TooltipCaretPlacement, label: string }) {
  const md = useMaterialTheme()
  return (
    <View class="flex-row items-center justify-center gap-4 px-16 pt-24 pb-8">
      <Tooltip label={props.label} caret={props.placement} testID={`demo-tooltip-caret-${props.placement}`}>
        <View class="h-12 w-12 items-center justify-center" testID={`demo-tooltip-caret-${props.placement}-trigger`}>
          <Icon name="info" size={24} color={md.sys.color.onSurfaceVariant()} />
        </View>
      </Tooltip>
    </View>
  )
}

function PlainCaretAboveDemo() {
  return <PlainCaretDemo placement="above" label="Caret above" />
}

function PlainCaretBelowDemo() {
  return <PlainCaretDemo placement="below" label="Caret below" />
}

function PlainCaretStartDemo() {
  return <PlainCaretDemo placement="start" label="Caret start" />
}

function PlainCaretEndDemo() {
  return <PlainCaretDemo placement="end" label="Caret end" />
}

function RichDemo() {
  const md = useMaterialTheme()
  const undos = signal(0)
  return (
    <View class="flex-row flex-wrap items-center gap-4 pt-24">
      <RichTooltip
        headline="Photo archived"
        text="Moved to your archive. Changed your mind?"
        action={{
          label: 'Undo',
          onPress: () => undos.update(n => n + 1),
        }}
        anchorLabel="Archived photo"
        testID="demo-richtooltip"
      >
        {/* A NON-pressable trigger: the wrapper owns the gestures — the
            long press and the persistent tap reveal. */}
        <View class="h-12 w-12 items-center justify-center" testID="demo-richtooltip-trigger">
          <Icon name="image" size={24} color={md.sys.color.onSurfaceVariant()} />
        </View>
      </RichTooltip>
      <Text
        style={{
          ...typeStyleFrom(md, 'bodyMedium'),
          color: md.sys.color.onSurfaceVariant(),
        }}
        testID="demo-richtooltip-count"
      >
        {`Undone ${undos()} times`}
      </Text>
    </View>
  )
}

function RichManualInvocationDemo() {
  const md = useMaterialTheme()
  const open = signal(false)
  return (
    <View class="flex-col items-start gap-3 pt-24">
      <View class="flex-row flex-wrap items-center gap-3">
        <RichTooltip
          trigger="controlled"
          open={open()}
          onDismiss={() => open.set(false)}
          headline="Photo archived"
          text="Opened from the button, not by a long press."
          action={{
            label: 'Undo',
            onPress: () => open.set(false),
          }}
          testID="demo-richtooltip-manual"
        >
          <View class="h-12 w-12 items-center justify-center" testID="demo-richtooltip-manual-trigger">
            <Icon name="image" size={24} color={md.sys.color.onSurfaceVariant()} />
          </View>
        </RichTooltip>
        <Button
          variant="tonal"
          label={open()
            ? 'Hide tooltip'
            : 'Show tooltip'}
          onPress={() => open.update(v => !v)}
          testID="demo-richtooltip-manual-toggle"
        />
      </View>
      <Text style={{
        ...typeStyleFrom(md, 'bodyMedium'),
        color: md.sys.color.onSurfaceVariant(),
      }}
      >
        {open()
          ? 'Tooltip is open'
          : 'Tooltip is closed'}
      </Text>
    </View>
  )
}

/**
 * Room above the anchor for an upward rich card (padding 12 + subhead +
 * body + action ≈ 136) plus the 8dp caret and the 4dp gap, so the card
 * stays inside the demo instead of covering the section title.
 */
const RICH_CARET_CLEARANCE = 168

function RichWithCaretDemo() {
  const md = useMaterialTheme()
  const restores = signal(0)
  return (
    <View class="flex-row flex-wrap items-center gap-4" style={{ paddingTop: RICH_CARET_CLEARANCE }}>
      <RichTooltip
        caret="above"
        headline="Photo archived"
        text="Moved to your archive. Changed your mind?"
        action={{
          label: 'Undo',
          onPress: () => restores.update(n => n + 1),
        }}
        anchorLabel="Archived photo"
        testID="demo-richtooltip-caret"
      >
        <View class="h-12 w-12 items-center justify-center" testID="demo-richtooltip-caret-trigger">
          <Icon name="image" size={24} color={md.sys.color.onSurfaceVariant()} />
        </View>
      </RichTooltip>
      <Text
        style={{
          ...typeStyleFrom(md, 'bodyMedium'),
          color: md.sys.color.onSurfaceVariant(),
        }}
        testID="demo-richtooltip-caret-count"
      >
        {`Restored ${restores()} times`}
      </Text>
    </View>
  )
}

export const entry: Entry = {
  id: 'tooltips',
  section: 'components',
  group: 'Communication',
  title: 'Tooltips',
  description: 'Tooltips display brief labels or messages about other elements.',
  spec: 'components/tooltips',
  examples: [
    {
      id: 'plain',
      title: 'Plain',
      source: 'catalog',
      Demo: PlainDemo,
    },
    {
      id: 'plain-manual-invocation',
      title: 'Plain manual invocation',
      source: 'catalog',
      Demo: PlainManualInvocationDemo,
    },
    {
      id: 'plain-caret-above',
      title: 'Plain with caret above',
      source: 'spec',
      Demo: PlainCaretAboveDemo,
    },
    {
      id: 'plain-caret-below',
      title: 'Plain with caret below',
      source: 'spec',
      Demo: PlainCaretBelowDemo,
    },
    {
      id: 'plain-caret-start',
      title: 'Plain with caret start',
      source: 'spec',
      Demo: PlainCaretStartDemo,
    },
    {
      id: 'plain-caret-end',
      title: 'Plain with caret end',
      source: 'spec',
      Demo: PlainCaretEndDemo,
    },
    {
      id: 'rich',
      title: 'Rich',
      source: 'catalog',
      Demo: RichDemo,
    },
    {
      id: 'rich-manual-invocation',
      title: 'Rich manual invocation',
      source: 'catalog',
      Demo: RichManualInvocationDemo,
    },
    {
      id: 'rich-with-caret',
      title: 'Rich with caret',
      source: 'spec',
      Demo: RichWithCaretDemo,
    },
  ],
}
