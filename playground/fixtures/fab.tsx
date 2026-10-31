/**
 * Test fixture for tests/components/fab/fab.test.tsx — a screen exercising the rebuilt FAB
 * across colorways, sizes, the extended form (icon + text-only), the icon
 * contract, the disabled state and the animated forms (the controlled
 * expand/collapse and the AnimatedFab shape morph). Lives in playground/.
 */

import { Scroll, Text, View, mount, signal } from "nsh";

import {
  useCompTokens,
  AnimatedFab,
  Fab,
  type FabIcon,
  type FabSize,
  type FabVariant,
  FAB_TOKENS,
} from "../../src";
import type { FabTokenContract } from "../../src";

/** A text probe for one resolved color (spanStyle reads it via
 * `id:<id> >> text:<id>`); the resolved value rides the COLOR (the headless
 * engine does not populate span backgroundColor). Container/disabled colors of
 * an icon-only FAB are not carried by any span of the real nodes — these probes
 * bind the component's own token tree instead (fab-menu/checkbox precedent). */
function Probe(props: { id: string; color: string }) {
  return (
    <View testID={props.id}>
      <Text style={{ fontSize: 12, lineHeight: 16, color: props.color }}>{props.id}</Text>
    </View>
  );
}

function Counter(props: {
  id: string;
  colorway?: FabVariant;
  size?: FabSize;
  label?: string;
  disabled?: boolean;
  icon?: FabIcon;
  /** Renders NO icon slot (the text-only extended form). */
  noIcon?: boolean;
}) {
  const count = signal(0);
  return (
    <View style={{ flexDirection: "row", columnGap: 8, alignItems: "center" }}>
      <Fab
        variant={props.colorway}
        size={props.size}
        label={props.label}
        disabled={props.disabled}
        icon={props.noIcon ? undefined : (props.icon ?? "add")}
        accessibilityLabel={props.label ?? props.id}
        testID={`f-${props.id}`}
        onPress={() => count.update((c) => c + 1)}
      />
      <Text testID={`c-${props.id}`} style={{ fontSize: 14, lineHeight: 20, color: "#000000" }}>
        {count()}
      </Text>
    </View>
  );
}

/** The controlled expand/collapse: the FAB's own press flips `expanded`
 * (the androidx sample's behavior) and the side text reports the state. */
function ExpandCollapseRow() {
  const expanded = signal(true);
  return (
    <View style={{ flexDirection: "row", columnGap: 8, alignItems: "center" }}>
      <Fab
        size="medium"
        icon="add"
        label="Send"
        expanded={expanded()}
        testID="f-expand-collapse"
        onPress={() => expanded.update((v) => !v)}
      />
      <Text testID="c-expand-collapse" style={{ fontSize: 14, lineHeight: 20, color: "#000000" }}>
        {expanded() ? "expanded" : "collapsed"}
      </Text>
    </View>
  );
}

/** The AnimatedFab: each press toggles the circle ↔ cookie silhouette and
 * counts (the count is the only headlessly readable effect). */
function AnimatedRow() {
  const pressed = signal(0);
  const cookie = signal(false);
  return (
    <View style={{ flexDirection: "row", columnGap: 8, alignItems: "center" }}>
      <AnimatedFab
        variant="primary"
        shape={cookie() ? "cookie" : "circle"}
        icon="add"
        accessibilityLabel="Animated FAB"
        testID="f-animated"
        onPress={() => {
          pressed.update((c) => c + 1);
          cookie.update((v) => !v);
        }}
      />
      <Text testID="c-animated" style={{ fontSize: 14, lineHeight: 20, color: "#000000" }}>
        {pressed()}
      </Text>
    </View>
  );
}

function FabDemoApp() {
  // The component token tree (md.comp.fab.*) the probes below read — the
  // leaves are read inside the JSX expressions, so a theme switch re-resolves
  // them (bodies run once).
  const tokens = useCompTokens<FabTokenContract>("fab", FAB_TOKENS);
  return (
    <Scroll style={{ flex: 1, backgroundColor: "#ffffff" }}>
      <View style={{ flexDirection: "column", rowGap: 12, padding: 16 }}>
        {/* Colorways, extended so the content color is a probeable Text span
            (icon-only FABs draw no text; label color = icon color per set) */}
        <Counter id="primary" colorway="primary" label="Create" />
        <Counter id="secondary" colorway="secondary" label="Share" />
        <Counter id="tertiary" colorway="tertiary" label="Edit" />
        <Counter id="surface" colorway="surface" label="Compose" />

        {/* Sizes, icon-only (geometry/data pinned in the test via fab.json +
            the theme helpers the component resolves through) */}
        <Counter id="size-small" size="small" />
        <Counter id="size-medium" size="medium" />
        <Counter id="size-large" size="large" />
        <Counter id="size-extended" size="extended" label="Create" />
        <Counter id="size-large-labeled" size="large" label="Get started" />

        {/* Icon contract: an icon NAME (component sizes + colors it) */}
        <Counter id="icon-name" icon="edit" label="Draft" />

        {/* Text-only extended form: no icon slot (hub extended-FAB
            guidelines — extended FABs don't require an icon) */}
        <Counter id="text-only" label="Save draft" noIcon />

        {/* Disabled: press must not change the counter */}
        <Counter id="disabled" label="Create" disabled />

        {/* Animated forms: the controlled expand/collapse and the
            AnimatedFab shape morph */}
        <ExpandCollapseRow />
        <AnimatedRow />

        {/* Resolver probes — the colorway CONTAINER/state-layer rows and the
            shared disabled pair (the label spans above carry the content
            rows). */}
        <Probe id="probe-primary-container" color={tokens.primary.container()} />
        <Probe id="probe-secondary-container" color={tokens.secondary.container()} />
        <Probe id="probe-tertiary-container" color={tokens.tertiary.container()} />
        <Probe id="probe-surface-container" color={tokens.surface.container()} />
        <Probe id="probe-primary-state-layer" color={tokens.primary.stateLayer()} />
        <Probe id="probe-surface-state-layer" color={tokens.surface.stateLayer()} />
        <Probe id="probe-disabled-container" color={tokens.primary.disabledContainer()} />
        <Probe id="probe-disabled-content" color={tokens.primary.disabledContent()} />
      </View>
    </Scroll>
  );
}

mount(FabDemoApp);
