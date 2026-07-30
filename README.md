# Stratum Studio

**Stratum** is an opinionated domain specific language for describing the architecture of a
cloud-native, microservices application. **Stratum Studio** is a client-side React application
that makes a Stratum model tangible: you author it in text, explore it as a parametric 3D city,
compare design blueprints against a functional requirement, and generate deployment artifacts
from it, all in the browser with no backend.

This repository contains both the idea and a working demonstration of it. The idea is documented
in [`specs/`](specs/) (the DSL rationale, the parametric method, the 3D encoding method, the
Langium grammar, and worked examples). The demonstration is the studio in [`src/`](src/).

---

## The idea

### Why an opinionated DSL

General purpose architecture languages try to express every possible architecture, which is
exactly why they are hard to adopt and hard to verify. Stratum takes the opposite bet. It removes
degrees of freedom by baking in the assumptions that hold for most cloud-native applications
today, and it spends the saved complexity budget on the handful of decisions that carry real
weight. The result is a language where a correct-by-construction skeleton is the path of least
resistance, and every departure from the norm is explicit and visible.

**Baked in (the removed degrees of freedom):** cloud-native and containerized, microservices as
the unit of decomposition, independently deployable services, API-first and contract-first,
twelve-factor configuration and stateless compute, zero-trust service-to-service security, and
observability on every service. The language has no syntax to express their opposites.

**Left to the architect (the real decisions):** how to classify each service, how services
connect, how each holds data, how multi-step processes stay consistent, what contracts they
expose, how the system is laid out for deployment, and how strictly the rules are enforced.

### The service taxonomy

Classifying a service is the first and most important decision, because the kind determines what
the service is allowed to do. Stratum recognizes five kinds, and this taxonomy is the spine of
the whole language and its visualization.

| Kind | Owns | Responsibility | Talks via |
|---|---|---|---|
| **Entity** | One aggregate | Lifecycle and rules for a business entity (Order, Customer) | Emits domain events; internal query/command API |
| **Workflow** (saga) | Process state | Orchestrates a multi-step process with compensation | Reacts to and emits events; invokes services as steps |
| **Integration** | One external dependency | Anti-corruption layer isolating an external system | Translates between internal events and the external protocol |
| **Experience** (BFF) | Nothing durable | Aggregates and shapes data for one client type | Calls entity services synchronously; subscribes for push |
| **Platform** | A shared capability | Application-agnostic function (IAM, search, audit) | Its own API and events |

### Decisions and their blessed defaults

Each decision has a default that applies when a service stays silent, so most service definitions
stay short. Connectivity defaults to asynchronous events, with synchronous `calls` the explicit
exception. Persistence defaults to embedded ownership (database per service); a shared store
requires a `because` justification. Consistency is strong inside an aggregate and eventual across
services, reconciled by sagas with compensation. Every external API needs a contract. Deployment
targets Kubernetes with one namespace per bounded context.

### Conformance: the strictness dial

The opinions become checkable through named policies, each with a severity the team chooses:
`error` blocks, `warn` advises, `off` opts out visibly. Keeping strictness separate from the
model means the question of how prescriptive to be can be answered per rule, later, without
touching any architecture. Four structural policies have a direct geometric reading and are what
the studio evaluates live:

| Policy | Legal | Violation |
|---|---|---|
| `platform-no-business-deps` | The foundation does not call up | A platform service calling a non-platform service |
| `no-sync-between-entities` | Entities integrate via events or a workflow | A synchronous call from one entity to another |
| `calls-must-flow-down` | Calls point down the layer gradient | A call whose target sits on a higher layer |
| `no-cyclic-context-dependencies` | Contexts form a directed acyclic graph | A cycle among bounded contexts |

The full set (14 rules) also covers persistence ownership, event uniqueness, contract presence,
and the two parametric rules below.

### The parametric layer

A single system is useful; a **family** of systems is more useful. Stratum v2 adds a parametric
layer, adapted from parametric product design, that turns one blueprint into a space of
functionally distinct applications.

