/**
 * Baseline scheme — the playground: one role of the shipped baseline static
 * scheme as a swatch, with its token path and live value. `contrast` picks
 * which baseline layer is shown (the data publishes a default, medium and
 * high contrast set); the stage's scheme picks the light or the dark one, and
 * the swatch reads the role inside that layer's own provider scope.
 */

import type { JSX } from 'nsh'
import type { RoleName, SysDefinition } from 'nsh-material'

import { colorScheme, Text, View } from 'nsh'
import {
  darkHighContrastSys,
  darkMediumContrastSys,
  darkSys,
  lightHighContrastSys,
  lightMediumContrastSys,
  lightSys,
  materialRef,
  MaterialThemeProvider,
  ROLE_NAMES,
  typeStyleFrom,
  useMaterialTheme,
} from 'nsh-material'
import { choice, definePlayground } from '../kit'
import { entry } from './entry'

/** The contrast levels the baseline scheme is published at. */
const CONTRASTS = ['default', 'medium', 'high'] as const

type Contrast = (typeof CONTRASTS)[number]
type Appearance = 'light' | 'dark'

/** The baseline system layer of one appearance at one contrast level. */
function layer(appearance: Appearance, contrast: Contrast): SysDefinition {
  if (appearance === 'dark') {
    return contrast === 'high'
      ? darkHighContrastSys
      : contrast === 'medium'
        ? darkMediumContrastSys
        : darkSys
  }
  return contrast === 'high'
    ? lightHighContrastSys
    : contrast === 'medium'
      ? lightMediumContrastSys
      : lightSys
}

function appearance(): Appearance {
  return colorScheme() === 'dark'
    ? 'dark'
    : 'light'
}

/** One role of the enclosing layer: its swatch, token path and value. */
function Swatch(props: {
  role: RoleName
  contrast: Contrast
  testID: string
  onPress: () => void
}): JSX.Element {
  const md = useMaterialTheme()
  return (
    <View
      role="button"
      testID={props.testID}
      onPress={props.onPress}
      class="w-36 flex-col items-center gap-1"
    >
      <View
        class="w-full"
        style={{
          height: 88,
          borderRadius: md.sys.shape.corner.medium(),
          borderWidth: 1,
          borderColor: md.sys.color.outlineVariant(),
          backgroundColor: md.sys.color[props.role](),
        }}
      />
      <Text style={{
        ...typeStyleFrom(md, 'labelLarge'),
        color: md.sys.color.onSurface(),
        numberOfLines: 1,
      }}
      >
        {props.role}
      </Text>
      <Text style={{
        ...typeStyleFrom(md, 'labelSmall'),
        color: md.sys.color.onSurfaceVariant(),
        numberOfLines: 1,
      }}
      >
        {`md.sys.color.${props.role}`}
      </Text>
      <Text style={{
        ...typeStyleFrom(md, 'labelSmall'),
        color: md.sys.color.onSurfaceVariant(),
        numberOfLines: 1,
      }}
      >
        {md.sys.color[props.role]()}
      </Text>
      <Text style={{
        ...typeStyleFrom(md, 'labelSmall'),
        color: md.sys.color.onSurfaceVariant(),
        numberOfLines: 1,
      }}
      >
        {`${appearance()} · ${props.contrast}`}
      </Text>
    </View>
  )
}

export const playground = definePlayground(entry, {
  knobs: {
    role: choice(ROLE_NAMES, 'primary'),
    contrast: choice(CONTRASTS, 'default'),
  },
  render: (props, ctx) => (
    <MaterialThemeProvider
      reference={materialRef}
      system={layer(appearance(), props.contrast)}
    >
      <Swatch
        role={props.role}
        contrast={props.contrast}
        testID={ctx.testID}
        onPress={() => ctx.emit('onPress', props.role)}
      />
    </MaterialThemeProvider>
  ),
})
