# Stratum Studio: React Application Specification

### A build-ready specification for a full studio that authors, explores in 3D, compares, and generates from Stratum .arch models

---

## 0. How to use this document

This is a specification written to be handed to Claude Code (or any engineer) to build the application end to end. It defines the scope, the technology, the repository layout, the domain model as TypeScript types, every core module with its function signatures, the 3D rendering approach, the studio user interface, the state model, the milestones with acceptance criteria, and the testing plan. It closes with a suggested task sequence and example prompts for driving the build with Claude Code.

The working prototype in `playground/stratum-arch-viewer.html`, together with the node validation harness `playground/_parsetest.js`, is the reference implementation. The parser, the branch-free formula evaluator, the conformance rules, the radial layout, and the encoding decisions in that prototype are proven and should be ported rather than reinvented. The Langium grammar `service-architecture-parametric.langium` is the authoritative source for the `.arch` syntax. The method documents `PARAMETRIC-ARCHITECTURE-METHOD.md` and `3D-ENCODING-METHOD.md` are the design rationale.

The three product decisions that shape this spec are settled: the first buildable version is a full studio, the parser is a hand-written TypeScript module ported from the prototype, and the app must render the full parametric catalog including dimensions, blueprints with envelopes, requirements, and best-fit selection.

---

## 1. Product overview

Stratum Studio is a client-side web application for working with Stratum architecture models. It has four workspaces over one shared model.

| Workspace | What the user does |
|---|---|
| Author | Write or paste a `.arch` model in a code editor with syntax highlighting and live validation, load examples, and save and open files |
| Explore | See the parsed model as a parametric 3D city, turn the model's functional knobs, and read conformance live |
| Catalog | Inspect the shared functional dimensions, compare blueprints by the envelope each covers, edit a requirement, and see the best-fit ranking |
| Generate | Produce outputs from the resolved model: deployment manifests, contract stubs, conformance test skeletons, and a service bill of materials, then download them |

A single parsed document flows through all four workspaces, so a change in Author re-flows Explore, Catalog, and Generate.

---

## 2. Technology stack

| Concern | Choice | Rationale |
|---|---|---|
| Language | TypeScript (strict) | Type safety across parser, model, and views |
| UI library | React 18 | The user's standard, and a good fit for panelized tooling |
| Build tool | Vite | Fast dev server and build, first-class TS and React |
| 3D | react-three-fiber with @react-three/drei | Idiomatic React bindings for three.js, declarative scene graph, drei gives OrbitControls, Billboard, Html labels, and bounds helpers |
| State | Zustand | Small, hook-based global store with derived selectors and no boilerplate |
| Code editor | Monaco Editor (@monaco-editor/react) | Syntax highlighting via a Monarch tokenizer for `.arch`, inline validation markers |
| Styling | CSS modules or Tailwind (implementer choice) | Keep the dark studio theme from the prototype; font is Segoe UI |
| File save and open | File System Access API with a download fallback | Save and open `.arch` files client-side, no backend |
| Testing | Vitest, React Testing Library, Playwright | Unit tests for core modules, component tests for panels, one end-to-end smoke test |
| Lint and format | ESLint and Prettier | Consistent code |
| Package manager | pnpm | Fast, deterministic |

The application is a static single-page app with no backend. All parsing, resolving, conformance, layout, and generation run in the browser.

---

## 3. Repository structure

