/**
 * Window size classes — the playground: the class of the window an app runs in,
 * beside the class of any width the `width` knob names. The window's own class
 * is the one thing here that is not a knob: it follows `windowSize()`, so a
 * resize moves it.
 */

import { Text, View, windowSize } from 'nsh'
import { Card, typeStyleFrom, useMaterialTheme } from 'nsh-material'
import { definePlayground, number } from '../kit'
import { entry } from './entry'

interface SizeClass {
  id: string
  label: string
  /** The class's lowest width; the next class starts above it. */
  from: number
  /** The class's highest width, `null` for the open-ended last class. */
  to: number | null
}

/** The hub's five window size classes. */
const CLASSES: SizeClass[] = [
  {
    id: 'compact',
    label: 'Compact',
    from: 0,
    to: 599,
  },
  {
    id: 'medium',
    label: 'Medium',
    from: 600,
    to: 839,
  },
  {
    id: 'expanded',
    label: 'Expanded',
    from: 840,
    to: 1199,
  },
  {
    id: 'large',
    label: 'Large',
    from: 1200,
    to: 1599,
  },
  {
    id: 'extra-large',
    label: 'Extra-large',
    from: 1600,
    to: null,
  },
]

/** The class a width falls in. */
function classOf(width: number): SizeClass {
  return CLASSES.find(sizeClass => sizeClass.to === null || width <= sizeClass.to) ?? CLASSES[CLASSES.length - 1]
}

/** The class's range as a person reads it: "840–1199pt", "1600pt and up". */
function rangeOf(sizeClass: SizeClass): string {
  return sizeClass.to === null
    ? `${sizeClass.from}pt and up`
    : `${sizeClass.from}–${sizeClass.to}pt`
}

export const playground = definePlayground(entry, {
  knobs: {
    width: number(960, { min: 320, max: 1920, step: 20 }),
  },
  render: (props, ctx) => {
    const md = useMaterialTheme()
    const chosen = () => classOf(props.width)
    const live = () => classOf(windowSize().width)
    // The specimen takes the room the window gives, up to a readable column: the
    // stage hugs its content, so a width has to be named.
    const width = () => Math.min(windowSize().width - 48, 420)
    return (
      <View
        class="flex-col gap-3"
        style={{
          width: width(),
        }}
        testID={ctx.testID}
      >
        <Card variant="filled" testID={`${ctx.testID}-window`}>
          <View class="flex-col gap-1">
            <Text
              style={{
                ...typeStyleFrom(md, 'headlineLarge'),
                color: md.sys.color.onSurface(),
              }}
              testID={`${ctx.testID}-window-width`}
            >
              {`This window: ${Math.round(windowSize().width)}pt`}
            </Text>
            <Text
              style={{
                ...typeStyleFrom(md, 'titleMedium'),
                color: md.sys.color.primary(),
              }}
              testID={`${ctx.testID}-window-class`}
            >
              {`Class: ${live().label} (${rangeOf(live())})`}
            </Text>
          </View>
        </Card>
        <View class="flex-col gap-2">
          <Text
            style={{
              ...typeStyleFrom(md, 'titleSmall'),
              color: md.sys.color.onSurface(),
            }}
            testID={`${ctx.testID}-chosen`}
          >
            {`At ${props.width}pt: ${chosen().label}`}
          </Text>
          <View class="flex-row flex-wrap gap-2">
            {CLASSES.map(sizeClass => (
              <View
                class="rounded-full px-3 py-1"
                style={{
                  backgroundColor: chosen().id === sizeClass.id
                    ? md.sys.color.primaryContainer()
                    : md.sys.color.surfaceContainerHigh(),
                }}
                testID={`${ctx.testID}-${sizeClass.id}`}
              >
                <Text
                  style={{
                    ...typeStyleFrom(md, 'labelLarge'),
                    color: chosen().id === sizeClass.id
                      ? md.sys.color.onPrimaryContainer()
                      : md.sys.color.onSurfaceVariant(),
                  }}
                >
                  {`${sizeClass.label} (${rangeOf(sizeClass)})`}
                </Text>
              </View>
            ))}
          </View>
        </View>
      </View>
    )
  },
})
