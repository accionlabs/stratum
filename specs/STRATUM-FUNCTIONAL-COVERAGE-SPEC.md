# Stratum Functional Coverage: Specification and Implementation Plan

### Extending Stratum with a functional ontology DSL and a coverage engine that validates whether an architecture fully realizes its functional requirements

---

## 0. Context and intent

Stratum today models the **Architecture** layer of an application. The Semantic Engineering
method (see `/Users/ashutoshbijoor/Code/semantic-engineering-site`) frames an application as a
**four-layer ontology** owned by four custodians:

| Layer | Custodian | Hierarchy |
|---|---|---|
| **Functional** | Product Owner | Persona → Outcome → Scenario → Step → Action |
| **Design** | UX Designer | Atom → Molecule → Organism → Template → Page (+ User Journey → Flow → Page) |
| **Architecture** | Architect | Services, boundaries, dependencies, data stores, integration paths |
| **Code** | Engineering Team | File → Class → Function → Statement → API Endpoint |

Stratum is the Architecture layer. This extension adds the **Functional** layer as a second DSL
(`.func`) and a **coverage engine** that connects the two: it maps each functional node to the
architecture and answers the question an architecture diagram alone cannot: **does this
architecture actually realize every functional outcome, and is every service earning its place?**

This is the cross-layer traceability the method calls the "Impact Report" and the "Functional
Gate," reduced to the two layers Stratum owns. A powerful consequence of Stratum's parametric
core: because coverage is computed against the *resolved* model, turning a functional knob off
disables a service and **live-uncovers** the outcomes that depended on it.

The functional ontology's exact vocabulary and guardrails are taken from the site and must be
honored: the five node types are `Persona, Outcome, Scenario, Step, Action`; the tree is
single-parent (no orphans) and acyclic; `Scenario/Step/Action` require a description; a Persona is
a domain role (never a technical role like `Service`/`Controller`) or the literal `System`; an
Outcome is stated in the user's language; every node should carry a citation. Do not import
`journey`, `flow`, or `capability` as functional node types (they belong to other layers).

**Settled decisions (from the user):**
- **Scope:** full. Core engine + tests, a new **Coverage** workspace, a `.func` editor, and a 3D coverage overlay in Explore.
- **Mapping is flexible, not forced.** `realizedBy` may appear on any functional node. Higher-level mapping is more encapsulated (fewer relationships); lower-level mapping is more granular. Coverage supports both.
- **Separate file.** A standalone `.func` model references a Stratum model by service name and is loaded alongside it in the studio.

---

## 1. The `.func` language

A `.func` file declares a functional ontology and, optionally, its mapping onto architecture
elements. The grammar reuses Stratum's tokenizer (`src/core/lexer.ts`) and the same lenient
recursive-descent style as the `.arch` parser.

```func
functional ShopFlowRequirements for ShopFlow {
  description "What users need from the storefront."

  persona Shopper "a customer browsing and buying" {

    outcome PlaceAnOrder "buy the items in my cart" {
      scenario Checkout {
        description "Shopper completes a purchase from the cart."
        step SubmitOrder {
          description "The order is created and acknowledged."
          realizedBy OrderService, CheckoutSaga        // bare name = service
        }
        step PayForOrder {
          description "Payment is captured."
          realizedBy service PaymentGateway, event PaymentCaptured
        }
      }
    }

    // Mapping at the OUTCOME level: encapsulated. The whole outcome is realized
    // by these services; its scenarios/steps need no individual mapping.
    outcome TrackShipment "see where my order is" {
      realizedBy ShippingProvider
      scenario ViewStatus {
        description "Shopper opens the order and sees the shipment status."
        step OpenOrder  { description "Load the order and its shipment." }
      }
    }
  }

  persona ReturningCustomer "a customer who wants to return an item" {
    outcome RequestAReturn "return an item and get a refund" {
      scenario StartReturn {
        description "Customer requests a return from a past order."
        step FileReturn {
          description "A return is authorized and a refund is scheduled."
          realizedBy ReturnSaga          // disabled when has_returns = 0
        }
      }
    }
  }
}
```

### 1.1 Grammar (informal)

