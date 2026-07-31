// Memoized derived selectors over the store. Each selector caches on its inputs
// so a knob change recomputes only resolved/layout/report/artifacts, and an
// editor change recomputes from the document down. Returning stable references
// when inputs are unchanged is required so Zustand does not re-render in a loop.
import { resolveBlueprint, resolveScope } from '../core/resolve'
import { layout } from '../core/layout'
import { conformanceReport } from '../core/conformance'
import { rankBlueprints } from '../core/selection'
import { generateAll } from '../core/generate'
import { coverage } from '../core/functional/coverage'
import { validateFunctional } from '../core/functional/validate'
import type { CoverageReport } from '../core/functional/coverage'
import type { FunctionalDoc, FuncFinding } from '../core/functional/types'
import type {
  Blueprint,
  BlueprintScore,
  Catalog,
  ConformanceReport,
  FileArtifact,
  LayoutResult,
  Requirement,
  ResolvedModel,
  VarValue,
} from '../core/types'
import type { StudioState } from './store'

// A single-slot memoizer: recompute only when any dependency changes (Object.is).
function memo<D extends readonly unknown[], R>(
  fn: (...deps: D) => R,
): (...deps: D) => R {
  let lastDeps: D | null = null
  let lastValue: R
  return (...deps: D): R => {
    if (
      lastDeps &&
      lastDeps.length === deps.length &&
      lastDeps.every((d, i) => Object.is(d, deps[i]))
    ) {
      return lastValue
    }
    lastDeps = deps
    lastValue = fn(...deps)
    return lastValue
  }
}

export function selectBlueprint(state: StudioState): Blueprint | null {
  if (!state.document || !state.activeBlueprint) return null
  return (
    state.document.blueprints.find((b) => b.name === state.activeBlueprint) ??
    null
  )
}

const resolvedMemo = memo(
  (
    bp: Blueprint,
    _overridesKey: string,
    overrides: Record<string, number>,
    configVars: Record<string, VarValue>,
  ) => resolveBlueprint(bp, overrides, configVars),
)
export function selectResolved(state: StudioState): ResolvedModel | null {
  const bp = selectBlueprint(state)
  if (!bp) return null
  return resolvedMemo(bp, JSON.stringify(state.overrides), state.overrides, state.configVariables)
}

// The application-level configuration scope (shared by every sub-model).
const configScopeMemo = memo(
  (_key: string, vars: Record<string, VarValue>, overrides: Record<string, number>) =>
    resolveScope(vars, overrides),
)
export function selectConfigScope(state: StudioState): Record<string, number> {
  return configScopeMemo(JSON.stringify(state.overrides), state.configVariables, state.overrides)
}

const layoutMemo = memo((resolved: ResolvedModel) => layout(resolved))
export function selectLayout(state: StudioState): LayoutResult | null {
  const resolved = selectResolved(state)
  if (!resolved) return null
  return layoutMemo(resolved)
}

const reportMemo = memo(
  (resolved: ResolvedModel, bp: Blueprint) =>
    conformanceReport(resolved, bp.policies),
)
export function selectReport(state: StudioState): ConformanceReport | null {
  const resolved = selectResolved(state)
  const bp = selectBlueprint(state)
  if (!resolved || !bp) return null
  return reportMemo(resolved, bp)
}

// Rank blueprints against the editable requirement draft. Memoized on the
// catalog and the (draft) requirement so it recomputes only when either changes.
const rankingMemo = memo((catalog: Catalog, req: Requirement) => {
  // Rank against a synthetic catalog carrying the edited requirement so a live
  // edit re-ranks without mutating the parsed document.
  const withDraft: Catalog = {
    ...catalog,
    requirements: [req, ...catalog.requirements.filter((r) => r.name !== req.name)],
  }
  return rankBlueprints(withDraft, req.name)
})
export function selectRanking(state: StudioState): BlueprintScore[] | null {
  const catalog = state.document?.catalog
  const req = state.requirementDraft
  if (!catalog || !req) return null
  return rankingMemo(catalog, req)
}

const artifactsMemo = memo(
  (resolved: ResolvedModel, bp: Blueprint) => generateAll(resolved, bp, bp.policies),
)
export function selectArtifacts(state: StudioState): FileArtifact[] | null {
  const resolved = selectResolved(state)
  const bp = selectBlueprint(state)
  if (!resolved || !bp) return null
  return artifactsMemo(resolved, bp)
}

// ---- functional coverage ----
export function selectFunctional(state: StudioState): FunctionalDoc | null {
  return state.funcDocument
}

const coverageMemo = memo(
  (doc: FunctionalDoc, resolved: ResolvedModel, bp: Blueprint) => coverage(doc, resolved, bp),
)
export function selectCoverage(state: StudioState): CoverageReport | null {
  const doc = state.funcDocument
  const resolved = selectResolved(state)
  const bp = selectBlueprint(state)
  if (!doc || !resolved || !bp) return null
  return coverageMemo(doc, resolved, bp)
}

const funcValidationMemo = memo((doc: FunctionalDoc) => validateFunctional(doc))
export function selectFuncValidation(state: StudioState): FuncFinding[] | null {
  const doc = state.funcDocument
  if (!doc) return null
  return funcValidationMemo(doc)
}