```
stratum-studio/
  index.html
  package.json
  vite.config.ts
  tsconfig.json
  src/
    main.tsx
    App.tsx
    core/                      # framework-agnostic, no React or three imports
      types.ts                 # the domain model (section 4)
      lexer.ts                 # tokenizer
      parser.ts                # .arch -> ArchDocument
      formula.ts               # branch-free expression evaluator
      resolve.ts               # blueprint + overrides -> ResolvedModel
      conformance.ts           # verdicts, cycle detection, report
      selection.ts             # score blueprints against a requirement
      layout.ts                # radial polar layout -> LayoutResult
      encoding.ts              # kinds, layers, colors, shape ids, tiers
      generate/
        manifests.ts
        contracts.ts
        conformanceTests.ts
        bom.ts
        index.ts               # FileArtifact type + generateAll
      registry.ts              # service-kind registry (glyph, layer, color)
      index.ts                 # public core API barrel
    state/
      store.ts                 # Zustand store + actions
      selectors.ts             # memoized derived values
    three/
      SceneRoot.tsx
      CameraRig.tsx
      LayerPlanes.tsx
      DomainVolumes.tsx
      ServiceBuilding.tsx
      glyphs/                  # one component per kind
        EntityGlyph.tsx
        WorkflowGlyph.tsx
        IntegrationGlyph.tsx
        ExperienceGlyph.tsx
        PlatformGlyph.tsx
      SyncConnectors.tsx
      EventSpokes.tsx
      Riser.tsx
      Labels.tsx
    ui/
      workspaces/
        AuthorPanel.tsx
        ExplorePanel.tsx
        CatalogPanel.tsx
        GeneratePanel.tsx
      components/
        Viewport.tsx           # wraps the r3f Canvas
        KnobsPanel.tsx
        ViewToggles.tsx
        ConformancePanel.tsx
        StatTiles.tsx
        Elevation2D.tsx        # the coordinated 2D SVG view
        Legend.tsx
        MonacoArch.tsx         # Monaco with the .arch language
        FileBar.tsx
      theme.css
    examples/
      shopflow.arch
      ridehailing.arch
      streaming.arch
      legacybanking.arch
      commerce-catalog.arch    # the full catalog example
    fixtures/                  # copies used by tests
  tests/
    core/*.test.ts
    ui/*.test.tsx
    e2e/smoke.spec.ts
```

The `core/` directory has no dependency on React or three.js, so it is unit-testable in isolation and reusable in a future CLI or server.

---

## 4. Domain model (src/core/types.ts)

These types are the contract the whole application shares. Implement them exactly.

