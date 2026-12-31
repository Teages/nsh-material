/**
 * MD3 Expressive slider: five size sets, standard/centered/range, horizontal or
 * vertical, with an inset icon, a value indicator and `thumb`/`track` slots.
 *
 * The family is split by layer: `types` (props + slot state), `geometry`/`layout` (pure value and
 * placement math), `data` (resolvers over the token tree), `model` (signals + the reads they
 * combine with), `gesture`/`keys` (pointer and keyboard input) and one file per rendered layer
 * (`track`, `segment`, `stops`, `handle`, `thumb`, `thumb-anchor`, `inset-icon`,
 * `value-indicator`, `a11y`). This file binds the context, composes those layers and owns the
 * root's accessibility surface.
 *
 * References:
 * - .agents/skills/material-design/references/components/sliders/
 *   {specs,guidelines,overview,accessibility}.md
 * - .agents/skills/material-implementation/source/androidx-material3/Slider.kt
 * - .agents/skills/material-implementation/source/androidx-material3/tokens/SliderTokens.kt
 */

import type { SliderTokenContract } from './tokens'
import type { SliderProps } from './types'

import { View } from 'nsh'
import { createMountLatch } from '../../foundation/motion'
import { isPointerPress } from '../../foundation/press'
import { hitSlopForTarget } from '../../foundation/style'
import { useCompTokens } from '../../foundation/token/component-tokens'
import { SliderThumbA11y } from './a11y'
import { sliderClampValue } from './geometry'
import { createSliderGesture } from './gesture'
import { SliderHandle } from './handle'
import { SliderInsetIcon } from './inset-icon'
import { bindSliderKeys, createSliderSteppers } from './keys'
import { createSliderModel } from './model'
import { SliderThumbAnchor } from './thumb-anchor'
import { SLIDER_TOKENS } from './tokens'
import { SliderTrack } from './track'
import { SliderValueIndicator } from './value-indicator'

export { sliderColors, sliderHandleWidth, sliderSize, sliderValueTextStyle } from './data'
export type {
  SliderColors,
  SliderColorsState,
  SliderInteraction,
  SliderSizeGeometry,
} from './data'
export { sliderClampValue, sliderPageDelta } from './geometry'
export { SliderThumb } from './thumb'
export * from './tokens'
export type { SliderIcon, SliderOrientation, SliderProps, SliderSize, SliderState } from './types'

