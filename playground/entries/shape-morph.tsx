/**
 * Shape morph — catalog entry (`docs/catalog-rebuild.md` §6 "Styles").
 *
 * `src/md3/shape.ts` morphs between radius tables on a shared vertex grid
 * (`morphPolygonPoints`): because every shape of a morph puts a vertex at
 * the same angles, the interpolation can never self-intersect. The demo
 * samples the library's morph at five progress steps between the Soft
 * burst and a selectable target shape — the same math the loading
 * indicator animates natively.
 */

import { Canvas, signal, Text, View } from "nsh";
import type { CanvasRenderingContext2D } from "nsh";

import { LOADING_INDICATOR_SHAPES, morphPolygonPoints, type Vertex } from "../../src/md3";
import { role } from "../../src/md3/theme";
import type { Entry } from "../model";

const FROM = LOADING_INDICATOR_SHAPES[0];

const SHAPES = [
  { name: "Soft burst", shape: LOADING_INDICATOR_SHAPES[0] },
  { name: "Cookie 9-sided", shape: LOADING_INDICATOR_SHAPES[1] },
  { name: "Pentagon", shape: LOADING_INDICATOR_SHAPES[2] },
  { name: "Pill", shape: LOADING_INDICATOR_SHAPES[3] },
  { name: "Sunny", shape: LOADING_INDICATOR_SHAPES[4] },
  { name: "Cookie 4-sided", shape: LOADING_INDICATOR_SHAPES[5] },
  { name: "Oval", shape: LOADING_INDICATOR_SHAPES[6] },
];

/** The targets the demo offers, as indices into SHAPES. */
const TARGETS = [1, 3, 4, 5, 6];

/** The morph progress steps shown side by side. */
const STEPS = [0, 0.25, 0.5, 0.75, 1];

function fillPoints(cx: CanvasRenderingContext2D, points: readonly Vertex[], color: string) {
  cx.beginPath();
  points.forEach(([x, y], index) => {
    if (index === 0) cx.moveTo(x, y);
    else cx.lineTo(x, y);
  });
  cx.closePath();
  cx.fillStyle = color;
  cx.fill();
}

function ShapeMorphDemo() {
  const target = signal(2);
  return (
    <View class="w-full flex-col gap-4">
      <View class="flex-row flex-wrap gap-2">
        <Each of={STEPS} key={(t) => t}>
          {(t) => (
            <View class="flex-col items-center gap-1">
              <Canvas
                class="rounded-md-sm bg-md-surface-container"
                style={{ width: 64, height: 64 }}
                draw={(cx, size) => {
                  cx.translate(size.width / 2, size.height / 2);
                  const points = morphPolygonPoints(
                    FROM,
                    SHAPES[target()].shape,
                    t(),
                    Math.min(size.width, size.height) * 0.78,
                  );
                  fillPoints(cx, points, role("primary"));
                }}
              />
              <Text class="text-md-label-sm text-md-on-surface-variant">{`t = ${t()}`}</Text>
            </View>
          )}
        </Each>
      </View>
      <View class="flex-row flex-wrap gap-2">
        <Each of={TARGETS} key={(index) => index}>
          {(index) => (
            <View
              role="button"
              testID={`demo-morph-target-${index()}`}
              onPress={() => target.set(index())}
              class={`rounded-md-full px-3 py-1 ${
                target() === index()
                  ? "bg-md-secondary-container"
                  : "bg-md-surface-container-high"
              }`}
            >
              <Text class="text-md-label-md text-md-on-surface">{SHAPES[index()].name}</Text>
            </View>
          )}
        </Each>
      </View>
      <Text class="text-md-body-sm text-md-on-surface-variant">
        {`Morphing Soft burst → ${SHAPES[target()].name}`}
      </Text>
      <Text class="text-md-label-sm text-md-on-surface-variant">
        Sampled at five progress steps on the shared-vertex grid.
      </Text>
    </View>
  );
}

export const entry: Entry = {
  id: "shape-morph",
  section: "styles",
  group: "Shape",
  title: "Shape morph",
  description:
    "Shape morph animates a component between two shapes to mark a state change or an action in progress.",
  spec: "styles/shape/shape-morph",
  examples: [
    {
      id: "morph",
      title: "Shape morph",
      description:
        "A component morphing between two library shapes on the shared-vertex grid; the loading indicator animates the same math.",
      source: "spec",
      Demo: ShapeMorphDemo,
    },
  ],
};