```ts
export type ServiceKind = 'entity' | 'workflow' | 'integration' | 'experience' | 'platform';
export type Layer = 0 | 1 | 2 | 3;

// ---- parsed document ----
export interface ArchDocument {
  root: 'system' | 'blueprint' | 'catalog';
  name: string;
  catalog?: Catalog;              // present when root === 'catalog'
  blueprints: Blueprint[];        // one entry for system/blueprint, many for catalog
  errors: ParseError[];
}

export interface ParseError { message: string; token?: string; index?: number; }

export interface Catalog {
  name: string;
  dimensions: Dimension[];
  blueprints: Blueprint[];
  requirements: Requirement[];
  selections: Selection[];
}

export interface Dimension {
  name: string;
  kind: 'count' | 'flag' | 'choice' | 'set';
  values?: string[];              // for choice and set
  min?: number; max?: number;     // for count
  meaning?: string;
}

export interface Blueprint {
  name: string;
  description?: string;
  envelope: Fit[];                // may be empty for a plain system
  variables: Record<string, VarValue>;
  configurator: Knob[];
  components: ComponentDef[];
  channels: Channel[];
  services: Service[];            // all services, each carries its context
  deployment?: DeploymentUnit[];
  policies: Policy[];
}

export type VarValue =
  | { lit: number }
  | { formula: string }           // stored without the leading '='
  | { ref: string };

export interface Fit { dimension: string; coverage: Coverage; }
export type Coverage =
  | { type: 'count'; min: number; max: number }
  | { type: 'options'; options: string[] }
  | { type: 'flag'; value: boolean };

export interface Requirement { name: string; description?: string; needs: Need[]; }
export interface Need { dimension: string; value: NeedValue; }
export type NeedValue =
  | { count: number }
  | { choice: string }
  | { members: string[] }
  | { flag: boolean };

export interface Selection {
  requirement: string;
  candidates: string[];           // blueprint names, empty means all
  overrides: { variable: string; value: number | string | boolean }[];
}

export interface Knob {
  target: string;
  control: 'slider' | 'number' | 'select' | 'toggle';
  label: string;
  min?: number; max?: number; step?: number;
  options?: { value: number; label: string }[];
}

export interface ComponentDef {
  name: string;
  params: { name: string; default?: number; label?: string }[];
  variables: Record<string, VarValue>;
  services: Service[];
}

export interface Channel { name: string; transport?: string; delivery?: string; events: EventDecl[]; }
export interface EventDecl { name: string; category: 'domain' | 'integration' | 'command'; schema?: string; enabled?: string; }

export interface Service {
  name: string;
  kind: ServiceKind;
  context: string;                // 'Platform' for system-level platform services
  enabled?: string | number;      // formula string (with leading '=') or literal
  aggregate?: string;
  persistence?: Persistence;
  api?: ApiExposure;
  emits: string[];
  subscribes: string[];
  calls: SyncCall[];
  uses: string[];
  capability?: string;
  external?: string;
  protocol?: string;
  client?: string;
  coordination?: string;
  steps: Step[];
}

export interface SyncCall { to: string; via?: string; purpose?: 'query' | 'command'; }
export interface Step { name: string; invokes?: string; onEvent?: string; compensation?: string; }
export interface Persistence { ownership: 'embedded' | 'shared'; store?: string; named?: string; because?: string; }
export interface ApiExposure { style: string; scope?: string; contract?: string; }
export interface DeploymentUnit { service: string; replicas?: number | string; scaling?: string; namespace?: string; }
export interface Policy { rule: PolicyRule; severity: 'error' | 'warn' | 'off'; note?: string; }

export type PolicyRule =
  | 'no-sync-between-entities'
  | 'db-per-service'
  | 'no-shared-db-without-justification'
  | 'events-globally-unique'
  | 'integration-isolates-externals'
  | 'platform-no-business-deps'
  | 'every-service-classified'
  | 'async-by-default'
  | 'external-api-needs-contract'
  | 'workflow-owns-no-entity-data'
  | 'experience-reads-only'
  | 'no-cyclic-context-dependencies'
  | 'variable-within-declared-bounds'
  | 'requirement-within-envelope'
  | 'calls-must-flow-down';

// ---- resolved (after variables + overrides + enabled) ----
export interface ResolvedModel {
  blueprint: string;
  scope: Record<string, number>;
  services: Service[];            // active only
  byName: Record<string, Service>;
  sync: Connection[];             // from active service calls, both ends active
  events: EventFlow[];            // deduped: unique (from,to,event) with both ends active
  participants: string[];         // service names participating in any event
}
export interface Connection { from: string; to: string; }
export interface EventFlow { from: string; to: string; event: string; }

export interface Verdict { ok: boolean; rule?: PolicyRule; }
export interface Finding { from: string; to: string; rule: PolicyRule; severity: 'error' | 'warn'; }
export interface ConformanceReport { findings: Finding[]; cycles: string[][]; pass: boolean; }

// ---- layout ----
export interface Vec3 { x: number; y: number; z: number; }
export interface LayoutResult {
  positions: Record<string, Vec3>;
  angles: Record<string, number>;      // for outward-facing rotation
  domains: string[];
  domainColor: Record<string, number>; // hex
  tierY: Record<number, number>;
  presentLayers: Layer[];
  radius: number;
  maxRadius: number;
  planeSize: number;
}

// ---- selection ----
export interface BlueprintScore { blueprint: string; score: number; perDimension: Record<string, number>; }

// ---- generation ----
export interface FileArtifact { path: string; language: string; content: string; }
```

---

## 5. Core modules

Each core module is pure TypeScript with the signatures below. Port the algorithms from the prototype and harden them with types and tests.

### 5.1 Lexer (core/lexer.ts)

```ts
export function tokenize(src: string): string[];
```

Strips line comments and block comments, then emits atomic tokens. The token regex from the prototype is the reference: quoted strings stay whole, plus words, numbers, and the single-character punctuation set `{ } [ ] , = . $`. No newline tokens are needed, because statements are keyword-led and lists continue only on commas.

### 5.2 Parser (core/parser.ts)

```ts
export function parseArch(src: string): ArchDocument;
```

A recursive-descent parser over the token stream. It must handle the full parametric catalog grammar as defined in `service-architecture-parametric.langium`. Requirements:

