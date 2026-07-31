// Functional coverage engine. Given a functional model and a RESOLVED Stratum
// model, decide whether the architecture realizes each functional need, and
// whether every active service earns its place.
//
// Coverage is computed against the resolved (post-knob) model, so it is
// parametric-aware: disabling a service by a knob live-uncovers the outcomes
// that depended on it (reason 'target-inactive'), distinct from a service the
// model never declared ('target-missing').
//
// Node coverage supports both flexible-mapping idioms:
//   covered(node) = (own realizedBy fully resolves)              // encapsulation
//                   OR (node has children and all are covered)   // decomposition
// An ancestor whose own mapping resolves covers its whole subtree.
import type { Blueprint, ResolvedModel } from '../types'
import {
  childrenOf,
  type FuncLevel,
  type FuncNode,
  type FunctionalDoc,
  type MapTarget,
} from './types'

export type CoverageStatus = 'covered' | 'partial' | 'uncovered'
export type CoverageReason = 'no-mapping' | 'target-missing' | 'target-inactive'

export interface NodeCoverage {
  path: string[]
  level: FuncLevel
  status: CoverageStatus
  reason?: CoverageReason
  effectiveTargets: MapTarget[] // own mapping, else inherited from nearest mapped ancestor
  coveredLeaves: number
  totalLeaves: number
}
export interface Gap {
  path: string[]
  level: FuncLevel
  status: CoverageStatus
  reason: CoverageReason
  detail: string
}
export interface MatrixRow {
  scenario: string[]
  targets: MapTarget[]
  status: CoverageStatus
}
export interface CoverageReport {
  nodes: Record<string, NodeCoverage>
  metrics: Record<FuncLevel, { total: number; covered: number }>
  gaps: Gap[]
  orphans: string[]
  matrix: MatrixRow[]
  serviceRole: Record<string, 'realizes' | 'orphan'>
  overall: { coveredLeaves: number; totalLeaves: number }
}

interface TargetResult {
  ok: boolean
  reason?: CoverageReason
}

const key = (path: string[]): string => path.join('/')

// When an internal node is uncovered with no own mapping, report the most
// actionable reason among its descendants: a knob-disabled service first, then
// a missing service, then a plain absence of mapping.
const REASON_PRIORITY: CoverageReason[] = ['target-inactive', 'target-missing', 'no-mapping']
function dominantReason(reasons: (CoverageReason | undefined)[]): CoverageReason {
  for (const r of REASON_PRIORITY) if (reasons.includes(r)) return r
  return 'no-mapping'
}

// Build a target resolver over the resolved model + blueprint.
function makeResolver(resolved: ResolvedModel, bp: Blueprint) {
  const activeServices = new Set(resolved.services.map((s) => s.name))
  const declaredServices = new Set(bp.services.map((s) => s.name))
  for (const s of resolved.services) declaredServices.add(s.name) // include expanded components

  const activeEvents = new Set(resolved.events.map((e) => e.event))
  const declaredEvents = new Set(bp.channels.flatMap((c) => c.events.map((e) => e.name)))

  const activeContexts = new Set(resolved.services.map((s) => s.context))
  const declaredContexts = new Set(bp.services.map((s) => s.context))

  const activeCaps = new Set(
    resolved.services.map((s) => s.capability).filter((c): c is string => !!c),
  )
  const declaredCaps = new Set(
    bp.services.map((s) => s.capability).filter((c): c is string => !!c),
  )

  const decide = (active: Set<string>, declared: Set<string>, name: string): TargetResult => {
    if (active.has(name)) return { ok: true }
    if (declared.has(name)) return { ok: false, reason: 'target-inactive' }
    return { ok: false, reason: 'target-missing' }
  }

  return function resolveTarget(t: MapTarget): TargetResult {
    switch (t.kind) {
      case 'service':
        return decide(activeServices, declaredServices, t.name)
      case 'event':
        return decide(activeEvents, declaredEvents, t.name)
      case 'context':
        return decide(activeContexts, declaredContexts, t.name)
      case 'capability':
        return decide(activeCaps, declaredCaps, t.name)
    }
  }
}

// Resolve a whole mapping: ok only if every target resolves; else the first
// failing reason.
function resolveAll(
  targets: MapTarget[],
  resolveTarget: (t: MapTarget) => TargetResult,
): TargetResult {
  if (targets.length === 0) return { ok: false, reason: 'no-mapping' }
  for (const t of targets) {
    const r = resolveTarget(t)
    if (!r.ok) return r
  }
  return { ok: true }
}

