# Stratum: an opinionated DSL for cloud-native application architecture

Working name, provisional. Stratum is a domain specific language for describing the architecture of a cloud-native, microservices-based application in a way that is deliberately narrow. It assumes the decisions that are settled in modern practice and asks the architect to make only the decisions that genuinely vary from one application to the next.

This directory contains three artifacts:

- `service-architecture.langium`, the grammar (Langium, TypeScript toolchain).
- `example-shopflow.arch`, a worked example modeling an e-commerce application.
- `README.md`, this document, which explains the opinionated model, the defaults, the decision points, and the conformance policies.

The earlier `software-architecture-dsl-and-ontology-research.md` in this folder is the academic background. Stratum is the opinionated response to it.

---

## 1. Why an opinionated DSL

General purpose architecture languages try to express every possible architecture, which is exactly why they are hard to adopt and hard to verify. Stratum takes the opposite bet. It removes degrees of freedom by baking in a set of assumptions that hold for most on-the-ground applications today, and it spends the saved complexity budget on the handful of decisions that carry real weight: how to decompose features into services, how those services talk, and how they hold data.

The result is a language where a correct-by-construction skeleton is the path of least resistance, and every departure from the norm is explicit and visible.

### 1.1 Baked-in assumptions (the removed degrees of freedom)

These are treated as given. The DSL has no syntax to express their opposites, because expressing the opposite is not a decision most teams should be making.

| Assumption | What it removes |
|---|---|
| Cloud-native, containerized, orchestrated | Debate about VMs, bare metal, or monolithic packaging |
| Microservices as the unit of decomposition | Debate about whether to split at all |
| Independently deployable services | Shared release trains, lockstep deploys |
| API-first and contract-first | Undocumented, discovered-at-runtime interfaces |
| Twelve-factor configuration and stateless compute by default | Host-specific config, sticky state |
| Zero-trust service-to-service security | Implicit trust inside the network perimeter |
| Observability on every service | Services that cannot be traced |

### 1.2 What the architect still decides

Everything below is a real decision the DSL forces into the open. The rest of this document walks each one.

- How to classify each service (entity, workflow, integration, experience, platform).
- How services connect (async event by default, synchronous API by exception).
- How each service holds data (embedded by default, shared by exception with justification).
- How multi-step processes stay consistent (saga, with compensation).
- What contracts and schemas each service exposes and how they evolve.
- How the system is laid out for deployment.
- How strictly the conformance rules are enforced.

---

## 2. The service taxonomy

Stratum recognizes five service kinds. Classifying a service is the first and most important decision, because the kind determines what the service is allowed to do.

```mermaid
flowchart TB
    subgraph Edge[Client edge]
        EXP[Experience service - BFF]
    end
    subgraph Core[Business core]
        ENT[Entity service - owns an aggregate + its data]
        WF[Workflow service - saga, owns process state]
    end
    subgraph Boundary[System boundary]
        INT[Integration service - anti-corruption layer]
    end
    subgraph Shared[Application-agnostic]
        PLAT[Platform service - IAM, search, notifications, reporting, audit]
    end

    EXP -->|sync read/command| ENT
    WF -.->|events| ENT
    WF -->|orchestrates| INT
    INT -->|events| WF
    ENT -.->|domain events| PLAT
    EXP -->|uses| PLAT
    ENT -->|uses| PLAT
```

| Kind | Owns | Responsibility | Typical data | Talks via |
|---|---|---|---|---|
| Entity service | One aggregate | Lifecycle and rules for a business entity such as Order or Customer | Its own datastore, one per service | Emits domain events; exposes an internal API for queries and commands |
| Workflow service (saga) | Process state | Orchestrates a multi-step process across several services, with compensation | Short-lived process log only | Reacts to and emits events; invokes services as saga steps |
| Integration service | One external dependency | Anti-corruption layer that isolates an external system's protocol, credentials, and failure modes | Adapter state only | Translates between internal events and the external protocol |
| Experience service (BFF) | Nothing durable | Aggregates and shapes data for one client type such as web or mobile | None, reads only | Calls entity services synchronously; subscribes for push updates |
| Platform service | A shared capability | Application-agnostic function reused across the app: IAM, search, notifications, reporting, audit, file storage | Capability-specific | Usually a managed service with its own API and events |