- Top level detection. If the text contains a `catalog` block, parse it into `Catalog` with its `dimensions`, `blueprints`, `requirements`, and `selections`, and set `root: 'catalog'`. If the top level is a bare `system` or `blueprint`, parse that single body into one `Blueprint` and set `root` accordingly. A `system` and a `blueprint` share the same body grammar.
- Blueprint body. Parse `describes`, `envelope`, `variables`, `configurator`, `components`, `channel` blocks, `context` blocks, system-level `platform service` declarations, `deployment`, and `policy` statements.
- Envelope. Parse each `covers <dimension> in A..B | is opt, opt | flag yes|no` into a `Fit`.
- Dimensions. Parse `dimension <name> : count|flag|choice|set [domain [ ... ] | range A..B] [meaning "..."]`.
- Requirements and selection. Parse `requirement { needs <dim> = N | is X | includes a,b | flag yes }` and `select bestFit for <req> [from ...] [customize { set v = x }]`.
- Services. For each context and for system-level platform services, parse the service body: `enabled`, `aggregate`, `persistence`, `api`, `emits`, `subscribes`, `calls` (with optional `via` and `for`), `uses`, `capability`, and `steps` where each `step ... invokes <svc>` contributes a synchronous call.
- Tolerance. Unknown keywords and unhandled blocks are skipped safely. A brace-delimited block is skipped by matching braces. A simple statement is skipped by consuming tokens until the next known statement starter or a closing brace. The parser must never throw on the example files. Recoverable problems are collected into `ArchDocument.errors` with a message and the offending token.

The prototype's `parseArch` is the reference for the subset. Extend it with the catalog, envelope, dimension, requirement, and selection productions.

### 5.3 Formula engine (core/formula.ts)

```ts
export function evalFormula(expr: string, scope: Record<string, number>): number;
```

A branch-free arithmetic evaluator supporting `+ - * /`, parentheses, numbers, identifiers resolved from `scope`, and the pure functions `min, max, clamp, round, floor, ceil, abs`. A leading `=` is stripped before evaluation. Unknown identifiers resolve to `0`. The evaluator never throws. This matches the prototype's `evalExpr` and the Wadi formula language, which is deliberately total and has no control flow.

### 5.4 Resolver (core/resolve.ts)

```ts
export function resolveVariables(bp: Blueprint, overrides: Record<string, number>): Record<string, number>;
export function isActive(svc: Service, scope: Record<string, number>): boolean;
export function resolveBlueprint(bp: Blueprint, overrides: Record<string, number>): ResolvedModel;
```

`resolveVariables` seeds the scope from literal variables and overrides, then evaluates formula variables to a fixed point over a bounded number of passes. `isActive` returns true when `enabled` is absent, non-zero literal, or a formula that evaluates non-zero. `resolveBlueprint` filters to active services, expands component instances into concrete services (flattening params in the host scope), builds synchronous connections from active `calls` and `steps.invokes` where both ends are active, and builds deduplicated event flows from `emits` and `subscribes` matched by event name. Component expansion may be deferred to milestone M4 if a first pass ignores components, but the interface must exist from the start.

### 5.5 Conformance engine (core/conformance.ts)

```ts
export function layerOf(kind: ServiceKind): Layer;   // platform 0, entity 1, integration 1, workflow 2, experience 3
export function verdictFor(c: Connection, byName: Record<string, Service>): Verdict;
export function findContextCycles(sync: Connection[], byName: Record<string, Service>): string[][];
export function conformanceReport(resolved: ResolvedModel, policies: Policy[]): ConformanceReport;
```

`verdictFor` applies the rule set in order: a platform service calling a non-platform service violates `platform-no-business-deps`; an entity calling an entity violates `no-sync-between-entities`; a call whose target layer is above the caller violates `calls-must-flow-down`; otherwise legal. `findContextCycles` builds the context dependency graph from cross-context business calls and returns any cycle for `no-cyclic-context-dependencies`. `conformanceReport` runs the enabled policies at their severity and returns findings and cycles. The severity of each policy comes from the model's `policies`, defaulting to `error` for the structural rules when a policy is not declared. This matches the prototype's `verdict` and `contextCycle`.

### 5.6 Selection engine (core/selection.ts)

```ts
export function scoreBlueprint(bp: Blueprint, req: Requirement, dims: Dimension[]): BlueprintScore;
export function rankBlueprints(catalog: Catalog, requirementName: string): BlueprintScore[];
```

