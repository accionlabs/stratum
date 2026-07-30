// Stratum v2: the parametric extension.
//
// This supersedes service-architecture.langium. It keeps every primitive from
// v1 (service kinds, channels, events, persistence, deployment, policies) and
// adds the seven-layer parametric machinery adapted from the Wadi method:
//
//   - a shared vocabulary of FUNCTIONAL dimensions (the common variables),
//   - blueprints that declare a functional envelope over those dimensions,
//   - a variables + formulas + enabled parametric layer inside each blueprint,
//   - a configurator that curates which variables an author may turn,
//   - components as reusable parametric sub-assemblies,
//   - requirements (a target functional profile) and a selection that scores
//     blueprints for best fit.
//
// The formula language is deliberately branch-free (no if, no loops). Optional
// parts and mutually-exclusive variants are expressed with the enabled switch,
// gated by arithmetic over functional flags, exactly as Wadi gates rooms and
// roof variants.
//
// Target toolchain: Langium (TypeScript). File extension: .arch

grammar ServiceArchitectureParametric

// A file is either a catalog (many blueprints plus the shared dimensions and
// requirements) or a single standalone system.
entry Model:
    catalog=Catalog | system=System;

// ===========================================================================
// CATALOG LAYER: the selection index
// ===========================================================================

Catalog:
    'catalog' name=ID '{'
        ('description' description=STRING)?
        (dimensions=Dimensions)?
        (blueprints+=Blueprint)*
        (requirements+=Requirement)*
        (selections+=Selection)*
    '}';

// ---------------------------------------------------------------------------
// Dimensions: the shared FUNCTIONAL vocabulary every blueprint speaks. These
// are the common variables. They describe what an application does, never how
// well it performs. Each has a kind and a domain.
// ---------------------------------------------------------------------------

Dimensions:
    'dimensions' '{'
        (dims+=Dimension)*
    '}';

Dimension:
    'dimension' name=ID ':' kind=DimensionKind
        ('domain' domain=Domain)?
        ('meaning' meaning=STRING)?;

// count: an integer such as number of business entities or processes.
// flag: a functional yes/no such as "has a returns process".
// choice: one functional archetype from a closed list.
// set: any subset of a closed list, such as required client channels.
DimensionKind returns string:
    'count' | 'flag' | 'choice' | 'set';

Domain:
    '[' values+=DomainValue (',' values+=DomainValue)* ']'      // choice / set members
    | 'range' min=INT '..' max=INT;                             // count bounds

DomainValue:
    name=ID;

// ---------------------------------------------------------------------------
// Blueprint: a parametric architecture model plus the functional envelope it
// covers. The envelope is what selection scores against.
// ---------------------------------------------------------------------------

Blueprint:
    'blueprint' name=ID '{'
        ('describes' description=STRING)?
        (envelope=Envelope)?
        body=SystemBody
    '}';

// The functional envelope: for each dimension the blueprint declares which
// values or ranges it is designed to cover. A requirement inside the envelope
// is a good fit; outside, a poor one.
Envelope:
    'envelope' '{'
        (fits+=Fit)*
    '}';

Fit:
    'covers' dimension=[Dimension:ID] Coverage;

Coverage:
      'in' min=INT '..' max=INT                                 // count coverage
    | 'is' options+=[DomainValue:ID] (',' options+=[DomainValue:ID])*  // choice / set
    | 'flag' value=Bool;                                        // flag coverage

// ---------------------------------------------------------------------------
// Requirement: a concrete target functional profile to match against.
// ---------------------------------------------------------------------------

Requirement:
    'requirement' name=ID '{'
        ('description' description=STRING)?
        (needs+=Need)*
    '}';

Need:
    'needs' dimension=[Dimension:ID] Assignment;

Assignment:
      '=' number=INT                                            // count value
    | 'is' choice=[DomainValue:ID]                              // choice value
    | 'includes' members+=[DomainValue:ID] (',' members+=[DomainValue:ID])*  // set value
    | 'flag' value=Bool;                                        // flag value

// ---------------------------------------------------------------------------
// Selection: pick the best-fit blueprint(s) for a requirement, then optionally
// bind knob overrides that customize the chosen blueprint.
// ---------------------------------------------------------------------------

Selection:
    'select' 'bestFit' 'for' requirement=[Requirement:ID]
        ('from' candidates+=[Blueprint:ID] (',' candidates+=[Blueprint:ID])*)?
        ('customize' '{' (overrides+=Override)* '}')?;

Override:
    'set' variable=ID '=' value=ScalarValue;

// ===========================================================================
// SYSTEM / BLUEPRINT BODY (v1 primitives + parametric layer)
// ===========================================================================

System:
    'system' name=ID ('version' version=STRING)? '{'
        body=SystemBody
    '}';

