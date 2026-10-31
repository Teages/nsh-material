/**
 * Component-token fixture (MULTI-COMPONENT registration) for
 * `src/component-tokens.test.tsx`.
 *
 * Kept separate from ./component-tokens.tsx because one headless mount has a
 * bounded node budget (an oversized tree is silently truncated).
 *
 * Shows: an app theme that registers TWO components, each reading its own
 * `md.comp.*` namespace through its own resolver, and an override of one
 * component's leaf staying inside that component.
 */

import { mount, Text, View } from "nsh";

import {
  Button,
  BUTTON_TOKENS,
  Card,
  cardColors,
  CARD_TOKENS,
  createColorScheme,
  defineMaterialTheme,
  useComponentTokens,
} from "../../src/index";

const app = defineMaterialTheme({ comp: { button: BUTTON_TOKENS, card: CARD_TOKENS } });

const GREEN = "#00ff00";

function CardProbe(props: { prefix: string }) {
  const md = app.useTheme();
  const tokens = useComponentTokens(CARD_TOKENS);
  const colors = cardColors("filled", {}, tokens);
  return (
    <View class="flex-col">
      <Card testID={`fx-${props.prefix}-card`} variant="filled">
        <Text style={{ color: colors.pressedRipple }}>{`${props.prefix} card`}</Text>
      </Card>
      <Text testID={`fx-${props.prefix}-container`}>{`${props.prefix} container ${colors.container}`}</Text>
      <Text testID={`fx-${props.prefix}-token`}>
        {`${props.prefix} token ${md.comp.card.filled.container()}`}
      </Text>
    </View>
  );
}

function App() {
  return (
    <View class="flex-col gap-2">
      <app.Provider scheme={createColorScheme("#6750a4")}>
        <CardProbe prefix="base" />
        <app.Provider overrides={{ comp: { card: { filled: { container: GREEN } } } }}>
          <CardProbe prefix="ov" />
          {/* The button's leaves are untouched by the card override. */}
          <Button testID="fx-button" label="button" />
        </app.Provider>
      </app.Provider>
    </View>
  );
}

mount(App);
