/**
 * Test fixture for tests/components/pull-to-refresh/pull-to-refresh.test.tsx —
 * what the playground cannot hold: the CALLER's indicator slot. Each row's
 * element samples the AnimatedValue it receives (a real indicator binds styles
 * to it instead), so the pull value reaching the caller — and the transform it
 * binds — is observable headlessly. The prop combinations are driven through
 * the playground
 * (tests/components/pull-to-refresh/pull-to-refresh-playground.test.tsx).
 */

import type { AnimatedValue } from 'nsh'
import { cleanup, mount, Scroll, signal, Text, View } from 'nsh'

import { Button, PullToRefresh, useMaterialTheme } from '../../src/index'
import { BaselineTheme } from './test-theme'

function Caption(props: { testID: string, children?: unknown }) {
  return (
    <View testID={props.testID}>
      <Text>{props.children as never}</Text>
    </View>
  )
}

function List(props: { id: string }) {
  const md = useMaterialTheme()
  return (
    <View testID={props.id} class="flex-col gap-2 p-4">
      {Array.from({ length: 12 }, (_, i) => (
        <View
          class="border p-3"
          style={{
            borderRadius: md.sys.shape.corner.medium(),
            borderColor: md.sys.color.outlineVariant(),
          }}
        >
          <Text>{`Row ${i + 1}`}</Text>
        </View>
      ))}
    </View>
  )
}

/**
 * The pull value the caller's element received, sampled: a real indicator would
 * bind styles to the AnimatedValue directly (zero JS per frame), and the
 * fixture keeps it observable through the public getValue() API.
 */
function PullValue(props: { value: number }) {
  return (
    <View>
      <Text>{`pull:${Math.round(props.value)}`}</Text>
    </View>
  )
}

function PullApp() {
  const custom = signal(0)
  const customRefreshing = signal(false)
  const scaling = signal(0)
  const scalingRefreshing = signal(false)
  const customPull = signal(0)
  const scalingPull = signal(0)
  let customPullRef: AnimatedValue | undefined
  let scalingPullRef: AnimatedValue | undefined
  // Sample the peaks: a real indicator would bind styles to the AnimatedValue
  // directly (zero JS per frame); this keeps the headless observable.
  const timer = setInterval(() => {
    if (customPullRef !== undefined) {
      void customPullRef.getValue().then((v) => {
        if (v > customPull())
          customPull.set(v)
      })
    }
    if (scalingPullRef !== undefined) {
      void scalingPullRef.getValue().then((v) => {
        if (v > scalingPull())
          scalingPull.set(v)
      })
    }
  }, 16)
  cleanup(() => clearInterval(timer))
  // The demo's refresh work is manual so the tests can hold `refreshing`
  // true across a drag.

  return (
    <Scroll class="flex-1">
      <View class="flex-col gap-4 p-4">
        <View testID="pull-custom-wrap" style={{ height: 260 }}>
          <PullToRefresh
            testID="pull-custom"
            refreshLabel="Refreshing inbox"
            refreshing={customRefreshing()}
            onRefresh={() => {
              custom.update(n => n + 1)
              customRefreshing.set(true)
            }}
            indicator={(pull) => {
              customPullRef = pull
              return (
                <View
                  testID="pull-custom-indicator-content"
                  style={{
                    width: 180,
                    height: 60,
                    alignItems: 'center',
                    justifyContent: 'center',
                    gap: 4,
                  }}
                >
                  <Text>Pull to refresh</Text>
                  <PullValue value={customPull()} />
                </View>
              )
            }}
          >
            <List id="pull-custom-list" />
          </PullToRefresh>
        </View>
        <Caption testID="pull-custom-caption">
          custom:{custom()} refreshing:{customRefreshing()
            ? 'yes'
            : 'no'}
        </Caption>
        <Button
          label="Finish custom"
          variant="outlined"
          onPress={() => customRefreshing.set(false)}
          testID="pull-custom-finish"
        />

        <View testID="pull-scale-wrap" style={{ height: 260 }}>
          <PullToRefresh
            testID="pull-scale"
            refreshing={scalingRefreshing()}
            onRefresh={() => {
              scaling.update(n => n + 1)
              scalingRefreshing.set(true)
            }}
            indicator={(pull) => {
              scalingPullRef = pull
              return (
                <View
                  testID="pull-scale-indicator-content"
                  style={{
                    width: 180,
                    height: 60,
                    alignItems: 'center',
                    justifyContent: 'center',
                    gap: 4,
                    transform: [
                      {
                        scale: pull.interpolate({
                          inputRange: [0, 80],
                          outputRange: [0.6, 1],
                        }),
                      },
                    ],
                  }}
                >
                  <Text>Release to refresh</Text>
                  <PullValue value={scalingPull()} />
                </View>
              )
            }}
          >
            <List id="pull-scale-list" />
          </PullToRefresh>
        </View>
        <Caption testID="pull-scale-caption">
          scaling:{scaling()} refreshing:{scalingRefreshing()
            ? 'yes'
            : 'no'}
        </Caption>
        <Button
          label="Finish scaling"
          variant="outlined"
          onPress={() => scalingRefreshing.set(false)}
          testID="pull-scale-finish"
        />

        {/* Threshold geometry probes: nsh keeps `threshold` above the content while refreshing. */}
        {[40, 160].map(threshold => (
          <View testID={`pull-threshold-${threshold}-wrap`} style={{ height: 200 }}>
            <PullToRefresh
              testID={`pull-threshold-${threshold}`}
              refreshing
              threshold={threshold}
            >
              <View style={{ padding: 12, gap: 8 }}>
                {Array.from({ length: 8 }, (_, index) => (
                  <View
                    testID={index === 0
                      ? `pull-threshold-${threshold}-row`
                      : undefined}
                    style={{ padding: 8, borderWidth: 1, borderColor: '#49454f' }}
                  >
                    <Text>{`Threshold ${threshold} row ${index + 1}`}</Text>
                  </View>
                ))}
              </View>
            </PullToRefresh>
          </View>
        ))}
      </View>
    </Scroll>
  )
}

mount(() => (
  <BaselineTheme>
    <PullApp />
  </BaselineTheme>
))