- **Functional dimensions** are a shared vocabulary describing *what an application does*:
  `archetype` (a `choice`), `entities`/`processes`/`integrations` (`count`), `channels` and
  `capabilities` (`set`), and flags like `referenceCatalog`. They are strictly functional and
  deliberately carry no performance, cost, or team concerns, so selection stays a
  function-to-function match.
- **Blueprints** declare an **envelope**: the region of functional space each one covers
  (`covers entities in 3..10`, `covers channels is web, mobile, partner`).
- **Variables and a branch-free formula language** (`+ - * /`, parentheses, and
  `min, max, clamp, round, floor, ceil, abs`, no control flow) drive **`enabled` gating**. Two
  idioms recur: optional parts (`enabled "= has_returns"`) and mutually exclusive variants
  (`"= min(1, checkout_style)"` paired with `"= 1 - min(1, checkout_style)"`).
- **A configurator** exposes a curated set of knobs an adopter may turn, and **components** are
  reusable sub-assemblies (a BFF-per-channel, say) instantiated with parameters and gated by
  `enabled`.
- **A requirement** is a single point in functional space, and **selection** scores each
  blueprint's envelope against it to recommend a best fit, then customizes the winner by setting
  its knobs.

The **resolver** ties it together as a pure function: seed the variable scope, evaluate the
formulas, drop everything whose `enabled` is zero, expand components, and emit one concrete model.
That single resolved model then feeds every downstream view and artifact.

### Seeing architecture in 3D

3D is only worth it when it carries real information, and Stratum's opinions supply the meaningful
coordinate system that generic architectures lack:

- **The vertical axis is the dependency gradient**, read as an order: platform (the foundation) at
  the bottom, then entity, then workflow, then experience (the client edge) at the top.
- **The ground plane is the domain decomposition**: each bounded context is a district, and its
  services are buildings within it.
- **A central riser is the event backbone**, so asynchronous coupling has a physical location.
- **Conformance becomes visible geometry.** A legal call points down the gradient and reads teal;
  a violation reads red and thicker, a preattentive outlier you spot before reading a single
  label. Nothing, though, is available only in 3D: a coordinated 2D elevation and the tabular
  panels are a complete substitute.

---

## The `.arch` language at a glance

```arch
system ShopFlow {
  variables { has_returns = 1  has_mobile = 1 }
  configurator {
    knob has_returns toggle label "Returns process"
    knob has_mobile  toggle label "Mobile channel"
  }
  channel commerce { domain event OrderPlaced  domain event OrderConfirmed }

  context Ordering {
    entity service OrderService {
      emits OrderPlaced, OrderConfirmed
    }
    workflow service ReturnSaga {
      enabled "= has_returns"          // gated by a functional knob
      subscribes OrderConfirmed
      calls OrderService for command
    }
  }

  context Experience {
    experience service MobileBFF {
      enabled "= has_mobile"
      calls OrderService for command
    }
  }

  platform service IdentityService { capability iam }

  policy no-sync-between-entities error
  policy platform-no-business-deps error
}
```

The authoritative grammar is [`specs/service-architecture-parametric.langium`](specs/service-architecture-parametric.langium).

---

## How Stratum Studio demonstrates the idea

The studio is four workspaces over **one shared model**. Editing the source in Author re-flows
Explore, Catalog, and Generate, because every view is a pure function of the parsed document.

| Workspace | What it demonstrates |
|---|---|
| **Author** | A Monaco editor with a custom `.arch` language: syntax highlighting, live validation markers, example loading, and local open/save. A malformed model shows a clear error and keeps the last good view. |
| **Explore** | The resolved model as a parametric 3D city. Turn the blueprint's functional knobs and watch services appear and disappear, connections re-route, and conformance update live. A coordinated 2D elevation and a click-to-highlight conformance panel prove nothing is 3D-only. |
| **Catalog** | The shared dimensions, each blueprint's envelope, an editable requirement, and a best-fit ranking with a transparent per-dimension breakdown. Change the requirement's archetype and the ranking re-orders. Selecting a blueprint makes it active everywhere. |
| **Generate** | Kubernetes manifests, OpenAPI/AsyncAPI contract stubs, conformance test skeletons, and a service bill of materials, generated from the current resolved model, previewed, and downloaded as a zip. |

