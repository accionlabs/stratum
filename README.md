# Stratum Studio

**Live demo:** <https://accionlabs.github.io/stratum/> — runs entirely in your browser, no install.

**Stratum Studio** is a client-side studio for capturing a cloud-native application as a layered
semantic model and working with it across three activities: **authoring** each layer in its own
domain specific language, **visualizing** each layer (and their relationships) in 3D, and
**validating** their completeness and conformance. It runs entirely in the browser, with no
backend.

It began as a tool for one layer, the **architecture**, expressed in the opinionated **Stratum**
DSL. It now models an application across more of the layers of its semantic graph and unifies them
under a single **Application** with shared, parametric configuration.

The idea is documented in [`specs/`](specs/) (the DSL rationale, the parametric method, the 3D
encoding method, the Langium grammar, the functional-coverage spec, and worked examples). The
demonstration is the studio in [`src/`](src/).

---

## Preamble: formalizing domain knowledge as language

This work grows out of Accion Labs' **Semantic Engineering** methodology
([semantic-engineering.ai](https://semantic-engineering.ai)), which captures a software application
as a layered semantic graph so that generated code **conforms to a formal specification** rather
than being reconstructed, ad hoc, from prose. Stratum Studio takes the next step: it formalizes
each of the **three dimensions of an application's specification** — its **functional**, its
**architecture**, and its **design** intent — as a domain specific language of its own. Together
those three dimensions are the formal context in which code can be written to conform; they are the
specification the code answers to. (This studio builds the functional and architecture dimensions
today, with design to follow.)

The load-bearing principle is simple: **a DSL lets a domain expert capture their knowledge as a
formal, written language** — precise, versionable, and machine-readable. What has changed is who
writes it. With coding agents such as **Claude Code** and **Google Antigravity** now fluent at
reading and writing structured languages, formalization is no longer a specialist chore: an agent
can sit with a domain expert, ask the right questions, and **co-author the specification in the
DSL** while the expert simply describes intent. The DSL becomes the shared, verifiable artifact
between human expertise and machine execution.

But a DSL is more than a tidier representation of a knowledge graph. Because it is a *language*, a
specification written in it can be **parametric, componentized, and reusable** — not one frozen
artifact but a *family* of solutions. Stratum blueprints carry variables, branch-free formulas, and
`enabled` gating, reusable components, and a configurator of knobs, so a single specification spans a
space of functionally distinct applications and a requirement selects and tunes the right one. This
is how software is actually built — from patterns, platforms, and parameterized blueprints — and it
is how most domain experts already work in their heads: they draw on experience and tacit judgment
to design the same *kind* of solution again and again, yet have no formal way to capture and reuse
that work. A formalized DSL, authored in partnership with coding agents, turns that tacit,
repeatedly-reinvented expertise into **reusable knowledge assets** — parametric specifications an
expert builds once and adapts many times, rather than redesigning from scratch each time.

Nothing about that principle is specific to software. Any domain whose experts hold structured
knowledge — and whose artifacts can be rendered and checked — can be formalized the same way: a
DSL to capture intent, a live model to see it, and an agent to help author it.

**Wadi** ([wadi.house](https://wadi.house)) is that same idea in a completely unrelated domain,
**residential architecture**. A house is a single `.wadi` design; an architect authors it — by
direct manipulation in a studio, by editing the file on disk, or **by describing the house to a
coding agent that writes the `.wadi` for them** — and it renders live into a 3D model, dimensioned
floor plans, elevations, and roof drawings, all from the one design. Crucially, what the architect
captures need not be a single house: a Wadi template is a **parametric design on a formula-driven
grid** that reshapes to a client's plot and preferences without redrawing it from scratch — the
reusable knowledge asset made concrete, and the very method Stratum's application configuration is
adapted from. Different domain, same methodology: expert knowledge, formalized as a language, made
parametric and reusable, visual and machine-readable, and increasingly authored in partnership with
agents.

We are exploring this thought process first for the **SDLC ontologies** demonstrated in this
repository, and intend to extend it, domain by domain, wherever expert knowledge is worth
formalizing.

---

## An application is a layered model

The Semantic Engineering method captures an application as a **four-layer ontology**, each layer
owned by a custodian:

| Layer | Custodian | Hierarchy / vocabulary | Status in this studio |
|---|---|---|---|
| **Functional** | Product Owner | Persona → Outcome → Scenario → Step → Action | **Built** (the `.func` DSL) |
| **Architecture** | Architect | Services, bounded contexts, events, calls | **Built** (Stratum, the `.arch` DSL) |
| **Design** | UX Designer | Journeys, flows, components, tokens | Planned (the layer axis is ready for it) |
| **Code** | Engineering Team | Files, classes, functions, endpoints | Planned |

Stratum Studio models the **Functional** and **Architecture** layers today, plus the traceability
between them, and its shell is structured so Design and Code slot in without reshaping the app.

### The Application container

An **Application** bundles one model per layer behind a manifest, so a real project's sub-models
travel together and can grow into multiple files as they get large:

```
examples/apps/shopflow/
  stratum.app.json            # manifest: which files make up each layer + the configuration
  configuration/shopflow.config   # shared, application-level parameters (variables + knobs)
  architecture/shopflow.arch      # the architecture layer
  functional/shopflow.func        # the functional layer
```

```json
{
  "name": "ShopFlow",
  "configuration": ["configuration/shopflow.config"],
  "models": {
    "architecture": ["architecture/shopflow.arch"],
    "functional":   ["functional/shopflow.func"]
  }
}
```

You load an application, see which sub-models it carries, and author, visualize, or validate any of
them. The same folder-and-manifest shape is what user-loaded application folders will use.

---

## The three activities: author, visualize, validate

The three specification dimensions above are the *what*. The studio is organized around what you
*do* with them: two independent axes, an **activity** (what you are doing) and a **layer** (which
dimension / sub-model). Every activity applies to every layer.

| | Functional | Architecture | Relationships |
|---|---|---|---|
| **Author** | `.func` editor | `.arch` editor + blueprint catalog | — |
| **Visualize** | functional ontology as a 3D tree | architecture as a 3D city | cross-layer scene *(next)* |
| **Validate** | ontology guardrails | conformance policies | **coverage**: does the architecture realize every functional need? |
| **Generate** | *(planned)* | manifests · contracts · conformance tests · BOM | — |

**Configuration** is authored in its own Author tab and stays visible (and live) in the Visualize
sidebar, because it reshapes every layer at once.

---

## Activity 1 — Author

Each layer has a Monaco editor bound to its DSL, with syntax highlighting, live validation, local
open/save, and last-good-view on a fatal parse.

- **Configuration** (`.config`) — the shared `variables { … }` and `configurator { knob … }`.
- **Functional** (`.func`) — the functional ontology (below).
- **Architecture** (`.arch`) — the Stratum model, with a **Blueprints** sub-tab for catalog
  best-fit selection.

### The architecture DSL (Stratum)

Stratum removes the degrees of freedom that are settled in modern practice and forces the ones that
genuinely vary into the open. It recognizes **five service kinds**, and the kind determines what a
service may do:

| Kind | Owns | Talks via |
|---|---|---|
| **Entity** | One aggregate | Emits domain events; internal query/command API |
| **Workflow** (saga) | Process state | Reacts to and emits events; invokes services as steps |
| **Integration** | One external dependency | Translates between internal events and an external protocol |
| **Experience** (BFF) | Nothing durable | Calls entity services synchronously; subscribes for push |
| **Platform** | A shared capability | Its own API and events |

Connectivity defaults to asynchronous events (synchronous `calls` are the explicit exception);
persistence to a database per service; consistency to sagas with compensation. Named **conformance
policies**, each with a tunable severity (`error` / `warn` / `off`), make the opinions checkable.
The parametric layer adds shared functional **dimensions**, blueprint **envelopes**, a branch-free
**formula language** driving `enabled` gating, reusable **components**, and best-fit **selection**
of a blueprint against a requirement.

```arch
system ShopFlow {
  // parametric flags come from the application configuration; this model only references them
  channel commerce { domain event OrderPlaced  domain event OrderConfirmed }
  context Ordering {
    entity service OrderService { emits OrderPlaced, OrderConfirmed }
    workflow service ReturnSaga {
      enabled "= has_returns"          // gated by a shared, application-level knob
      subscribes OrderConfirmed
      calls OrderService for command
    }
  }
  policy no-sync-between-entities error
  policy platform-no-business-deps error
}
```

### The functional DSL (the ontology)

The functional layer is the Product Owner's minimal governance structure: a strict tree of
**Persona → Outcome → Scenario → Step → Action**. Any node may declare `realizedBy` to map onto
architecture elements — high (encapsulated) or low (decomposed), the author's choice. Guardrails
enforce the ontology's discipline (required descriptions, domain-role persona names, user-language
outcomes, single-parent tree).

```func
functional ShopFlowRequirements for ShopFlow {
  persona Shopper "a customer browsing and buying" {
    outcome PlaceAnOrder "buy the items in my cart" {
      scenario Checkout {
        description "Shopper completes a purchase from the cart."
        step SubmitOrder {
          description "The order is created and acknowledged."
          realizedBy OrderService, CheckoutSaga         // -> architecture services
        }
        step PayForOrder {
          description "Payment is captured."
          realizedBy service PaymentGateway, event PaymentCaptured
        }
      }
    }
  }
  persona ReturningCustomer "wants to send something back" {
    outcome RequestAReturn "return an item and get a refund" {
      scenario StartReturn {
        description "Customer requests a return."
        step FileReturn { description "A return is authorized." realizedBy ReturnSaga }
      }
    }
  }
}
```

---

## Activity 2 — Visualize

Each layer earns a 3D reading because its structure supplies a meaningful coordinate system.

**The architecture as a city.** The vertical axis is the dependency gradient (platform foundation →
entity → workflow → experience edge); the ground plane is the domain decomposition (each bounded
context a district); a central riser is the event backbone; and **conformance is visible geometry**
(legal calls point down and read teal, violations read red and thicker). A coordinated 2D elevation
and the panels are a complete non-3D substitute.

**The functional ontology as a tree.** Personas are districts around the axis, the five levels are
vertical tiers, and each subtree cascades outward-and-down so the **parent→child connections across
the levels** read as clear, persona-colored diagonals. Nodes are colored by coverage (green covered,
amber partial, red uncovered), with one glyph per level so structure never depends on color alone.

Both scenes are **live-parametric**: turning a shared configuration knob re-flows the geometry
immediately (services appear or disappear; coverage recolors). The planned **Relationships** scene
stacks the two — the functional tree floating above the architecture city with realization edges
between them — so coverage becomes literally spatial.

---

## Activity 3 — Validate

Validate gathers per-layer validity and cross-layer completeness in one place:

- **Architecture** — the conformance report (the four structural policies plus the wider rule set),
  with violations clickable to highlight the offending connector.
- **Functional** — the ontology guardrail findings.
- **Coverage** (functional ↔ architecture) — the heart of it. The coverage engine resolves the
  functional model's `realizedBy` targets against the **current, knob-resolved** architecture and
  answers two questions:
  - **Forward** — does every outcome map to a real, active service? Gaps are reported with a reason:
    *no mapping*, *service missing*, or *service disabled by knob X*.
  - **Reverse** — does every active service realize some functional need? Services that don't are
    flagged as **orphans** ("dead capability" candidates).
  A **traceability matrix** (one row per scenario) links the functional path to its architecture
  targets, and coverage tiles roll the result up per level.

Because coverage is computed against the resolved architecture, a single application-level knob
moves both layers at once: turning **Returns process** off drops `ReturnSaga` from the city **and**
uncovers the `RequestAReturn` outcome, live.

---

## Application-level configuration

The parametric configuration (shared `variables` and the curated `configurator` knobs) is a
property of the **application**, not of any one layer. Every sub-model gates on the same scope, so
one set of knobs reshapes the architecture, the coverage, and (as they arrive) the other layers
together. You edit it in Author (its own `.config` DSL) and adjust it live from the Visualize
sidebar or the app-bar Configuration panel.

---

## Architecture of the codebase

`src/core/` is framework-agnostic (no React, no three.js), so the entire model pipeline is
unit-testable in isolation. A single Zustand store holds the source of truth; memoized selectors
compute the derived pipeline; and the react-three-fiber scenes and panels subscribe through narrow
selectors, so a knob change re-renders only what changed.

```
src/app/               the Application container + manifest/config loader
src/core/              architecture model: types, lexer, parser, formula, resolve, conformance, layout, selection, generate
src/core/functional/   functional ontology: types, parser, validate, coverage, layout, encoding
src/state/             Zustand store + memoized selectors (derived values are computed, never stored)
src/three/             architecture 3D scene (glyphs, planes, volumes, riser, connectors, camera)
src/three/functional/  functional 3D scene (level tiers, persona districts, glyphs, tree edges)
src/ui/                the activity-first shell, workspaces, and panels
src/examples/apps/     bundled example applications (manifest + per-layer model files)
tests/                 core / functional / application / state unit tests + a Playwright e2e smoke test
specs/                 the specifications, DSL and method write-ups, grammar, and reference examples
```

## Tech stack

TypeScript (strict) · React 19 · Vite · react-three-fiber + drei · Zustand · Monaco · Tailwind ·
JSZip · Vitest · Playwright. Static single-page app, no backend; file open/save are local via the
File System Access API with a download fallback.

## Testing

- **75 unit tests** across the architecture pipeline (formula, parse, resolve, conformance, layout,
  selection, generators), the functional layer (parser, validation guardrails, coverage including
  the parametric knob tie-in, functional layout), and the application container (manifest loading,
  app-level configuration driving resolution).
- **3 Playwright smoke tests** that load every bundled application, render the architecture
  visualization, surface LegacyBanking's two conformance violations, and show ShopFlow's functional
  coverage against its architecture.

```bash
pnpm install     # install dependencies
pnpm dev         # start the dev server
pnpm test        # run the Vitest unit suite
pnpm e2e         # run the Playwright smoke test
pnpm build       # type-check and produce a production build
pnpm lint        # run oxlint
```

## Status

Authoring, 3D visualization, and validation are complete for the **Functional** and
**Architecture** layers, unified under the Application container with shared parametric
configuration. Next: the cross-layer **Relationships** scene, gating functional nodes on the shared
configuration (so requirements themselves appear and disappear, not only recolor), user-loaded
application folders via the File System Access API, and the **Design** and **Code** layers.

---

Built to [`specs/STRATUM-STUDIO-SPEC.md`](specs/STRATUM-STUDIO-SPEC.md) and
[`specs/STRATUM-FUNCTIONAL-COVERAGE-SPEC.md`](specs/STRATUM-FUNCTIONAL-COVERAGE-SPEC.md). The
prototype in [`specs/playground/`](specs/playground/) holds the original working algorithms, and the
method documents in [`specs/`](specs/) hold the design rationale.

## License

Proprietary. Copyright (c) 2026 Accion Labs. All rights reserved. See [`LICENSE`](LICENSE).
