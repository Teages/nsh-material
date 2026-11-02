/**
 * Playground catalog theme-scope evidence: a local MaterialThemeProvider
 * scheme + sys.color/typescale/shape overrides feeding REAL catalog UI, near-scope
 * override add/remove, and appearance switching.
 *
 * EVIDENCE BOUNDARY: `nsh/test` reports text spans only. Container fills,
 * Icon canvas strokes and corner-radius pixels are visual; the shape probe
 * renders the resolved `sys.shape.corner` value as text instead.
 */

import { describe, expect, open, test } from "nsh/test";

import { createColorScheme } from "../src";

const FIXTURE = "./fixtures/catalog-theme.tsx";
const OUTER = createColorScheme("#6750a4");

/** spanStyle reports `#rrggbbaa`, lowercased. */
const span = (hex: string): string => `${hex.toLowerCase()}ff`;

describe("catalog UI under local theme scopes", () => {
  test("scheme + sys.color/typescale/shape overrides reach public UI and Buttons", async () => {
    const app = await open(FIXTURE, { clock: {} });

    // DemoPanel's title reads the provider's onSurface + titleMedium.
    expect(
      app.spanStyle("id:fx-public-panel >> text:Theme scope probe").color,
    ).toBe(span(OUTER.light.onSurface));

    // DemoPanel's description uses bodySmall, overridden column-by-column.
    const description = app.spanStyle(
      "id:fx-public-panel >> text:Public body small under a scoped override",
    );
    expect(description.fontSize).toBe(17);
    expect(description.fontWeight).toBe(700);
    expect(description.color).toBe(span(OUTER.light.onSurfaceVariant));

    // An explicit sys.color assignment beats the same scope's scheme.
    expect(app.spanStyle("id:fx-public-primary >> text:public primary").color).toBe(
      "#b00020ff",
    );

    // A real Button still reads the scheme's onPrimary in the same scope.
    expect(
      app.spanStyle("id:fx-public-button >> text:Scoped action").color,
    ).toBe(span(OUTER.light.onPrimary));

    // Shape is not a text span: assert the resolved node value as text.
    expect(app.texts()).toContain("corner 3");
  });

  test("a near scope's override appears and is removed at runtime", async () => {
    const app = await open(FIXTURE, { clock: {} });
    expect(
      app.spanStyle(`id:fx-near-primary >> text:near ${OUTER.light.primary}`).color,
    ).toBe(span(OUTER.light.primary));

    await app.press("id:fx-near-toggle");
    await app.waitFor("text:near #00ff00");
    expect(app.spanStyle("id:fx-near-primary >> text:near #00ff00").color).toBe(
      "#00ff00ff",
    );

    // Removing the assignment inherits the enclosing scheme again.
    await app.press("id:fx-near-toggle");
    await app.waitFor(`text:near ${OUTER.light.primary}`);
    expect(
      app.spanStyle(`id:fx-near-primary >> text:near ${OUTER.light.primary}`).color,
    ).toBe(span(OUTER.light.primary));
  });

  test("appearance switching re-resolves scoped roles without freezing", async () => {
    const app = await open(FIXTURE, { clock: {} });
    expect(
      app.spanStyle(`id:fx-outer-primary >> text:outer ${OUTER.light.primary}`).color,
    ).toBe(span(OUTER.light.primary));

    await app.setColorScheme("dark");
    await app.waitUntil(
      () =>
        app.spanStyle(`id:fx-outer-primary >> text:outer ${OUTER.dark.primary}`)
          .color === span(OUTER.dark.primary),
    );

    // The public UI's scheme colors follow the dark map too.
    expect(
      app.spanStyle("id:fx-public-panel >> text:Theme scope probe").color,
    ).toBe(span(OUTER.dark.onSurface));
    expect(
      app.spanStyle(
        "id:fx-public-panel >> text:Public body small under a scoped override",
      ).color,
    ).toBe(span(OUTER.dark.onSurfaceVariant));

    // A literal sys.color assignment stays literal (appearance-agnostic).
    expect(app.spanStyle("id:fx-public-primary >> text:public primary").color).toBe(
      "#b00020ff",
    );
  });
});
