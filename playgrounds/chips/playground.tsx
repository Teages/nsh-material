/**
 * Chips — the playground: `Chip` behind its knobs and, with `group`, a
 * `ChipGroup` of it, one of the entry's two components. The renderer reads
 * every prop through a closure in `model.ts`, so the knobs follow in place;
 * `selected` remounts because it seeds the selection the caller owns, and
 * `removable` remounts because the chip decides in its body whether a remove
 * action gives it a second focusable element.
 */

import type { ChipGroupItem } from 'nsh-material'

import { signal, Text, View } from 'nsh'
import {
  Chip,
  CHIP_SHAPES,
  ChipGroup,
  typeStyleFrom,
  useMaterialTheme,
} from 'nsh-material'
import { choice, definePlayground, optionalToggle, text, toggle } from '../kit'
import { entry } from './entry'

const ICONS = [
  'none',
  'event',
  'home',
  'star',
  'favorite',
] as const
const AVATARS = ['none', 'initials'] as const
const TRAILING_ICONS = [
  'none',
  'arrow-forward',
  'expand-more',
  'close',
] as const
const SHAPES = ['static', 'morph'] as const
const GROUP_COUNT = 6

/** The input chip's avatar slot: a 24dp clipped circle the chip sizes and rounds itself. */
function Initials(props: { text: string }) {
  const md = useMaterialTheme()
  return (
    <View
      style={{
        width: '100%',
        height: '100%',
        alignItems: 'center',
        justifyContent: 'center',
        backgroundColor: md.sys.color.primary(),
      }}
    >
      <Text style={{
        ...typeStyleFrom(md, 'labelSmall'),
        color: md.sys.color.onPrimary(),
      }}
      >
        {props.text}
      </Text>
    </View>
  )
}

export const playground = definePlayground(entry, {
  knobs: {
    group: choice(['single', 'group'], 'single'),
    variant: choice([
      'assist',
      'filter',
      'input',
      'suggestion',
    ], 'assist'),
    label: text('Chip'),
    icon: choice(ICONS, 'none'),
    avatar: choice(AVATARS, 'none'),
    selected: optionalToggle(undefined, { remount: true }),
    elevated: toggle(false),
    trailingIcon: choice(TRAILING_ICONS, 'none'),
    removable: toggle(false, { remount: true }),
    shapes: choice(SHAPES, 'static'),
    disabled: toggle(false),
  },
  render: (props, ctx) => {
    // The selection a chip reports is the caller's: it starts from the knob and
    // the press answers with the next value, as a caller would.
    const selected = signal(props.selected ?? false)
    const groupSelected = signal(
      Array.from({ length: GROUP_COUNT }, (_, index) => index === 0 || props.selected === true),
    )
    const selectable = () => props.variant === 'filter' || props.variant === 'input'
    const press = (flip: () => void, detail?: string) => () => {
      if (selectable())
        flip()
      ctx.emit('onPress', detail)
    }
    const icon = () => props.icon === 'none'
      ? undefined
      : props.icon
    const avatar = () => props.variant === 'input' && props.avatar === 'initials'
      ? <Initials text={props.label.slice(0, 1)} />
      : undefined
    const trailingIcon = () => props.trailingIcon === 'none'
      ? undefined
      : props.trailingIcon
    const shapes = () => props.shapes === 'morph'
      ? CHIP_SHAPES
      : undefined
    const items = (): ChipGroupItem[] => Array.from({ length: GROUP_COUNT }, (_, index) => ({
      id: String(index),
      variant: props.variant,
      label: index === 0
        ? props.label
        : `${props.label} ${index + 1}`,
      icon: icon(),
      avatar: avatar(),
      selected: groupSelected()[index],
      elevated: props.elevated,
      trailingIcon: trailingIcon(),
      shapes: shapes(),
      disabled: props.disabled,
      onPress: press(
        () => groupSelected.update(all => all.map((on, at) => at === index
          ? !on
          : on)),
        `${index + 1}`,
      ),
      onDelete: props.removable
        ? () => ctx.emit('onDelete', `${index + 1}`)
        : undefined,
      testID: `${ctx.testID}-${index + 1}`,
    }))
    return (
      <>
        <If when={props.group === 'group'}>
          <ChipGroup
            label={props.label}
            items={items()}
            testID={ctx.testID}
          />
        </If>
        <If when={props.group === 'single'}>
          <Chip
            variant={props.variant}
            label={props.label}
            icon={icon()}
            avatar={avatar()}
            selected={selected()}
            elevated={props.elevated}
            trailingIcon={trailingIcon()}
            shapes={shapes()}
            disabled={props.disabled}
            onPress={press(() => selected.update(on => !on))}
            onDelete={props.removable
              ? () => ctx.emit('onDelete')
              : undefined}
            testID={ctx.testID}
          />
        </If>
      </>
    )
  },
})
