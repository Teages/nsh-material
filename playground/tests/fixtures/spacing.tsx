/**
 * Fixture for `tests/foundation/spacing.test.tsx` — the spacing scale as REAL
 * layout, measured through `onLayout` (the only headless observable of a
 * view's geometry: the engine exposes no frame read, see src/CONVENTIONS.md
 * engine ruling 3).
 *
 * `spacing()` answers from the library's own design data
 * (src/foundation/theme/tokens/spacing.json): the numbers are CONSTANTS, so a length
 * cannot change with an appearance or a scope. What still needs proving is
 * that the number reaches the engine's layout, which is why every bar below is
 * measured back into a caption.
 *
 * A second, independent assertion keeps the measurement honest: another
 * token has another width, so a caption that cannot tell them apart fails.
 *
 * Every caption reads `<id> <points>` so each is a unique text selector.
 */

import type { SpacingToken } from '@teages/native-shell-material'

import {
  Button,
  extendSys,
  MaterialThemeProvider,
  spacing,
  SPACING_TOKENS,
  spacingFrom,

  typeStyleFrom,
  useMaterialTheme,
  useMaterialThemeSource,
} from '@teages/native-shell-material'
import { mount, Scroll, signal, Text, View } from 'nsh'
import { BaselineTheme } from '../../src/baseline-theme'

/** The toggle cycles between two tokens with clearly different sizes. */
const PICK: SpacingToken[] = ['space200', 'space700']

/**
 * A nested theme scope that overrides one measurement row; the bar reads it
 * through `spacingFrom` inside a real style, measured back through onLayout
 * — an override reaches the engine's layout, not just a resolver.
 */
function ScopedBar() {
  const md = useMaterialTheme()
  const width = signal(0)
  return (
    <>
      <View
        testID="sp-scoped-400"
        style={{
          height: spacing('space50'),
          width: spacingFrom(md, 'space400'),
          backgroundColor: md.sys.color.primary(),
        }}
        onLayout={bounds => width.set(Math.round(bounds.size.width))}
      />
      <Text testID="sp-scoped-400-caption">{`sp-scoped-400 ${width()}`}</Text>
    </>
  )
}

function SpacingFixtureApp() {
  const md = useMaterialTheme()
  const parent = useMaterialThemeSource()
  // Each measurement is its own signal: onLayout writes, the caption reads.
  const bar400 = signal(0)
  const bar200 = signal(0)
  const padded = signal(0)
  const plain = signal(0)
  const helperBar = signal(0)
  const picked = signal(0)
  const toggledBar = signal(0)

  return (
    <Scroll style={{ flex: 1 }} contentClass="flex-col gap-3 p-4">
      {/* The token as a width in a style object. */}
      <View
        testID="sp-bar-400"
        style={{
          height: spacing('space50'),
          width: spacing('space400'),
          backgroundColor: md.sys.color.primary(),
        }}
        onLayout={bounds => bar400.set(Math.round(bounds.size.width))}
      />
      <Text testID="sp-bar-400-caption">{`sp-bar-400 ${bar400()}`}</Text>

      {/* Negative control for the measurement above: another token, another
          width — an assertion that cannot tell them apart proves nothing. */}
      <View
        testID="sp-bar-200"
        style={{
          height: spacing('space50'),
          width: spacing('space200'),
          backgroundColor: md.sys.color.primary(),
        }}
        onLayout={bounds => bar200.set(Math.round(bounds.size.width))}
      />
      <Text testID="sp-bar-200-caption">{`sp-bar-200 ${bar200()}`}</Text>

      {/* The token as PADDING around identical content: the measured
          difference is 2 x space100 = the token. */}
      <View class="flex-row items-start">
        <View
          testID="sp-pad-100"
          style={{
            padding: spacing('space100'),
          }}
          onLayout={bounds => padded.set(Math.round(bounds.size.width))}
        >
          <Text style={typeStyleFrom(md, 'labelMedium')}>x</Text>
        </View>
        <View testID="sp-pad-0" onLayout={bounds => plain.set(Math.round(bounds.size.width))}>
          <Text style={typeStyleFrom(md, 'labelMedium')}>x</Text>
        </View>
      </View>
      <Text testID="sp-pad-diff-caption">{`sp-pad-diff ${padded() - plain()}`}</Text>

      {/* Another token, another laid-out width (space600 = 48 pt). */}
      <View
        testID="sp-style-600"
        style={{
          height: spacing('space50'),
          width: spacing('space600'),
          backgroundColor: md.sys.color.primary(),
        }}
        onLayout={bounds => helperBar.set(Math.round(bounds.size.width))}
      />
      <Text testID="sp-style-600-caption">{`sp-style-600 ${helperBar()}`}</Text>

      {/* The token NAME switched after mount: the style re-evaluates on the
          signal, so the same view re-lays out at the other length. */}
      <View
        testID="sp-toggle-bar"
        style={{
          height: spacing('space50'),
          width: spacing(PICK[picked()]),
          backgroundColor: md.sys.color.primary(),
        }}
        onLayout={bounds => toggledBar.set(Math.round(bounds.size.width))}
      />
      <Text testID="sp-toggle-caption">{`sp-toggle ${toggledBar()}`}</Text>
      <Button
        label="toggle token"
        testID="sp-toggle"
        onPress={() => picked.update(index => (index + 1) % PICK.length)}
      />

      {/* The SCOPED read: the same space400 default above is 32, this provider
          overrides md.sys.measurement.space400 to 20 — the laid-out bar must
          measure 20. */}
      <MaterialThemeProvider
        reference={parent.reference()}
        system={extendSys(parent.system(), {
          measurement: { space400: 20 },
        })}
        components={parent.components()}
      >
        <ScopedBar />
      </MaterialThemeProvider>

      {/* The plain numbers (no layout involved), one caption per official
          token: the whole scale through a mounted component. */}
      <Text testID="sp-helper-caption">{`sp-helper ${spacing('space200')}`}</Text>
      <Each of={SPACING_TOKENS} key={row => row.name}>
        {row => (
          <Text testID={`sp-value-${row().name}`}>
            {`sp-helper-${row().name} ${spacing(row().name)}`}
          </Text>
        )}
      </Each>
    </Scroll>
  )
}

mount(() => (
  <BaselineTheme>
    <SpacingFixtureApp />
  </BaselineTheme>
))
