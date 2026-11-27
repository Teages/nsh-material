/**
 * Color roles — the playground: one role as its light and its dark value side
 * by side. Each column is an explicit baseline provider for that appearance,
 * so the two values cannot drift with the stage's scheme and each column reads
 * the same role through its own layer. `contrast` picks which baseline level
 * both columns show.
 */

import type { JSX } from 'nsh'
import type { RoleName, SysDefinition } from 'nsh-material'

import { Text, View } from 'nsh'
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

/** One appearance's value of the role, read inside that appearance's scope. */
function Column(props: {
  role: RoleName
  appearance: Appearance
  testID: string
  onPress: () => void
}): JSX.Element {
  const md = useMaterialTheme()
  return (
    <View
      role="button"
      testID={props.testID}
      onPress={props.onPress}
      class="w-32 flex-col items-center gap-1"
    >
      <View
        class="w-full"
        style={{
          height: 72,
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
        {props.appearance}
      </Text>
      <Text style={{
        ...typeStyleFrom(md, 'labelSmall'),
        color: md.sys.color.onSurfaceVariant(),
        numberOfLines: 1,
      }}
      >
        {md.sys.color[props.role]()}
      </Text>
    </View>
  )
}

/** The role's two values: a labeled column per appearance. */
function Pair(props: {
  role: RoleName
  contrast: Contrast
  testID: string
  onPress: (appearance: Appearance) => void
}): JSX.Element {
  const md = useMaterialTheme()
  return (
    <View testID={props.testID} class="flex-col items-center gap-2">
      <Text style={{
        ...typeStyleFrom(md, 'titleSmall'),
        color: md.sys.color.onSurface(),
        numberOfLines: 1,
      }}
      >
        {props.role}
      </Text>
      <View class="flex-row items-start gap-3">
        <MaterialThemeProvider reference={materialRef} system={layer('light', props.contrast)}>
          <Column
            role={props.role}
            appearance="light"
            testID={`${props.testID}-light`}
            onPress={() => props.onPress('light')}
          />
        </MaterialThemeProvider>
        <MaterialThemeProvider reference={materialRef} system={layer('dark', props.contrast)}>
          <Column
            role={props.role}
            appearance="dark"
            testID={`${props.testID}-dark`}
            onPress={() => props.onPress('dark')}
          />
        </MaterialThemeProvider>
      </View>
      <Text style={{
        ...typeStyleFrom(md, 'labelSmall'),
        color: md.sys.color.onSurfaceVariant(),
      }}
      >
        {`${props.contrast} contrast`}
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
    <Pair
      role={props.role}
      contrast={props.contrast}
      testID={ctx.testID}
      onPress={appearance => ctx.emit('onPress', `${props.role} ${appearance}`)}
    />
  ),
})
