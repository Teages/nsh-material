/**
 * Component-token fixture for `tests/foundation/component-tokens.test.tsx`.
 *
 * Proves the whole chain on Button: a component owns its token definition, an
 * app registers it to get `md.comp.button.*` in its type, a theme overrides ONE
 * leaf, and the component paints what the app reads.
 *
 * Node budget note: the headless engine truncates an oversized mount silently,
 * so this fixture stays deliberately small (see the note in
 * ./material-theme-overrides.tsx).
 */

import { mount, Text, View } from "nsh";
import type { ColorValue, LengthValue, TextStyle } from "nsh";

import {
  Button,
  BUTTON_TOKENS,
  createColorScheme,
  defineMaterialTheme,
  derive,
  MaterialThemeProvider,
  tokenPath,
  useCompTokens,
  withAlpha,
} from "../../src";
import type { ButtonTokenContract, ComponentDefaults, ComponentTokenTree } from "../../src";

/** The app's theme: Button registered, so `md.comp.button` exists (and the
 * multi-component case lives in ./component-tokens-card.tsx). */
const app = defineMaterialTheme<{ button: ButtonTokenContract }>({
  comp: { button: BUTTON_TOKENS },
});

const INNER = createColorScheme("#ff0000");
const GREEN = "#00ff00";

/** An EXPLICIT-CONTRACT component (the recommended shape for new components):
 * the `ComponentDefaults<StatusToken>` annotation is the public contract in
 * nsh's own value types, and the defaults still use all three forms — literal,
 * reference, derivation. */
interface StatusToken {
  paddingX: LengthValue;
  backgroundColor: ColorValue;
  title: { fontFamily: string; fontWeight: TextStyle["fontWeight"] };
  accent: ColorValue;
  muted: ColorValue;
}

const STATUS_TOKENS: ComponentDefaults<StatusToken> = {
  paddingX: 8,
  backgroundColor: "#aaaaaa",
  title: { fontFamily: "Fixture Sans", fontWeight: "500" },
  accent: (md) => md.sys.color.primary,
  muted: derive((md) => withAlpha(md.sys.color.onSurface(), 0.38)),
};

/** Compile-time only (never executed): the explicit contract keeps the PUBLIC
 * types broad — `fontWeight` is the platform field type, not the literal
 * `"500"` the defaults happen to use — and a wrong default is still rejected. */
export function statusContractTypes() {
  const typeOnly = (md: ComponentTokenTree<StatusToken>) => {
    const weight: TextStyle["fontWeight"] = md.title.fontWeight();
    const pad: LengthValue = md.paddingX();
    const accent: ColorValue = md.accent();
    return [weight, pad, accent];
  };
  const badDefaults = () => {
    const bad: ComponentDefaults<StatusToken> = {
      paddingX: 8,
      // @ts-expect-error a default must be a ColorValue (or derive/reference to one)
      backgroundColor: 12,
      title: { fontFamily: "Fixture Sans", fontWeight: "500" },
      accent: (md) => md.sys.color.primary,
      muted: derive((md) => withAlpha(md.sys.color.onSurface(), 0.38)),
    };
    return bad;
  };
  return [typeOnly, badDefaults] as const;
}

/** Reads the contract component's own tokens (unregistered: defaults only;
 * the name keeps the `comp.status.*` paths while nothing is registered). */
function StatusProbe() {
  const md = useCompTokens<StatusToken>("status", STATUS_TOKENS);
  return (
    <Text testID="fx-status">{`status ${md.accent()} ${md.muted()} ${
      md.title.fontWeight()
    } ${md.paddingX()}`}</Text>
  );
}

/** What the app reads for the registered component (+ the leaf path). */
function Probe(props: { prefix: string }) {
  const md = app.useTheme();
  return (
    <View class="flex-col">
      <Button testID={`fx-${props.prefix}-button`} label={`${props.prefix} button`} />
      <Text testID={`fx-${props.prefix}-content`}>
        {`${props.prefix} content ${md.comp.button.filled.content()}`}
      </Text>
      <Text testID={`fx-${props.prefix}-path`}>
        {`${props.prefix} path ${tokenPath(md.comp.button.filled.container)}`}
      </Text>
    </View>
  );
}

/** Unregistered: a Button under the plain provider, no app theme at all. */
function Unregistered() {
  return <Button testID="fx-unreg-button" label="unreg button" />;
}

/** Reads the derived + nullable leaves. */
function DerivedProbes() {
  const md = app.useTheme();
  return (
    <View class="flex-col">
      <Button testID="fx-disabled-button" label="disabled button" disabled />
      <Text testID="fx-disabled-content">
        {`disabled content ${md.comp.button.filled.disabled.content()}`}
      </Text>
      <Button testID="fx-outlined-button" label="outlined" variant="outlined" />
      <Text testID="fx-outlined-container">
        {`outlined container ${String(md.comp.button.outlined.container())}`}
      </Text>
      <Button testID="fx-toggle-button" label="toggle" selected />
      <Text testID="fx-toggle-container">{`toggle container ${md.comp.button.filled.toggle.selected.container()}`}</Text>
      <Text testID="fx-toggle-rest">{`toggle rest ${md.comp.button.filled.toggle.unselected.container()}`}</Text>
      <Text testID="fx-toggle-on">
        {`toggle on filled ${String(md.comp.button.filled.toggle.on())} text ${String(
          md.comp.button.text.toggle.on(),
        )}`}
      </Text>
      <Text testID="fx-outline-token">{`outlined outline ${String(md.comp.button.outlined.outline())}`}</Text>
      <Text testID="fx-variant-digest">
        {`selected ${[
          md.comp.button.filled.toggle.selected.container(),
          md.comp.button.tonal.toggle.selected.container(),
          md.comp.button.elevated.toggle.selected.container(),
          md.comp.button.outlined.toggle.selected.container(),
        ].join("|")} outlinedSelectedOutline ${String(
          md.comp.button.outlined.toggle.selected.outline(),
        )} outlinedSelectedDisabled ${String(
          md.comp.button.outlined.toggle.selectedDisabled.container(),
        )}`}
      </Text>
    </View>
  );
}

function App() {
  return (
    <View class="flex-col gap-2">
      <StatusProbe />
      {/* No registration — the component still renders its own defaults. */}
      <MaterialThemeProvider scheme={INNER}>
        <Unregistered />
      </MaterialThemeProvider>

      <app.Provider scheme={createColorScheme("#6750a4")}>
        <Probe prefix="base" />

        {/* Overrides ONE leaf of the registered component. */}
        <app.Provider overrides={{ comp: { button: { filled: { content: GREEN } } } }}>
          <Probe prefix="ov" />
          {/* A provider with nothing of its own inherits the assignment. */}
          <app.Provider>
            <Probe prefix="inherit" />
          </app.Provider>
        </app.Provider>

        {/* The component default is a REFERENCE: overriding the system role it
            points at moves the component. */}
        <app.Provider overrides={{ sys: { color: { onPrimary: GREEN } } }}>
          <Probe prefix="sys" />
        </app.Provider>

        <DerivedProbes />
      </app.Provider>
    </View>
  );
}

mount(App);