Scoring is a weighted per-dimension match summed and normalized, as defined in `PARAMETRIC-ARCHITECTURE-METHOD.md`. For a choice dimension the requirement value must be in the covered options, scored full or zero, weighted highest. For a count dimension the value scores full inside the covered range and tapers by distance outside. For a set dimension the score is the fraction of required members the envelope covers. For a flag dimension the score is full when equal. A blueprint that fails the archetype-style choice dimension is capped low. The function returns a per-dimension breakdown so the UI can explain the ranking.

### 5.7 Layout engine (core/layout.ts)

```ts
export function layout(resolved: ResolvedModel): LayoutResult;
```

Port the radial polar layout from the prototype. Domains are the distinct contexts, placed as angular sectors around the central axis. Within a domain, services fan along the ring ordered by layer, one angular slot each. Height encodes the layer through `tierY`. The radius auto-sizes so the largest domain's fan fits its sector with a gap. The vertical gap is proportional to the radius. The function returns positions, per-service outward-facing angles, per-domain colors, the tier heights, the present layers, and sizing values for the planes and camera. This module is pure math and must be unit-tested with fixed inputs.

### 5.8 Encoding and registry (core/encoding.ts, core/registry.ts)

Central tables so the visual language has one source of truth.

```ts
export const KIND_LAYER: Record<ServiceKind, Layer>;
export const KIND_COLOR: Record<ServiceKind, number>;
export const KIND_SHAPE: Record<ServiceKind, string>;   // 'data drum' etc, for the legend
export const TIER_TINT: Record<Layer, number>;
export const TIER_NAME: Record<Layer, string>;
export const DOMAIN_PALETTE: number[];

export interface KindDefinition {
  kind: ServiceKind;
  layer: Layer;
  color: number;
  label: string;
  Glyph: React.FC<{ color: number }>;   // the 3D glyph component
  modelUrl?: string;                     // optional GLB override
}
export const kindRegistry: Record<ServiceKind, KindDefinition>;
```

The registry is the extension point. Adding a service kind or swapping a procedural glyph for a GLB model is a single registry entry. The GLB hook stays open through `modelUrl`.

### 5.9 Generators (core/generate/*)

```ts
export function generateManifests(resolved: ResolvedModel, bp: Blueprint): FileArtifact[];   // one Kubernetes Deployment and Service per active service
export function generateContracts(resolved: ResolvedModel): FileArtifact[];                  // OpenAPI or AsyncAPI stubs per service with an api or events
export function generateConformanceTests(resolved: ResolvedModel, policies: Policy[]): FileArtifact[]; // ArchUnitTS or ts-arch style tests from the enabled policies
export function generateBOM(resolved: ResolvedModel): FileArtifact;                          // markdown or json: service counts by kind, domains, events, calls, violations
export function generateAll(resolved: ResolvedModel, bp: Blueprint, policies: Policy[]): FileArtifact[];
```

Generators are pure and return in-memory `FileArtifact` values that the Generate workspace previews and downloads as a zip. Keep each generator small and covered by a golden-file test.

---

## 6. 3D rendering with react-three-fiber

The scene is declarative. The layout module produces positions and the components render them. Nothing computes geometry in the render loop that the layout module could compute once.

### 6.1 Component tree

```
<Viewport>                         # wraps <Canvas>
  <SceneRoot>                      # reads layout + resolved from selectors
    <CameraRig/>                   # OrbitControls (drei) + auto-frame on model change
    <Lights/>                      # ambient + two directional
    <GroundGrid/>
    <LayerPlanes/>                 # semi-transparent slab + framed edge per present tier, tier label
    <DomainVolumes/>               # transparent box per domain enclosing its services, domain label
    <Riser/>                       # central event axis cylinder
    {services.map(s =>
      <ServiceBuilding key layout>
        <Glyph kind color/>        # from kindRegistry, rotated to face outward
        <Label text/>              # drei Billboard or Html, identity
      </ServiceBuilding>) }
    <SyncConnectors/>              # tube + arrowhead per sync call, teal legal or red violation
    <EventSpokes/>                 # one deduped spoke per participating service to the axis
  </SceneRoot>
</Viewport>
```

### 6.2 Rendering rules

