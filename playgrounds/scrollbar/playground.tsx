/**
 * Scrollbar — the playground: the `ScrollArea` (a real scroll view with the
 * family's overlay bar) behind its knobs, in a rounded frame the thumb's cap
 * stays inside. Every prop is read through a closure in `scrollbar/model.ts`,
 * so the knobs follow in place; a scroll reveals the bar, which fades when
 * `fade` is on. With `interactive` the bar takes presses: a thumb drag, a
 * track press and (on a desktop) a hover over the track.
 */

import { Text, View } from 'nsh'
import { ScrollArea, typeStyleFrom, useMaterialTheme } from 'nsh-material'
import { choice, definePlayground, number, toggle } from '../kit'
import { entry } from './entry'

/** Room between the rounded frame and the viewport, so the thumb's 2dp cap clears the corner. */
const FRAME_CORNER_INSET = 4
/** Enough rows (or cards) to overflow the frame either way. */
const ROWS = Array.from({ length: 60 }, (_, index) => index + 1)

export const playground = definePlayground(entry, {
  knobs: {
    horizontal: toggle(false),
    showScrollbar: toggle(true),
    fade: toggle(true),
    interactive: toggle(false),
    fadeDelay: number(400, { min: 0, max: 1200, step: 100 }),
    fadeDuration: number(250, { min: 0, max: 600, step: 50 }),
    direction: choice(['ltr', 'rtl'], 'ltr'),
    thickness: number(4, { min: 2, max: 12, step: 2 }),
    thumbMinLength: number(24, { min: 8, max: 64, step: 8 }),
    mainAxisInset: number(2, { min: 0, max: 12, step: 2 }),
    crossAxisInset: number(0, { min: 0, max: 12, step: 2 }),
  },
  render: (props, ctx) => {
    const md = useMaterialTheme()
    return (
      <View
        class="w-full"
        style={{
          height: props.horizontal
            ? 120
            : 240,
          borderRadius: md.sys.shape.corner.medium(),
          borderWidth: 1,
          borderColor: md.sys.color.outlineVariant(),
          overflow: 'hidden',
          padding: FRAME_CORNER_INSET,
        }}
      >
        <ScrollArea
          horizontal={props.horizontal}
          showScrollbar={props.showScrollbar}
          fade={props.fade}
          interactive={props.interactive}
          fadeDelay={props.fadeDelay}
          fadeDuration={props.fadeDuration}
          direction={props.direction}
          thickness={props.thickness}
          thumbMinLength={props.thumbMinLength}
          mainAxisInset={props.mainAxisInset}
          crossAxisInset={props.crossAxisInset}
          onScrollbarVisibilityChange={visible => ctx.emit('onScrollbarVisibilityChange', visible)}
          testID={ctx.testID}
          scrollbarTestID={`${ctx.testID}-bar`}
        >
          <View class={props.horizontal
            ? 'flex-row gap-2'
            : 'flex-col gap-2'}
          >
            {ROWS.map(index => (
              <View
                class="items-center justify-center"
                testID={`${ctx.testID}-row-${index}`}
                style={{
                  width: props.horizontal
                    ? 96
                    : undefined,
                  height: props.horizontal
                    ? 48
                    : 40,
                  borderRadius: md.sys.shape.corner.small(),
                  backgroundColor: md.sys.color.surfaceContainerHigh(),
                }}
              >
                <Text style={{
                  ...typeStyleFrom(md, 'bodySmall'),
                  color: md.sys.color.onSurface(),
                }}
                >
                  {`Row ${index}`}
                </Text>
              </View>
            ))}
          </View>
        </ScrollArea>
      </View>
    )
  },
}, { fill: true })