The taxonomy answers your core decomposition question directly. A complex feature set decomposes into entity services for the nouns, workflow services for the multi-step verbs, integration services for the external touchpoints, platform services for the cross-cutting capabilities, and experience services for each client surface.

---

## 3. The decision points and their defaults

Each decision has a blessed default that applies when a service stays silent. The `defaults` block sets them system-wide, and any service overrides locally when it needs to. Because the stance on how prescriptive to be is not yet settled, the defaults are advisory in the model and their enforcement is governed separately by the policies in Section 5.

### 3.1 Connectivity: how services connect

The default is asynchronous events. A service emits domain events when its state changes, and other services subscribe. Synchronous calls are the exception, declared explicitly with `calls`, and reserved for the cases where a caller must wait for an answer.

| Situation | Blessed choice |
|---|---|
| A service's state changed and others may care | Emit a domain event |
| A client or BFF needs an immediate answer | Synchronous query call |
| A command must be acknowledged before the caller proceeds | Synchronous command call |
| Cross-service consistency across a business process | Saga driven by events, never a distributed transaction |

The guiding rule: if a human is waiting on the result, synchronous is acceptable; if the interaction is state propagation or a side effect, it is an event.

### 3.2 Persistence: how a service holds data

The default is embedded ownership, one datastore per service, which is the database-per-service pattern. Shared ownership is expressible but requires a `because` justification, and the `no-shared-db-without-justification` policy checks that the justification is present.

The store kind is a closed menu: relational (the default), document, key-value, search, blob, time-series, or graph. Choosing a store is a per-service decision that the DSL records so it can be reviewed and, later, provisioned.

### 3.3 Consistency: how a process stays correct

Within a single aggregate, consistency is strong. Across services, the default is eventual, reconciled by events and, for multi-step processes, by a saga. A workflow service declares its steps and, for each step, a compensation, so the rollback story is part of the model rather than an afterthought.

```mermaid
sequenceDiagram
    participant O as OrderService
    participant S as CheckoutSaga
    participant I as InventoryService
    participant P as PaymentGateway
    O->>S: OrderPlaced
    S->>I: Reserve stock
    I-->>S: InventoryReserved
    S->>P: Capture payment
    P-->>S: PaymentCaptured
    S->>O: Confirm order
    Note over S,P: On PaymentFailed, saga runs compensations in reverse
```

### 3.4 Contracts and schema evolution

Every external API needs a contract (OpenAPI for REST, protobuf for gRPC), checked by the `external-api-needs-contract` policy. Events carry a schema and a CloudEvents envelope by default. Schema evolution defaults to backward compatible, so a new version of a producer does not break existing consumers.

### 3.5 Deployment topology

The default target is Kubernetes, one namespace per bounded context, stateless scaling unless a service declares otherwise. The `deployment` block records replicas, scaling profile, and namespace per service, which gives the model enough information to generate manifests later.

### 3.6 Cross-cutting bindings

Every service implicitly binds identity, observability, and configuration per the defaults. The `uses` block names the additional platform services a given service depends on. This keeps the common bindings invisible and the meaningful dependencies explicit.

---

## 4. How the grammar encodes the opinions

A few grammar choices carry the opinionated stance directly.