```
functional NAME ('for' ARCH_NAME)? '{'
  ('description' STRING)?
  persona*
'}'

persona NAME (STRING)? '{' description? cite? realizedBy? outcome* '}'
outcome NAME (STRING)? '{' description? cite? realizedBy? scenario* '}'
scenario NAME '{' description cite? realizedBy? step* '}'      // description required
step     NAME '{' description cite? realizedBy? action* '}'    // description required
action   NAME '{' description cite? realizedBy? '}'            // description required

description : 'description' STRING
cite        : 'cite' STRING
realizedBy  : 'realizedBy' target (',' target)*
target      : ('service'|'event'|'context'|'capability')? IDENT   // bare IDENT = service
```

`for ARCH_NAME` is advisory (the studio pairs a `.func` with the loaded `.arch` regardless).
`realizedBy` may appear on **any** node. A bare identifier is a service target; `event`,
`context`, and `capability` prefixes select the other target kinds.

### 1.2 Types (`src/core/functional/types.ts`)

```ts
export type FuncLevel = 'persona' | 'outcome' | 'scenario' | 'step' | 'action'
export type TargetKind = 'service' | 'event' | 'context' | 'capability'
export interface MapTarget { kind: TargetKind; name: string }

export interface FunctionalDoc {
  name: string
  archRef?: string
  description?: string
  personas: Persona[]
  errors: ParseError[]              // reuse ParseError from core/types
}
export interface FuncNodeBase {
  level: FuncLevel
  name: string
  path: string[]                    // ['Shopper','PlaceAnOrder',...] stable id
  description?: string
  cite?: string
  realizedBy: MapTarget[]
}
export interface Persona  extends FuncNodeBase { level:'persona';  role?: string;  outcomes: Outcome[] }
export interface Outcome  extends FuncNodeBase { level:'outcome';  goal?: string;  scenarios: Scenario[] }
export interface Scenario extends FuncNodeBase { level:'scenario'; steps: Step[] }
export interface Step     extends FuncNodeBase { level:'step';     actions: Action[] }
export interface Action   extends FuncNodeBase { level:'action' }
```

---

## 2. Coverage engine (`src/core/functional/coverage.ts`)

Coverage is computed against the **resolved** Stratum model, so it reflects the current blueprint
and knob settings.

### 2.1 Resolving a target

Given a `ResolvedModel` (and its `Blueprint` for events/contexts):

- `service Name` → resolves iff `resolved.byName[Name]` exists (active).
- `event Name` → resolves iff the event is declared in a channel and has an active participant in `resolved.events`.
- `context Name` → resolves iff at least one active service has `context === Name`.
- `capability name` → resolves iff some active service has `capability === name`.

A target that names a real service that is currently **disabled by a knob** does not resolve; its
reason is `target-inactive` (distinct from `target-missing`, which means the name is unknown to
the model entirely). This distinction is what powers the live "knob uncovers an outcome" demo.

### 2.2 Node coverage (encapsulation OR decomposition)

Flexible mapping means a node can be satisfied two ways. Define recursively, bottom-up:

```
covered(node) =
  (node has realizedBy targets AND every target resolves)          // encapsulation
  OR
  (node has children AND every child is covered(child))            // decomposition
```

- A leaf (`action`, or any node authored without children) is covered **only** by its own resolving mapping.
- An internal node with a direct resolving mapping is covered regardless of its children (encapsulation): the mapping stands for the whole subtree.
- Otherwise an internal node is covered exactly when all its children are covered (decomposition).
- **Partial**: an internal node with some but not all children covered (and no own resolving mapping) is `partial`, with a covered-leaf fraction for the UI.
- **Uncovered reason** for a failing node: `no-mapping` (no own mapping and not all children covered), `target-missing`, or `target-inactive`.

### 2.3 Report

```ts
export interface CoverageReport {
  nodes: Record<string, NodeCoverage>          // keyed by path.join('/')
  metrics: Record<FuncLevel, { total: number; covered: number }>
  gaps: Gap[]                                   // uncovered nodes with reason + nearest resolving ancestor
  orphans: string[]                             // active services referenced by no resolving mapping
  matrix: MatrixRow[]                           // one row per scenario: functional path -> architecture targets -> status
}
export interface NodeCoverage {
  path: string[]; level: FuncLevel
  status: 'covered' | 'partial' | 'uncovered'
  reason?: 'no-mapping' | 'target-missing' | 'target-inactive'
  effectiveTargets: MapTarget[]                 // own, else inherited from nearest mapped ancestor
  coveredLeaves: number; totalLeaves: number
}
export interface Gap { path: string[]; level: FuncLevel; reason: string; detail: string }
export interface MatrixRow { scenario: string[]; targets: MapTarget[]; status: string }
```