### The one-way data pipeline

Every box after the source text is a pure, memoized function of the boxes before it. This mirrors
the resolver contract and keeps the whole app predictable and testable.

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

### How the concepts map to code

- **The taxonomy** drives a central encoding table (`src/core/encoding.ts`) that maps each kind to
  a layer, a color, and a procedural glyph: entity as a data drum, workflow as a process cog,
  integration as a boundary gateway, experience as a client screen, platform as a foundation rack.
- **The formula language** is a branch-free evaluator (`src/core/formula.ts`) that is total and
  never throws, exactly as the method requires.
- **The resolver** (`src/core/resolve.ts`) applies variables and overrides, gates on `enabled`,
  expands component instances, and builds the synchronous and deduplicated event graphs.
- **Conformance** (`src/core/conformance.ts`) applies the structural rules per call and detects
  context cycles, and the scene colors each connector by the verdict.
- **The radial layout** (`src/core/layout.ts`) places contexts as angular sectors (districts) and
  services along each ring by layer, with tier heights encoding the dependency gradient.
- **Selection** (`src/core/selection.ts`) scores an envelope against a requirement per dimension,
  weighting the archetype highest so a wrong dominant shape sinks.

---

## Architecture of the codebase

`src/core/` is framework-agnostic: it imports neither React nor three.js, so the entire model
pipeline is unit-testable in isolation and reusable in a future CLI or server. The UI layers sit
on top: a single Zustand store holds the source of truth, memoized selectors compute the derived
pipeline, and the react-three-fiber scene and the panels subscribe through narrow selectors.

```
src/core/     pure model: types, lexer, parser, formula, resolve, conformance, layout, selection, generate
src/state/    Zustand store + memoized selectors (derived values are computed, never stored)
src/three/    react-three-fiber scene: glyphs, layer planes, domain volumes, riser, connectors, camera
src/ui/       workspaces (Author, Explore, Catalog, Generate) and panels
src/examples/ bundled .arch models (ShopFlow, RideHailing, Streaming, LegacyBanking, CommerceSuite)
tests/        core unit tests, state tests, and a Playwright e2e smoke test
specs/        the specification, the DSL and method write-ups, the grammar, and reference examples
```

## Tech stack

TypeScript (strict) · React 19 · Vite · react-three-fiber + drei · Zustand · Monaco · Tailwind ·
JSZip · Vitest · Playwright.

The application is a static single-page app with no backend. All parsing, resolving, conformance,
layout, and generation run in the browser; file open and save are local via the File System
Access API with a download fallback.

## Testing

- **45 unit tests** over the core pipeline: the formula operators and branch-free idioms, the full
  catalog parse, resolution under toggled knobs, conformance (LegacyBanking asserts exactly its two
  known violations), deterministic layout, best-fit ranking, and golden checks on every generator.
- **A Playwright smoke test** that loads every bundled example, asserts the 3D canvas renders and
  the stat tiles populate, and confirms LegacyBanking surfaces its two violations.

```bash
pnpm install     # install dependencies
pnpm dev         # start the dev server
pnpm test        # run the Vitest unit suite
pnpm e2e         # run the Playwright smoke test
pnpm build       # type-check and produce a production build
pnpm lint        # run oxlint
```

## Status

The core studio (authoring, 3D exploration, catalog selection, and generation) is complete and
verified. Deferred polish includes instanced rendering for very large models, a full
accessibility and keyboard pass, responsive panel collapse, saved camera views, and in-app help.

---

Built to [`specs/STRATUM-STUDIO-SPEC.md`](specs/STRATUM-STUDIO-SPEC.md). The prototype in
[`specs/playground/`](specs/playground/) holds the original working algorithms, and the method
documents in [`specs/`](specs/) hold the design rationale.
