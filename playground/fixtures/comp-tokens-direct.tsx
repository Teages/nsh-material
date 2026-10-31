/**
 * Direct `useCompTokens<Contract>(defaults)` fixture.
 *
 * This is the user-facing shape: a component owns a plain defaults object and
 * reads it through ONE public call — no definition wrapper, no registration,
 * no provider change required. Every probe below is a real mounted read:
 *
 * - anonymous defaults resolve their literals AND their `ref`/`sys` references
 *   in the nearest theme scope (the reference default `accent` follows the
 *   provider's scheme);
 * - the defaults object is the identity, so the same module-level constant is
 *   cached per scope and two calls in one body return the SAME node;
 * - an inline defaults literal is a distinct anonymous definition, so two
 *   inline components cannot alias each other;
 * - the OPTIONAL name adds a `comp.<name>` override address, but the values do
 *   not depend on it: the app registers `{ comp: { card: CARD_DEFAULTS } }`
 *   and the component passes "card"; both read the same node;
 * - whole-object reads (`md.sys.color()`, `md.ref.palette()`) aggregate the
 *   effective object, and the aggregate agrees with the field reads.
 *
 * The fixture is compact on purpose: the headless engine silently truncates an
 * oversized mount, so several values share one Text.
 */

import { mount, signal, Text, View } from "nsh";
import type { ColorValue, LengthValue, TextStyle } from "nsh";

import {
  Button,
  createColorScheme,
  defineMaterialTheme,
  MaterialThemeProvider,
  tokenPath,
  useCompTokens,
} from "../../src";
import type { BaseTheme, ComponentDefaults, TokenNode } from "../../src";

const INNER = createColorScheme("#ff0000");
const OUTER = createColorScheme("#6750a4");
const NEXT = createColorScheme("#00ff00");

/** The contract from the original request: nsh platform value types, and one
 * object-valued token whose fields are read independently. */
interface CardToken {
  paddingX: LengthValue;
  paddingY: LengthValue;
  backgroundColor: ColorValue;
  accent: ColorValue;
  title: { fontFamily: string; fontWeight: TextStyle["fontWeight"] };
  maybe?: { label: string };
}

/** The definition: literal values plus a `sys` reference. Plain data — no
 * wrapper. The module-level const is the stable identity. */
const CARD_DEFAULTS: ComponentDefaults<CardToken> = {
  paddingX: 8,
  paddingY: 12,
  backgroundColor: "#aaaaaa",
  accent: (md: BaseTheme) => md.sys.color.primary,
  title: { fontFamily: "Direct Sans", fontWeight: "500" },
  // An optional token is DECLARED absent with `undefined`; its handle exists and
  // its read (and every child read) is undefined.
  maybe: undefined,
};

/** The app registers the SAME defaults under `comp.card` (the registration key
 * is the namespace name the component passes below). */
const app = defineMaterialTheme({ comp: { card: CARD_DEFAULTS } });

/** The object-valued token is passed DOWN as a node: the consumer reads it
 * where it renders, so it stays a live reference. */
function TitleProbe(props: { label: string; node: TokenNode<CardToken["title"]> }) {
  return (
    <Text testID={`fx-direct-${props.label}`}>
      {`${props.label} ${props.node.fontWeight()}/${props.node().fontFamily}`}
    </Text>
  );
}

/** Anonymous: values without any name or registration. */
function AnonymousProbe() {
  const md = useCompTokens<CardToken>(CARD_DEFAULTS);
  // Both calls resolve to the SAME cached tree for this (scope, defaults).
  const again = useCompTokens<CardToken>(CARD_DEFAULTS);
  return (
    <View class="flex-col">
      <Text testID="fx-direct-anon">
        {`anon ${md.paddingX()}/${md.paddingY()}/${md.backgroundColor()}/${md.accent()}`}
      </Text>
      <Text testID="fx-direct-anon-title">
        {`anon title ${md.title.fontWeight()}/${md.title().fontFamily} maybe ${
          md.maybe.label?.() ?? "none"
        } path ${tokenPath(md.title)}`}
      </Text>
      <Text testID="fx-direct-anon-identity">
        {`anon identity ${md.title === again.title} ${md === again}`}
      </Text>
      <TitleProbe label="anon passed" node={md.title} />
    </View>
  );
}

/** Named: the same defaults object with the `comp.card` override address, read
 * through the component's own call. */