- **Forward coverage** = the `metrics` and `gaps`: which functional needs the architecture realizes.
- **Reverse coverage** = `orphans`: active services no functional node maps to ("dead capability" candidates from the method).
- `matrix` mirrors the method's Impact Report ("one row per scenario, linking Functional and Architecture nodes").

Also compute a per-service coverage role for the 3D overlay:
`serviceRole: Record<string,'realizes'|'orphan'>` — `realizes` if referenced by any resolving
mapping, else `orphan`.

---

## 3. Validation / guardrails (`src/core/functional/validate.ts`)

Returns a list of findings with severity, mirroring Stratum's policy approach (default severities
shown; a small policy map makes them tunable later):

- `missing-description` (error): a `scenario/step/action` without a description.
- `persona-name-discipline` (warn): persona name matches a technical term (`Service, Controller, API, Backend, Frontend, Developer, Engineer, Database`) and is not `System`.
- `outcome-name-discipline` (warn): outcome name reads technically (`Handle…, Process…, Query…, Request…, Persist…`).
- `duplicate-name` (error): two siblings share a name; two nodes share a full path.
- `dangling-target` (warn): a `realizedBy` names a service/event unknown to the paired model (also surfaces as a coverage gap).
- `node-needs-citation` (off by default): a node without `cite` (honors the ontology's citation rule when a team opts in).

Parsing itself stays lenient and never throws; recoverable issues go to `FunctionalDoc.errors`.

---

## 4. Studio integration

### 4.1 State (`src/state/store.ts`, `selectors.ts`)

Add a second document slot and a coverage selector:

- Store: `funcSource: string`, `funcDocument: FunctionalDoc | null`, actions `setFuncSource`, `loadFuncExample`.
- Selectors (memoized like the rest): `selectFunctional`, `selectCoverage` = `coverage(funcDocument, resolvedModel, blueprint)`, `selectFuncValidation`. `selectCoverage` recomputes when the functional doc, the active blueprint, or the knob overrides change, so coverage is live.

### 4.2 Coverage workspace (`src/ui/workspaces/CoveragePanel.tsx` + components)

A fifth left-rail workspace. Layout: the functional tree on the left, the traceability matrix and
lists on the right, coverage tiles across the top.

- **CoverageTiles** — personas/outcomes/scenarios/steps covered as `n/total` and a percentage; an overall coverage %.
- **CoverageTree** — the Persona→Outcome→Scenario→Step→Action tree, each node colored by status (green covered, amber partial, red uncovered) with the reason and effective mapping in a tooltip. Clicking a node selects its mapped services (brush-link into the 3D scene and 2D elevation).
- **TraceabilityMatrix** — one row per scenario: the functional path, the architecture targets, and the status. This is the reviewable cross-layer artifact.
- **GapList** — uncovered nodes with their reason (`no mapping`, `service missing`, `service disabled by knob X`).
- **OrphanList** — active services realizing no functional need.
- **ValidationList** — guardrail findings.
- If no `.func` is loaded, the panel prompts to load a functional model (with a bundled example).

### 4.3 Author editor for `.func`

The Author workspace gets a toggle between the Architecture (`.arch`) and Functional (`.func`)
editors, reusing the `MonacoArch` pattern. Register a `.func` Monaco language (keywords:
`functional, for, persona, outcome, scenario, step, action, description, cite, realizedBy,
service, event, context, capability`; kinds highlighted; strings/comments). Live validation
markers come from the parser + `validate`. Open/Save via the existing `FileBar`.

### 4.4 3D coverage overlay (Explore)

A new View toggle, **Coverage overlay**. When on, each service building is tinted by its
`serviceRole`: services that **realize** a functional need keep their kind color with a green rim;
**orphan** services are desaturated with a red rim. A small "Coverage" stat tile (overall %) joins
the Explore tiles. This makes "does the architecture provide full functional coverage" literally
visible: uncovered outcomes have no green service to point to, and orphan services glow red.

The overlay reads a `selectCoverage`-derived `serviceRole` map; it does not recompute geometry.

### 4.5 Bundled example (`src/examples/shopflow.func`)

A functional model paired with the existing `shopflow.arch`, authored so the demo tells a story:

- With default knobs, **every outcome is covered** except one intentionally unmapped outcome (to show a gap) and one orphan service (to show reverse coverage).
- The `RequestAReturn` outcome maps to `ReturnSaga`. Toggling **has_returns** off in Explore disables `ReturnSaga`, and the Coverage workspace immediately shows `RequestAReturn` uncovered with reason `service disabled by knob has_returns`, and `ReturnSaga` moving out of the active set. Toggling it back re-covers it. This is the flagship demonstration of parametric architecture meeting functional coverage.

### 4.6 The functional ontology in 3D (`src/three/functional/`)

The functional ontology is a strict five-level tree, which earns a 3D reading on the same terms as
the architecture city (`3D-ENCODING-METHOD.md`): the vertical axis carries a real gradient, the
ground plane carries a real decomposition, and coverage is rendered as preattentive geometry.

**Coordinate system**
- **Vertical axis (Y) = ontology depth**, read as an ordinal decomposition. Five tiers, top to
  bottom: **Persona → Outcome → Scenario → Step → Action**. Persona (the *why*) sits highest;
  Action (atomic, closest to implementation) sits lowest, so the Action tier is the natural
  interface toward the architecture below it.
- **Ground plane (X-Z) = persona decomposition.** Each persona owns an angular sector (a district)
  around the central axis, exactly like Stratum's contexts. Its outcome/scenario/step/action
  subtree fans within that sector, each child placed near its parent so the branch reads as a tree.
- **Tree edges** connect parent to child (persona→outcome→…→action) as thin risers, so the
  branching structure is visible.

**Glyphs** (one procedural shape per level, so level is never encoded by color alone): persona as a
standing marker, outcome as a beacon/flag, scenario as a card, step as a block, action as a node.

**Coverage as color.** In the coverage context, each node is tinted green (covered), amber
(partial), or red (uncovered). An uncovered outcome is a red outlier high in the tree, spotted
before any label is read. A coordinated tree view and the traceability matrix remain the complete
2D substitute, so nothing is 3D-only.

This is a new pure layout module `src/core/functional/layout.ts` (`functionalLayout(doc, coverage):
FunctionalLayoutResult`, mirroring `core/layout.ts`: personas as sectors, levels as tiers, radius
auto-sized to the widest persona subtree) plus a `src/three/functional/` scene that reuses the
camera, label, and connector machinery from `src/three/`.

### 4.7 Cross-layer coverage scene (the headline view)

The definitive visualization stacks the two ontologies and draws the mapping between them: the
**functional tree floats above the architecture city**, separated by a vertical gap, and
**realization edges** span from each mapped functional node down to the architecture service(s)
that realize it. Coverage becomes literally geometric:

- a **covered** node's edge lands on a real, active building (teal);
- an **uncovered** node's edge is red or dangles into empty space (the service is missing or
  disabled by a knob);
