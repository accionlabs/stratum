// Stratum: an opinionated DSL for cloud-native, microservices-based
// application architecture. Working name; provisional.
//
// Design stance: the language bakes in the modern defaults (cloud-native,
// microservices, database-per-service, async-by-default) so the architect
// only spends effort on the decisions that actually vary. Every default is
// overridable. Conformance rules are expressed as named policies with a
// tunable severity, so how strict the model is enforced is a separate,
// deferred decision.
//
// Target toolchain: Langium (TypeScript). File extension: .arch

grammar ServiceArchitecture

entry Model:
    system=System;

// ---------------------------------------------------------------------------
// System: the top-level container. One deployable application / product.
// ---------------------------------------------------------------------------

System:
    'system' name=ID ('version' version=STRING)? '{'
        ('description' description=STRING)?
        (defaults=Defaults)?
        (channels+=Channel)*
        (contexts+=BoundedContext)*
        (platform+=PlatformService)*
        (deployment=Deployment)?
        (policies+=Policy)*
    '}';

// ---------------------------------------------------------------------------
// Defaults: the blessed choices applied whenever a service stays silent.
// Changing a value here shifts the default for the whole system. Any service
// can still override locally.
// ---------------------------------------------------------------------------

Defaults:
    'defaults' '{'
        ('connectivity' connectivity=Connectivity)?          // default: event
        ('persistence' persistence=Ownership)?               // default: embedded
        ('store' store=StoreKind)?                           // default: relational
        ('consistency' consistency=Consistency)?             // default: eventual
        ('internalApi' internalApi=ApiStyle)?                // default: grpc
        ('externalApi' externalApi=ApiStyle)?                // default: rest
        ('eventEnvelope' eventEnvelope=Envelope)?            // default: cloudevents
        ('observability' observability=Observability)?       // default: opentelemetry
        ('serviceToService' serviceToService=MeshMode)?      // default: mtls
        ('apiVersioning' apiVersioning=VersioningMode)?      // default: uri
        ('schemaEvolution' schemaEvolution=SchemaMode)?      // default: backward
    '}';

// ---------------------------------------------------------------------------
// Channels and events: the async backbone. Event names are globally unique
// across the system, which keeps emit / subscribe references unambiguous.
// ---------------------------------------------------------------------------

Channel:
    'channel' name=ID '{'
        ('transport' transport=Transport)?
        ('delivery' delivery=Delivery)?
        (events+=EventDecl)*
    '}';

EventDecl:
    category=EventCategory 'event' name=ID ('schema' schema=STRING)?;

// ---------------------------------------------------------------------------
// Bounded contexts group services that share a model boundary. The default
// deployment maps one context to one namespace.
// ---------------------------------------------------------------------------

BoundedContext:
    'context' name=ID '{'
        ('description' description=STRING)?
        (services+=Service)*
    '}';

Service:
    EntityService | WorkflowService | IntegrationService | ExperienceService;

// --- Entity service: owns one aggregate and its data. Emits domain events.
EntityService:
    'entity' 'service' name=ID '{'
        ('aggregate' aggregate=ID)?
        (persistence=Persistence)?
        (api=ApiExposure)?
        (emits=Emits)?
        (subscribes=Subscribes)?
        (calls=Calls)?
        (uses=Uses)?
    '}';

// --- Workflow service: orchestrates a multi-step process (saga). Holds
// process state only. Declares compensation for its steps.
WorkflowService:
    'workflow' 'service' name=ID '{'
        ('process' process=STRING)?
        ('coordination' coordination=Coordination)?         // default: orchestration
        (persistence=Persistence)?                          // process/saga state
        (steps=Steps)?
        (subscribes=Subscribes)?
        (emits=Emits)?
        (uses=Uses)?
    '}';

Steps:
    'steps' '{' (steps+=Step)+ '}';

Step:
    'step' name=ID
        ('invokes' invokes=[Service:ID])?
        ('onEvent' onEvent=[EventDecl:ID])?
        ('compensation' compensation=STRING)?;

// --- Integration service: the anti-corruption layer to one external system.
// Isolates external protocols, credentials, retries from the rest of the app.
IntegrationService:
    'integration' 'service' name=ID '{'
        ('external' external=STRING)?
        ('protocol' protocol=ExternalProtocol)?
        (subscribes=Subscribes)?
        (emits=Emits)?
        (resilience=Resilience)?
        (uses=Uses)?
    '}';

Resilience:
    'resilience' '{'
        ('retries' retries=INT)?
        ('timeout' timeout=STRING)?
        ('circuitBreaker' circuitBreaker=Toggle)?
        ('rateLimit' rateLimit=STRING)?
    '}';

// --- Experience service (backend-for-frontend): aggregates for one client
// type. Reads from entity services, never owns business data.
ExperienceService:
    'experience' 'service' name=ID '{'
        ('client' client=ClientKind)?
        (api=ApiExposure)?
        (calls=Calls)?
        (subscribes=Subscribes)?
        (uses=Uses)?
    '}';

// ---------------------------------------------------------------------------
// Platform services: application-agnostic capabilities shared across the app.
// Usually managed rather than built. Declared once at system level.
// ---------------------------------------------------------------------------

