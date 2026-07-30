# Parametric Architecture Blueprints

### Applying the Wadi parametric method to software architecture, so a blueprint can be selected by functional fit and then customized under controlled variation

---

## 0. What this document is

This is the method for turning Stratum architecture models into parametric blueprints. It follows the reference method in `PARAMETRIC-DSL-METHOD.md` (the Wadi parametric house system) and treats software architecture as the new domain in that method's recipe. The reader is assumed to know Stratum, the opinionated cloud-native DSL described in the sibling `README.md`.

The method delivers two capabilities that build on each other:

- Author a blueprint once as a parametric model, where a curated set of variables may change under controlled bounds, and every change re-flows the whole model.
- Share a set of common variables across many blueprints, so a requirement can be matched to the best-fit blueprint, which is then customized by turning its knobs.

One design decision governs the whole thing. The common variables that drive selection describe what the application does functionally, its entities, processes, integrations, client channels, and required capabilities. They carry no performance, cost, availability, or team concerns. Those non-functional concerns still matter, and they surface later as policies and as sizing overlays, but they are kept out of the selection index so that selection is a match of function to function.

The three artifacts in this folder that implement the method:

- `service-architecture-parametric.langium`, the grammar (Stratum v2).
- `example-commerce-catalog.arch`, a worked catalog with three blueprints, a requirement, and a selection.
- this document, the method and the mapping.

---

## 1. The mapping, in one table

Wadi is a stack of layers with contracts between them. The claim of the reference method is that the architecture is the reusable asset, and the primitives are just nouns. Here are Wadi's layers with their software-architecture nouns.

| Wadi layer | Wadi meaning | Software-architecture equivalent |
|---|---|---|
| Primitives | Typed records: room, wall, roof | Service kinds, channels, events, persistence, deployment units (Stratum v1) |
| Assembly document | One declarative `.wadi` JSON house | One declarative `.arch` blueprint |
| Parametric layer | variables, points, grids, per-field formulas | variables, derived counts, per-field formulas, presence switches |
| Resolver | Pure formulas-to-numbers pass | Pure pass that computes counts, replicas, and presence, then drops disabled services |
| Control | Configurator knobs and `enabled` switches | Configurator knobs plus `enabled` gates for optional services and variant selection |
| Components | Reusable parametric sub-assemblies | Reusable architecture patterns: BFF-per-channel, CQRS pair, outbox relay, saga pod |
| Expansion and renderers | One concrete model, many outputs | One resolved architecture feeding manifests, diagrams, conformance policies, and a service bill of materials |

The one construct Wadi does not have, because a house is designed alone, is the catalog layer that lets several blueprints be compared and one chosen. That is Section 6.

---

## 2. The three tiers, in architecture terms

Wadi insists on three tiers that must not be conflated. The same three, renamed:

```mermaid
flowchart TB
    subgraph T3[Tier 3 CONTROL: knobs an adopter turns]
        C["make THIS store have mobile, returns, no loyalty, orchestrated checkout"]
    end
    subgraph T2[Tier 2 ASSEMBLY: a parametric blueprint]
        B["a transactional-commerce blueprint: services composed and gated by functional flags"]
    end
    subgraph T1[Tier 1 VOCABULARY: primitives]
        A["entity service, workflow service, integration service, platform service, channel, event"]
    end
    C --> B --> A
```

Tier 1 is the fixed Stratum vocabulary. Tier 2 is a blueprint, which is a parametric design rather than one frozen system. Tier 3 is the curated handful of variables an adopter is allowed to turn. Selection sits above Tier 3: it decides which Tier 2 blueprint an adopter starts from.

---

## 3. Layer by layer

### 3.1 Primitives (unchanged)

The vocabulary is Stratum v1: entity, workflow, integration, experience, and platform services, plus channels, events, persistence, and deployment units. Every primitive gains the same small envelope Wadi gives its primitives, so the higher layers can treat them uniformly.

- `name`, the human handle and reference target.
- `enabled`, the presence switch, a number or a formula, where false or zero removes the element from the resolved model.
- `formulas`, the per-field overlay for numeric or derived fields.

The Wadi design rule carries over unchanged. Keep intrinsic fields as plain values, and attach formulas beside them. The plain value is always a valid fallback, and the formula is an overlay the resolver applies. A deployment unit stores `replicas 3` and, when it wants to derive it, stores `replicas "= 2 + channels"`. Every consumer reads a number either way.

### 3.2 The blueprint as one declarative document

A blueprint is one `.arch` document. This buys the same properties Wadi gets from a single JSON house: it is inspectable, diffable, and version-controllable, it can be authored by a human or a form or an agent interchangeably, and it is a stable contract that every downstream tool reads. The blueprint is the source of truth, and everything after it is a pure function of it.