function NamedProbe(props: { prefix: string }) {
  const md = useCompTokens<CardToken>(CARD_DEFAULTS, "card");
  const theme = app.useTheme();
  return (
    <View class="flex-col">
      <Text testID={`fx-direct-${props.prefix}`}>
        {`${props.prefix} ${md.title.fontWeight()}/${md.accent()}/${theme.comp.card.title.fontWeight()}`}
      </Text>
      <Text testID={`fx-direct-${props.prefix}-identity`}>
        {`${props.prefix} identity ${theme.comp.card.title === md.title} path ${tokenPath(
          md.title,
        )}`}
      </Text>
    </View>
  );
}

/** The ORIGINAL request shape: an inline defaults literal with the contract as
 * the type parameter, mounted directly. */
function LiteralProbe() {
  const md = useCompTokens<CardToken>({
    paddingX: 4,
    paddingY: 6,
    backgroundColor: "#eeeeee",
    accent: "#000000",
    title: { fontFamily: "Literal Sans", fontWeight: "700" },
  });
  return (
    <Text testID="fx-direct-literal">
      {`literal ${md.paddingX()}/${md.paddingY()}/${md.title.fontWeight()}/${md.title().fontFamily}`}
    </Text>
  );
}

/** Two inline anonymous definitions with the same keys, different values: the
 * defaults object identity keeps them apart (no first-consumer aliasing). */
function InlineProbe() {
  const one = useCompTokens<{ value: number }>({ value: 1 });
  const two = useCompTokens<{ value: number }>({ value: 2 });
  return <Text testID="fx-direct-inline">{`inline ${one.value()}/${two.value()}`}</Text>;
}

/** Whole-object reads: the aggregate and the field read one resolved value. */
function GroupProbe() {
  const md = app.useTheme();
  const colors = md.sys.color();
  const palette = md.ref.palette();
  const type = md.sys.type.bodyLarge();
  return (
    <Text testID="fx-direct-group">
      {`group ${colors.primary}/${palette.primary40}/${type.fontWeight} ${
        colors.primary === md.sys.color.primary() && palette.primary40 === md.ref.palette.primary40()
      } keys ${Object.keys(colors).length > 20}/${Object.keys(palette).length > 20}`}
    </Text>
  );
}

/** Counts reference evaluations (see LazyProbe): a repeatable probe that
 * building/reaching nodes is free and only a CALL evaluates a default. */
let lazyEvals = 0;
const LAZY_DEFAULTS = {
  ref: (md: BaseTheme) => {
    lazyEvals += 1;
    return md.sys.color.primary;
  },
  title: { label: "lazy" },
};

function LazyProbe() {
  const md = useCompTokens(LAZY_DEFAULTS);
  const report = signal("lazy pending");
  const probe = () => {
    lazyEvals = 0;
    // 100 builds and 100 child reaches must evaluate nothing.
    for (let index = 0; index < 100; index += 1) {
      const node = md.title;
      void node.label;
      void md.ref;
    }
    const built = lazyEvals;
    const value = md.ref();
    report.set(`lazy ${built}/${lazyEvals} ${value !== undefined}`);
  };
  return (
    <View class="flex-col">
      <Text testID="fx-direct-lazy-report">{report()}</Text>
      <Button testID="fx-direct-lazy" label="lazy" onPress={probe} />
    </View>
  );
}

/** A nearer override is added/removed reactively: the same nodes re-resolve. */
function ReactiveSection() {
  const overrideOn = signal(false);
  return (
    <View class="flex-col">
      <app.Provider
        scheme={NEXT}
        overrides={overrideOn() ? { comp: { card: { title: { fontWeight: 700 } } } } : undefined}
      >
        <NamedProbe prefix="toggle" />
      </app.Provider>
      <app.Provider scheme={NEXT}>
        <AnonymousProbe />
      </app.Provider>
      <Button
        testID="fx-direct-toggle"
        label="toggle"
        onPress={() => overrideOn.set(!overrideOn())}
      />
    </View>
  );
}

function App() {
  return (
    <View class="flex-col gap-2">
      {/* No registration at all. */}
      <MaterialThemeProvider scheme={INNER}>
        <AnonymousProbe />
      </MaterialThemeProvider>

      <app.Provider scheme={OUTER}>
        <NamedProbe prefix="base" />
        <app.Provider overrides={{ comp: { card: { title: { fontWeight: 700 } } } }}>
          <NamedProbe prefix="ov" />
        </app.Provider>
      </app.Provider>

      <app.Provider
        overrides={{ sys: { color: { primary: "#123456" } }, ref: { palette: { primary40: "#654321" } } }}
      >
        <GroupProbe />
      </app.Provider>

      <LiteralProbe />
      <InlineProbe />
      <ReactiveSection />
      <LazyProbe />
    </View>
  );
}

mount(App);
