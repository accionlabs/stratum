import { useStore } from '../../state/store'
import { selectCoverage } from '../../state/selectors'
import type { CoverageStatus } from '../../core/functional/coverage'

const STATUS_BADGE: Record<CoverageStatus, string> = {
  covered: 'bg-studio-good/15 text-studio-good',
  partial: 'bg-studio-warn/15 text-studio-warn',
  uncovered: 'bg-studio-bad/15 text-studio-bad',
}

// One row per scenario, linking the functional path to the architecture targets
// its subtree touches (mirrors the method's cross-layer traceability matrix).
export function TraceabilityMatrix() {
  const report = useStore(selectCoverage)
  if (!report) return null

  return (
    <div className="overflow-x-auto" data-testid="traceability-matrix">
      <table className="w-full border-collapse text-[11px]">
        <thead>
          <tr className="text-left text-studio-muted">
            <th className="border-b border-studio-border py-1 pr-2 font-medium">Persona</th>
            <th className="border-b border-studio-border py-1 pr-2 font-medium">Outcome</th>
            <th className="border-b border-studio-border py-1 pr-2 font-medium">Scenario</th>
            <th className="border-b border-studio-border py-1 pr-2 font-medium">Architecture</th>
            <th className="border-b border-studio-border py-1 font-medium">Status</th>
          </tr>
        </thead>
        <tbody>
          {report.matrix.map((row) => (
            <tr key={row.scenario.join('/')} className="align-top">
              <td className="border-b border-studio-border/50 py-1 pr-2 text-studio-muted">{row.scenario[0]}</td>
              <td className="border-b border-studio-border/50 py-1 pr-2 text-studio-muted">{row.scenario[1]}</td>
              <td className="border-b border-studio-border/50 py-1 pr-2 text-studio-ink">{row.scenario[2]}</td>
              <td className="border-b border-studio-border/50 py-1 pr-2 text-studio-accent">
                {row.targets.length > 0
                  ? row.targets.map((t) => (t.kind === 'service' ? t.name : `${t.kind}:${t.name}`)).join(', ')
                  : '—'}
              </td>
              <td className="border-b border-studio-border/50 py-1">
                <span className={`rounded px-1.5 py-0.5 ${STATUS_BADGE[row.status]}`}>{row.status}</span>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}
