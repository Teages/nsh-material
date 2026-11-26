/**
 * Test fixture for tests/components/pull-to-refresh/pull-to-refresh.test.tsx — the wrapper over nsh's
 * native pull-to-refresh host. Rows: the platform control, the custom
 * indicator (its readout samples the AnimatedValue it receives, proving
 * the value reaches the caller), the scaling indicator (transform bound to
 * pull, plus the same readout) and the busy/disabled gating rows. Captions
 * echo the refresh state.
 */

import type { AnimatedValue } from 'nsh'
import { cleanup, mount, Scroll, signal, Text, View } from 'nsh'

import {
  Button,
  ContainedLoadingIndicator,
  PullToRefresh,
  useMaterialTheme,
} from '../../src/index'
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
 * A caption fed with a sampled pull value (see the Read pull buttons:
 * the fixture samples the AnimatedValue with its public getValue() API on
 * demand, because a real indicator would bind styles to it instead).
 */
function PullValue(props: { testID: string, value: number }) {
  return (
    <View testID={props.testID}>
      <Text>{`pull:${Math.round(props.value)}`}</Text>
    </View>
  )
}

function PullApp() {
  const basic = signal(0)
  const basicRefreshing = signal(false)
  const custom = signal(0)
  const customRefreshing = signal(false)
  const scaling = signal(0)
  const scalingRefreshing = signal(false)
  const busyRefreshing = signal(true)
  const busyCalls = signal(0)
  const disabledCalls = signal(0)
  const customPull = signal(0)
  const scalingPull = signal(0)
  let customPullRef: AnimatedValue | undefined
  let scalingPullRef: AnimatedValue | undefined
  // Sample the native pullValue peaks: a real indicator would bind styles
  // to the AnimatedValue directly (zero JS per frame); this fixture keeps
  // the headless observable by sampling the public getValue() API.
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
        <View testID="pull-basic-wrap" style={{ height: 260 }}>
          <PullToRefresh
            testID="pull-basic"
            refreshLabel="Refreshing basic"
            refreshing={basicRefreshing()}
            onRefresh={() => {
              basic.update(n => n + 1)
              basicRefreshing.set(true)
            }}
          >
            <List id="pull-basic-list" />
          </PullToRefresh>
        </View>
        <Caption testID="pull-basic-caption">
          basic:{basic()} refreshing:{basicRefreshing()
            ? 'yes'
            : 'no'}
        </Caption>
        <Button
          label="Finish basic"
          variant="outlined"
          onPress={() => basicRefreshing.set(false)}
          testID="pull-basic-finish"
        />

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
                  testID="pull-custom-indicator"
                  style={{
                    width: 180,
                    height: 60,
                    alignItems: 'center',
                    justifyContent: 'center',
                    gap: 4,
                  }}
                >
                  <Text>Pull to refresh</Text>
                  <PullValue testID="pull-custom-value" value={customPull()} />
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
        <Button
          label="Read custom pull"
          variant="outlined"
          onPress={() => {
            void customPullRef?.getValue().then(v => customPull.set(v))
          }}
          testID="pull-custom-read"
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
                  testID="pull-scale-indicator"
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
                  <PullValue testID="pull-scale-value" value={scalingPull()} />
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
        <Button
          label="Read scale pull"
          variant="outlined"
          onPress={() => {
            void scalingPullRef?.getValue().then(v => scalingPull.set(v))
          }}
          testID="pull-scale-read"
        />

        <View testID="pull-busy-wrap" style={{ height: 260 }}>
          <PullToRefresh
            testID="pull-busy"
            refreshing={busyRefreshing()}
            onRefresh={() => busyCalls.update(n => n + 1)}
          >
            <List id="pull-busy-list" />
          </PullToRefresh>
        </View>
        <Caption testID="pull-busy-caption">busy-calls:{busyCalls()}</Caption>
        <Button
          label="Finish busy"
          variant="outlined"
          onPress={() => busyRefreshing.set(false)}
          testID="pull-busy-finish"
        />

        <View testID="pull-disabled-wrap" style={{ height: 260 }}>
          <PullToRefresh
            testID="pull-disabled"
            disabled
            refreshing={false}
            onRefresh={() => disabledCalls.update(n => n + 1)}
          >
            <List id="pull-disabled-list" />
          </PullToRefresh>
        </View>
        <Caption testID="pull-disabled-caption">disabled-calls:{disabledCalls()}</Caption>

        <ContainedLoadingIndicator size={24} testID="pull-probe-loading" />
      </View>
    </Scroll>
  )
}

mount(() => (
  <BaselineTheme>
    <PullApp />
  </BaselineTheme>
))