- Glyphs are procedural meshes built from primitives, one component per kind, matching the prototype vocabulary: entity as a data drum, workflow as a process cog, integration as a boundary gateway, experience as a client screen, platform as a foundation rack. Each is rotated so it faces outward from the central axis using the angle from the layout.
- Connectors read their verdict from the conformance selector. Legal calls are teal and point down the layer gradient. Violations are red and thicker. Each connector has an arrowhead at the target.
- Event spokes are one thin horizontal line per participating service to the central axis at that service's height. Do not draw one line per emitter-subscriber pair. This was a defect in an earlier prototype build and is fixed here by construction.
- Labels are billboarded so they always face the camera, and they can be toggled off. Tier labels rest on the left edge of each tier plane. Domain labels sit above each domain volume.
- View toggles control shapes versus plain blocks, labels, layer planes, domain volumes, and the event backbone.
- Interaction. Hovering a building shows a tooltip with the service name, kind, and context. Clicking a violation in the conformance panel highlights its connector in the scene and its line in the 2D elevation, a two-way brush and link.
- Auto-frame. When the resolved model changes identity (a new blueprint or a newly parsed document), the camera reframes to fit the ring and the stack. Turning a knob keeps the current camera. The vertical spacing is proportional to the layout radius so scale stays balanced across models.

### 6.3 Performance

- Memoize geometry and materials. Glyph geometries per kind are created once and reused. Do not allocate geometry inside the render function.
- Prefer instanced meshes if a model exceeds a few hundred services. The example models are small, so start simple and add instancing only if a large model needs it.
- The scene subscribes to the store through narrow selectors so a knob toggle re-renders only what changed.

---

## 7. Studio user interface

A left rail switches workspaces. The theme is the dark studio palette from the prototype with Segoe UI.

### 7.1 Author workspace

- An example selector that loads one of the bundled `.arch` files into the editor.
- A Monaco editor bound to a `.arch` language with a Monarch tokenizer that highlights keywords, service kinds, strings, numbers, and comments.
- Live validation. On each edit, parse and show `ArchDocument.errors` as Monaco markers and as a list. A green status line shows the parsed name and service count on success.
- A file bar with open and save using the File System Access API, and a download fallback.

### 7.2 Explore workspace

- The `Viewport` filling the center.
- A knobs panel generated from the active blueprint's `configurator`. Toggles for flags, selects for option lists, number or slider inputs for counts. If a blueprint has no configurator, derive toggles from its zero-or-one variables.
- A view toggles panel for the rendering options in 6.2.
- A conformance panel showing the violation count, each finding with its rule and its source and target, and a click that highlights the connector.
- Stat tiles for services, domains, calls, events, violations, and kinds.
- The 2D elevation, an SVG that draws the same model and the same verdicts flat, domains as columns and layers as rows, brushed and linked with the 3D scene.
- A blueprint switcher when the document is a catalog with several blueprints.

### 7.3 Catalog workspace

- A dimensions list showing each shared functional dimension, its kind, and its domain.
- A blueprint list where each blueprint shows the envelope it covers per dimension.
- A requirement editor that lets the user set each dimension's target value, seeded from a `requirement` in the document if present.
- A selection result that ranks the blueprints by fit against the requirement, shows the percentage and the per-dimension breakdown, and highlights the best fit. Selecting a blueprint here sets it as the active blueprint for the Explore and Generate workspaces.

### 7.4 Generate workspace

- A checklist of output kinds: manifests, contracts, conformance tests, bill of materials.
- A preview pane that shows the generated files for the current resolved model with syntax highlighting.
- A download control that packages the selected artifacts as a zip.
- The outputs reflect the current blueprint and knob settings, so a change in Explore changes what Generate produces.

---

## 8. State management (src/state/store.ts)

A single Zustand store holds the source of truth. Derived values are computed by memoized selectors rather than being stored, so they cannot drift.

```ts
interface StudioState {
  // source of truth
  source: string;
  document: ArchDocument | null;
  activeBlueprint: string | null;         // name within the document
  overrides: Record<string, number>;      // knob values for the active blueprint
  requirementName: string | null;         // catalog workspace
  requirementDraft: Requirement | null;   // editable requirement
  view: {
    shapes: boolean; labels: boolean; planes: boolean;
    domains: boolean; events: boolean;
  };
  selectedConnection: number | null;      // brush and link
  workspace: 'author' | 'explore' | 'catalog' | 'generate';

  // actions
  setSource(src: string): void;           // parse, update document and errors, reset overrides
  parse(): void;
  setActiveBlueprint(name: string): void;
  setOverride(variable: string, value: number): void;
  setView(patch: Partial<StudioState['view']>): void;
  selectConnection(id: number | null): void;
  setRequirement(req: Requirement): void;
  setWorkspace(w: StudioState['workspace']): void;
}
```

