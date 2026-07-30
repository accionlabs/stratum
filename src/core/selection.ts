// Best-fit selection engine (spec 5.6, PARAMETRIC-ARCHITECTURE-METHOD.md 6.2).
//
// Each blueprint is scored by how well its envelope covers a requirement point,
// as a weighted per-dimension match normalized to 0..1. The method fixes the
// SHAPE of each contribution; the exact weights and taper below are this
// implementation's choice, made explainable via a per-dimension breakdown.
//
//   choice : full (1) if the required value is a covered option, else 0.
//   count  : 1 inside the covered range, else tapering by distance / span.
//   set    : the fraction of required members the envelope covers.
//   flag   : 1 if the covered value equals the required value, else 0.
//
// The archetype (choice) is weighted highest and gates: a blueprint that fails
// the archetype match is capped low so a wrong dominant shape sinks.
import type {
  Blueprint,
  BlueprintScore,
  Catalog,
  Coverage,
  Dimension,
  Fit,
  NeedValue,
  Requirement,
} from './types'

const WEIGHT = { choice: 0.4, count: 0.2, set: 0.2, flag: 0.2 }
const ARCHETYPE_FAIL_CAP = 0.25

function fitFor(bp: Blueprint, dimension: string): Fit | undefined {
  return bp.envelope.find((f) => f.dimension === dimension)
}

function needKind(v: NeedValue): keyof typeof WEIGHT {
  if ('choice' in v) return 'choice'
  if ('count' in v) return 'count'
  if ('members' in v) return 'set'
  return 'flag'
}

// Score a single dimension's coverage against the required value (0..1).
function dimensionScore(
  coverage: Coverage | undefined,
  need: NeedValue,
  dim: Dimension | undefined,
): number {
  if (!coverage) return 0

  if ('choice' in need) {
    return coverage.type === 'options' && coverage.options.includes(need.choice) ? 1 : 0
  }
  if ('flag' in need) {
    return coverage.type === 'flag' && coverage.value === need.flag ? 1 : 0
  }
  if ('members' in need) {
    if (coverage.type !== 'options' || need.members.length === 0) return 0
    const covered = need.members.filter((m) => coverage.options.includes(m)).length
    return covered / need.members.length
  }
  // count
  if (coverage.type !== 'count') return 0
  const n = need.count
  if (n >= coverage.min && n <= coverage.max) return 1
  const distance = n < coverage.min ? coverage.min - n : n - coverage.max
  const span = dim && dim.min !== undefined && dim.max !== undefined
    ? Math.max(dim.max - dim.min, 1)
    : Math.max(coverage.max - coverage.min, 1)
  return Math.max(0, 1 - distance / span)
}

export function scoreBlueprint(
  bp: Blueprint,
  req: Requirement,
  dims: Dimension[],
): BlueprintScore {
  const dimByName = new Map(dims.map((d) => [d.name, d]))
  const perDimension: Record<string, number> = {}

  let weighted = 0
  let totalWeight = 0
  let archetypeFailed = false

  for (const need of req.needs) {
    const dim = dimByName.get(need.dimension)
    const coverage = fitFor(bp, need.dimension)?.coverage
    const kind = needKind(need.value)
    const s = dimensionScore(coverage, need.value, dim)
    perDimension[need.dimension] = s

    const w = WEIGHT[kind]
    weighted += s * w
    totalWeight += w

    // A choice dimension is the archetype; failing it gates the whole score.
    if (kind === 'choice' && s === 0) archetypeFailed = true
  }

  let score = totalWeight > 0 ? weighted / totalWeight : 0
  if (archetypeFailed) score *= ARCHETYPE_FAIL_CAP

  return { blueprint: bp.name, score, perDimension }
}

// Rank every blueprint in the catalog against the named requirement, best first.
export function rankBlueprints(
  catalog: Catalog,
  requirementName: string,
): BlueprintScore[] {
  const req = catalog.requirements.find((r) => r.name === requirementName)
  if (!req) return []
  return catalog.blueprints
    .map((bp) => scoreBlueprint(bp, req, catalog.dimensions))
    .sort((a, b) => b.score - a.score)
}
