# Stratum Studio

A client-side React studio for authoring, exploring in 3D, comparing, and generating from
Stratum `.arch` architecture models. Built to the specification in
[`specs/STRATUM-STUDIO-SPEC.md`](specs/STRATUM-STUDIO-SPEC.md).

Four workspaces over one shared, live-reflowing model:

- **Author** — a Monaco editor with `.arch` syntax highlighting, live validation, example loading, and local open/save.
- **Explore** — the parsed model as a parametric 3D city (glyphs, layer planes, domain volumes, event backbone, conformance-colored connectors), with functional knobs, a coordinated 2D elevation, and live conformance.
- **Catalog** — shared functional dimensions, blueprint envelopes, an editable requirement, and a best-fit ranking with a per-dimension breakdown.
- **Generate** — deployment manifests, contract stubs, conformance test skeletons, and a bill of materials, previewed and downloaded as a zip.

## Stack

TypeScript (strict) · React 19 · Vite · react-three-fiber + drei · Zustand · Monaco · Tailwind · Vitest · Playwright.

The `src/core/` directory is framework-agnostic (no React, no three.js) and fully unit-tested:
lexer, parser, formula engine, resolver, conformance, layout, selection, and generators.

## Commands

```bash
pnpm install     # install dependencies
pnpm dev         # start the dev server
pnpm test        # run the Vitest unit suite
pnpm e2e         # run the Playwright smoke test
pnpm build       # type-check and produce a production build
pnpm lint        # run oxlint
```

## Layout

```
src/core/     pure model: types, lexer, parser, formula, resolve, conformance, layout, selection, generate
src/state/    Zustand store + memoized selectors
src/three/    react-three-fiber scene, glyphs, connectors, camera
src/ui/       workspaces and panels
src/examples/ bundled .arch models
tests/        core unit tests, state tests, e2e smoke test
specs/        the specification and reference artifacts
```

The app is a static single-page app with no backend. All parsing, resolving, conformance,
layout, and generation run in the browser; file open/save are local.