### 3.3 The parametric layer

Four constructs turn a static blueprint into a parametric one. All are optional, and a blueprint with none of them is a plain fixed design.

Variables are named scalars, either a number or a formula, and they are the model's degrees of freedom. In a blueprint these are functional switches and counts, for example `has_returns = 1`, `has_mobile = 1`, `checkout_style = 1`, and a derived `channels = "= 1 + has_mobile + has_partner_api"`.

Derived counts replace Wadi's grids. Wadi uses grids to delete wall arithmetic. Software architecture has a different arithmetic tax, which is repeated wiring and repeated cross-cutting configuration, and Stratum already deletes it with two conventions from v1: globally unique event names, so services reference the event backbone rather than each other, and the defaults block, so cross-cutting choices are stated once. A derived variable such as `channels` plays the grid's other role, a single value that many fields read and re-flow from together.

The per-field formulas map is the universal hook. Any numeric or derived field can carry a formula that the resolver evaluates and writes into the field. The authored value stays as the fallback.

Presence switches are the `enabled` field on every service and component instance. This is the workhorse of parametric architecture, and it yields the same two idioms Wadi gets from `enabled`.

- Optional parts. A functional flag toggles a whole service in or out, and the rest of the model re-flows around it. `enabled "= has_loyalty"` on the LoyaltyService means the loyalty entity, its events, and its bindings appear only when loyalty is a required feature.
- Mutually-exclusive variants. Several services are each gated so that exactly one is enabled for a given value. Two checkout workflow services, one gated `"= min(1, checkout_style)"` and the other `"= 1 - min(1, checkout_style)"`, mean a single select knob swaps orchestration for choreography with no new code.

### 3.4 The formula language

The formula language is the same tiny, total, side-effect-free arithmetic Wadi uses. It has the four operators, parentheses, and a few pure functions such as `min`, `max`, `clamp`, `round`, `floor`, `ceil`, and `abs`. It has no `if`, no comparisons, no loops, and no `eval`.

Branching is emulated with arithmetic, exactly as in Wadi. The expression `1 - min(1, abs(checkout_style - 1))` is `1` when `checkout_style` equals `1` and `0` otherwise, which is how a `select` knob drives a mutually-exclusive variant. Keeping the language total and branch-free is what makes the dependency graph static and the resolver trivial to reason about. The convention that a formula is a quoted string beginning with `=` is carried over verbatim, which also avoids any clash with the assignment syntax.

### 3.5 The resolver

The resolver is a pure function from blueprint to blueprint. Its contract is copied from Wadi without change.

- It never throws. Any unexpected error returns the original model plus one warning.
- It has a fast path. A blueprint with no variables or formulas is returned by reference.
- It is idempotent, and resolving an already-resolved model yields identical results.
- It is one-directional. Knobs write variables, variables and derived counts evaluate to a flat scope, and then formulas write into fields. Services never reference each other, so there is no constraint-solving fixpoint. It is a dataflow spreadsheet.

```mermaid
flowchart TD
    A["collect symbols<br/>variables + derived counts"] --> B["topological order<br/>DFS + cycle detection"]
    B --> C["evaluate in order to a flat scope"]
    C --> D["apply formulas into fields:<br/>enabled, replicas, derived numbers"]
    D --> E["drop services and units whose enabled resolves to 0"]
    E --> F["resolved blueprint + warnings"]
```

The one architecture-specific step is the last one before output. After presence is resolved, disabled services, their events, their bindings, and their deployment units are dropped centrally, so every downstream consumer sees only the services that actually exist for this configuration.

### 3.6 Control

The parametric layer gives many degrees of freedom. The control layer decides which of them an adopter should actually touch. The configurator is a curated projection of the variables into knobs, each with a widget, bounds, and a label, authored by the blueprint author who is the domain expert. Turning a knob does exactly one thing, which is to write a number into a variable, after which the normal resolve pass produces a new model.

This is precisely what lets a non-expert safely customize an expert's blueprint. The author decides that `has_returns` is a toggle and that `checkout_style` is a two-option select, and the adopter can move only within that surface. Variation stays controlled because the knobs, their bounds, and the `enabled` gates are all authored.

### 3.7 Components

When a blueprint repeats a sub-assembly, it is promoted to a component, which is a mini-blueprint stored once and instantiated many times. A component declares its public params with defaults, is authored in local scope, and is flattened at expansion. In software architecture the natural components are recurring patterns.

- A BFF-per-channel component, instantiated once per required client channel, each instance gated by that channel's flag.
- A CQRS pair, an entity service plus a read-model projector, instantiated where a feature needs separated read and write models.
- An outbox relay, the transactional-outbox pattern packaged as a reusable unit.
- A saga pod, a workflow service plus its compensation handlers.

