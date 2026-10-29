/**
 * LINEAR indeterminate width-gate A/B replay (coordinator-authorized experiment
 * #3 fixture, backlog #1) — NOT a product demo; opened only by the
 * /tmp/linhair3-* CDP driver against its own packaged web build (`nsh package
 * --target web -o /tmp/linhair3-web
 * tools/archive/fixtures/linear-gate-replay.tsx`), never by the app or the
 * headless suite. Historical experiment input, archived under
 * tools/archive/fixtures/; conclusions in docs/records/linear-hairline/.
 *
 * Design (HANDOFF-EXP3.md, coordinator-approved): drive the real draw's node
 * chains from FIXED inputs (no animation, no phase inference) and render each
 * pinned phase TWICE — once with the shipped width gating (`mech="width"`), once
 * with the circular-style alpha gating (`mech="alpha"`) — then diff the two
 * renders pixel-exactly. Any pixel present in the width render and absent in the
 * alpha render inside a PROVABLE gate-closed interval is the leak, with no phase
 * attribution.
 *
 * SOURCE FIDELITY: the draw closures and every module-private helper below are
 * verbatim copies of src/progress.tsx at HEAD 1d4775d (line-by-line
 * verification recorded in docs/records/linear-hairline/EVIDENCE.md layer 3). The
 * ONLY deviations from verbatim, both design-sanctioned:
 *  1. the gate application site (gateWidth/gateAlpha below) — the exact
 *     object of the experiment;
 *  2. fixed inputs: linePositionNode's keyframes loop → fixedLinePosition
 *     (same value model), drawColors → fixed literals, wavePhase → fixed
 *     0.37, height props → the token defaults. Identical across both arms;
 *     none of them is a gate node.
 * A replica harness does not automatically equal the real component — see the
 * EVIDENCE.md caveat.
 */

import type { AnimatedNode, CanvasRenderingContext2D } from "nsh";
import { Canvas, Scroll, Text, View, createAnimatedValue, mount } from "nsh";

import { EASING_EMPHASIZED_ACCELERATE } from "../../../src/motion";
import { linearSegments, wavyLinearGeometry } from "../../../src/progress";
import progressData from "../../../src/tokens/progress.json";

/* ── fixed experiment inputs ──────────────────────────────────────────── */

const INK = "#6750a4";
const TRACK = "#e8def8";
const CANVAS_W = 320;
const FLAT_H = 4;
const WAVY_H = 10;
/** τ in ms of the 1750ms cycle (HANDOFF-EXP3 phase table, pinned). */
const PHASES = [5, 440, 480, 520, 900, 930, 960, 1000, 1100, 1300, 1420, 1740];

/** The read-only slice of tokens/progress.json the draws consume. */
const DATA = progressData as unknown as {
  motion: {
    linearIndeterminate: {
      cycle: number;
      lines: { headDelay: number; headDuration: number; tailDelay: number; tailDuration: number }[];
    };
  };
};
const MOTION = DATA.motion.linearIndeterminate;

type Mech = "width" | "alpha";
type Form = "flat" | "wavy";
interface LineNodes {
  head1: AnimatedNode;
  tail1: AnimatedNode;
  head2: AnimatedNode;
  tail2: AnimatedNode;
}

/* ═══════ verbatim copies from src/progress.tsx @ 1d4775d ══════════ */

const TWO_PI = Math.PI * 2; // progress.tsx:158

/** Samples per sine turn for the interpolated tables (≥32 keeps the
 * linear-interpolation error under ~0.5% of the amplitude). */ //:352-353
const PHASE_STEPS = 64; //:354
const PHASE_INPUT: number[] = Array.from({ length: PHASE_STEPS + 1 }, (_, i) => i / PHASE_STEPS); //:355
const PHASE_SIN = PHASE_INPUT.map((s) => Math.sin(TWO_PI * s)); //:356

function sinTurns(turns: AnimatedNode): AnimatedNode {
  // progress.tsx:361-363
  return turns.mod(1).interpolate({ inputRange: PHASE_INPUT, outputRange: PHASE_SIN });
}

