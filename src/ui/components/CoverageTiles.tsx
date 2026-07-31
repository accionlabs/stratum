import { useStore } from '../../state/store'
import { selectCoverage } from '../../state/selectors'
import type { FuncLevel } from '../../core/functional/types'

const LEVELS: { level: FuncLevel; label: string }[] = [
  { level: 'persona', label: 'Personas' },
  { level: 'outcome', label: 'Outcomes' },
  { level: 'scenario', label: 'Scenarios' },
  { level: 'step', label: 'Steps' },
]

export function CoverageTiles() {
  const report = useStore(selectCoverage)
  if (!report) return null

  const overall =
    report.overall.totalLeaves > 0
      ? Math.round((report.overall.coveredLeaves / report.overall.totalLeaves) * 100)
      : 0

  return (
    <div className="grid grid-cols-5 gap-2" data-testid="coverage-tiles">
      <div className="rounded border border-studio-border bg-studio-panel2 px-2 py-1.5">
        <div
          className={`text-lg font-semibold tabular-nums ${overall === 100 ? 'text-studio-good' : 'text-studio-warn'}`}
        >
          {overall}%
        </div>
        <div className="text-[10px] tracking-wide text-studio-muted uppercase">Covered</div>
      </div>
      {LEVELS.map(({ level, label }) => {
        const m = report.metrics[level]
        const full = m.total > 0 && m.covered === m.total
        return (
          <div key={level} className="rounded border border-studio-border bg-studio-panel2 px-2 py-1.5">
            <div className={`text-lg font-semibold tabular-nums ${full ? 'text-studio-ink' : 'text-studio-warn'}`}>
              {m.covered}/{m.total}
            </div>
            <div className="text-[10px] tracking-wide text-studio-muted uppercase">{label}</div>
          </div>
        )
      })}
    </div>
  )
}