- The five service kinds are distinct grammar rules, so the taxonomy is enforced by the parser rather than by convention.
- Event names are globally unique across the system, so an `emits` or `subscribes` reference is unambiguous and checkable.
- Synchronous coupling has explicit syntax (`calls`), while the preferred async path needs only `emits` and `subscribes`. The asymmetry nudges toward events.
- Shared persistence requires a `because` clause at the grammar level, so the justification cannot be omitted silently.
- Enumerated vocabularies are closed sets, so a store kind or an API style outside the sanctioned menu is a syntax error.

---

## 5. Conformance: the policies

The policies are where your original requirement, verifying that an implementation follows the model, connects to this opinionated approach. Each policy is a named, built-in rule with a severity the team chooses: `error` blocks, `warn` advises, `off` opts out visibly. This is the strictness dial, kept separate from the model so the question of how prescriptive to be can be answered later, per rule, without changing any architecture.

| Policy | Checks | Verifiable against code by |
|---|---|---|
| no-sync-between-entities | Entity services do not call each other synchronously | Dependency conformance over the call graph |
| db-per-service | Each service maps to exactly one datastore | Connection-string and schema ownership analysis |
| no-shared-db-without-justification | Any shared store carries a recorded reason | Model check plus datastore access analysis |
| events-globally-unique | No two declared events share a name | Model check |
| integration-isolates-externals | Only integration services speak external protocols | Dependency analysis for outbound external clients |
| platform-no-business-deps | Platform services do not depend on business services | Dependency direction check |
| every-service-classified | Every service has a kind | Model check |
| async-by-default | Synchronous calls are flagged for review | Call graph classification |
| external-api-needs-contract | Every external API references a contract file | Model check plus contract presence |
| workflow-owns-no-entity-data | Sagas hold process state only, never a business aggregate | Datastore schema inspection |
| experience-reads-only | BFFs own no durable data | Datastore ownership check |
| no-cyclic-context-dependencies | Bounded contexts form a directed acyclic graph | Graph cycle detection |

The intended enforcement chain mirrors the two proven paths from the background research. The model itself is validated in the language (a Langium validator over the parsed model). The implementation is validated against the model in continuous integration, mapping code into a dependency graph and checking the same policies with an ArchUnit-style tool such as ts-arch or ArchUnitTS, or a graph query tool. A violation fails the build, which turns each policy into a structural fitness function.

```mermaid
flowchart LR
    Model[.arch model] --> V1[Langium validator: model well-formed and policy-consistent]
    Model --> Gen[Generated artifacts: manifests, contracts, scaffolds]
    Code[Service code] --> Graph[Dependency graph]
    Graph --> V2[Policy checks in CI]
    Model --> V2
    V1 --> Gate{Build gate}
    V2 --> Gate
```

---

## 6. Reading the worked example

`example-shopflow.arch` models an e-commerce application. It shows the whole taxonomy in use: entity services for Order, Product, Inventory, and Customer; a CheckoutSaga workflow with three compensated steps; PaymentGateway and ShippingProvider integration services; StorefrontBFF and MobileBFF experience services; and IAM, search, notifications, reporting, and audit platform services. The defaults block sets the system-wide choices, the channel declares the event backbone, the deployment block lays out namespaces and scaling, and the policies fix the conformance severities.

Reading it top to bottom is the fastest way to see how the opinionated defaults keep each service definition short: most services state only their kind, their aggregate, and their events, and inherit everything else.

---

## 7. Open questions to resolve next

These are the decisions still to make, now that the shape is concrete.

- The prescriptiveness stance, per policy. The severities in the example are only a starting point for discussion.
- Whether to add a sixth service kind for scheduled or batch jobs, which the current taxonomy folds into entity or platform services.
- How far to take generation. The model already carries enough to generate deployment manifests, contract stubs, and conformance test skeletons.
- Whether to bind the DSL to a specific eventing and mesh stack, or keep the transport and mesh choices as the open menus they are now.
- Whether to express the whole thing additionally as an ontology (RDF and OWL) so the model can be queried and reasoned over, which the background research recommends and which would make the policies checkable by SHACL.
