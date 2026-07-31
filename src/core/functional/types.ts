// The functional ontology model (the .func DSL): Persona -> Outcome -> Scenario
// -> Step -> Action, plus flexible realizedBy mappings onto architecture
// elements. Framework-agnostic, like the rest of core/.
import type { ParseError } from '../types'

export type FuncLevel = 'persona' | 'outcome' | 'scenario' | 'step' | 'action'

// A realizedBy target. A bare identifier in source defaults to a service.
export type TargetKind = 'service' | 'event' | 'context' | 'capability'
export interface MapTarget {
  kind: TargetKind
  name: string
}

export interface FunctionalDoc {
  name: string
  archRef?: string // the `for <ArchName>` hint (advisory)
  description?: string
  personas: Persona[]
  errors: ParseError[]
}

// Common fields on every functional node.
export interface FuncNodeBase {
  level: FuncLevel
  name: string
  path: string[] // ['Shopper','PlaceAnOrder',...] - stable id, root-to-node
  description?: string
  cite?: string
  realizedBy: MapTarget[]
}

export interface Persona extends FuncNodeBase {
  level: 'persona'
  role?: string // the optional inline "domain role" label
  outcomes: Outcome[]
}
export interface Outcome extends FuncNodeBase {
  level: 'outcome'
  goal?: string // the optional inline user-language goal label
  scenarios: Scenario[]
}
export interface Scenario extends FuncNodeBase {
  level: 'scenario'
  steps: Step[]
}
export interface Step extends FuncNodeBase {
  level: 'step'
  actions: Action[]
}
export interface Action extends FuncNodeBase {
  level: 'action'
}

// Any functional node (union), useful for generic traversal.
export type FuncNode = Persona | Outcome | Scenario | Step | Action

// ---- validation ----
export type FuncRule =
  | 'missing-description'
  | 'persona-name-discipline'
  | 'outcome-name-discipline'
  | 'duplicate-name'
  | 'dangling-target'
  | 'node-needs-citation'

export interface FuncFinding {
  rule: FuncRule
  severity: 'error' | 'warn'
  path: string[]
  message: string
}

// Return the child nodes of any functional node (empty for actions).
export function childrenOf(node: FuncNode): FuncNode[] {
  switch (node.level) {
    case 'persona':
      return node.outcomes
    case 'outcome':
      return node.scenarios
    case 'scenario':
      return node.steps
    case 'step':
      return node.actions
    case 'action':
      return []
  }
}
