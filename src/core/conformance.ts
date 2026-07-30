// Conformance engine. Ported from the prototype `verdict`/`contextCycle`.
//
// verdictFor applies the structural rules in order; findContextCycles detects
// cycles in the cross-context business-call graph; conformanceReport runs the
// enabled policies at their declared severity (structural rules default to
// 'error' when not declared) and returns findings + cycles + a pass flag.
import { KIND_LAYER } from './encoding'
import type {
  Connection,
  ConformanceReport,
  Finding,
  Layer,
  Policy,
  PolicyRule,
  ResolvedModel,
  Service,
  ServiceKind,
  Verdict,
} from './types'

export function layerOf(kind: ServiceKind): Layer {
  return KIND_LAYER[kind]
}

// First failing rule wins (spec 5.5 / appendix ordering).
export function verdictFor(
  c: Connection,
  byName: Record<string, Service>,
): Verdict {
  const A = byName[c.from]
  const B = byName[c.to]
  if (!A || !B) return { ok: true }
  if (A.kind === 'platform' && B.kind !== 'platform')
    return { ok: false, rule: 'platform-no-business-deps' }
  if (A.kind === 'entity' && B.kind === 'entity')
    return { ok: false, rule: 'no-sync-between-entities' }
  if (layerOf(B.kind) > layerOf(A.kind))
    return { ok: false, rule: 'calls-must-flow-down' }
  return { ok: true }
}

// Build the context dependency graph from cross-context business (entity/
// workflow) calls, then return every cycle found by a white/gray/black DFS.
export function findContextCycles(
  sync: Connection[],
  byName: Record<string, Service>,
): string[][] {
  const isBiz = (k: ServiceKind): boolean => k === 'entity' || k === 'workflow'
  const edges: Record<string, Set<string>> = {}
  for (const c of sync) {
    const A = byName[c.from]
    const B = byName[c.to]
    if (!A || !B) continue
    if (isBiz(A.kind) && isBiz(B.kind) && A.context !== B.context) {
      ;(edges[A.context] ??= new Set()).add(B.context)
    }
  }

  const state: Record<string, 'gray' | 'black'> = {}
  const cycles: string[][] = []
  const seenCycle = new Set<string>()

  const dfs = (n: string, stack: string[]): void => {
    state[n] = 'gray'
    stack.push(n)
    for (const m of edges[n] ?? []) {
      if (state[m] === 'gray') {
        const j = stack.indexOf(m)
        if (j >= 0) {
          const cycle = stack.slice(j)
          const key = [...cycle].sort().join(',')
          if (!seenCycle.has(key)) {
            seenCycle.add(key)
            cycles.push(cycle)
          }
        }
      } else if (!state[m]) {
        dfs(m, stack)
      }
    }
    state[n] = 'black'
    stack.pop()
  }

  for (const n of Object.keys(edges)) {
    if (!state[n]) dfs(n, [])
  }
  return cycles
}

// Structural rules that apply by default at 'error' severity when not declared.
const DEFAULT_ERROR_RULES = new Set<PolicyRule>([
  'platform-no-business-deps',
  'no-sync-between-entities',
  'calls-must-flow-down',
  'no-cyclic-context-dependencies',
])

function severityOf(rule: PolicyRule, policies: Policy[]): 'error' | 'warn' | 'off' {
  const declared = policies.find((p) => p.rule === rule)
  if (declared) return declared.severity
  return DEFAULT_ERROR_RULES.has(rule) ? 'error' : 'off'
}

export function conformanceReport(
  resolved: ResolvedModel,
  policies: Policy[],
): ConformanceReport {
  const findings: Finding[] = []

  for (const c of resolved.sync) {
    const v = verdictFor(c, resolved.byName)
    if (v.ok || !v.rule) continue
    const severity = severityOf(v.rule, policies)
    if (severity === 'off') continue
    findings.push({ from: c.from, to: c.to, rule: v.rule, severity })
  }

  const cycleSeverity = severityOf('no-cyclic-context-dependencies', policies)
  const cycles =
    cycleSeverity === 'off'
      ? []
      : findContextCycles(resolved.sync, resolved.byName)

  const hasErrorFinding = findings.some((f) => f.severity === 'error')
  const hasErrorCycle = cycleSeverity === 'error' && cycles.length > 0
  const pass = !hasErrorFinding && !hasErrorCycle

  return { findings, cycles, pass }
}