/** The MD3 Expressive slider: a rounded track with a handle bar that narrows on press, drag and focus. */
export function Slider(props: SliderProps) {
  // nsh looks a context up once: bind the tokens in the body (the defaults keep it rendering).
  const tokens = useCompTokens<SliderTokenContract>('slider', SLIDER_TOKENS)
  const model = createSliderModel(props, tokens)
  const gesture = createSliderGesture(model)
  const steppers = createSliderSteppers(model)

  bindSliderKeys(model, steppers)

  // The indicator mounts on drag start; only its own finished fade-out unmounts it.
  // It stays horizontal-only: no hub row places a vertical bubble.
  const labelMount = createMountLatch(() =>
    Boolean(props.labeled && (model.dragging() || model.pressed()) && !model.vertical()))

  /** The `thumb` slot replaces the default bar; the anchor positioning stays ours. */
  const customThumb = () => props.thumb !== undefined

  return (
    <View
      {...gesture.responder.panHandlers}
      ref={node => (model.trackHost.node = node)}
      // Single mode: nsh has no `slider` role, so `adjustable` (its stepper role) carries it,
      // named by the adjacent label. Range mode: the two thumbs are the controls — the root stays
      // a `group` so the press host is not an unnamed button, `accessible={false}` keeps iOS from
      // merging the subtree into it, and `focusable={false}` keeps Tab off it.
      role={model.isRange()
        ? 'group'
        : 'adjustable'}
      accessible={model.isRange()
        ? false
        : undefined}
      focusable={model.isRange()
        ? false
        : undefined}
      disabled={props.disabled}
      // iOS reads `now` as a percentage, Android as a float range; range mode carries one per thumb.
      accessibilityValue={model.isRange()
        ? undefined
        : {
            min: props.min ?? 0,
            max: props.max ?? 100,
            now: sliderClampValue(props.value, model.range()),
          }}
      accessibilityLabel={model.isRange()
        ? undefined
        : (props.accessibilityLabel ?? 'Slider')}
      // `adjustable` alone only announces the role: both platforms dispatch increment/decrement
      // only when the element DECLARES them, so the drag would be the only entrance otherwise.
      accessibilityActions={model.isRange()
        ? undefined
        : [
            { name: 'increment' },
            { name: 'decrement' },
          ]}
      onAccessibilityAction={model.isRange()
        ? undefined
        : (e) => {
            if (props.disabled)
              return
            if (e.actionName === 'increment')
              steppers.stepEnd(model.activeEnd(), 1)
            else if (e.actionName === 'decrement')
              steppers.stepEnd(model.activeEnd(), -1)
          }}
      testID={props.testID}
      hitSlop={
        model.vertical()
          ? hitSlopForTarget(model.sizeRow().track, model.sizeRow().handle)
          : hitSlopForTarget(model.sizeRow().handle, model.sizeRow().handle)
      }
      // The handles' focus rings read this group: the root is the stop in single mode, so the
      // ring frames (which are no stops) follow its `focus-visible` class. Range mode's root is
      // not focusable, so the name stays silent there and each thumb's a11y box groups its own.
      class={`group/md-slider ${props.class ?? ''}`}
      onLayout={({ bounds: b }) => model.axisLength.set(model.vertical()
        ? b.size.height
        : b.size.width)}
      onFocus={() => model.focused.set(true)}
      onBlur={() => model.focused.set(false)}
      onMouseEnter={() => {
        if (!props.disabled)
          model.hovered.set(true)
      }}
      onMouseLeave={() => model.hovered.set(false)}
      onPressDown={(e) => {
        if (props.disabled)
          return
        // A pointer press only: one without a pointer carries the origin.
        if (isPointerPress(e))
          gesture.pinPressedEnd({ x: e.pagePosition.x, y: e.pagePosition.y })
        model.pressed.set(true)
      }}
      onPressUp={() => model.pressed.set(false)}
      onPress={(e) => {
        // A press without a pointer carries the origin: seeking there writes min.
        if (isPointerPress(e))
          gesture.measureAndSeekAt({ x: e.pagePosition.x, y: e.pagePosition.y })
      }}
      style={[
        {
          cursor: model.vertical()
            ? 'ns-resize'
            : 'ew-resize',
        },
        // Vertical: a track-thick full-height column; the CALLER sizes the height.
        model.vertical()
          ? { width: model.sizeRow().track, height: '100%' }
          : { width: '100%', height: model.sizeRow().handle, justifyContent: 'center' },
        props.style,
      ]}
    >
      {/* The default track layer, or the caller's `track` slot, which replaces all of it. */}
      <SliderTrack model={model} />
      <SliderInsetIcon model={model} />

      {/* One alternating handle (or `thumb` slot) per end; the anchors stay ours. */}
      <If when={!customThumb()}>
        <SliderHandle end={0} model={model} />
        <If when={model.isRange()}>
          <SliderHandle end={1} model={model} />
        </If>
      </If>
      <If when={customThumb()}>
        <SliderThumbAnchor end={0} model={model} />
        <If when={model.isRange()}>
          <SliderThumbAnchor end={1} model={model} />
        </If>
      </If>

      {/* Range accessibility: one element per thumb, over the track and under the indicator. */}
      <If when={model.isRange()}>
        <SliderThumbA11y end={0} model={model} steppers={steppers} />
        <SliderThumbA11y end={1} model={model} steppers={steppers} />
      </If>

      <If when={labelMount.mounted() && !model.vertical()}>
        <SliderValueIndicator
          shown={model.dragging() || model.pressed()}
          onExited={labelMount.markExited}
          pct={(model.activeEnd() === 1
            ? model.frac1()
            : model.frac0()) * 100}
          text={String(model.endValue(model.activeEnd()))}
          testID={props.testID
            ? `${props.testID}-value-indicator`
            : undefined}
        />
      </If>
    </View>
  )
}
