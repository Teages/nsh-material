/**
 * MD3 Expressive catalog — entry point.
 *
 * The app itself (adaptive shell, registry and pages) lives in
 * `src/catalog/`; see `docs/catalog-rebuild.md`.
 */

import { mount } from "nsh";

import { App } from "./src/catalog/shell";

mount(App);