Memoized selectors in `selectors.ts` compute the derived pipeline:

```ts
selectBlueprint(state): Blueprint | null;
selectResolved(state): ResolvedModel | null;         // resolveBlueprint(blueprint, overrides)
selectLayout(state): LayoutResult | null;            // layout(resolved)
selectReport(state): ConformanceReport | null;       // conformanceReport(resolved, policies)
selectRanking(state): BlueprintScore[] | null;       // rankBlueprints(catalog, requirement)
selectArtifacts(state): FileArtifact[] | null;       // generateAll(resolved, blueprint, policies)
```

Each selector is memoized on its inputs so a knob change recomputes only the resolved, layout, report, and artifacts, and an editor change recomputes from the document down.

---

## 9. Data flow

```mermaid
flowchart TD
  SRC["source text (Author)"] --> P["parseArch"]
  P --> DOC["ArchDocument"]
  DOC --> BP["active Blueprint"]
  OVR["knob overrides"] --> RES["resolveBlueprint"]
  BP --> RES
  RES --> RM["ResolvedModel: active services, sync, events"]
  RM --> LAY["layout: positions, tiers, domains"]
  RM --> CONF["conformanceReport: findings, cycles"]
  RM --> GEN["generateAll: manifests, contracts, tests, BOM"]
  DOC --> CAT["Catalog: dimensions, envelopes"]
  REQ["requirement draft"] --> SEL["rankBlueprints"]
  CAT --> SEL
  LAY --> V3["3D scene"]
  CONF --> V3
  CONF --> V2["2D elevation"]
  SEL --> CW["Catalog workspace"]
  GEN --> GW["Generate workspace"]
```

Every box after the source is a pure function of the boxes before it, which mirrors the Wadi resolver contract and keeps the whole app testable and predictable.

---

## 10. Milestones and acceptance criteria

Build in order. Each milestone is shippable.

### M1: Core and viewer

- The `core` modules parse, resolve, apply conformance, and lay out the four subset examples.
- The Explore workspace renders the 3D city with glyphs, labels, layer planes, domain volumes, connectors, and event spokes.
- Knobs from the configurator re-flow the model, and conformance updates live.
- Acceptance: loading each example renders without error, LegacyBanking shows two violations with red connectors, and turning ShopFlow's knobs changes the active service set.

### M2: Authoring

- Monaco editor with the `.arch` language, live validation markers, example loading, and file open and save.
- Acceptance: editing the source updates the 3D view on a debounce, a malformed model shows a clear error and keeps the last good view, and a file round-trips through save and open.

### M3: Catalog and selection

- Parse the full catalog. The Catalog workspace shows dimensions, blueprint envelopes, an editable requirement, and a best-fit ranking. Selecting a blueprint sets the active one.
- Acceptance: the commerce catalog example parses, changing the requirement archetype re-ranks the blueprints, and the best fit matches the expected blueprint for a known requirement.

### M4: Generation and components

- Component instances expand during resolve. The Generate workspace produces manifests, contracts, conformance tests, and a bill of materials, previews them, and downloads a zip.
- Acceptance: the generated manifest count equals the active service count, the bill of materials totals match the stat tiles, and a golden-file test locks each generator's output.

### M5: Polish

- Instancing if needed, accessibility pass, responsive layout, saved camera views, and a short in-app help.
- Acceptance: keyboard navigation reaches every control, the app is usable at common laptop widths, and no visual encoding relies on color alone.

---

## 11. Testing strategy

- Core unit tests are the backbone. Port `_parsetest.js` to Vitest. For every example fixture assert the parsed service count, the active count under default and toggled overrides, the number of sync calls and event flows, and the conformance findings. LegacyBanking must assert exactly the two known violations.
- Formula tests cover the operators, the functions, unknown identifiers resolving to zero, and the branch-free idioms such as `1 - min(1, abs(x - 3))`.
- Layout tests assert that domains do not overlap for each fixture and that positions are deterministic for fixed input.
- Selection tests assert the ranking for a known requirement against the catalog.
- Generator tests are golden-file comparisons.
- Component tests with React Testing Library cover the knobs panel generating the right controls from a configurator, and the conformance panel listing findings.
- One Playwright smoke test loads the app, selects each example, and asserts the canvas renders and the stat tiles populate.

