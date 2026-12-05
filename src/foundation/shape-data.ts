/**
 * The Material 3 Expressive shape library — all 35 androidx MaterialShapes
 * constructions as data, split in two:
 * - `shapes`: exactly the 7 indeterminate LoadingIndicator cycle shapes (that
 *   key set is pinned by tests/components/loading-indicator/);
 * - `libraryShapes`: the other 28 public shapes in androidx declaration order.
 *
 * References:
 * - .agents/skills/material-implementation/source/androidx-material3/MaterialShapes.kt
 * - .agents/skills/material-implementation/source/androidx-graphics-shapes/RoundedPolygon.kt
 *   (the corner-cubic parametrization: RoundedCorner.getCubics /
 *   computeFlankingCurve / Cubic.circularArc)
 *
 * Numbers are androidx's exactly — no rounding, no merging with another library
 * version. Re-diff against the two references when aligning.
 *
 * Three properties of this data shape that the resolver depends on:
 * - `rounding.smoothing` is explicit on every corner. 28 of the 35 shapes use
 *   0 (a circular-arc corner); the other 7 (Slanted, Fan, Arrow, Diamond,
 *   Gem, Ghostish, SoftBoom) add the two flanking curves. Both kinds expand
 *   through the RoundedPolygon.kt corner cubics above: one engine, no
 *   branch on smoothing.
 * - `gridPhaseDeg` rotates a construction relative to the shared 72-vertex
 *   sampling grid (clockwise, applied before sampling) to tune morph-feature
 *   alignment. It is an engineering field: 0 is verbatim, and a non-zero value
 *   needs a comment saying which visual evidence demanded it.
 * - normalization is max radius 1 about the construction center (the radius
 *   table's contract), not androidx `.normalized()`'s bounding-box recentering —
 *   a documented divergence: relative shape sizes here differ from androidx by
 *   the bounds-vs-max-radius ratio, sub-visible at the 38pt draw size.
 */

/** Corner rounding, verbatim androidx `CornerRounding(radius, smoothing)`. */
export interface CornerRounding {
  readonly radius: number
  /** 0 = circular-arc corner; > 0 = three-cubic smoothed corner. */
  readonly smoothing?: number
}

/**
 * One point of a `customPolygon` half-profile: absolute position in the
 * androidx construction space (y down, center (0.5, 0.5)) plus an optional
 * corner (absent = `CornerRounding.Unrounded`).
 */
export interface ProfilePoint {
  readonly x: number
  readonly y: number
  readonly corner?: CornerRounding
}

/**
 * A Material shape construction, transcribed 1:1 from MaterialShapes.kt.
 *
 * `polygon` is a bare n-gon skeleton on the unit circle (the substrate of a
 * low-level construction, unrounded unless a corner says otherwise; vertex 0
 * at -90deg, clockwise winding, y down). `circle` is the graphics.shapes
 * circle factory: a CIRCULAR silhouette, not the bare polygon, so it expands
 * to a dense unit-circle outline. `star` places 2·n vertices alternating outer
 * (radius 1) and inner. `custom` repeats a half-profile by rotation about
 * (0.5, 0.5), mirroring alternating sections and dropping coincident seam
 * duplicates. `ref` is a library alias resolved by name.
 */
export type MaterialShape
  = | {
    readonly kind: 'polygon'
    readonly numVertices: number
    readonly rounding?: CornerRounding
    readonly perVertexRounding?: readonly (CornerRounding | undefined)[]
  }
  | {
    readonly kind: 'circle'
  }
  | {
    readonly kind: 'rectangle'
    readonly width: number
    readonly height: number
    readonly rounding?: CornerRounding
    readonly perVertexRounding?: readonly (CornerRounding | undefined)[]
  }
  | {
    readonly kind: 'star'
    readonly numVerticesPerRadius: number
    readonly innerRadius: number
    readonly rounding?: CornerRounding
  }
  | {
    readonly kind: 'custom'
    readonly points: readonly ProfilePoint[]
    readonly reps: number
    readonly mirror: boolean
  }
  | {
    readonly kind: 'ref'
    readonly name: string
  }