- an **orphan** service receives no incoming edge at all, standing alone in the city below.

Toggling `has_returns` off drops `ReturnSaga` from the city, and the `RequestAReturn` edge above it
turns red and dangles: the coverage gap is visible in one glance. This scene is the Coverage
workspace's centerpiece; it composes the existing architecture `SceneRoot` (offset down on Y) with
the functional scene (offset up) and a `RealizationEdges` layer between them. A view toggle collapses
it to the functional layer alone for a simpler read.

---

## 5. Repository additions

```
src/core/functional/
  types.ts          # FunctionalDoc and node types
  parser.ts         # parseFunctional(src): FunctionalDoc  (reuses core/lexer tokenize)
  validate.ts       # guardrail findings
  coverage.ts       # coverage(funcDoc, resolved, blueprint): CoverageReport
  layout.ts         # functionalLayout(doc, coverage): FunctionalLayoutResult (mirrors core/layout.ts)
  encoding.ts       # level -> tier, glyph id, coverage colors
  index.ts
src/three/functional/
  FunctionalScene.tsx        # the functional tree scene
  FunctionalNode.tsx         # a placed node + label + hover
  TreeEdges.tsx              # parent -> child risers
  RealizationEdges.tsx       # functional node -> architecture service edges (cross-layer)
  CrossLayerScene.tsx        # composes arch SceneRoot + FunctionalScene + RealizationEdges
  glyphs/                    # PersonaGlyph, OutcomeGlyph, ScenarioGlyph, StepGlyph, ActionGlyph
src/ui/workspaces/CoveragePanel.tsx
src/ui/components/  # CoverageTiles, CoverageTree, TraceabilityMatrix, GapList, OrphanList, CoverageViewport
src/examples/shopflow.func   (+ mirror in src/fixtures/)
tests/functional/  parser.test.ts  coverage.test.ts  validate.test.ts  layout.test.ts
```