Keep the example `.arch` files and their expected metrics as shared fixtures so a grammar change updates one place.

---

## 12. Non-functional requirements

- Performance. A model of up to a few hundred services renders at interactive frame rates. Parsing and resolving a model complete within a frame budget on each keystroke, debounced.
- Accessibility. Every control is keyboard reachable, color is never the only signal, and the 2D elevation and the conformance list are a complete substitute for anything read in 3D.
- Responsiveness. The layout works down to a typical laptop width, with the side panels collapsible.
- Browsers. Current Chrome, Edge, Firefox, and Safari. WebGL is required for the 3D view, and the other workspaces degrade to function without it.
- Privacy. The app is client-side and stores nothing off the device. File open and save are local.

---

## 13. Coding standards

- TypeScript strict mode, no implicit any, exhaustive switch over the service kinds and policy rules.
- The `core` directory imports neither React nor three.js.
- Pure functions for all model transforms, with side effects confined to the store and the file bar.
- One component per file, small and focused. Co-locate a component's styles.
- Prettier and ESLint enforced in CI. Do not use em-dashes in user-facing copy.

---

## 14. Driving the build with Claude Code

Bootstrap:

```
pnpm create vite@latest stratum-studio -- --template react-ts
cd stratum-studio
pnpm add three @react-three/fiber @react-three/drei zustand @monaco-editor/react jszip
pnpm add -D vitest @testing-library/react @testing-library/jest-dom @playwright/test eslint prettier
```

Suggested task sequence, one prompt per step, in this order:

1. Create `src/core/types.ts` from section 4 verbatim.
2. Port the lexer and the parser subset from `playground/stratum-arch-viewer.html` into `core/lexer.ts` and `core/parser.ts`, then extend the parser for the catalog, dimensions, envelope, requirement, and selection productions per section 5.2 and the Langium grammar.
3. Port `core/formula.ts` and `core/resolve.ts`, and write Vitest tests from `_parsetest.js`.
4. Port `core/conformance.ts` and `core/layout.ts` with tests.
5. Build the Zustand store and selectors from section 8.
6. Build the r3f scene from section 6, one component at a time, glyphs first.
7. Build the Explore workspace panels from section 7.2.
8. Add Monaco authoring from section 7.1.
9. Add `core/selection.ts` and the Catalog workspace from section 7.3.
10. Add `core/generate/*` and the Generate workspace from section 7.4.
11. Add the Playwright smoke test and the accessibility pass.

At each step, point Claude Code at the reference files in this folder. The prototype holds the working algorithms, the Langium grammar holds the syntax, and this spec holds the structure.

---

## 15. Appendix: fixed encodings

Service kind to layer, color, and shape:

| Kind | Layer | Color | Shape |
|---|---|---|---|
| platform | 0 | grey | foundation rack |
| entity | 1 | blue | data drum |
| integration | 1 | red | boundary gateway |
| workflow | 2 | amber | process cog |
| experience | 3 | green | client screen |

Conformance rules to evaluate in the viewer, in order:

| Rule | Legal geometry | Violation |
|---|---|---|
| platform-no-business-deps | foundation does not call up | a call from a platform service to a non-platform service |
| no-sync-between-entities | entities integrate by events or a workflow | a call from an entity to another entity |
| calls-must-flow-down | calls point down the layer gradient | a call whose target layer is above the caller |
| no-cyclic-context-dependencies | context dependencies form a directed acyclic graph | a cycle among contexts |

Generator outputs:

| Generator | Output |
|---|---|
| manifests | one Kubernetes Deployment and Service per active service, namespaced by context |
| contracts | an OpenAPI stub per service with an api, an AsyncAPI stub per channel |
| conformanceTests | one ts-arch or ArchUnitTS test per enabled policy |
| bom | a markdown bill of materials: counts by kind, domains, events, calls, and findings |

---

*End of specification.*


