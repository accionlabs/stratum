// The domain model shared across the whole application (spec section 4).
// This module is framework-agnostic: it imports neither React nor three.js.

export type ServiceKind =
  | 'entity'
  | 'workflow'
  | 'integration'
  | 'experience'
  | 'platform'
export type Layer = 0 | 1 | 2 | 3

// ---- parsed document ----
export interface ArchDocument {
  root: 'system' | 'blueprint' | 'catalog'
  name: string
  catalog?: Catalog // present when root === 'catalog'
  blueprints: Blueprint[] // one entry for system/blueprint, many for catalog
  errors: ParseError[]
}

export interface ParseError {
  message: string
  token?: string
  index?: number
}

export interface Catalog {
  name: string
  dimensions: Dimension[]
  blueprints: Blueprint[]
  requirements: Requirement[]
  selections: Selection[]
}

export interface Dimension {
  name: string
  kind: 'count' | 'flag' | 'choice' | 'set'
  values?: string[] // for choice and set
  min?: number
  max?: number // for count
  meaning?: string
}

export interface Blueprint {
  name: string
  description?: string
  envelope: Fit[] // may be empty for a plain system
  variables: Record<string, VarValue>
  configurator: Knob[]
  components: ComponentDef[]
  channels: Channel[]
  services: Service[] // all services, each carries its context
  componentInstances: ComponentInstance[] // `use component` sites, expanded during resolve
  deployment?: DeploymentUnit[]
  policies: Policy[]
}

// A `use component Ref as Alias with { ... } enabled ...` site inside a context.
// Additive extension to the spec's model: the resolver flattens these into
// concrete Service entries (milestone M4). Kept separate from `components`
// (the reusable definitions) so parse stays lossless.
export interface ComponentInstance {
  ref: string // ComponentDef name
  alias?: string
  context: string // owning bounded context
  args: Record<string, VarValue>
  enabled?: string | number
}

export type VarValue =
  | { lit: number }
  | { formula: string } // stored without the leading '='
  | { ref: string }

export interface Fit {
  dimension: string
  coverage: Coverage
}
export type Coverage =
  | { type: 'count'; min: number; max: number }
  | { type: 'options'; options: string[] }
  | { type: 'flag'; value: boolean }

export interface Requirement {
  name: string
  description?: string
  needs: Need[]
}
export interface Need {
  dimension: string
  value: NeedValue
}
export type NeedValue =
  | { count: number }
  | { choice: string }
  | { members: string[] }
  | { flag: boolean }

export interface Selection {
  requirement: string
  candidates: string[] // blueprint names, empty means all
  overrides: { variable: string; value: number | string | boolean }[]
}

export interface Knob {
  target: string
  control: 'slider' | 'number' | 'select' | 'toggle'
  label: string
  min?: number
  max?: number
  step?: number
  options?: { value: number; label: string }[]
}

export interface ComponentDef {
  name: string
  params: { name: string; default?: number; label?: string }[]
  variables: Record<string, VarValue>
  services: Service[]
}

export interface Channel {
  name: string
  transport?: string
  delivery?: string
  events: EventDecl[]
}
export interface EventDecl {
  name: string
  category: 'domain' | 'integration' | 'command'
  schema?: string
  enabled?: string
}

export interface Service {
  name: string
  kind: ServiceKind
  context: string // 'Platform' for system-level platform services
  enabled?: string | number // formula string (with leading '=') or literal
  aggregate?: string
  persistence?: Persistence
  api?: ApiExposure
  emits: string[]
  subscribes: string[]
  calls: SyncCall[]
  uses: string[]
  capability?: string
  external?: string
  protocol?: string
  client?: string
  coordination?: string
  steps: Step[]
}

export interface SyncCall {
  to: string
  via?: string
  purpose?: 'query' | 'command'
}
export interface Step {
  name: string
  invokes?: string
  onEvent?: string
  compensation?: string
}
export interface Persistence {
  ownership: 'embedded' | 'shared'
  store?: string
  named?: string
  because?: string
}
export interface ApiExposure {
  style: string
  scope?: string
  contract?: string
}
export interface DeploymentUnit {
  service: string
  replicas?: number | string
  scaling?: string
  namespace?: string
}
export interface Policy {
  rule: PolicyRule
  severity: 'error' | 'warn' | 'off'
  note?: string
}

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
  | 'calls-must-flow-down'

// ---- resolved (after variables + overrides + enabled) ----
export interface ResolvedModel {
  blueprint: string
  scope: Record<string, number>
  services: Service[] // active only
  byName: Record<string, Service>
  sync: Connection[] // from active service calls, both ends active
  events: EventFlow[] // deduped: unique (from,to,event) with both ends active
  participants: string[] // service names participating in any event
}
export interface Connection {
  from: string
  to: string
}
export interface EventFlow {
  from: string
  to: string
  event: string
}

export interface Verdict {
  ok: boolean
  rule?: PolicyRule
}
export interface Finding {
  from: string
  to: string
  rule: PolicyRule
  severity: 'error' | 'warn'
}
export interface ConformanceReport {
  findings: Finding[]
  cycles: string[][]
  pass: boolean
}

// ---- layout ----
export interface Vec3 {
  x: number
  y: number
  z: number
}
export interface LayoutResult {
  positions: Record<string, Vec3>
  angles: Record<string, number> // for outward-facing rotation
  domains: string[]
  domainColor: Record<string, number> // hex
  tierY: Record<number, number>
  presentLayers: Layer[]
  radius: number
  maxRadius: number
  planeSize: number
}

// ---- selection ----
export interface BlueprintScore {
  blueprint: string
  score: number
  perDimension: Record<string, number>
}

// ---- generation ----
export interface FileArtifact {
  path: string
  language: string
  content: string
}
