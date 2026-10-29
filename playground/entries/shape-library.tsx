/**
 * Shape library — catalog entry (`docs/catalog-rebuild.md` §6 "Styles").
 *
 * `src/md3/shape.ts` ships the seven official Material shapes of the
 * loading indicator's morph cycle (Soft burst, Cookie 9-sided, Pentagon,
 * Pill, Sunny, Cookie 4-sided, Oval), each expanded from the verbatim
 * androidx constructions in `tokens/material-shapes.json`. The broader
 * 35-shape Material library is not vendored, so the demo renders exactly
 * the seven shapes the library has and says so.
 */

import { Canvas, signal, Text, View } from "nsh";
import type { CanvasRenderingContext2D } from "nsh";

import { LOADING_INDICATOR_SHAPES, toVertices, type Shape } from "../../src/md3";
import { role } from "../../src/md3/theme";
import type { Entry } from "../model";

const SHAPES: { name: string; shape: Shape }[] = [
  { name: "Soft burst", shape: LOADING_INDICATOR_SHAPES[0] },
  { name: "Cookie 9-sided", shape: LOADING_INDICATOR_SHAPES[1] },
  { name: "Pentagon", shape: LOADING_INDICATOR_SHAPES[2] },
  { name: "Pill", shape: LOADING_INDICATOR_SHAPES[3] },
  { name: "Sunny", shape: LOADING_INDICATOR_SHAPES[4] },
  { name: "Cookie 4-sided", shape: LOADING_INDICATOR_SHAPES[5] },
  { name: "Oval", shape: LOADING_INDICATOR_SHAPES[6] },
];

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
  return (
    <View class="w-full flex-col gap-4">
      <View class="flex-row flex-wrap gap-3">
        <Each of={SHAPES} key={(shape) => shape.name}>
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
                {shape().name}
              </Text>
            </View>
          )}
        </Each>
      </View>
      <Text class="text-md-body-sm text-md-on-surface-variant">
        {selected() === null
          ? "Seven shapes ship today: the official loading-indicator morph cycle. Press one to inspect it."
          : `Selected: ${SHAPES[selected()!].name}`}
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
  note: "This library ships the seven official loading-indicator shapes; the remaining Material library shapes are not implemented.",
  examples: [
    {
      id: "loading-indicator-shapes",
      title: "Loading-indicator shapes",
      description:
        "The seven official loading-indicator shapes, from Soft burst and Cookie 9-sided to Cookie 4-sided and Oval.",
      source: "catalog",
      Demo: ShapeLibraryDemo,
    },
    {
      id: "material-shape-library",
      title: "Material shape library",
      description: "The remaining shapes of the 35-shape Material library are not implemented.",
      source: "spec",
    },
  ],
};
