/**
 * Pull to refresh — the playground: a scroll area with the refresh bound to it,
 * behind its knobs. `refreshing` is the state the component starts in (the
 * caller owns it) so it remounts; the indicator slot, the threshold and the
 * disabled gate are read through the model's closures and follow live. A
 * refresh is reported, not finished: the area stays in flight until the view is
 * reloaded or the knob is flipped, as a caller that has not answered yet.
 *
 * NOTE: the scroll area needs a box of its own — a refresh needs content to
 * pull and the stage sizes a subject to its content.
 */

import { signal, Text, View } from 'nsh'
import { ContainedLoadingIndicator, PullToRefresh, typeStyleFrom, useMaterialTheme } from 'nsh-material'
import { choice, definePlayground, number, toggle } from '../kit'
import { entry } from './entry'

const INDICATORS = ['default', 'loading', 'custom'] as const

export const playground = definePlayground(entry, {
  knobs: {
    refreshing: toggle(false, { remount: true }),
    indicator: choice(INDICATORS, 'default'),
    threshold: number(80, { min: 40, max: 160, step: 10 }),
    disabled: toggle(false),
  },
  render: (props, ctx) => {
    const md = useMaterialTheme()
    const refreshing = signal(props.refreshing)
    return (
      <View style={{ width: 260, height: 320, overflow: 'hidden' }}>
        <PullToRefresh
          refreshing={refreshing()}
          onRefresh={() => {
            refreshing.set(true)
            ctx.emit('onRefresh')
          }}
          indicator={props.indicator === 'default'
            ? undefined
            : props.indicator === 'loading'
              ? () => <ContainedLoadingIndicator size={48} />
              : pull => (
                <View
                  style={{
                    height: 40,
                    alignItems: 'center',
                    justifyContent: 'center',
                    paddingLeft: 16,
                    paddingRight: 16,
                    borderRadius: 20,
                    backgroundColor: md.sys.color.primaryContainer(),
                    opacity: pull.interpolate({
                      inputRange: [0, 80],
                      outputRange: [0, 1],
                      extrapolate: 'clamp',
                    }),
                  }}
                >
                  <Text style={{
                    ...typeStyleFrom(md, 'labelLarge'),
                    color: md.sys.color.onPrimaryContainer(),
                  }}
                  >
                    Pull to refresh
                  </Text>
                </View>
              )}
          threshold={props.threshold}
          disabled={props.disabled}
          testID={ctx.testID}
        >
          <View style={{ padding: 12, gap: 8 }}>
            {Array.from({ length: 12 }, (_, index) => (
              <View
                style={{
                  borderWidth: 1,
                  borderColor: md.sys.color.outlineVariant(),
                  borderRadius: md.sys.shape.corner.small(),
                  padding: 8,
                }}
              >
                <Text
                  style={{
                    color: md.sys.color.onSurface(),
                  }}
                >
                  {`Content row ${index + 1}`}
                </Text>
              </View>
            ))}
          </View>
        </PullToRefresh>
      </View>
    )
  },
})
