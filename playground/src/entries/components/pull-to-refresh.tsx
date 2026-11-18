/**
 * Pull to refresh — catalog entry. m3.material.io has no page for this topic, so
 * `spec` is empty. All five examples mount the real library
 * `PullToRefresh` (nsh's native refresh host + the androidx
 * threshold/indicator semantics): the platform control, the Material default
 * indicator chrome (the androidx PullToRefreshDefaults box), the contained
 * loading indicator drawn in the pull slot, an indicator scaled by the pull
 * value, and a fully caller-drawn indicator. Every demo also offers a button,
 * since a desktop mouse cannot pull (website/docs/scrolling.md §Pull to refresh).
 */

import type { Entry } from '../../model'

import {
  Button,
  ContainedLoadingIndicator,
  LOADING_INDICATOR_TOKENS,
  PULL_TO_REFRESH_TOKEN_NAME,
  PULL_TO_REFRESH_TOKENS,
  PullToRefresh,
  typeStyleFrom,
  useCompTokens,
  useMaterialTheme,
  withAlpha,
} from '@teages/native-shell-material'
import { signal, Text, View } from 'nsh'

function Caption(props: { testID?: string, children?: unknown }) {
  const md = useMaterialTheme()
  return (
    <View testID={props.testID}>
      <Text style={{
        ...typeStyleFrom(md, 'bodySmall'),
        color: md.sys.color.onSurfaceVariant(),
      }}
      >{props.children as never}
      </Text>
    </View>
  )
}

function Panel(props: { testID: string, children?: unknown }) {
  const md = useMaterialTheme()
  return (
    <View
      style={{
        borderRadius: md.sys.shape.corner.medium(),
        borderColor: md.sys.color.outlineVariant(),
      }}
      testID={props.testID}
      class="flex-col items-stretch gap-3 self-stretch border p-4"
    >
      {props.children as never}
    </View>
  )
}

function RowList() {
  const md = useMaterialTheme()
  return (
    <View class="flex-col gap-2 p-3">
      {Array.from({ length: 10 }, (_, i) => (
        <View
          style={{
            borderRadius: md.sys.shape.corner.small(),
            borderColor: md.sys.color.outlineVariant(),
          }}
          class="border p-2"
        >
          <Text>{`Content row ${i + 1}`}</Text>
        </View>
      ))}
    </View>
  )
}

function BasicDemo() {
  const refreshing = signal(false)
  const refreshes = signal(0)
  return (
    <Panel testID="demo-pull-basic">
      <View style={{
        height: 220,
        borderWidth: 1,
        borderColor: 'transparent',
        borderRadius: 12,
        overflow: 'hidden',
      }}
      >
        <PullToRefresh
          testID="demo-pull-basic-area"
          refreshing={refreshing()}
          onRefresh={() => {
            refreshes.update(n => n + 1)
            refreshing.set(true)
          }}
        >
          <RowList />
        </PullToRefresh>
      </View>
      <Caption testID="demo-pull-basic-caption">
        Refreshes: {refreshes()} · {refreshing()
          ? 'refreshing'
          : 'idle'}
      </Caption>
      <View class="flex-row gap-2">
        <Button
          label="Refresh"
          variant="tonal"
          onPress={() => {
            refreshes.update(n => n + 1)
            refreshing.set(true)
          }}
          testID="demo-pull-basic-trigger"
        />
        <Button
          label="Finish"
          variant="outlined"
          onPress={() => refreshing.set(false)}
          testID="demo-pull-basic-finish"
        />
      </View>
    </Panel>
  )
}

