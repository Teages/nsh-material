/**
 * Slider's default track layer: the two inactive segments with their end stops, the active span,
 * the vertical transposition and the step-grid dots — or the caller's `track` slot, which replaces
 * all of it. One segment's box/bar/end stop is `./segment`; the dots are `./stops`.
 *
 * References:
 * - .agents/skills/material-design/references/components/sliders/{specs,guidelines}.md
 * - .agents/skills/material-implementation/source/androidx-material3/Slider.kt
 */

import type { SliderModel } from './model'
import type { SliderEnd } from './types'

import { View } from 'nsh'
import {
  sliderScreenSpan,
  sliderSegmentGaps,
  sliderSegmentVisible,
  sliderVerticalGaps,
  sliderVerticalOuter,
} from './layout'
import { SliderSegment } from './segment'
import { SliderStops } from './stops'

export function SliderTrack(props: { model: SliderModel }) {
  const m = props.model
  const row = () => m.sizeRow()
  // Range mode's drawn span can put either end low: its gap is that end's measured thumb gap.
  const swapped = () => m.isRange() && m.frac1() < m.frac0()
  const loEnd = (): SliderEnd => (swapped()
    ? 1
    : 0)
  const hiEnd = (): SliderEnd => (swapped()
    ? 0
    : 1)
  const gaps = () => sliderSegmentGaps({
    range: m.isRange(),
    centered: m.centered(),
    fraction: m.frac0(),
    gapLo: m.gapPx(loEnd()),
    gapHi: m.gapPx(hiEnd()),
    seam: m.gapToken(),
  })
  const span = () => sliderScreenSpan({
    fraction: m.yFracOf(0),
    centered: m.centered(),
    minAtTop: m.minAtTop(),
  })
  const vGaps = () => sliderVerticalGaps({
    fraction: span().fraction,
    centered: m.centered(),
    minAtTop: m.minAtTop(),
    gap: m.gapPx(),
    seam: m.gapToken(),
  })
  const outer = () => sliderVerticalOuter({
    centered: m.centered(),
    minAtTop: m.minAtTop(),
  })
  const horizontal = () => !m.vertical()

  return (
    <>
      {/* The track slot fills the root's box and owns every pixel: the whole default track layer
          is suppressed while it is set. */}
      <If when={m.trackSlotted()}>
        <View
          style={{
            pointerEvents: 'none',
            position: 'absolute',
            top: 0,
            left: 0,
            right: 0,
            bottom: 0,
          }}
        >
          {m.props.track?.(m.slotState(m.frac0()))}
        </View>
      </If>

      {/* The leading inactive segment (range mode, or a centered value past the start): outer
          corners round, the leading end stop sits inset by the corner. */}
      <If when={!m.trackSlotted() && horizontal() && (m.isRange() || m.centered()) && sliderSegmentVisible({
        span: m.drawnLo(),
        axisLength: m.axisLength(),
        gap: gaps().leading,
        threshold: row().trackCornerLeading,
      })}
      >
        <SliderSegment
          model={m}
          endStop={{ axis: 'horizontal', edge: 'leading' }}
          box={{
            position: 'absolute',
            left: 0,
            right: `${(1 - m.drawnLo()) * 100}%`,
            top: m.trackTop(),
            height: row().inactiveTrack,
          }}
          bar={{
            flex: 1,
            marginRight: gaps().leading,
            backgroundColor: m.colors().inactiveTrack,
            borderTopLeftRadius: row().trackCornerLeading,
            borderBottomLeftRadius: row().trackCornerLeading,
            borderTopRightRadius: m.innerCorner(),
            borderBottomRightRadius: m.innerCorner(),
          }}
        />
      </If>

      {/* The horizontal active span: corners round only on a standard single-mode end. */}
      <If when={!m.trackSlotted() && horizontal() && sliderSegmentVisible({
        span: m.drawnHi() - m.drawnLo(),
        axisLength: m.axisLength(),
        gap: gaps().activeLeading + gaps().activeTrailing,
        threshold: m.isRange() || m.centered()
          ? m.innerCorner()
          : row().trackCornerLeading,
      })}
      >
        <SliderSegment
          model={m}
          box={{
            position: 'absolute',
            left: `${m.drawnLo() * 100}%`,
            right: `${(1 - m.drawnHi()) * 100}%`,
            top: m.trackTop(),
            height: row().track,
          }}
          bar={{
            flex: 1,
            marginLeft: gaps().activeLeading,
            marginRight: gaps().activeTrailing,
            backgroundColor: m.colors().activeTrack,
            borderTopLeftRadius: m.isRange() || m.centered()
              ? m.innerCorner()
              : row().trackCornerLeading,
            borderBottomLeftRadius: m.isRange() || m.centered()
              ? m.innerCorner()
              : row().trackCornerLeading,
            borderTopRightRadius: m.innerCorner(),
            borderBottomRightRadius: m.innerCorner(),
          }}
        />
      </If>

      {/* The trailing inactive segment: its end stop is the guidelines' contrast anchor, and
          it exists only below the max (segment and stop disappear together). */}
      <If when={!m.trackSlotted() && horizontal() && sliderSegmentVisible({
        span: 1 - m.drawnHi(),
        axisLength: m.axisLength(),
        gap: gaps().trailing,
        threshold: row().trackCornerTrailing,
      })}
      >
        <SliderSegment
          model={m}
          endStop={{ axis: 'horizontal', edge: 'trailing' }}
          box={{
            position: 'absolute',
            left: `${m.drawnHi() * 100}%`,
            right: 0,
            top: m.trackTop(),
            height: row().inactiveTrack,
          }}
          bar={{
            flex: 1,
            marginLeft: gaps().trailing,
            backgroundColor: m.colors().inactiveTrack,
            borderTopLeftRadius: m.innerCorner(),
            borderBottomLeftRadius: m.innerCorner(),
            borderTopRightRadius: row().trackCornerTrailing,
            borderBottomRightRadius: row().trackCornerTrailing,
          }}
        />
      </If>

      {/* The vertical track: the same segments transposed, each with its outer corners and
          end stop at its outer end. */}
      <If when={!m.trackSlotted() && !horizontal() && sliderSegmentVisible({
        span: span().top,
        axisLength: m.axisLength(),
        gap: vGaps().above,
        threshold: row().trackCornerLeading,
      })}
      >
        <SliderSegment
          model={m}
          endStop={{ axis: 'vertical', edge: 'leading' }}
          box={{
            position: 'absolute',
            top: 0,
            bottom: `${(1 - span().top) * 100}%`,
            left: 0,
            right: 0,
            alignItems: 'center',
          }}
          bar={{
            width: row().inactiveTrack,
            flex: 1,
            marginBottom: vGaps().above,
            backgroundColor: m.colors().inactiveTrack,
            borderTopLeftRadius: row().trackCornerLeading,
            borderTopRightRadius: row().trackCornerLeading,
            borderBottomLeftRadius: m.innerCorner(),
            borderBottomRightRadius: m.innerCorner(),
          }}
        />
      </If>
      <If when={!m.trackSlotted() && !horizontal() && sliderSegmentVisible({
        span: span().bottom - span().top,
        axisLength: m.axisLength(),
        gap: vGaps().activeTop + vGaps().activeBottom,
        threshold: outer().top
          ? row().trackCornerLeading
          : outer().bottom
            ? row().trackCornerTrailing
            : m.innerCorner(),
      })}
      >
        <SliderSegment
          model={m}
          box={{
            position: 'absolute',
            top: `${span().top * 100}%`,
            bottom: `${(1 - span().bottom) * 100}%`,
            left: 0,
            right: 0,
            alignItems: 'center',
          }}
          bar={{
            width: row().track,
            flex: 1,
            marginTop: vGaps().activeTop,
            marginBottom: vGaps().activeBottom,
            backgroundColor: m.colors().activeTrack,
            borderTopLeftRadius: outer().top
              ? row().trackCornerLeading
              : m.innerCorner(),
            borderTopRightRadius: outer().top
              ? row().trackCornerLeading
              : m.innerCorner(),
            borderBottomLeftRadius: outer().bottom
              ? row().trackCornerTrailing
              : m.innerCorner(),
            borderBottomRightRadius: outer().bottom
              ? row().trackCornerTrailing
              : m.innerCorner(),
          }}
        />
      </If>
      <If when={!m.trackSlotted() && !horizontal() && sliderSegmentVisible({
        span: 1 - span().bottom,
        axisLength: m.axisLength(),
        gap: vGaps().below,
        threshold: row().trackCornerTrailing,
      })}
      >
        <SliderSegment
          model={m}
          endStop={{ axis: 'vertical', edge: 'trailing' }}
          box={{
            position: 'absolute',
            top: `${span().bottom * 100}%`,
            bottom: 0,
            left: 0,
            right: 0,
            alignItems: 'center',
          }}
          bar={{
            width: row().inactiveTrack,
            flex: 1,
            marginTop: vGaps().below,
            backgroundColor: m.colors().inactiveTrack,
            borderTopLeftRadius: m.innerCorner(),
            borderTopRightRadius: m.innerCorner(),
            borderBottomLeftRadius: row().trackCornerTrailing,
            borderBottomRightRadius: row().trackCornerTrailing,
          }}
        />
      </If>

      <SliderStops model={m} />
    </>
  )
}