PlatformService:
    'platform' 'service' name=ID '{'
        ('capability' capability=Capability)?
        ('provider' provider=Provider)?
        (api=ApiExposure)?
        (emits=Emits)?
    '}';

// ---------------------------------------------------------------------------
// Shared decision blocks
// ---------------------------------------------------------------------------

// Persistence ownership. Shared ownership demands a justification, which the
// no-shared-db-without-justification policy checks.
Persistence:
    'persistence' ownership=Ownership
        (store=StoreKind)?
        ('named' name=ID)?
        ('because' justification=STRING)?;

// How a service exposes a synchronous contract, if at all.
ApiExposure:
    'api' style=ApiStyle
        (scope=ApiScope)?
        ('contract' contract=STRING)?;

// Async publication. References globally-unique event names.
Emits:
    'emits' events+=[EventDecl:ID] (',' events+=[EventDecl:ID])*;

// Async consumption.
Subscribes:
    'subscribes' events+=[EventDecl:ID] (',' events+=[EventDecl:ID])*;

// Synchronous outbound calls. This is the explicit, non-default coupling;
// the async path is preferred and needs no declaration beyond emit/subscribe.
Calls:
    'calls' targets+=SyncCall (',' targets+=SyncCall)*;

SyncCall:
    service=[Service:ID] ('via' protocol=ApiStyle)? ('for' purpose=CallPurpose)?;

// Platform bindings. Every service implicitly binds observability, config,
// and identity per the defaults; this block names additional platform deps.
Uses:
    'uses' platform+=[PlatformService:ID] (',' platform+=[PlatformService:ID])*;

// ---------------------------------------------------------------------------
// Deployment topology
// ---------------------------------------------------------------------------

Deployment:
    'deployment' '{'
        ('target' target=DeployTarget)?                     // default: kubernetes
        ('registry' registry=STRING)?
        (units+=DeploymentUnit)*
    '}';

DeploymentUnit:
    'unit' service=[Service:ID] '{'
        ('replicas' replicas=INT)?
        ('scaling' scaling=Scaling)?
        ('namespace' namespace=ID)?
    '}';

// ---------------------------------------------------------------------------
// Policies: the conformance rules. Each is a named, built-in check whose
// severity the team sets. Setting a rule to 'off' opts out explicitly and
// visibly. Custom rules can carry a free-text intent for later formalization.
// ---------------------------------------------------------------------------

Policy:
    'policy' rule=RuleName severity=Severity ('note' note=STRING)?;

RuleName returns string:
      'no-sync-between-entities'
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
    | 'no-cyclic-context-dependencies';

// ---------------------------------------------------------------------------
// Enumerated vocabularies (the opinionated, closed option sets)
// ---------------------------------------------------------------------------

Connectivity returns string: 'event' | 'api';
Ownership returns string: 'embedded' | 'shared';
StoreKind returns string: 'relational' | 'document' | 'keyvalue' | 'search' | 'blob' | 'timeseries' | 'graph';
Consistency returns string: 'eventual' | 'strong';
ApiStyle returns string: 'rest' | 'grpc' | 'graphql' | 'none';
ApiScope returns string: 'external' | 'internal';
Envelope returns string: 'cloudevents' | 'custom';
Observability returns string: 'opentelemetry' | 'none';
MeshMode returns string: 'mtls' | 'none';
VersioningMode returns string: 'uri' | 'header' | 'none';
SchemaMode returns string: 'backward' | 'forward' | 'full' | 'none';
Transport returns string: 'kafka' | 'pubsub' | 'sns' | 'rabbitmq' | 'eventbridge' | 'servicebus';
Delivery returns string: 'at-least-once' | 'at-most-once' | 'exactly-once';
EventCategory returns string: 'domain' | 'integration' | 'command';
Coordination returns string: 'orchestration' | 'choreography';
ExternalProtocol returns string: 'rest' | 'soap' | 'grpc' | 'sftp' | 'webhook' | 'sdk';
ClientKind returns string: 'web' | 'mobile' | 'partner' | 'admin' | 'iot';
Capability returns string: 'iam' | 'notifications' | 'search' | 'reporting' | 'filestore' | 'audit' | 'config' | 'featureflags' | 'scheduler' | 'payments-vault';
Provider returns string: 'managed' | 'self-hosted';
CallPurpose returns string: 'query' | 'command';
DeployTarget returns string: 'kubernetes' | 'serverless' | 'paas';
Scaling returns string: 'stateless' | 'stateful';
Severity returns string: 'error' | 'warn' | 'off';
Toggle returns string: 'enabled' | 'disabled';

// ---------------------------------------------------------------------------
// Terminals
// ---------------------------------------------------------------------------

terminal ID: /[_a-zA-Z][\w_]*/;
terminal INT returns number: /[0-9]+/;
terminal STRING: /"[^"]*"/;

hidden terminal WS: /\s+/;
hidden terminal ML_COMMENT: /\/\*[\s\S]*?\*\//;
hidden terminal SL_COMMENT: /\/\/[^\n\r]*/;
