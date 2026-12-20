# Third-Party Notices

This repository includes third-party components licensed under the Apache
License, Version 2.0. Their original licenses and copyright notices are
preserved below and in the vendored source files.

The full Apache License 2.0 text is provided in [`src/color/LICENSE`](src/color/LICENSE).

## Google Material Color Utilities (`src/color/`)

The vendored Material color utilities under `src/color/` are derived from
[`material-foundation/material-color-utilities`](https://github.com/material-foundation/material-color-utilities)
`typescript/` at commit `bd811e4ca2ab94c4ce3cadc89c19b1820b9704b3`
(2026-10-19).

- **License:** Apache License 2.0 (full text in [`src/color/LICENSE`](src/color/LICENSE))
- **Copyright:** Copyright 2021 Google LLC (and other files Copyright 2021–2026 Google LLC)
- **Provenance:** See `src/color/index.ts` and the license header in individual source files.

Only the non-test modules needed by the public color-scheme API are vendored;
`src/color/index.ts` is specific to this repository.

## AndroidX Shapes (`src/foundation/shape.ts`, `src/foundation/shape-data.ts`)

The rounded-corner cubic math in `src/foundation/shape.ts` and the 35 Material
shape definitions in `src/foundation/shape-data.ts` are transcribed from
AndroidX [`androidx.graphics.shapes`](https://github.com/androidx/androidx)
(`RoundedPolygon.kt`, `MaterialShapes.kt`, and related sources).

- **License:** Apache License 2.0 (full text in [`src/color/LICENSE`](src/color/LICENSE))
- **Copyright:** Copyright The Android Open Source Project
- **Provenance:** See the header comments in `src/foundation/shape.ts` and
  `src/foundation/shape-data.ts`.