function MaterialDefaultDemo() {
  const refreshing = signal(false)
  const refreshes = signal(0)
  return (
    <Panel testID="demo-pull-default">
      <View style={{
        height: 220,
        borderWidth: 1,
        borderColor: 'transparent',
        borderRadius: 12,
        overflow: 'hidden',
      }}
      >
        <PullToRefresh
          testID="demo-pull-default-area"
          refreshing={refreshing()}
          onRefresh={() => {
            refreshes.update(n => n + 1)
            refreshing.set(true)
          }}
        >
          <RowList />
        </PullToRefresh>
      </View>
      <Caption testID="demo-pull-default-caption">
        Refreshes: {refreshes()} · the Material default indicator (40dp surfaceContainerHigh, level 2) follows the pull
      </Caption>
      <View class="flex-row gap-2">
        <Button
          label="Refresh"
          variant="tonal"
          onPress={() => {
            refreshes.update(n => n + 1)
            refreshing.set(true)
          }}
          testID="demo-pull-default-trigger"
        />
        <Button
          label="Finish"
          variant="outlined"
          onPress={() => refreshing.set(false)}
          testID="demo-pull-default-finish"
        />
      </View>
    </Panel>
  )
}

function LoadingIndicatorDemo() {
  const refreshing = signal(false)
  const refreshes = signal(0)
  // PullToRefreshDefaults.LoadingIndicator: the contained indicator lives in
  // the slot (LoadingIndicatorTokens 48dp, primaryContainer /
  // onPrimaryContainer, Level0) and IndicatorBox pulls it from the top by
  // `distanceFraction × maxDistance − size`.
  const pullTokens = useCompTokens(PULL_TO_REFRESH_TOKEN_NAME, PULL_TO_REFRESH_TOKENS)
  const loadTokens = useCompTokens('loadingIndicator', LOADING_INDICATOR_TOKENS)
  return (
    <Panel testID="demo-pull-indicator">
      <View style={{ height: 220, borderRadius: 12, overflow: 'hidden' }}>
        <PullToRefresh
          testID="demo-pull-indicator-area"
          refreshing={refreshing()}
          onRefresh={() => {
            refreshes.update(n => n + 1)
            refreshing.set(true)
          }}
          indicator={(pull) => {
            const size = loadTokens.container.width()
            const maxDistance = pullTokens.indicator.maxDistance()
            const settled = maxDistance - size
            return (
              <View
                testID="demo-pull-indicator-spinner"
                accessibilityElementsHidden
                importantForAccessibility="no-hide-descendants"
                style={{
                  pointerEvents: 'none',
                  position: 'absolute',
                  top: 0,
                  width: size,
                  height: size,
                  alignItems: 'center',
                  justifyContent: 'center',
                  opacity: refreshing()
                    ? 1
                    : pull.interpolate({
                        inputRange: [0, 1],
                        outputRange: [0, 1],
                        extrapolate: 'clamp',
                      }),
                  transform: [
                    {
                      translateY: refreshing()
                        ? settled
                        : pull.interpolate({
                            inputRange: [0, maxDistance],
                            outputRange: [-size, settled],
                          }),
                    },
                  ],
                }}
              >
                <ContainedLoadingIndicator size={size} />
              </View>
            )
          }}
        >
          <RowList />
        </PullToRefresh>
      </View>
      <Caption testID="demo-pull-indicator-caption">
        Refreshes: {refreshes()} · {refreshing()
          ? 'refreshing'
          : 'idle'}
      </Caption>
      <View class="flex-row gap-2">
        <Button
          label="Refresh"
          variant="tonal"
          onPress={() => {
            refreshes.update(n => n + 1)
            refreshing.set(true)
          }}
          testID="demo-pull-indicator-trigger"
        />
        <Button
          label="Finish"
          variant="outlined"
          onPress={() => refreshing.set(false)}
          testID="demo-pull-indicator-finish"
        />
      </View>
    </Panel>
  )
}

