/**
 * Button groups — the playground: the `ButtonGroup` behind its knobs. `value` is
 * the selection the subject starts in (a controlled prop: the caller owns it),
 * so a change to it remounts; a press moves the subject's own selection and
 * reports it. The `options` presets stand in for the caller-built slot data —
 * labels, icons, a custom element, a disabled segment.
 */

import type { ButtonGroupOption } from 'nsh-material'
import { signal, Text, View } from 'nsh'
import { ButtonGroup, typeStyleFrom, useMaterialTheme } from 'nsh-material'
import { choice, definePlayground, toggle } from '../kit'
import { DemoIcon, demoIcon } from '../kit/icons'
import { entry } from './entry'

const VARIANTS = ['connected', 'standard'] as const
const SIZES = ['xs', 'sm', 'md', 'lg', 'xl'] as const
const SHAPES = ['auto', 'round', 'square'] as const
const OPTION_SETS = [
  'labels',
  'icons',
  'icon-only',
  'custom',
  'disabled',
] as const
const STARTS = ['none', 'All', 'Starred', 'Shared'] as const
const ORIENTATIONS = ['horizontal', 'vertical'] as const
const OVERFLOWS = ['none', 'from-1', 'from-2'] as const

const ICONS = {
  All: demoIcon('image'),
  Starred: demoIcon('star'),
  Shared: demoIcon('share'),
} as const

/** The custom item's content: the caller owns its paint, so it follows the selection. */
function SharedCount(props: { selected: () => boolean }) {
  const md = useMaterialTheme()
  const color = () => props.selected()
    ? md.sys.color.onSecondaryContainer()
    : md.sys.color.onSurface()
  return (
    <View class="flex-row items-center gap-1">
      <DemoIcon name="share" size={20} color={color()} />
      <Text style={{
        ...typeStyleFrom(md, 'labelLarge'),
        color: color(),
      }}
      >3
      </Text>
    </View>
  )
}

/** One options preset: the slot data a caller would hand the group. */
function optionsFor(preset: string, selected: (id: string) => boolean): ButtonGroupOption[] {
  if (preset === 'icons') {
    return (['All', 'Starred', 'Shared'] as const).map(id => ({
      id,
      label: id,
      icon: ICONS[id],
    }))
  }
  if (preset === 'icon-only') {
    return (['All', 'Starred', 'Shared'] as const).map(id => ({
      id,
      icon: ICONS[id],
      accessibilityLabel: id,
    }))
  }
  if (preset === 'custom') {
    return [
      { id: 'All', label: 'All', icon: ICONS.All },
      { id: 'Starred', icon: ICONS.Starred, accessibilityLabel: 'Starred' },
      { id: 'Shared', content: <SharedCount selected={() => selected('Shared')} /> },
    ]
  }
  if (preset === 'disabled') {
    return [
      { id: 'All', label: 'All' },
      { id: 'Starred', label: 'Starred', disabled: true },
      { id: 'Shared', label: 'Shared' },
    ]
  }
  return (['All', 'Starred', 'Shared'] as const).map(id => ({ id, label: id }))
}

export const playground = definePlayground(entry, {
  knobs: {
    variant: choice(VARIANTS, 'connected'),
    size: choice(SIZES, 'md'),
    shape: choice(SHAPES, 'auto'),
    options: choice(OPTION_SETS, 'labels'),
    value: choice(STARTS, 'All', { remount: true }),
    multiple: toggle(false),
    orientation: choice(ORIENTATIONS, 'horizontal'),
    stretch: toggle(true),
    expandOnPress: toggle(false),
    overflow: choice(OVERFLOWS, 'none'),
  },
  render: (props, ctx) => {
    const value = signal<string[]>(props.value === 'none'
      ? []
      : [props.value])
    return (
      <ButtonGroup
        variant={props.variant}
        size={props.size}
        shape={props.shape === 'auto'
          ? undefined
          : props.shape}
        options={optionsFor(props.options, id => value().includes(id))}
        value={value()}
        multiple={props.multiple}
        orientation={props.orientation}
        stretch={props.stretch}
        expandOnPress={props.expandOnPress}
        overflow={props.overflow === 'none'
          ? undefined
          : {
              from: props.overflow === 'from-1'
                ? 1
                : 2,
            }}
        onChange={(next) => {
          value.set(next)
          ctx.emit('onChange', next)
        }}
        testID={ctx.testID}
      />
    )
  },
}, { fill: true, cell: 380 })