SystemBody:
    ('description' description=STRING)?
    (defaults=Defaults)?
    (variables=Variables)?            // NEW: parametric degrees of freedom
    (configurator=Configurator)?      // NEW: curated knobs
    (components+=ComponentDef)*        // NEW: reusable sub-assemblies
    (channels+=Channel)*
    (contexts+=BoundedContext)*
    (platform+=PlatformService)*
    (deployment=Deployment)?
    (policies+=Policy)*;

// ---------------------------------------------------------------------------
// Parametric layer
// ---------------------------------------------------------------------------

// Named scalars. A variable is a plain number or a formula. Variables are the
// in-model degrees of freedom a knob or a selection override moves.
Variables:
    'variables' '{'
        (vars+=Variable)*
    '}';

Variable:
    name=ID '=' value=ValueExpr ('label' label=STRING)?;

// A value is a literal number, a formula string, or a reference to another
// variable. A formula is a quoted string whose first character is = (Wadi's
// storage convention), holding branch-free arithmetic. Example: "= 3 * unit".
ValueExpr:
    number=INT | formula=STRING | ref=VarRef;

VarRef:
    '$' name=[Variable:ID];

ScalarValue:
    number=INT | name=ID | flag=Bool;

// The configurator: which variables an end user may turn, and how. Pure
// metadata; the resolver ignores it. Turning a knob writes one variable.
Configurator:
    'configurator' '{'
        (inputs+=ControlInput)*
    '}';

ControlInput:
    'knob' target=[Variable:ID] control=ControlKind
        ('label' label=STRING)?
        ('min' min=INT)? ('max' max=INT)? ('step' step=INT)?
        ('options' '{' (options+=ControlOption)+ '}')?;

ControlOption:
    'option' value=INT 'as' label=STRING;

ControlKind returns string:
    'slider' | 'number' | 'select' | 'toggle';

// Component definition: a mini blueprint in local scope with public params,
// instantiated by services or other components.
ComponentDef:
    'component' name=ID '{'
        ('params' '{' (params+=ComponentParam)* '}')?
        (variables=Variables)?
        (services+=Service)*
    '}';

ComponentParam:
    'param' name=ID ('default' default=INT)? ('label' label=STRING)?;

ComponentInstance:
    'use' 'component' ref=[ComponentDef:ID] ('as' alias=ID)?
        ('with' '{' (args+=ComponentArg)* '}')?
        (enabled=Enabled)?;

ComponentArg:
    param=ID '=' value=ValueExpr;

// The presence switch. Attaches to any service and to component instances.
// A false or zero value drops the element from the resolved model. Drives
// optional services and mutually-exclusive variants.
Enabled:
    'enabled' value=ValueExpr;

// Per-field formula overlay for numeric or derived fields (for example a
// deployment unit's replicas). The authored number stays as the fallback.
Formulas:
    'formulas' '{'
        (entries+=FormulaEntry)*
    '}';

FormulaEntry:
    field=ID formula=STRING;

// ---------------------------------------------------------------------------
// Defaults (v1)
// ---------------------------------------------------------------------------

Defaults:
    'defaults' '{'
        ('connectivity' connectivity=Connectivity)?
        ('persistence' persistence=Ownership)?
        ('store' store=StoreKind)?
        ('consistency' consistency=Consistency)?
        ('internalApi' internalApi=ApiStyle)?
        ('externalApi' externalApi=ApiStyle)?
        ('eventEnvelope' eventEnvelope=Envelope_)?
        ('observability' observability=Observability)?
        ('serviceToService' serviceToService=MeshMode)?
        ('apiVersioning' apiVersioning=VersioningMode)?
        ('schemaEvolution' schemaEvolution=SchemaMode)?
    '}';

// ---------------------------------------------------------------------------
// Channels and events (v1)
// ---------------------------------------------------------------------------

Channel:
    'channel' name=ID '{'
        ('transport' transport=Transport)?
        ('delivery' delivery=Delivery)?
        (events+=EventDecl)*
    '}';

EventDecl:
    category=EventCategory 'event' name=ID ('schema' schema=STRING)? (enabled=Enabled)?;

// ---------------------------------------------------------------------------
// Bounded contexts and services (v1 + enabled/formulas + component instances)
// ---------------------------------------------------------------------------

BoundedContext:
    'context' name=ID '{'
        ('description' description=STRING)?
        (enabled=Enabled)?
        (services+=Service)*
        (uses+=ComponentInstance)*
    '}';

Service:
    EntityService | WorkflowService | IntegrationService | ExperienceService;

