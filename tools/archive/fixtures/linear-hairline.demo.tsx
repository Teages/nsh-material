/**
 * LINEAR indeterminate width-gating hairline probe (coordinator-authorized
 * experiment fixture, backlog #1) — NOT a product demo; opened only by the
 * /tmp/linhair-* CDP driver against its own packaged web build
 * (`nsh package --target web -o /tmp/linhair-web linear-hairline.demo.tsx`),
 * never by the app or the headless suite.
 *
 * Pre-registered discriminating arms (identical geometry + stroke color,
 * round caps, one 200px line per canvas at 240×24):
 *  case-a — the LINEAR mechanism: `cx.lineWidth = node`, the node settles
 *    at 0 (what segmentWidth/collapseAfter deliver at a gate-closed frame).
 *  case-b — the CIRCULAR mechanism (geo m2 precedent): width stays at the
 *    stroke, `cx.globalAlpha = node` carries the gate to 0.
 *  case-c — positive control: constant width + alpha 1 (must always paint;
 *    also validates the in-page getImageData read).
 *  case-d — setter-semantics isolation IN ONE FRAME: stroke at width 4,
 *    then `cx.lineWidth = 0`, then stroke a second path — the exact frame
 *    shape of the production hazard (a zero assignment after nonzero
 *    widths). Canvas2D spec: a `lineWidth = 0` setter is ignored, so the
 *    second path must repaint at 4 if the hypothesis holds.
 *
 * The stroke color is a fixed literal (not a theme token): every arm must
 * sample the identical RGB, and the report pins the exact value.
 */

import type { CanvasRenderingContext2D } from "nsh";
import { Canvas, createAnimatedValue, Scroll, Text, View, mount } from "nsh";

const INK = "#5946d2";
const STROKE = 4;
const CANVAS_W = 240;
const CANVAS_H = 24;

function LinearHairlineProbe() {
  // The two gate values: open at mount, driven to 0 once, then HELD —
  // the sampled state is the settled gate-closed frame.
  const w = createAnimatedValue(STROKE);
  const a = createAnimatedValue(1);
  setTimeout(() => {
    void w.timing(0, { duration: 300 });
    void a.timing(0, { duration: 300 });
  }, 600);

  const row = (testID: string, label: string, draw: (cx: CanvasRenderingContext2D) => void) => (
    <View class="flex-col gap-1" testID={testID}>
      <View>
        <Text class="text-md-body-sm text-md-on-surface-variant">{label}</Text>
      </View>
      <Canvas testID={`${testID}-canvas`} class="bg-md-surface" style={{ width: CANVAS_W, height: CANVAS_H }} draw={(cx) => draw(cx)} />
    </View>
  );

  return (
    <Scroll class="flex-1 bg-md-surface p-4">
      <View class="flex-col gap-4">
        {row("case-a", "A width-node to 0 (linear mechanism)", (cx) => {
          cx.lineCap = "round";
          cx.lineWidth = w;
          cx.strokeStyle = INK;
          cx.beginPath();
          cx.moveTo(20, CANVAS_H / 2);
          cx.lineTo(220, CANVAS_H / 2);
          cx.stroke();
        })}
        {row("case-b", "B alpha-node to 0 (circular mechanism)", (cx) => {
          cx.lineCap = "round";
          cx.lineWidth = STROKE;
          cx.globalAlpha = a;
          cx.strokeStyle = INK;
          cx.beginPath();
          cx.moveTo(20, CANVAS_H / 2);
          cx.lineTo(220, CANVAS_H / 2);
          cx.stroke();
        })}
        {row("case-c", "C positive control (width 4, alpha 1)", (cx) => {
          cx.lineCap = "round";
          cx.lineWidth = STROKE;
          cx.strokeStyle = INK;
          cx.beginPath();
          cx.moveTo(20, CANVAS_H / 2);
          cx.lineTo(220, CANVAS_H / 2);
          cx.stroke();
        })}
        {row("case-d", "D same-frame: width 4 stroke, then 0, then stroke", (cx) => {
          cx.lineCap = "round";
          cx.strokeStyle = INK;
          // Line 1 (upper): always visible — nonzero width first, as the
          // production frame always assigns a nonzero width before a gate
          // closes.
          cx.lineWidth = STROKE;
          cx.beginPath();
          cx.moveTo(20, 8);
          cx.lineTo(220, 8);
          cx.stroke();
          // Line 2 (lower): the gate-closed assignment in the SAME frame.
          cx.lineWidth = 0;
          cx.beginPath();
          cx.moveTo(20, 16);
          cx.lineTo(220, 16);
          cx.stroke();
        })}
      </View>
    </Scroll>
  );
}

mount(LinearHairlineProbe);
