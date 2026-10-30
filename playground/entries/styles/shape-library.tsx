/**
 * Shape library — catalog entry (`docs/catalog-rebuild.md` §6 "Styles").
 *
 * The Material 3 shape library: all 35 androidx `MaterialShapes` public
 * constructions are vendored in `tokens/material-shapes.json` (verbatim
 * androidx numbers) and 28 of them render here via `shape.ts` `buildShape`
 * — the 7 official LoadingIndicator cycle shapes first (stable indices
 * 0-6), then the other 21 renderable library shapes. The remaining 7
 * constructions are transcribed but cannot resolve yet: their corners use
 * `CornerRounding(radius, smoothing != 0)`, whose androidx.graphics.shapes
 * cubic parametrization is not vendored, so `buildShape` throws rather than
 * approximating them (listed in `MATERIAL_SHAPE_BLOCKERS`, reported in the
 * footnote below).
 */

import { Canvas, signal, Text, View } from "nsh";
import type { CanvasRenderingContext2D } from "nsh";

import {
  MATERIAL_SHAPES,
  MATERIAL_SHAPE_BLOCKERS,
  MATERIAL_SHAPE_NAMES,
  buildShape,
  toVertices,
  type Shape,
} from "../../../src";
import { role } from "../../../src/theme";
import type { Entry } from "../../model";

/** Human-readable labels for every renderable construction. The first seven
 * are the official LoadingIndicator cycle, in cycle order — their indices
 * are the stable `demo-shape-library-<index>` ids tests rely on. */
const LABELS: Record<string, string> = {
  softBurst: "Soft burst",
  cookie9Sided: "Cookie 9-sided",
  pentagon: "Pentagon",
  pill: "Pill",
  sunny: "Sunny",
  cookie4Sided: "Cookie 4-sided",
  oval: "Oval",
  circle: "Circle",
  square: "Square",
  arch: "Arch",
  semiCircle: "Semi circle",
  triangle: "Triangle",
  clamShell: "Clam shell",
  verySunny: "Very sunny",
  cookie6Sided: "Cookie 6-sided",
  cookie7Sided: "Cookie 7-sided",
  cookie12Sided: "Cookie 12-sided",
  clover4Leaf: "Clover 4-leaf",
  clover8Leaf: "Clover 8-leaf",
  burst: "Burst",
  boom: "Boom",
  flower: "Flower",
  puffy: "Puffy",
  puffyDiamond: "Puffy diamond",
  pixelCircle: "Pixel circle",
  pixelTriangle: "Pixel triangle",
  bun: "Bun",
  heart: "Heart",
};

/** Blocked shapes, for the footnote (human-readable androidx names). */
const BLOCKED_LABELS: Record<string, string> = {
  slanted: "Slanted",
  fan: "Fan",
  arrow: "Arrow",
  diamond: "Diamond",
  gem: "Gem",
  ghostish: "Ghostish",
  softBoom: "Soft boom",
};

type LibraryShape = { readonly name: string; readonly label: string; readonly shape: Shape };

/** Built once, on the first mount of the demo — not at module import, so
 * opening any other catalog page pays nothing for the library. */
let cache: LibraryShape[] | null = null;
function libraryShapes(): LibraryShape[] {
  if (cache === null) {
    cache = MATERIAL_SHAPE_NAMES.filter((name) => MATERIAL_SHAPE_BLOCKERS[name] === undefined).map(
      (name) => ({
        name,
        label: LABELS[name] ?? name,
        shape: buildShape(MATERIAL_SHAPES[name]),
      }),
    );
  }
  return cache;
}

/** Fill one radius table around the (already translated) canvas origin. */
function fillShape(cx: CanvasRenderingContext2D, shape: Shape, radius: number, color: string) {
  const points = toVertices(shape);
  cx.beginPath();
  points.forEach(([x, y], index) => {
    if (index === 0) cx.moveTo(x * radius, y * radius);
    else cx.lineTo(x * radius, y * radius);
  });
  cx.closePath();
  cx.fillStyle = color;
  cx.fill();
}

function ShapeLibraryDemo() {
  const selected = signal<number | null>(null);
  const shapes = libraryShapes();
  const blocked = MATERIAL_SHAPE_NAMES.filter(
    (name) => MATERIAL_SHAPE_BLOCKERS[name] !== undefined,
  ).map((name) => BLOCKED_LABELS[name] ?? name);
  return (
    <View class="w-full flex-col gap-4">
      <View class="flex-row flex-wrap gap-3">
        <Each of={shapes} key={(shape) => shape.name}>
          {(shape, index) => (
            <View
              role="button"
              testID={`demo-shape-library-${index()}`}
              onPress={() => selected.set(index())}
              class="w-24 flex-col items-center gap-1"
            >
              <Canvas
                class={`rounded-md-lg ${
                  selected() === index() ? "bg-md-secondary-container" : "bg-md-surface-container"
                }`}
                style={{ width: 72, height: 72 }}
                draw={(cx, size) => {
                  cx.translate(size.width / 2, size.height / 2);
                  fillShape(cx, shape().shape, Math.min(size.width, size.height) * 0.34, role("primary"));
                }}
              />
              <Text class="text-md-label-sm text-md-on-surface-variant" numberOfLines={2}>
                {shape().label}
              </Text>
            </View>
          )}
        </Each>
      </View>
      <Text class="text-md-body-sm text-md-on-surface-variant">
        {selected() === null
          ? `${shapes.length} of the 35 Material shapes render here — the seven loading-indicator shapes first. Press one to inspect it.`
          : `Selected: ${shapes[selected()!].label}`}
      </Text>
      <Text class="text-md-body-sm text-md-on-surface-variant">
        {`${blocked.length} vendored constructions are not renderable yet (corner smoothing != 0 needs androidx.graphics.shapes): ${blocked.join(", ")}.`}
      </Text>
    </View>
  );
}

export const entry: Entry = {
  id: "shape-library",
  section: "styles",
  group: "Shape",
  title: "Shape library",
  description:
    "The Material shape library adds 35 shapes to the corner radius scale for emphasis and decoration.",
  spec: "styles/shape/overview-principles",
  note: "All 35 androidx MaterialShapes constructions are vendored verbatim; 28 render, and the 7 that use corner smoothing are reported as blocked rather than approximated.",
  examples: [
    {
      id: "material-shape-library",
      title: "Material shape library",
      description:
        "The 28 renderable shapes of the 35-shape Material library — the seven official loading-indicator shapes first, then the rest of the androidx set.",
      source: "catalog",
      Demo: ShapeLibraryDemo,
    },
  ],
};