EntityService:
    'entity' 'service' name=ID '{'
        (enabled=Enabled)?
        ('aggregate' aggregate=ID)?
        (persistence=Persistence)?
        (api=ApiExposure)?
        (emits=Emits)?
        (subscribes=Subscribes)?
        (calls=Calls)?
        (uses=Uses)?
        (formulas=Formulas)?
    '}';

WorkflowService:
    'workflow' 'service' name=ID '{'
        (enabled=Enabled)?
        ('process' process=STRING)?
        ('coordination' coordination=Coordination)?
        (persistence=Persistence)?
        (steps=Steps)?
        (subscribes=Subscribes)?
        (emits=Emits)?
        (uses=Uses)?
        (formulas=Formulas)?
    '}';

Steps:
    'steps' '{' (steps+=Step)+ '}';

Step:
    'step' name=ID
        ('invokes' invokes=[Service:ID])?
        ('onEvent' onEvent=[EventDecl:ID])?
        ('compensation' compensation=STRING)?
        (enabled=Enabled)?;

IntegrationService:
    'integration' 'service' name=ID '{'
        (enabled=Enabled)?
        ('external' external=STRING)?
        ('protocol' protocol=ExternalProtocol)?
        (subscribes=Subscribes)?
        (emits=Emits)?
        (resilience=Resilience)?
        (uses=Uses)?
        (formulas=Formulas)?
    '}';

Resilience:
    'resilience' '{'
        ('retries' retries=INT)?
        ('timeout' timeout=STRING)?
        ('circuitBreaker' circuitBreaker=Toggle)?
        ('rateLimit' rateLimit=STRING)?
    '}';

ExperienceService:
    'experience' 'service' name=ID '{'
        (enabled=Enabled)?
        ('client' client=ClientKind)?
        (api=ApiExposure)?
        (calls=Calls)?
        (subscribes=Subscribes)?
        (uses=Uses)?
        (formulas=Formulas)?
    '}';

PlatformService:
    'platform' 'service' name=ID '{'
        (enabled=Enabled)?
        ('capability' capability=Capability)?
        ('provider' provider=Provider)?
        (api=ApiExposure)?
        (emits=Emits)?
    '}';

// ---------------------------------------------------------------------------
// Shared decision blocks (v1)
// ---------------------------------------------------------------------------

Persistence:
    'persistence' ownership=Ownership
        (store=StoreKind)?
        ('named' name=ID)?
        ('because' justification=STRING)?;

ApiExposure:
    'api' style=ApiStyle
        (scope=ApiScope)?
        ('contract' contract=STRING)?;

Emits:
    'emits' events+=[EventDecl:ID] (',' events+=[EventDecl:ID])*;

Subscribes:
    'subscribes' events+=[EventDecl:ID] (',' events+=[EventDecl:ID])*;

Calls:
    'calls' targets+=SyncCall (',' targets+=SyncCall)*;

SyncCall:
    service=[Service:ID] ('via' protocol=ApiStyle)? ('for' purpose=CallPurpose)?;

Uses:
    'uses' platform+=[PlatformService:ID] (',' platform+=[PlatformService:ID])*;

// ---------------------------------------------------------------------------
// Deployment (v1 + formulas on replicas)
// ---------------------------------------------------------------------------

Deployment:
    'deployment' '{'
        ('target' target=DeployTarget)?
        ('registry' registry=STRING)?
        (units+=DeploymentUnit)*
    '}';

DeploymentUnit:
    'unit' service=[Service:ID] '{'
        ('replicas' replicas=ValueExpr)?
        ('scaling' scaling=Scaling)?
        ('namespace' namespace=ID)?
        (enabled=Enabled)?
    '}';

// ---------------------------------------------------------------------------
// Policies (v1)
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
    | 'no-cyclic-context-dependencies'
    | 'variable-within-declared-bounds'
    | 'requirement-within-envelope';

// ===========================================================================
// Enumerated vocabularies (closed option sets)
// ===========================================================================

Connectivity returns string: 'event' | 'api';
Ownership returns string: 'embedded' | 'shared';
StoreKind returns string: 'relational' | 'document' | 'keyvalue' | 'search' | 'blob' | 'timeseries' | 'graph';
Consistency returns string: 'eventual' | 'strong';
ApiStyle returns string: 'rest' | 'grpc' | 'graphql' | 'none';
ApiScope returns string: 'external' | 'internal';
Envelope_ returns string: 'cloudevents' | 'custom';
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
Bool returns string: 'yes' | 'no';

// ===========================================================================
// Terminals
// ===========================================================================

terminal ID: /[_a-zA-Z][\w_]*/;
terminal INT returns number: /[0-9]+/;
terminal STRING: /"[^"]*"/;

hidden terminal WS: /\s+/;
hidden terminal ML_COMMENT: /\/\*[\s\S]*?\*\//;
hidden terminal SL_COMMENT: /\/\/[^\n\r]*/;