export function coverage(
  doc: FunctionalDoc,
  resolved: ResolvedModel,
  bp: Blueprint,
): CoverageReport {
  const resolveTarget = makeResolver(resolved, bp)
  const nodes: Record<string, NodeCoverage> = {}

  // Bottom-up coverage. Returns the leaf aggregate for the subtree.
  function walk(
    node: FuncNode,
    inheritedTargets: MapTarget[],
    ancestorResolved: boolean,
  ): { totalLeaves: number; coveredLeaves: number } {
    const own = node.realizedBy
    const ownResult = own.length > 0 ? resolveAll(own, resolveTarget) : null
    const ownResolves = ownResult?.ok === true
    const effectiveTargets = own.length > 0 ? own : inheritedTargets
    const coveredHere = ancestorResolved || ownResolves

    const children = childrenOf(node)
    const isLeaf = children.length === 0

    const childAgg = children.map((c) => walk(c, effectiveTargets, coveredHere))
    const totalLeaves = isLeaf ? 1 : childAgg.reduce((a, b) => a + b.totalLeaves, 0)

    let coveredLeaves: number
    let status: CoverageStatus
    let reason: CoverageReason | undefined

    if (coveredHere) {
      coveredLeaves = totalLeaves
      status = 'covered'
    } else if (isLeaf) {
      coveredLeaves = 0
      status = 'uncovered'
      reason =
        effectiveTargets.length > 0
          ? (resolveAll(effectiveTargets, resolveTarget).reason ?? 'target-missing')
          : 'no-mapping'
    } else {
      coveredLeaves = childAgg.reduce((a, b) => a + b.coveredLeaves, 0)
      if (coveredLeaves === totalLeaves) status = 'covered'
      else if (coveredLeaves > 0) status = 'partial'
      else status = 'uncovered'
      if (status !== 'covered') {
        // A failing own mapping explains it directly; otherwise inherit the most
        // actionable reason from the uncovered descendants.
        reason =
          own.length > 0 && !ownResolves
            ? ownResult!.reason
            : dominantReason(children.map((c) => nodes[key(c.path)]?.reason))
      }
    }

    nodes[key(node.path)] = {
      path: node.path,
      level: node.level,
      status,
      reason,
      effectiveTargets,
      coveredLeaves,
      totalLeaves,
    }
    return { totalLeaves, coveredLeaves }
  }

  let overallTotal = 0
  let overallCovered = 0
  for (const p of doc.personas) {
    const agg = walk(p, [], false)
    overallTotal += agg.totalLeaves
    overallCovered += agg.coveredLeaves
  }

  // ---- metrics per level ----
  const metrics: Record<FuncLevel, { total: number; covered: number }> = {
    persona: { total: 0, covered: 0 },
    outcome: { total: 0, covered: 0 },
    scenario: { total: 0, covered: 0 },
    step: { total: 0, covered: 0 },
    action: { total: 0, covered: 0 },
  }
  for (const nc of Object.values(nodes)) {
    metrics[nc.level].total++
    if (nc.status === 'covered') metrics[nc.level].covered++
  }

  // ---- gaps: top-most uncovered nodes + partial nodes ----
  const gaps: Gap[] = []
  const detailFor = (nc: NodeCoverage): string => {
    if (nc.reason === 'no-mapping') return 'no realizedBy mapping'
    const t = nc.effectiveTargets[0]
    if (nc.reason === 'target-missing')
      return `maps to ${t?.kind} "${t?.name}" which the architecture does not declare`
    if (nc.reason === 'target-inactive')
      return `maps to ${t?.kind} "${t?.name}" which is disabled in the current model`
    return 'partially covered'
  }
  const walkGaps = (node: FuncNode, parentStatus: CoverageStatus | null): void => {
    const nc = nodes[key(node.path)]
    const isTopUncovered = nc.status === 'uncovered' && parentStatus !== 'uncovered'
    if (isTopUncovered || nc.status === 'partial') {
      gaps.push({
        path: nc.path,
        level: nc.level,
        status: nc.status,
        reason: nc.reason ?? 'no-mapping',
        detail: detailFor(nc),
      })
    }
    for (const c of childrenOf(node)) walkGaps(c, nc.status)
  }
  // Report gaps at the outcome level and below (personas are transparent, so a
  // fully-uncovered outcome is reported as the outcome, not its persona).
  for (const p of doc.personas) for (const o of p.outcomes) walkGaps(o, null)

  // ---- reverse coverage: orphan services + per-service role ----
  const targetedServices = new Set<string>()
  const collectTargets = (node: FuncNode): void => {
    for (const t of node.realizedBy) if (t.kind === 'service') targetedServices.add(t.name)
    for (const c of childrenOf(node)) collectTargets(c)
  }
  for (const p of doc.personas) collectTargets(p)

  const serviceRole: Record<string, 'realizes' | 'orphan'> = {}
  const orphans: string[] = []
  for (const s of resolved.services) {
    if (targetedServices.has(s.name)) serviceRole[s.name] = 'realizes'
    else {
      serviceRole[s.name] = 'orphan'
      orphans.push(s.name)
    }
  }
  orphans.sort()

  // ---- traceability matrix: one row per scenario ----
  const matrix: MatrixRow[] = []
  const subtreeTargets = (node: FuncNode, acc: Map<string, MapTarget>): void => {
    for (const t of node.realizedBy) acc.set(`${t.kind}:${t.name}`, t)
    for (const c of childrenOf(node)) subtreeTargets(c, acc)
  }
  const collectScenarios = (node: FuncNode): void => {
    if (node.level === 'scenario') {
      const acc = new Map<string, MapTarget>()
      subtreeTargets(node, acc)
      matrix.push({
        scenario: node.path,
        targets: [...acc.values()],
        status: nodes[key(node.path)].status,
      })
    }
    for (const c of childrenOf(node)) collectScenarios(c)
  }
  for (const p of doc.personas) collectScenarios(p)

  return {
    nodes,
    metrics,
    gaps,
    orphans,
    matrix,
    serviceRole,
    overall: { coveredLeaves: overallCovered, totalLeaves: overallTotal },
  }
}
