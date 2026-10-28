/**
 * Test fixture for src/md3/top-app-bar.test.tsx — a screen exercising the
 * rebuilt TopAppBar family: the leading-action positive control, per-size
 * title/subtitle typography, the center-aligned configuration, the
 * caller-controlled collapse cycle (a demo-owned AnimatedValue drives the
 * bar's `scrollValue` through the same path a real Scroll would), and the
 * resolver probes. Lives at the repo root (like floating-toolbar.demo.tsx)
 * so the bundler applies the app's nsh.json theme when tests open it.
 *
 * COLOR PROBES — EVIDENCE BOUNDARY + DEAD MECHANISM (coordinator ruling):
 * the probe Texts bind `topAppBarColors` — the component's own resolver —
 * so they verify the RESOLVER's values and reactivity only, NOT the real
 * bar containers' rendered visuals. The headless engine NEVER populates
 * span backgroundColor (dead mechanism), so every probed color is encoded
 * as a probe Text COLOR, queried as `id:<id> >> text:<id>`. The TITLE and
 * SUBTITLE texts are real spans of the real component: spanStyle
 * assertions against `text:<title>` DO read the rendered component.
 * Container pixels, the bar frames (64/112/136/120/152dp), the scroll
 * tint interpolation and the box-shadow flip remain pending the CDP
 * runtime verification wave (docs/tokens.md).
 *
 * The collapse phase flip (LayoutAnimation spring) changes the title's
 * TYPESCALE (headline/36-line → title-large/28-line) — observable via
 * spanStyle; the poll drives it from the demo's AnimatedValue (set by the
 * scroll-down/up buttons), so the test never needs a real Scroll.
 */

import { Scroll, Text, View, createAnimatedValue, mount, signal } from "nsh";

import { IconButton } from "./src/md3/button";
import { TopAppBar, topAppBarColors } from "./src/md3/top-app-bar";

/** A text probe for one resolved color (spanStyle reads it via
 * `id:<id> >> text:<id>`). Colors are carried as the TEXT color (the
 * dead-mechanism rule); every probed row resolves to a fill by data
 * (pinned by the data test), so no fallback is needed. */
function Probe(props: { id: string; color: string }) {
  return (
    <View testID={props.id}>
      <Text style={{ fontSize: 12, lineHeight: 16, color: props.color }}>{props.id}</Text>
    </View>
  );
}

function TopAppBarDemoApp() {
  // The leading/actions presses echo here (the positive control).
  const presses = signal(0);
  // The caller-owned scroll value — a real Scroll's scrollValue stands in
  // for the demo (the component reads it through the same API).
  const scroll = createAnimatedValue(0);

  const controlStyle = { padding: 8, backgroundColor: "#eeeeee" };
  const controlText = { fontSize: 14, lineHeight: 20, color: "#000000" };

  return (
    <Scroll style={{ flex: 1, backgroundColor: "#ffffff" }}>
      <View style={{ flexDirection: "column", rowGap: 12, padding: 16 }}>
        {/* Controls: the positive-control menu button + the scroll driver
            for the collapse-capable bar below. */}
        <View role="button" testID="tab-menu" onPress={() => presses.update((n) => n + 1)} style={controlStyle}>
          <Text testID="tab-menu-label" style={controlText}>Menu</Text>
        </View>
        <Text testID="c-presses" style={controlText}>{`Presses: ${presses()}`}</Text>
        <View role="button" testID="tab-scroll-down" onPress={() => scroll.set(200)} style={controlStyle}>
          <Text style={controlText}>Scroll down</Text>
        </View>
        <View role="button" testID="tab-scroll-up" onPress={() => scroll.set(0)} style={controlStyle}>
          <Text style={controlText}>Scroll up</Text>
        </View>

        {/* LARGE flexible bar with a subtitle (152dp): the collapse-capable
            one — its title type drops display-small → title-large when
            collapsed. Its leading IconButton is the positive control. */}
        <TopAppBar
          title="Your trip"
          subtitle="Pack light"
          size="large"
          collapseOnScroll
          scrollValue={scroll}
          leading={
            <IconButton
              variant="standard"
              icon="arrow-back"
              onPress={() => presses.update((n) => n + 1)}
              testID="tab-back"
            />
          }
          actions={[<IconButton variant="standard" icon="more-vert" testID="tab-large-more" />]}
          testID="tab-large"
        />

        {/* SMALL bar (64dp) with an element leading + actions. */}
        <TopAppBar
          title="Library"
          leading={
            <IconButton
              variant="standard"
              icon="menu"
              onPress={() => presses.update((n) => n + 1)}
              testID="tab-small-menu"
            />
          }
          actions={[<IconButton variant="standard" icon="search" testID="tab-small-search" />]}
          testID="tab-small"
        />

        {/* SMALL bar WITH a subtitle (stays 64dp; label-medium subtitle). */}
        <TopAppBar title="Inbox" subtitle="3 unread" testID="tab-inbox" />

        {/* MEDIUM flexible bar with a subtitle (136dp). */}
        <TopAppBar title="Collections" subtitle="Curated for you" size="medium" testID="tab-medium" />

        {/* SMALL center-aligned bar with NAME slots (leading arrow-back at
            24dp on-surface; a decorative trailing icon at on-surface-
            variant — the icon-contract name path). */}
        <TopAppBar title="Expressive" centerAligned leading="arrow-back" actions={["search"]} testID="tab-center" />

        {/* Resolver probes (see the header — encoded as text colors). */}
        <Probe id="probe-container" color={topAppBarColors().container} />
        <Probe id="probe-scrolled" color={topAppBarColors({ scrolled: true }).container} />
        <Probe id="probe-title" color={topAppBarColors().title} />
        <Probe id="probe-subtitle" color={topAppBarColors().subtitle} />
        <Probe id="probe-leading" color={topAppBarColors().leadingIcon} />
        <Probe id="probe-trailing" color={topAppBarColors().trailingIcon} />
      </View>
    </Scroll>
  );
}

mount(TopAppBarDemoApp);
