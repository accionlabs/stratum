import { useStore } from '../../state/store'
import { selectFuncValidation, selectResolved } from '../../state/selectors'
import type { ActiveLayer } from '../../state/store'
import { ConformancePanel } from '../components/ConformancePanel'
import { StatTiles } from '../components/StatTiles'
import { CoveragePanel } from './CoveragePanel'

// Architecture validity: the conformance report over the resolved model.
function ArchitectureValidate() {
  const resolved = useStore(selectResolved)
  if (!resolved) {
    return <div className="grid h-full place-items-center text-sm text-studio-muted">No architecture model loaded.</div>
  }
  return (
    <div className="flex h-full flex-col gap-4 overflow-auto p-4">
      <section className="rounded-lg border border-studio-border bg-studio-panel p-3">
        <h3 className="mb-2 text-[11px] font-semibold tracking-wide text-studio-muted uppercase">Metrics</h3>
        <StatTiles />
      </section>
      <section className="rounded-lg border border-studio-border bg-studio-panel p-3">
        <ConformancePanel />
      </section>
    </div>
  )
}

// Functional validity: the ontology guardrail findings.
function FunctionalValidate() {
  const findings = useStore(selectFuncValidation)
  if (!findings) {
    return <div className="grid h-full place-items-center text-sm text-studio-muted">No functional model loaded.</div>
  }
  const errors = findings.filter((f) => f.severity === 'error')
  const warns = findings.filter((f) => f.severity === 'warn')
  return (
    <div className="flex h-full flex-col gap-4 overflow-auto p-4">
      <section className="rounded-lg border border-studio-border bg-studio-panel p-3">
        <h3 className="mb-2 text-[11px] font-semibold tracking-wide text-studio-muted uppercase">
          Ontology guardrails
        </h3>
        {findings.length === 0 ? (
          <p className="text-xs text-studio-good">The functional model passes every guardrail.</p>
        ) : (
          <>
            <div className="mb-2 text-xs text-studio-muted">
              {errors.length} error(s), {warns.length} warning(s)
            </div>
            <ul className="flex flex-col gap-1 text-[11px]">
              {findings.map((f, i) => (
                <li
                  key={i}
                  className={`rounded border px-2 py-1 ${
                    f.severity === 'error'
                      ? 'border-studio-bad/50 bg-studio-bad/5 text-studio-bad'
                      : 'border-studio-warn/50 bg-studio-warn/5 text-studio-warn'
                  }`}
                >
                  <span className="font-medium">{f.rule}</span> · {f.message}
                  <span className="text-studio-muted"> ({f.path.join(' › ')})</span>
                </li>
              ))}
            </ul>
          </>
        )}
      </section>
    </div>
  )
}

// Validate = per-layer validity plus cross-layer completeness (coverage).
export function ValidatePanel({ layer }: { layer: ActiveLayer }) {
  if (layer === 'architecture') return <ArchitectureValidate />
  if (layer === 'functional') return <FunctionalValidate />
  // relationships: functional <-> architecture coverage
  return <CoveragePanel />
}