An instance overrides the public params and is gated by `enabled`, so a component and a presence switch together express add this pattern only when this functional condition holds.

### 3.8 Expansion and outputs

Between the resolved blueprint and the outputs sits one derivation step, which is the seam that keeps every output simple. It flattens components into concrete services, drops disabled elements, and produces one concrete low-level architecture that every consumer reads. The Wadi rule holds: derive once, centrally, and let every output be a near-trivial mapper, because two consumers that each re-derive will drift.

The outputs are the software-architecture analog of Wadi's plans, three-dimensional view, and bill of materials.

| Wadi output | Architecture output |
|---|---|
| 3-D house view | C4 or mermaid diagrams of the resolved services and their connections |
| 2-D plans and elevations | Deployment manifests, one per enabled unit, in the target platform |
| Quantities and bill of materials | A service bill of materials: service count by kind, event count, external integrations, estimated infrastructure footprint |
| Contracts | API and event contract stubs (OpenAPI, AsyncAPI, protobuf) for enabled services |
| Share link | A serialized, versioned configuration of the chosen blueprint plus its knob settings |
| Validation | The Stratum conformance policies, now including the parametric checks in Section 7 |

---

## 4. Anatomy of a blueprint

Reading `example-commerce-catalog.arch`, the TransactionalCommerce blueprint shows every construct in place.

```mermaid
flowchart LR
    subgraph Blueprint[TransactionalCommerce]
        E["envelope: the functional range it covers"]
        V["variables: has_returns, has_mobile, checkout_style, channels"]
        K["configurator: the curated knobs"]
        CMP["component: ChannelBff"]
        S["services: gated by enabled formulas"]
        P["policies: including parametric checks"]
    end
    Req["requirement OurStore"] --> Match{score vs envelope}
    E --> Match
    Match --> Pick["pick best fit"]
    Pick --> Knobs["customize: set knobs"]
    Knobs --> Resolve["resolve + expand"]
    Resolve --> Out["manifests, diagrams, policies, BOM"]
```

The optional loyalty entity, the returns saga, the search and reporting platform services, and the mobile and partner BFFs are all gated by functional flags. Setting `has_loyalty` to `1` makes the loyalty entity, its subscription to OrderConfirmed, and its notification binding appear together. The two checkout workflow services form a variant pair, so the single `checkout_style` knob chooses the coordination style.

---

## 5. The common variables, functionally defined

The shared dimensions are the heart of the selection story, and they are strictly functional. Each is one of four kinds, mirroring the way a functional specification is actually written.

| Kind | Meaning | Examples |
|---|---|---|
| choice | one functional archetype from a closed list | archetype: transactional, catalog, workflow, analytical, collaborative |
| count | how many of a functional thing | entities, processes, integrations |
| set | which members of a closed functional list are required | channels: web, mobile, partner, admin, iot; capabilities: search, notifications, reporting, filestore, audit, scheduling, payments |
| flag | a functional yes or no | referenceCatalog, userContent |

They describe functional scope only, capturing shape and quantity rather than quality. The archetype captures the dominant shape of what the app does. The counts capture how much of each functional building block it has. The sets capture which channels it must serve and which functional platform capabilities its features require. The flags capture structural functional facts such as whether there is a catalog.

The dimensions are deliberately the same words the blueprints and the requirement both speak, which is what makes matching mechanical. A dimension is added to the vocabulary when a real functional difference between applications needs to drive a real architectural difference. Anything that does not change the architecture does not earn a dimension.

---

## 6. The catalog and best-fit selection

This is the layer beyond Wadi. A catalog holds the shared dimensions, a set of blueprints, and one or more requirements. Each blueprint declares an envelope, which is the region of the functional space it is designed to cover. A requirement is a single point in that space. Selection scores each blueprint by how well its envelope covers the requirement, and the best-scoring blueprint is the starting point.

### 6.1 The envelope

A blueprint's envelope declares, per dimension, the values or ranges it covers. TransactionalCommerce covers the transactional archetype, three to ten entities, one to six processes, and the capability set that includes payments and search. A requirement that asks for the transactional archetype, five entities, and payments falls inside that envelope on every dimension, so the fit is strong.

### 6.2 The scoring function

Selection is a weighted match, computed per dimension and summed. The scoring is intentionally simple and explainable, so an architect can see why a blueprint won.

| Dimension kind | Fit test | Score contribution |
|---|---|---|
| choice | requirement value is in the covered options | full if in, zero if not |
| count | requirement value is within the covered range | full if inside, tapering outside by distance |
| set | how many required members are covered | fraction of required members the envelope covers |
| flag | covered value equals the required value | full if equal, zero if not |