function ScalingDemo() {
  const md = useMaterialTheme()
  const refreshing = signal(false)
  const refreshes = signal(0)
  return (
    <Panel testID="demo-pull-scale">
      <View style={{ height: 220, borderRadius: 12, overflow: 'hidden' }}>
        <PullToRefresh
          testID="demo-pull-scale-area"
          refreshing={refreshing()}
          onRefresh={() => {
            refreshes.update(n => n + 1)
            refreshing.set(true)
          }}
          indicator={pull => (
            <View
              testID="demo-pull-scale-indicator"
              style={{
                width: 160,
                height: 44,
                alignItems: 'center',
                justifyContent: 'center',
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
              <Text
                style={{
                  color: pull.interpolate({
                    inputRange: [0, 80],
                    outputRange: [
                      withAlpha(md.sys.color.primary(), 0),
                      md.sys.color.primary(),
                    ],
                  }),
                }}
              >
                Pull to refresh
              </Text>
            </View>
          )}
        >
          <RowList />
        </PullToRefresh>
      </View>
      <Caption testID="demo-pull-scale-caption">
        Refreshes: {refreshes()} · the indicator scales 0.6 → 1 as the pull reaches 80dp
      </Caption>
      <View class="flex-row gap-2">
        <Button
          label="Refresh"
          variant="tonal"
          onPress={() => {
            refreshes.update(n => n + 1)
            refreshing.set(true)
          }}
          testID="demo-pull-scale-trigger"
        />
        <Button
          label="Finish"
          variant="outlined"
          onPress={() => refreshing.set(false)}
          testID="demo-pull-scale-finish"
        />
      </View>
    </Panel>
  )
}

function CustomIndicatorDemo() {
  const md = useMaterialTheme()
  const refreshing = signal(false)
  const refreshes = signal(0)
  return (
    <Panel testID="demo-pull-custom">
      <View style={{ height: 220, borderRadius: 12, overflow: 'hidden' }}>
        <PullToRefresh
          testID="demo-pull-custom-area"
          refreshing={refreshing()}
          onRefresh={() => {
            refreshes.update(n => n + 1)
            refreshing.set(true)
          }}
          indicator={pull => (
            <View
              testID="demo-pull-custom-indicator"
              style={{
                flexDirection: 'row',
                alignItems: 'center',
                gap: 8,
                paddingHorizontal: 12,
                height: 40,
                borderRadius: 20,
                backgroundColor: md.sys.color.primaryContainer(),
                opacity: pull.interpolate({
                  inputRange: [0, 40],
                  outputRange: [0, 1],
                }),
                transform: [
                  {
                    translateY: pull.interpolate({
                      inputRange: [0, 80],
                      outputRange: [-12, 0],
                    }),
                  },
                ],
              }}
            >
              <Text style={{
                color: md.sys.color.onPrimaryContainer(),
              }}
              >⟳ Custom indicator
              </Text>
            </View>
          )}
        >
          <RowList />
        </PullToRefresh>
      </View>
      <Caption testID="demo-pull-custom-caption">
        Refreshes: {refreshes()} · the caller draws the pill and follows pullValue
      </Caption>
      <View class="flex-row gap-2">
        <Button
          label="Refresh"
          variant="tonal"
          onPress={() => {
            refreshes.update(n => n + 1)
            refreshing.set(true)
          }}
          testID="demo-pull-custom-trigger"
        />
        <Button
          label="Finish"
          variant="outlined"
          onPress={() => refreshing.set(false)}
          testID="demo-pull-custom-finish"
        />
      </View>
    </Panel>
  )
}

export const entry: Entry = {
  id: 'pull-to-refresh',
  section: 'components',
  group: 'Communication',
  title: 'Pull to refresh',
  description: 'Pull to refresh lets people reload content by dragging it down.',
  spec: '',
  catalogOnly: true,
  examples: [
    {
      id: 'basic',
      title: 'Basic',
      source: 'catalog',
      Demo: BasicDemo,
    },
    {
      id: 'material-default-indicator',
      title: 'Material default indicator',
      source: 'catalog',
      Demo: MaterialDefaultDemo,
    },
    {
      id: 'with-loading-indicator',
      title: 'With loading indicator',
      source: 'catalog',
      Demo: LoadingIndicatorDemo,
    },
    {
      id: 'scaling',
      title: 'Scaling',
      source: 'catalog',
      Demo: ScalingDemo,
    },
    {
      id: 'custom-indicator',
      title: 'Custom indicator',
      source: 'catalog',
      Demo: CustomIndicatorDemo,
    },
  ],
}