**Reuse (do not reinvent):** `tokenize` (`core/lexer`), `resolveBlueprint` (`core/resolve`) for
the active model, the radial math and `LayoutResult` shape of `core/layout.ts`, the memoized-selector
pattern (`state/selectors.ts`), the r3f `Viewport`/`CameraRig`/`Connector`/`Labels` machinery in
`src/three/`, the `MonacoArch` editor, `FileBar`, and the encoding colors. The `.func` parser and the
functional layout follow the structure of `core/parser.ts` and `core/layout.ts`.

---

## 6. Milestones and acceptance

### FM1 — Functional DSL core
`types.ts`, `parser.ts`, `validate.ts`. Parse the example into the five-level tree with mappings;
lenient, never throws.
*Acceptance:* the example parses with zero errors; nesting, `realizedBy` targets (bare/service/
event), and required-description enforcement are asserted by unit tests; name-discipline warnings fire.

### FM2 — Coverage engine
`coverage.ts` over `(FunctionalDoc, ResolvedModel, Blueprint)`.
*Acceptance:* with default ShopFlow knobs, coverage metrics match a locked expectation and the one
intentional gap and one orphan are reported; toggling `has_returns` off makes `RequestAReturn`
uncovered with reason `target-inactive` and `ReturnSaga` disappear from the active set; encapsulated
(outcome-level) and decomposed (step-level) mappings both resolve. Golden test on the matrix.

### FM3 — Coverage workspace + `.func` authoring
The fifth workspace (tiles, tree, matrix, gap/orphan/validation lists) and the `.func` Monaco editor
with live validation, plus the bundled example and open/save.
*Acceptance:* loading the example populates the tree and tiles; clicking a functional node highlights
its services; editing the `.func` source re-flows coverage on a debounce.

### FM4 — Functional 3D scene
`core/functional/layout.ts` + `encoding.ts` and the `src/three/functional/` scene: personas as
sectors, the five levels as tiers, tree edges, per-level glyphs, and coverage coloring, embedded in
the Coverage workspace via a `CoverageViewport`.
*Acceptance:* the functional model renders as a coverage-colored tree; layout is deterministic and
personas do not overlap (unit-tested like `core/layout`); hovering a node shows its path and mapping;
an uncovered outcome reads red.

### FM5 — Cross-layer coverage scene + Explore overlay + smoke
`CrossLayerScene` (functional tree above the architecture city with `RealizationEdges`), the Explore
Coverage overlay tinting realizing vs orphan services, and two-way selection between the tree, the
matrix, and both 3D scenes; Playwright smoke covering the coverage workspace.
*Acceptance:* realization edges land on covered services and turn red/dangle for gaps; toggling
`has_returns` visibly drops `ReturnSaga` and reddens the `RequestAReturn` edge in the cross-layer
scene and the Explore overlay; smoke test loads both models, asserts tiles populate, and asserts the
return-outcome gap appears when the knob is off.

---

## 7. How this completes the picture

With this extension Stratum spans **two of the four ontology layers** (Functional and
Architecture) and implements the cross-layer traceability between them. The coverage engine is the
Stratum-scoped "Functional Gate": a finite, measurable check that the architecture realizes the
requirements, with gaps and orphans surfaced before code is written, and kept honest as parametric
knobs reshape the system. Design and Code layers remain future work; the mapping model
(`realizedBy` targets with a `kind`) is deliberately open so a `code`/`design` target kind could be
added later without changing the grammar.

---

## 8. Verification

- `pnpm test` — functional parser, coverage (including the knob-driven uncover), and validation suites green alongside the existing 45 core tests.
- `pnpm dev` — load `shopflow.arch` then the `shopflow.func` example; open Coverage: tiles, tree, matrix, gaps, orphans render; toggle `has_returns` in Explore and watch `RequestAReturn` uncover live; enable the Coverage overlay and see the orphan service flagged.
- `pnpm e2e` — smoke test for the coverage workspace.
- `pnpm lint` / `pnpm build` — strict, clean.
```