/**
 * Post-construction transform, verbatim androidx Matrix ops about the shape's
 * center, applied in field order (scale first, then rotate — the Oval's chain
 * order in MaterialShapes.kt).
 */
export interface ShapeTransform {
  readonly rotateDeg?: number
  readonly scaleY?: number
}

/**
 * One library entry: construction + optional transform + sampling-grid phase.
 *
 * `status` is absent for a construction that resolves (the normal case) and
 * `'blocked'` only for one that cannot be expanded, with `blocker` holding the
 * exact reason `buildShape` throws.
 */
export interface MaterialShapeDef {
  readonly shape: MaterialShape
  readonly transform?: ShapeTransform | null
  readonly gridPhaseDeg?: number
  readonly status?: 'blocked'
  readonly blocker?: string
}

/** The vendored library: the 7 indicator cycle shapes, then the other 28. */
export const MATERIAL_SHAPE_DATA = {
  shapes: {
    softBurst: {
      shape: {
        kind: 'custom',
        reps: 10,
        mirror: false,
        points: [
          {
            x: 0.193,
            y: 0.277,
            corner: {
              radius: 0.053,
              smoothing: 0,
            },
          },
          {
            x: 0.176,
            y: 0.055,
            corner: {
              radius: 0.053,
              smoothing: 0,
            },
          },
        ],
      },
      transform: null,
      gridPhaseDeg: 0,
    },
    cookie9Sided: {
      shape: {
        kind: 'star',
        numVerticesPerRadius: 9,
        innerRadius: 0.8,
        rounding: {
          radius: 0.5,
          smoothing: 0,
        },
      },
      transform: {
        rotateDeg: -90,
      },
      gridPhaseDeg: 0,
    },
    pentagon: {
      shape: {
        kind: 'custom',
        reps: 1,
        mirror: true,
        points: [
          {
            x: 0.5,
            y: -0.009,
            corner: {
              radius: 0.172,
              smoothing: 0,
            },
          },
          {
            x: 1.03,
            y: 0.365,
            corner: {
              radius: 0.164,
              smoothing: 0,
            },
          },
          {
            x: 0.828,
            y: 0.97,
            corner: {
              radius: 0.169,
              smoothing: 0,
            },
          },
        ],
      },
      transform: null,
      gridPhaseDeg: 0,
    },
    pill: {
      shape: {
        kind: 'custom',
        reps: 2,
        mirror: true,
        points: [
          {
            x: 0.961,
            y: 0.039,
            corner: {
              radius: 0.426,
              smoothing: 0,
            },
          },
          {
            x: 1.001,
            y: 0.428,
          },
          {
            x: 1.0,
            y: 0.609,
            corner: {
              radius: 1.0,
              smoothing: 0,
            },
          },
        ],
      },
      transform: null,
      gridPhaseDeg: 0,
    },
    sunny: {
      shape: {
        kind: 'star',
        numVerticesPerRadius: 8,
        innerRadius: 0.8,
        rounding: {
          radius: 0.15,
          smoothing: 0,
        },
      },
      transform: null,
      gridPhaseDeg: 0,
    },
    cookie4Sided: {
      shape: {
        kind: 'custom',
        reps: 4,
        mirror: false,
        points: [
          {
            x: 1.237,
            y: 1.236,
            corner: {
              radius: 0.258,
              smoothing: 0,
            },
          },
          {
            x: 0.5,
            y: 0.918,
            corner: {
              radius: 0.233,
              smoothing: 0,
            },
          },
        ],
      },
      transform: null,
      gridPhaseDeg: 0,
    },
    oval: {
      shape: {
        kind: 'circle',
      },
      transform: {
        scaleY: 0.64,
        rotateDeg: -45,
      },
      gridPhaseDeg: 0,
    },
  },
  libraryShapes: {
    circle: {
      shape: {
        kind: 'circle',
      },
      transform: null,
      gridPhaseDeg: 0,
    },
    square: {
      shape: {
        kind: 'rectangle',
        width: 1,
        height: 1,
        rounding: {
          radius: 0.3,
          smoothing: 0,
        },
      },
      transform: null,
      gridPhaseDeg: 0,
    },
    slanted: {
      shape: {
        kind: 'custom',
        reps: 2,
        mirror: false,
        points: [
          {
            x: 0.926,
            y: 0.97,
            corner: {
              radius: 0.189,
              smoothing: 0.811,
            },
          },
          {
            x: -0.021,
            y: 0.967,
            corner: {
              radius: 0.187,
              smoothing: 0.057,
            },
          },
        ],
      },
      transform: null,
      gridPhaseDeg: 0,
    },
    arch: {
      shape: {
        kind: 'polygon',
        numVertices: 4,
        perVertexRounding: [
          {
            radius: 1,
            smoothing: 0,
          },
          {
            radius: 1,
            smoothing: 0,
          },
          {
            radius: 0.2,
            smoothing: 0,
          },
          {
            radius: 0.2,
            smoothing: 0,
          },
        ],
      },
      transform: {
        rotateDeg: -135,
      },
      gridPhaseDeg: 0,
    },
    fan: {
      shape: {
        kind: 'custom',
        reps: 1,
        mirror: false,
        points: [
          {
            x: 1.004,
            y: 1,
            corner: {
              radius: 0.148,
              smoothing: 0.417,
            },
          },
          {
            x: 0,
            y: 1,
            corner: {
              radius: 0.151,
              smoothing: 0,
            },
          },
          {
            x: 0,
            y: -0.003,
            corner: {
              radius: 0.148,
              smoothing: 0,
            },
          },
          {
            x: 0.978,
            y: 0.02,
            corner: {
              radius: 0.803,
              smoothing: 0,
            },
          },
        ],
      },
      transform: null,
      gridPhaseDeg: 0,
    },
    arrow: {
      shape: {
        kind: 'custom',
        reps: 1,
        mirror: false,
        points: [
          {
            x: 0.5,
            y: 0.892,
            corner: {
              radius: 0.313,
              smoothing: 0,
            },
          },
          {
            x: -0.216,
            y: 1.05,
            corner: {
              radius: 0.207,
              smoothing: 0,
            },
          },
          {
            x: 0.499,
            y: -0.16,
            corner: {
              radius: 0.215,
              smoothing: 1,
            },
          },
          {
            x: 1.225,
            y: 1.06,
            corner: {
              radius: 0.211,
              smoothing: 0,
            },
          },
        ],
      },
      transform: null,
      gridPhaseDeg: 0,
    },
    semiCircle: {
      shape: {
        kind: 'rectangle',
        width: 1.6,
        height: 1,
        perVertexRounding: [
          {
            radius: 0.2,
            smoothing: 0,
          },
          {
            radius: 0.2,
            smoothing: 0,
          },
          {
            radius: 1,
            smoothing: 0,
          },
          {
            radius: 1,
            smoothing: 0,
          },
        ],
      },
      transform: null,
      gridPhaseDeg: 0,
    },
    triangle: {
      shape: {
        kind: 'polygon',
        numVertices: 3,
        rounding: {
          radius: 0.2,
          smoothing: 0,
        },
      },
      transform: {
        rotateDeg: -90,
      },
      gridPhaseDeg: 0,
    },
    diamond: {
      shape: {
        kind: 'custom',
        reps: 2,
        mirror: false,
        points: [
          {
            x: 0.5,
            y: 1.096,
            corner: {
              radius: 0.151,
              smoothing: 0.524,
            },
          },
          {
            x: 0.04,
            y: 0.5,
            corner: {
              radius: 0.159,
              smoothing: 0,
            },
          },
        ],
      },
      transform: null,
      gridPhaseDeg: 0,
    },
    clamShell: {
      shape: {
        kind: 'custom',
        reps: 2,
        mirror: false,
        points: [
          {
            x: 0.171,
            y: 0.841,
            corner: {
              radius: 0.159,
              smoothing: 0,
            },
          },
          {
            x: -0.02,
            y: 0.5,
            corner: {
              radius: 0.14,
              smoothing: 0,
            },
          },
          {
            x: 0.17,
            y: 0.159,
            corner: {
              radius: 0.159,
              smoothing: 0,
            },
          },
        ],
      },
      transform: null,
      gridPhaseDeg: 0,
    },
    gem: {
      shape: {
        kind: 'custom',
        reps: 1,
        mirror: true,
        points: [
          {
            x: 0.499,
            y: 1.023,
            corner: {
              radius: 0.241,
              smoothing: 0.778,
            },
          },
          {
            x: -0.005,
            y: 0.792,
            corner: {
              radius: 0.208,
              smoothing: 0,
            },
          },
          {
            x: 0.073,
            y: 0.258,
            corner: {
              radius: 0.228,
              smoothing: 0,
            },
          },
          {
            x: 0.433,
            y: 0,
            corner: {
              radius: 0.491,
              smoothing: 0,
            },
          },
        ],
      },
      transform: null,
      gridPhaseDeg: 0,
    },
    verySunny: {
      shape: {
        kind: 'custom',
        reps: 8,
        mirror: false,
        points: [
          {
            x: 0.5,
            y: 1.08,
            corner: {
              radius: 0.085,
              smoothing: 0,
            },
          },
          {
            x: 0.358,
            y: 0.843,
            corner: {
              radius: 0.085,
              smoothing: 0,
            },
          },
        ],
      },
      transform: null,
      gridPhaseDeg: 0,
    },
    cookie6Sided: {
      shape: {
        kind: 'custom',
        reps: 6,
        mirror: false,
        points: [
          {
            x: 0.723,
            y: 0.884,
            corner: {
              radius: 0.394,
              smoothing: 0,
            },
          },
          {
            x: 0.5,
            y: 1.099,
            corner: {
              radius: 0.398,
              smoothing: 0,
            },
          },
        ],
      },
      transform: null,
      gridPhaseDeg: 0,
    },
    cookie7Sided: {
      shape: {
        kind: 'star',
        numVerticesPerRadius: 7,
        innerRadius: 0.75,
        rounding: {
          radius: 0.5,
          smoothing: 0,
        },
      },
      transform: {
        rotateDeg: -90,
      },
      gridPhaseDeg: 0,
    },
    cookie12Sided: {
      shape: {
        kind: 'star',
        numVerticesPerRadius: 12,
        innerRadius: 0.8,
        rounding: {
          radius: 0.5,
          smoothing: 0,
        },
      },
      transform: {
        rotateDeg: -90,
      },
      gridPhaseDeg: 0,
    },
    ghostish: {
      shape: {
        kind: 'custom',
        reps: 1,
        mirror: true,
        points: [
          {
            x: 0.5,
            y: 0,
            corner: {
              radius: 1,
              smoothing: 0,
            },
          },
          {
            x: 1,
            y: 0,
            corner: {
              radius: 1,
              smoothing: 0,
            },
          },
          {
            x: 1,
            y: 1.14,
            corner: {
              radius: 0.254,
              smoothing: 0.106,
            },
          },
          {
            x: 0.575,
            y: 0.906,
            corner: {
              radius: 0.253,
              smoothing: 0,
            },
          },
        ],
      },
      transform: null,
      gridPhaseDeg: 0,
    },
    clover4Leaf: {
      shape: {
        kind: 'custom',
        reps: 4,
        mirror: true,
        points: [
          {
            x: 0.5,
            y: 0.074,
          },
          {
            x: 0.725,
            y: -0.099,
            corner: {
              radius: 0.476,
              smoothing: 0,
            },
          },
        ],
      },
      transform: null,
      gridPhaseDeg: 0,
    },
    clover8Leaf: {
      shape: {
        kind: 'custom',
        reps: 8,
        mirror: false,
        points: [
          {
            x: 0.5,
            y: 0.036,
          },
          {
            x: 0.758,
            y: -0.101,
            corner: {
              radius: 0.209,
              smoothing: 0,
            },
          },
        ],
      },
      transform: null,
      gridPhaseDeg: 0,
    },
    burst: {
      shape: {
        kind: 'custom',
        reps: 12,
        mirror: false,
        points: [
          {
            x: 0.5,
            y: -0.006,
            corner: {
              radius: 0.006,
              smoothing: 0,
            },
          },
          {
            x: 0.592,
            y: 0.158,
            corner: {
              radius: 0.006,
              smoothing: 0,
            },
          },
        ],
      },
      transform: null,
      gridPhaseDeg: 0,
    },
    boom: {
      shape: {
        kind: 'custom',
        reps: 15,
        mirror: false,
        points: [
          {
            x: 0.457,
            y: 0.296,
            corner: {
              radius: 0.007,
              smoothing: 0,
            },
          },
          {
            x: 0.5,
            y: -0.051,
            corner: {
              radius: 0.007,
              smoothing: 0,
            },
          },
        ],
      },
      transform: null,
      gridPhaseDeg: 0,
    },
    softBoom: {
      shape: {
        kind: 'custom',
        reps: 16,
        mirror: true,
        points: [
          {
            x: 0.733,
            y: 0.454,
          },
          {
            x: 0.839,
            y: 0.437,
            corner: {
              radius: 0.532,
              smoothing: 0,
            },
          },
          {
            x: 0.949,
            y: 0.449,
            corner: {
              radius: 0.439,
              smoothing: 1,
            },
          },
          {
            x: 0.998,
            y: 0.478,
            corner: {
              radius: 0.174,
              smoothing: 0,
            },
          },
        ],
      },
      transform: null,
      gridPhaseDeg: 0,
    },
    flower: {
      shape: {
        kind: 'custom',
        reps: 8,
        mirror: true,
        points: [
          {
            x: 0.37,
            y: 0.187,
          },
          {
            x: 0.416,
            y: 0.049,
            corner: {
              radius: 0.381,
              smoothing: 0,
            },
          },
          {
            x: 0.479,
            y: 0.001,
            corner: {
              radius: 0.095,
              smoothing: 0,
            },
          },
        ],
      },
      transform: null,
      gridPhaseDeg: 0,
    },
    puffy: {
      shape: {
        kind: 'custom',
        reps: 2,
        mirror: true,
        points: [
          {
            x: 0.5,
            y: 0.053,
          },
          {
            x: 0.545,
            y: -0.04,
            corner: {
              radius: 0.405,
              smoothing: 0,
            },
          },
          {
            x: 0.67,
            y: -0.035,
            corner: {
              radius: 0.426,
              smoothing: 0,
            },
          },
          {
            x: 0.717,
            y: 0.066,
            corner: {
              radius: 0.574,
              smoothing: 0,
            },
          },
          {
            x: 0.722,
            y: 0.128,
          },
          {
            x: 0.777,
            y: 0.002,
            corner: {
              radius: 0.36,
              smoothing: 0,
            },
          },
          {
            x: 0.914,
            y: 0.149,
            corner: {
              radius: 0.66,
              smoothing: 0,
            },
          },
          {
            x: 0.926,
            y: 0.289,
            corner: {
              radius: 0.66,
              smoothing: 0,
            },
          },
          {
            x: 0.881,
            y: 0.346,
          },
          {
            x: 0.94,
            y: 0.344,
            corner: {
              radius: 0.126,
              smoothing: 0,
            },
          },
          {
            x: 1.003,
            y: 0.437,
            corner: {
              radius: 0.255,
              smoothing: 0,
            },
          },
        ],
      },
      transform: {
        scaleY: 0.742,
      },
      gridPhaseDeg: 0,
    },
    puffyDiamond: {
      shape: {
        kind: 'custom',
        reps: 4,
        mirror: true,
        points: [
          {
            x: 0.87,
            y: 0.13,
            corner: {
              radius: 0.146,
              smoothing: 0,
            },
          },
          {
            x: 0.818,
            y: 0.357,
          },
          {
            x: 1,
            y: 0.332,
            corner: {
              radius: 0.853,
              smoothing: 0,
            },
          },
        ],
      },
      transform: null,
      gridPhaseDeg: 0,
    },
    pixelCircle: {
      shape: {
        kind: 'custom',
        reps: 2,
        mirror: true,
        points: [
          {
            x: 0.5,
            y: 0,
          },
          {
            x: 0.704,
            y: 0,
          },
          {
            x: 0.704,
            y: 0.065,
          },
          {
            x: 0.843,
            y: 0.065,
          },
          {
            x: 0.843,
            y: 0.148,
          },
          {
            x: 0.926,
            y: 0.148,
          },
          {
            x: 0.926,
            y: 0.296,
          },
          {
            x: 1,
            y: 0.296,
          },
        ],
      },
      transform: null,
      gridPhaseDeg: 0,
    },
    pixelTriangle: {
      shape: {
        kind: 'custom',
        reps: 1,
        mirror: true,
        points: [
          {
            x: 0.11,
            y: 0.5,
          },
          {
            x: 0.113,
            y: 0,
          },
          {
            x: 0.287,
            y: 0,
          },
          {
            x: 0.287,
            y: 0.087,
          },
          {
            x: 0.421,
            y: 0.087,
          },
          {
            x: 0.421,
            y: 0.17,
          },
          {
            x: 0.56,
            y: 0.17,
          },
          {
            x: 0.56,
            y: 0.265,
          },
          {
            x: 0.674,
            y: 0.265,
          },
          {
            x: 0.675,
            y: 0.344,
          },
          {
            x: 0.789,
            y: 0.344,
          },
          {
            x: 0.789,
            y: 0.439,
          },
          {
            x: 0.888,
            y: 0.439,
          },
        ],
      },
      transform: null,
      gridPhaseDeg: 0,
    },
    bun: {
      shape: {
        kind: 'custom',
        reps: 2,
        mirror: true,
        points: [
          {
            x: 0.796,
            y: 0.5,
          },
          {
            x: 0.853,
            y: 0.518,
            corner: {
              radius: 1,
              smoothing: 0,
            },
          },
          {
            x: 0.992,
            y: 0.631,
            corner: {
              radius: 1,
              smoothing: 0,
            },
          },
          {
            x: 0.968,
            y: 1,
            corner: {
              radius: 1,
              smoothing: 0,
            },
          },
        ],
      },
      transform: null,
      gridPhaseDeg: 0,
    },
    heart: {
      shape: {
        kind: 'custom',
        reps: 1,
        mirror: true,
        points: [
          {
            x: 0.5,
            y: 0.268,
            corner: {
              radius: 0.016,
              smoothing: 0,
            },
          },
          {
            x: 0.792,
            y: -0.066,
            corner: {
              radius: 0.958,
              smoothing: 0,
            },
          },
          {
            x: 1.064,
            y: 0.276,
            corner: {
              radius: 1,
              smoothing: 0,
            },
          },
          {
            x: 0.501,
            y: 0.946,
            corner: {
              radius: 0.129,
              smoothing: 0,
            },
          },
        ],
      },
      transform: null,
      gridPhaseDeg: 0,
    },
  },
} as const satisfies {
  readonly shapes: Readonly<Record<string, MaterialShapeDef>>
  readonly libraryShapes: Readonly<Record<string, MaterialShapeDef>>
}