function sinNode(angleRad: AnimatedNode): AnimatedNode {
  // progress.tsx:368-370
  return sinTurns(angleRad.div(TWO_PI));
}

function segmentStartAfter(head: AnimatedNode, gapFraction: number): AnimatedNode {
  // progress.tsx:418-424
  const g = gapFraction;
  return head.interpolate({
    inputRange: [0, g, 1 - g, Math.min(1, 1 - g + 0.002), 1],
    outputRange: [0, 2 * g, 1, 1, 1],
  });
}

function segmentEndBefore(tail: AnimatedNode, gapFraction: number): AnimatedNode {
  // progress.tsx:429-435
  const g = gapFraction;
  return tail.interpolate({
    inputRange: [0, g, 0.5, 1],
    outputRange: [0, 0, 0.5 - g, 1 - g],
  });
}

function collapseAfter(head: AnimatedNode, gapFraction: number, stroke: number): AnimatedNode {
  // progress.tsx:440-446
  const g = gapFraction;
  return head.interpolate({
    inputRange: [0, 1 - g, Math.min(1, 1 - g + 0.002), 1],
    outputRange: [stroke, stroke, 0, 0],
  });
}

function segmentWidth(tail: AnimatedNode, head: AnimatedNode | null, gapFraction: number, stroke: number): AnimatedNode {
  // progress.tsx:455-469
  const g = gapFraction;
  const started = tail.interpolate({
    inputRange: [0, g, Math.min(1, g + 0.002), 1],
    outputRange: [0, 0, stroke, stroke],
  });
  if (head === null) return started;
  // d = (tail − head) − 2·gap: positive while the span is valid, ≤ −0.2%
  // once inverted (extrapolation clamps both sides).
  const notInverted = tail
    .sub(head)
    .sub(2 * g)
    .interpolate({ inputRange: [-0.002, 0], outputRange: [0, stroke] });
  return started.mul(notInverted).div(stroke);
}

/** A track-segment fraction → x (shared by the indeterminate forms). */ //:1263
function atX(f: AnimatedNode, barStart: number, span: number): AnimatedNode {
  // progress.tsx:1264-1266
  return f.mul(span).add(barStart);
}

/* ═══════ design-sanctioned parameterizations ══════════════════════════ */

/** linePositionNode's VALUE MODEL (progress.tsx:390-411) driven from a
 * FIXED phase: hold 0 before `delay`, one EASING_EMPHASIZED_ACCELERATE
 * ramp 0→1 over `duration` (the ramp ENDS at delay+duration — the exp2
 * trap), hold 1 after. */
function fixedLinePosition(tauMs: number, delay: number, duration: number): AnimatedNode {
  const s =
    tauMs <= delay
      ? 0: tauMs >= delay + duration
        ? 1: bezierY(EA_CP, (tauMs - delay) / duration);
  return createAnimatedValue(s);
}

/** The imported constant IS the cubic-bezier tuple [0.3, 0, 0.8, 0.15]
 * (src/motion.ts:105) — narrowed from the Easing union for the
 * solver. */
const EA_CP = EASING_EMPHASIZED_ACCELERATE as [number, number, number, number];

/** Cubic-bezier easing value at time fraction s (CSS timing-function
 * semantics; x is monotone → bisection on the parametric t). */
function bezierY(cp: readonly [number, number, number, number], s: number): number {
  let lo = 0;
  let hi = 1;
  for (let i = 0; i < 60; i++) {
    const t = (lo + hi) / 2;
    const x = 3 * (1 - t) * (1 - t) * t * cp[0] + 3 * (1 - t) * t * t * cp[2] + t * t * t;
    if (x < s) lo = t;
    else hi = t;
  }
  const t = (lo + hi) / 2;
  return 3 * (1 - t) * (1 - t) * t * cp[1] + 3 * (1 - t) * t * t * cp[3] + t * t * t;
}

/** The ONLY permitted deviation from the production draw — the gate
 * application site: "width" is the shipped `cx.lineWidth = <gateNode>`;
 * "alpha" mirrors the circular wavyArcGate precedent (width constant at
 * the stroke, `cx.globalAlpha = <gateNode>.div(stroke)`). */
