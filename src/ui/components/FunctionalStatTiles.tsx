import { useStore } from '../../state/store'
import { selectCoverage, selectFunctional } from '../../state/selectors'
import { childrenOf, type FuncLevel, type FuncNode, type FunctionalDoc } from '../../core/functional/types'

function countByLevel(doc: FunctionalDoc): Record<FuncLevel, number> {
  const counts: Record<FuncLevel, number> = {
    persona: 0,
    outcome: 0,
    scenario: 0,
    step: 0,
    action: 0,
  }
  const walk = (n: FuncNode) => {
    counts[n.level]++
    for (const c of childrenOf(n)) walk(c)
  }
  for (const p of doc.personas) walk(p)
  return counts
}

export function FunctionalStatTiles() {
  const doc = useStore(selectFunctional)
  const report = useStore(selectCoverage)
  if (!doc) return null

  const counts = countByLevel(doc)
  const overall =
    report && report.overall.totalLeaves > 0
      ? Math.round((report.overall.coveredLeaves / report.overall.totalLeaves) * 100)
      : null

  const tiles: { label: string; value: string | number; accent?: boolean }[] = [
    { label: 'Personas', value: counts.persona },
    { label: 'Outcomes', value: counts.outcome },
    { label: 'Scenarios', value: counts.scenario },
    { label: 'Steps', value: counts.step },
    { label: 'Actions', value: counts.action },
    { label: 'Covered', value: overall === null ? '—' : `${overall}%`, accent: true },
  ]

  return (
    <div className="grid grid-cols-3 gap-2" data-testid="functional-stat-tiles">
      {tiles.map((t) => (
        <div key={t.label} className="rounded border border-studio-border bg-studio-panel2 px-2 py-1.5">
          <div
            className={`text-lg font-semibold tabular-nums ${
              t.accent && overall !== null && overall < 100 ? 'text-studio-warn' : 'text-studio-ink'
            }`}
          >
            {t.value}
          </div>
          <div className="text-[10px] tracking-wide text-studio-muted uppercase">{t.label}</div>
        </div>
      ))}
    </div>
  )
}
