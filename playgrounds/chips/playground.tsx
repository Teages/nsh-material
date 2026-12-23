/**
 * Chips — the playground: `Chip` behind its knobs and, with `group`, a
 * `ChipGroup` of it, one of the entry's two components. The renderer reads
 * every prop through a closure in `model.ts`, so the knobs follow in place;
 * `selected` remounts because it seeds the selection the caller owns,
 * `selectionMode` remounts because it seeds the group's selection MODEL (one
 * chip, or each on its own), and `removable` remounts because the chip decides
 * in its body whether a remove action gives it a second focusable element.
 *
 * The appearance is the M3 Expressive one by default; `appearance` opts out,
 * for the lone chip or for the whole group (which hands its own down).
 */

import type { ChipGroupItem, ChipShapes } from 'nsh-material'

import { signal, Text, View } from 'nsh'
import {
  Chip,
  CHIP_SHAPES,
  ChipGroup,
  typeStyleFrom,
  useMaterialTheme,
} from 'nsh-material'
import { choice, definePlayground, optionalToggle, text, toggle } from '../kit'
import { demoIcon } from '../kit/icons'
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
const SHAPES = ['default', 'morph', 'custom'] as const
const GROUP_COUNT = 6

/** A caller's own ladder, visibly neither default: 4dp unselected, 12dp selected, 8dp pressed. */
const CUSTOM_SHAPES: ChipShapes = {
  shape: 'extraSmall',
  selectedShape: 'medium',
  pressedShape: 'small',
}

/** The `shapes` knob: no prop (the appearance's own default), androidx's ladder, or a custom one. */
const LADDERS: Record<(typeof SHAPES)[number], ChipShapes | undefined> = {
  default: undefined,
  morph: CHIP_SHAPES,
  custom: CUSTOM_SHAPES,
}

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
    selectionMode: choice(['multiple', 'single'], 'multiple', {
      remount: true,
      labels: { multiple: 'Multi-select', single: 'Single-select' },
    }),
    variant: choice([
      'assist',
      'filter',
      'input',
      'suggestion',
    ], 'assist'),
    appearance: choice(['expressive', 'baseline'], 'expressive', {
      labels: { expressive: 'M3 Expressive', baseline: 'M3 baseline' },
    }),
    label: text('Chip'),
    icon: choice(ICONS, 'none'),
    avatar: choice(AVATARS, 'none'),
    selected: optionalToggle(undefined, { remount: true }),
    elevated: toggle(false),
    trailingIcon: choice(TRAILING_ICONS, 'none'),
    removable: toggle(false, { remount: true }),
    shapes: choice(SHAPES, 'default', {
      labels: { default: 'Default', morph: '12dp → pill → 8dp', custom: '4dp → 12dp → 8dp' },
    }),
    disabled: toggle(false),
  },
  render: (props, ctx) => {
    // The selection a chip reports is the caller's: it starts from the knob and
    // the press answers with the next value, as a caller would.
    const selected = signal(props.selected ?? false)
    // A single-select set holds ONE chip (the first; chips/accessibility.md
    // §Selection: "Selecting another chip from the set deselects the current
    // one"), so `selected` cannot select the whole group there. A multi-select
    // set toggles each chip on its own.
    const groupSelected = signal(
      Array.from({ length: GROUP_COUNT }, (_, index) => props.selectionMode === 'single'
        ? index === 0
        : index === 0 || props.selected === true),
    )
    const single = () => props.selectionMode === 'single'
    const selectable = () => props.variant === 'filter' || props.variant === 'input'
    const press = (flip: () => void, detail?: string) => () => {
      if (selectable())
        flip()
      ctx.emit('onPress', detail)
    }
    const icon = () => props.icon === 'none'
      ? undefined
      : demoIcon(props.icon)
    const avatar = () => props.variant === 'input' && props.avatar === 'initials'
      ? <Initials text={props.label.slice(0, 1)} />
      : undefined
    const trailingIcon = () => props.trailingIcon === 'none'
      ? undefined
      : demoIcon(props.trailingIcon)
    const shapes = () => LADDERS[props.shapes]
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
        () => groupSelected.update(all => all.map((on, at) => single()
          ? at === index
          : at === index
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
            selectionMode={props.selectionMode}
            appearance={props.appearance}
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
            appearance={props.appearance}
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