function gateWidth(node: AnimatedNode, mech: Mech, stroke: number): AnimatedNode | number {
  return mech === "width" ? node: stroke;
}
function gateAlpha(node: AnimatedNode, mech: Mech, stroke: number): AnimatedNode | number {
  return mech === "alpha" ? node.div(stroke): 1;
}

/* ═══════ the two draw closures (verbatim except the gate sites) ═══════ */

function drawFlat(
  cx: CanvasRenderingContext2D,
  width: number,
  mech: Mech,
  lines: LineNodes,
): void {
  const { head1, tail1, head2, tail2 } = lines;
  const h = FLAT_H; // production: props.height
  const mid = h / 2;
  const gapFraction = linearSegments(width, 0, h, false).gapFraction;
  const span = width - h; // barEnd − barStart (round caps inset h/2)
  const at = (f: AnimatedNode) => f.mul(span).add(h / 2);
  const gate = (node: AnimatedNode) => {
    cx.lineWidth = gateWidth(node, mech, h);
    cx.globalAlpha = gateAlpha(node, mech, h);
  };
  const ungate = () => {
    if (mech === "alpha") cx.globalAlpha = 1;
  };
  cx.lineCap = "round";
  // Track segment 1: from line 1's head to the end (full width at
  // the cycle start, collapsing once the head nears the end).
  gate(collapseAfter(head1, gapFraction, h)); // production:972
  cx.strokeStyle = TRACK;
  cx.beginPath();
  cx.moveTo(at(segmentStartAfter(head1, gapFraction)), mid);
  cx.lineTo(width - h / 2, mid);
  cx.stroke();
  ungate();
  // Line 1.
  cx.lineWidth = h;
  cx.strokeStyle = INK;
  cx.beginPath();
  cx.moveTo(at(tail1), mid);
  cx.lineTo(at(head1), mid);
  cx.stroke();
  // Track segment 2: between the lines (right of line 2's head, left
  // of line 1's tail).
  gate(segmentWidth(tail1, head2, gapFraction, h)); // production:987
  cx.strokeStyle = TRACK;
  cx.beginPath();
  cx.moveTo(at(segmentStartAfter(head2, gapFraction)), mid);
  cx.lineTo(at(segmentEndBefore(tail1, gapFraction)), mid);
  cx.stroke();
  ungate();
  // Line 2.
  cx.lineWidth = h;
  cx.strokeStyle = INK;
  cx.beginPath();
  cx.moveTo(at(tail2), mid);
  cx.lineTo(at(head2), mid);
  cx.stroke();
  // Track segment 3: left of line 2's tail (no following head).
  gate(segmentWidth(tail2, null, gapFraction, h)); // production:1001
  cx.strokeStyle = TRACK;
  cx.beginPath();
  cx.moveTo(h / 2, mid);
  cx.lineTo(at(segmentEndBefore(tail2, gapFraction)), mid);
  cx.stroke();
  ungate();
}

