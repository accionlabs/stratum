// Resolver: (Blueprint + knob overrides) -> ResolvedModel.
//
// Ported from the prototype `resolveVars`/`isActive`/`resolveModel`, retyped to
// the spec model. Variables resolve to a flat numeric scope by fixed-point
// iteration; `enabled` gates each service; sync connections come from active
// `calls` and `steps.invokes` (both ends active); event flows are the deduped
// (from, to, event) triples matched by emits/subscribes. Component instances are
// flattened into concrete services before gating (spec 5.4).
import { evalFormula } from './formula'
import type {
  Blueprint,
  ComponentInstance,
  Connection,
  EventFlow,
  ResolvedModel,
  Service,
  VarValue,
} from './types'

// Seed the scope from a variables map + overrides, then evaluate formula and ref
// variables to a fixed point over a bounded number of passes. This is the shared
// resolver used for both the application-level configuration and a blueprint's
// own variables.
export function resolveScope(
  raw: Record<string, VarValue>,
  overrides: Record<string, number>,
): Record<string, number> {
  const names = Object.keys(raw)
  const scope: Record<string, number> = {}

  for (const n of names) {
    if (n in overrides) scope[n] = overrides[n]
    else {
      const v = raw[n]
      scope[n] = isLit(v) ? v.lit : 0
    }
  }
  // Overrides that are not declared variables still belong in scope.
  for (const n of Object.keys(overrides)) {
    if (!(n in scope)) scope[n] = overrides[n]
  }

  const passes = names.length + 2
  for (let p = 0; p < passes; p++) {
    for (const n of names) {
      if (n in overrides) continue
      const v = raw[n]
      if (isFormula(v)) scope[n] = evalFormula(v.formula, scope)
      else if (isRef(v)) scope[n] = n in scope ? scope[v.ref] ?? 0 : 0
    }
  }
  return scope
}

// Backwards-compatible: resolve a blueprint's own variables.
export function resolveVariables(
  bp: Blueprint,
  overrides: Record<string, number>,
): Record<string, number> {
  return resolveScope(bp.variables, overrides)
}

export function isActive(svc: Service, scope: Record<string, number>): boolean {
  if (svc.enabled === undefined) return true
  if (typeof svc.enabled === 'number') return svc.enabled !== 0
  return evalFormula(svc.enabled, scope) !== 0
}

// Expand a `use component` site into concrete Service copies. The component's
// param values seed a child scope; services are renamed by the alias and carry
// the instance's context and enabled expression.
function expandInstance(
  bp: Blueprint,
  inst: ComponentInstance,
  parentScope: Record<string, number>,
): Service[] {
  const def = bp.components.find((c) => c.name === inst.ref)
  if (!def) return []

  const childScope: Record<string, number> = { ...parentScope }
  for (const param of def.params) {
    if (param.default !== undefined) childScope[param.name] = param.default
  }
  for (const [k, v] of Object.entries(inst.args)) {
    childScope[k] = valueToNumber(v, parentScope)
  }

  const prefix = inst.alias ?? def.name
  const single = def.services.length === 1
  return def.services.map((svc) => ({
    ...svc,
    name: single ? prefix : `${prefix}${svc.name}`,
    context: inst.context,
    // instance-level enabled gates the whole expansion
    enabled: inst.enabled ?? svc.enabled,
    calls: svc.calls.map((c) => ({ ...c })),
    emits: [...svc.emits],
    subscribes: [...svc.subscribes],
    uses: [...svc.uses],
    steps: svc.steps.map((s) => ({ ...s })),
  }))
}

export function resolveBlueprint(
  bp: Blueprint,
  overrides: Record<string, number>,
  configVariables: Record<string, VarValue> = {},
): ResolvedModel {
  // The effective scope merges the application-level configuration (shared) with
  // the blueprint's own variables (blueprint-specific / derived), overrides win.
  const scope = resolveScope({ ...bp.variables, ...configVariables }, overrides)

  const expanded = bp.componentInstances.flatMap((inst) =>
    expandInstance(bp, inst, scope),
  )
  const allServices = [...bp.services, ...expanded]
  const active = allServices.filter((s) => isActive(s, scope))

  const byName: Record<string, Service> = {}
  for (const s of active) byName[s.name] = s

  // Synchronous connections: from active calls and step.invokes, both ends active.
  const sync: Connection[] = []
  const seenSync = new Set<string>()
  const addSync = (from: string, to: string): void => {
    if (!byName[to]) return
    const key = from + '->' + to
    if (seenSync.has(key)) return
    seenSync.add(key)
    sync.push({ from, to })
  }
  for (const s of active) {
    for (const c of s.calls) addSync(s.name, c.to)
    for (const st of s.steps) {
      if (st.invokes) addSync(s.name, st.invokes)
    }
  }

  // Event flows: unique (from, to, event) with both ends active, no self-loops.
  const emitters: Record<string, string[]> = {}
  const subs: Record<string, string[]> = {}
  for (const s of active) {
    for (const e of s.emits) (emitters[e] ??= []).push(s.name)
    for (const e of s.subscribes) (subs[e] ??= []).push(s.name)
  }
  const events: EventFlow[] = []
  const seenEvent = new Set<string>()
  const participantSet = new Set<string>()
  for (const event of Object.keys(emitters)) {
    for (const from of emitters[event]) {
      for (const to of subs[event] ?? []) {
        if (from === to) continue
        const key = from + '->' + to + ':' + event
        if (seenEvent.has(key)) continue
        seenEvent.add(key)
        events.push({ from, to, event })
        participantSet.add(from)
        participantSet.add(to)
      }
    }
  }

  return {
    blueprint: bp.name,
    scope,
    services: active,
    byName,
    sync,
    events,
    participants: [...participantSet],
  }
}

// ---- narrowing helpers for the VarValue union ----
function isLit(v: VarValue): v is { lit: number } {
  return 'lit' in v
}
function isFormula(v: VarValue): v is { formula: string } {
  return 'formula' in v
}
function isRef(v: VarValue): v is { ref: string } {
  return 'ref' in v
}
function valueToNumber(v: VarValue, scope: Record<string, number>): number {
  if (isLit(v)) return v.lit
  if (isFormula(v)) return evalFormula(v.formula, scope)
  if (isRef(v)) return scope[v.ref] ?? 0
  return 0
}