The archetype is weighted highest, because choosing the wrong dominant shape is the most expensive mistake. Counts and sets follow. A blueprint that fails the archetype match is effectively out, even if it matches on lesser dimensions. The result is a ranked list with a transparent reason string per blueprint, so selection is a recommendation an architect can inspect and override, never a black box.

### 6.3 From selection to a running blueprint

Once a blueprint is chosen, customization is the ordinary control step. The selection may carry a `customize` block that sets the chosen blueprint's knobs, which is the same as an adopter turning them by hand. After that, resolve and expand produce the concrete architecture. The functional profile that drove selection also informs the knob settings, since a requirement that includes the mobile channel implies setting `has_mobile` to `1`.

```mermaid
flowchart TD
    R["requirement: a functional profile"] --> Score["score every blueprint envelope"]
    Score --> Rank["ranked candidates with reasons"]
    Rank --> Choose["choose the best fit"]
    Choose --> Cust["customize: set functional knobs"]
    Cust --> Res["resolve + expand"]
    Res --> Concrete["a concrete architecture for this project"]
```

---

## 7. Conformance under variation

The Stratum policies from v1 still apply to the resolved model, since after expansion a blueprint is an ordinary architecture. Two new policies govern the parametric layer itself.

- `variable-within-declared-bounds` checks that every knob setting and every override sits inside the bounds the configurator declares. This is what makes the variation controlled, since a customization outside the authored range is a violation.
- `requirement-within-envelope` checks that the requirement a blueprint was selected for actually falls inside that blueprint's envelope on every dimension, and warns on any dimension where it does not, so a forced fit is visible.

Because every policy has a tunable severity, the question of how strictly variation is controlled stays a separate, deferred decision, set per policy without touching any blueprint. The conformance story therefore extends cleanly: the model side is validated in the language, the resolved model is validated against the v1 policies, and the parametric choices are validated against the two new policies, all in the same pass.

---

## 8. The recipe, applied

Following the reference method's twelve-step recipe, here is where each step landed for software architecture.

1. Enumerate the primitives. Done in Stratum v1: the five service kinds, channels, events, persistence, deployment units.
2. Fix the frame and conventions. The frame is the bounded-context and channel model. The arithmetic deleted is inter-service wiring, removed by globally unique events and the defaults block.
3. Define the container. The bounded context is the scoping bucket, and the deployment maps one context to one namespace.
4. Serialize as one strict document. The `.arch` blueprint.
5. Add the parametric layer. Variables, derived counts, the formulas map, and the `enabled` switch.
6. Implement the formula engine. The same tiny branch-free arithmetic, formulas as strings beginning with `=`.
7. Implement the resolver. Collect, topologically order, evaluate, apply, then drop disabled services.
8. Choose control parameters. The configurator, plus `enabled` gates for optional parts and variants.
9. Add components. BFF-per-channel, CQRS pair, outbox relay, saga pod.
10. Implement one expansion step and the outputs. Manifests, diagrams, contracts, and the service bill of materials.
11. Add a registry. Each service kind and each policy is a self-contained module, so a new primitive or a new policy is one file.
12. Add validation, tolerant load, and quarantined metadata. The configurator and the envelope are metadata the resolver ignores, and the schema evolves additively.

The step the recipe does not have, the catalog and best-fit selection, is the software-architecture addition in Section 6.

---

## 9. What is deliberately avoided

The Wadi anti-patterns carry over directly, and each has an architecture reading.

- No constraint solver. Blueprints are resolved by one-directional dataflow rather than a bidirectional solver that keeps two services in sync. A shared quantity lives in a variable that both services read.
- No service referencing another service in a formula. Services reference variables and derived counts, never each other, so there is no inter-service ordering and no fixpoint.
- No embedded general-purpose language. The formula language is total and branch-free, which keeps a shared blueprint safe to evaluate anywhere.
- No re-deriving the model in each output. Expansion happens once, and manifests, diagrams, and the bill of materials all read the one concrete model.
- No non-functional concern in the selection index. Performance, cost, availability, and team shape are real, and they live in policies and sizing overlays, kept out of the functional dimensions so that selection matches function to function.

---

## 10. One-paragraph summary

Model an application as a Stratum blueprint, make it parametric with named functional variables, presence switches, and a tiny branch-free formula language, and collapse it to a concrete architecture with a pure, one-directional resolver followed by a single expansion step that feeds many trivial outputs. Expose a curated subset of the variables as knobs, gate optional services and variant choices with presence switches, and factor recurring patterns into components. Then lift several blueprints into a catalog over one shared vocabulary of functional dimensions, so a requirement expressed as a functional profile selects the best-fit blueprint, which is then customized within authored bounds. The reusable asset is the method, and the functional vocabulary is what lets an architect choose a blueprint and vary it for the project at hand.