function drawWavy(
  cx: CanvasRenderingContext2D,
  width: number,
  mech: Mech,
  lines: LineNodes,
  phase: AnimatedNode,
): void {
  const { head1, tail1, head2, tail2 } = lines;
  const g = wavyLinearGeometry(WAVY_H, undefined, undefined, false);
  const mid = g.height / 2;
  const gapFraction = linearSegments(width, 0, g.stroke, false).gapFraction;
  const span = width - g.stroke; // barEnd − barStart
  const barStart = g.stroke / 2;
  const k = TWO_PI / g.wavelength;
  const gate = (node: AnimatedNode) => {
    cx.lineWidth = gateWidth(node, mech, g.stroke);
    cx.globalAlpha = gateAlpha(node, mech, g.stroke);
  };
  const ungate = () => {
    if (mech === "alpha") cx.globalAlpha = 1;
  };
  cx.lineCap = "round";
  cx.lineJoin = "round";
  // The straight track segments (androidx splits the track around
  // the lines with the gap — the same node emulations as flat).
  const trackSeg = (from: AnimatedNode, to: AnimatedNode | number, widthNode: AnimatedNode) => {
    gate(widthNode); // production:1210 (the gate site)
    cx.strokeStyle = TRACK;
    cx.beginPath();
    cx.moveTo(atX(from, barStart, span), mid);
    if (typeof to === "number") {
      cx.lineTo(barStart + span * to, mid);
    } else {
      cx.lineTo(atX(to, barStart, span), mid);
    }
    cx.stroke();
    ungate();
  };
  trackSeg(segmentStartAfter(head1, gapFraction), 1, collapseAfter(head1, gapFraction, g.stroke)); //:1221
  // Line 1 as a wave: vertices at fixed fractions between the moving
  // endpoints; sin(k·x − 2π·phase) through the node tables.
  const waveLine = (tail: AnimatedNode, head: AnimatedNode) => {
    cx.lineWidth = g.stroke;
    cx.strokeStyle = INK;
    cx.beginPath();
    const steps = 24;
    for (let i = 0; i <= steps; i++) {
      const f = i / steps;
      const x = tail
        .mul(span * (1 - f))
        .add(head.mul(span * f))
        .add(barStart);
      const y = sinNode(x.mul(k).sub(phase.mul(TWO_PI))).mul(g.amplitude).add(mid);
      if (i === 0) {
        cx.moveTo(x, y);
      } else {
        cx.lineTo(x, y);
      }
    }
    cx.stroke();
  };
  waveLine(tail1, head1);
  gate(segmentWidth(tail1, head2, gapFraction, g.stroke)); // production:1245
  cx.strokeStyle = TRACK;
  cx.beginPath();
  cx.moveTo(atX(segmentStartAfter(head2, gapFraction), barStart, span), mid);
  cx.lineTo(atX(segmentEndBefore(tail1, gapFraction), barStart, span), mid);
  cx.stroke();
  ungate();
  waveLine(tail2, head2);
  gate(segmentWidth(tail2, null, gapFraction, g.stroke)); // production:1252
  cx.strokeStyle = TRACK;
  cx.beginPath();
  cx.moveTo(barStart, mid);
  cx.lineTo(atX(segmentEndBefore(tail2, gapFraction), barStart, span), mid);
  cx.stroke();
  ungate();
}

/* ═══════ fixture shell ─═══════════════════════════════════════════════ */

function PhaseBlock(props: { tau: number; index: number }) {
  const l1 = MOTION.lines[0];
  const l2 = MOTION.lines[1];
  const lines: LineNodes = {
    head1: fixedLinePosition(props.tau, l1.headDelay, l1.headDuration),
    tail1: fixedLinePosition(props.tau, l1.tailDelay, l1.tailDuration),
    head2: fixedLinePosition(props.tau, l2.headDelay, l2.headDuration),
    tail2: fixedLinePosition(props.tau, l2.tailDelay, l2.tailDuration),
  };
  // Fixed stand-in for wavePhase() — identical across both arms, not a
  // gate node; the gate mechanism never touches the wave phase.
  const phase = createAnimatedValue(0.37);
  const canvas = (mech: Mech, form: Form) => (
    <Canvas
      testID={`p${props.index}${mech === "width" ? "w": "a"}-${form}`}
      class="bg-md-surface"
      style={{ width: CANVAS_W, height: form === "flat" ? FLAT_H: WAVY_H }}
      draw={(cx, { width }) =>
        form === "flat"
          ? drawFlat(cx, width, mech, lines): drawWavy(cx, width, mech, lines, phase)
      }
    />
  );
  return (
    <View class="flex-col gap-0.5">
      <Text class="text-md-body-sm text-md-on-surface-variant">
        {`τ=${props.tau}ms p${props.index}`}
      </Text>
      {canvas("width", "flat")}
      {canvas("alpha", "flat")}
      {canvas("width", "wavy")}
      {canvas("alpha", "wavy")}
    </View>
  );
}

function LinearGateReplay() {
  return (
    <Scroll class="flex-1 bg-md-surface p-3">
      <View class="flex-col gap-3">
        <Text class="text-md-body-sm text-md-on-surface">
          linear gate replay — width vs alpha, fixed phases
        </Text>
        {PHASES.map((tau, i) => (
          <PhaseBlock tau={tau} index={i} />
        ))}
      </View>
    </Scroll>
  );
}

mount(LinearGateReplay);
