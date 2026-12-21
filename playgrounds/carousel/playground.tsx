/**
 * Carousel — the playground: the `Carousel` behind its knobs. The entry's examples each sweep one
 * of them. No knob remounts: the geometry, the row and the scroll all read their props inside
 * closures and JSX (`model.ts`, `carousel.tsx`), so a change re-lays the same carousel out. The
 * items are the playground's data — the `items` knob picks the preset the render maps to them.
 */

import type { CarouselItemContext, RoleName } from 'nsh-material'

import { Text, View } from 'nsh'
import { Carousel, typeStyleFrom, useMaterialTheme } from 'nsh-material'
import { choice, definePlayground, number, toggle } from '../kit'
import { entry } from './entry'

interface PlaygroundItem {
  title: string
  background: RoleName
  foreground: RoleName
  /** Multi-aspect reads it off the item (`carouselItemAspectRatio`); the other layouts ignore it. */
  aspectRatio?: number
}

const ITEMS = ['uniform', 'aspect'] as const

const PALETTE: { background: RoleName, foreground: RoleName }[] = [
  { background: 'primaryContainer', foreground: 'onPrimaryContainer' },
  { background: 'secondaryContainer', foreground: 'onSecondaryContainer' },
  { background: 'tertiaryContainer', foreground: 'onTertiaryContainer' },
  { background: 'surfaceContainerHighest', foreground: 'onSurface' },
  { background: 'errorContainer', foreground: 'onErrorContainer' },
  { background: 'surfaceContainerHigh', foreground: 'onSurface' },
]

const TITLES = [
  'Alpine lake',
  'Night market',
  'Studio session',
  'Coastal trail',
  'Street food',
  'Museum light',
  'Desert road',
  'Garden study',
]

const ASPECTS = [
  16 / 9,
  9 / 16,
  1,
  3 / 4,
  16 / 9,
  9 / 16,
]

/** The preset's items: eight uniform ones, or six that carry an aspect ratio each. */
function makeItems(preset: typeof ITEMS[number]): PlaygroundItem[] {
  const items = preset === 'aspect'
    ? TITLES.slice(0, ASPECTS.length)
    : TITLES
  return items.map((title, index) => {
    const palette = PALETTE[index % PALETTE.length]
    const aspectRatio = preset === 'aspect'
      ? ASPECTS[index]
      : undefined
    return {
      title,
      ...palette,
      ...(aspectRatio === undefined
        ? {}
        : { aspectRatio }),
    }
  })
}

export const playground = definePlayground(entry, {
  knobs: {
    items: choice(ITEMS, 'uniform', { label: 'Items' }),
    layout: choice([
      'multi-browse',
      'uncontained',
      'hero',
      'multi-aspect',
      'full-screen',
      'fading',
    ], 'multi-browse'),
    orientation: choice(['auto', 'horizontal', 'vertical'], 'auto'),
    alignment: choice(['start', 'center'], 'start'),
    itemHeight: number(180, { min: 80, max: 320, step: 10 }),
    itemSpacing: number(-4, {
      min: -4,
      max: 32,
      step: 4,
      label: 'Item spacing (−4 uses the layout default)',
    }),
    itemWidth: number(0, { min: 0, max: 400, step: 20 }),
    preferredItemWidth: number(0, { min: 0, max: 400, step: 20 }),
    outlinedItems: toggle(false, { label: 'Outlined items' }),
    disabledItems: toggle(false, { label: 'Disabled item' }),
    fading: toggle(false),
    showAll: toggle(false, { label: 'Show all' }),
    header: choice(['none', 'title'], 'none'),
  },
  render: (props, ctx) => {
    const md = useMaterialTheme()
    const renderItem = (item: PlaygroundItem, itemCtx: CarouselItemContext) => (
      <View style={{ width: '100%', height: '100%', overflow: 'hidden' }}>
        {/* The parallax media layer: slack on both sides so the scroll-linked translate
            never exposes an edge. */}
        <View
          style={{
            position: 'absolute',
            left: -160,
            right: -160,
            top: 0,
            bottom: 0,
            backgroundColor: md.sys.color[item.background](),
            transform: [
              { translateX: itemCtx.parallax ?? 0 },
            ],
          }}
        />
        <If when={itemCtx.width >= 112}>
          <View style={{ flex: 1, padding: 12, justifyContent: 'flex-end' }}>
            <Text
              style={{
                ...typeStyleFrom(md, 'titleSmall'),
                color: md.sys.color[item.foreground](),
                numberOfLines: 1,
              }}
            >
              {itemCtx.width >= 180
                ? item.title
                : item.title.split(' ')[0]}
            </Text>
          </View>
        </If>
      </View>
    )
    return (
      <View class="w-full flex-col items-center">
        <Carousel
          items={makeItems(props.items)}
          layout={props.layout}
          orientation={props.orientation === 'auto'
            ? undefined
            : props.orientation}
          alignment={props.alignment}
          itemHeight={props.itemHeight}
          itemSpacing={props.itemSpacing < 0
            ? undefined
            : props.itemSpacing}
          itemWidth={props.itemWidth > 0
            ? props.itemWidth
            : undefined}
          preferredItemWidth={props.preferredItemWidth > 0
            ? props.preferredItemWidth
            : undefined}
          outlinedItems={props.outlinedItems}
          disabledItems={props.disabledItems
            ? (_item: PlaygroundItem, index: number) => index === 1
            : undefined}
          fading={props.fading}
          renderItem={renderItem}
          itemLabel={item => item.title}
          onItemPress={(_item, index) => ctx.emit('onItemPress', index)}
          onIndexChange={index => ctx.emit('onIndexChange', index)}
          header={props.header === 'title'
            ? (
                <Text style={{
                  ...typeStyleFrom(md, 'titleMedium'),
                  color: md.sys.color.onSurface(),
                }}
                >
                  Trending
                </Text>
              )
            : undefined}
          showAll={props.showAll
            ? {
                label: 'Show all',
                onPress: () => ctx.emit('onShowAll'),
              }
            : undefined}
          testID={ctx.testID}
        />
      </View>
    )
  },
}, { fill: true })
